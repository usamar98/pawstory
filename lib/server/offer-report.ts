import "server-only";
import { offers } from "@/lib/core";
import { db } from "./db";

type Sale = {
  paid_at: string; subtotal_cents: number; currency: string; refund_cents: number;
  analytics_events: { properties: { offer?: string } }[];
};
type Totals = { orders: number; subtotal: number; refunded: number };
const zero = (): Totals => ({ orders: 0, subtotal: 0, refunded: 0 });

export function compareSales(rows: Sale[], since: string) {
  const summary = new Map<string, { currency: string; name: string; recent: Totals; prior: Totals }>();
  for (const row of rows) {
    const offer = offers.find(value => value === row.analytics_events[0]?.properties?.offer);
    const currency = row.currency.toUpperCase();
    for (const name of ["total", offer ?? "legacy"]) {
      const key = currency + name;
      const entry = summary.get(key) ?? { currency, name, recent: zero(), prior: zero() };
      const totals = Date.parse(row.paid_at) >= Date.parse(since) ? entry.recent : entry.prior;
      totals.orders++;
      totals.subtotal += row.subtotal_cents;
      totals.refunded += row.refund_cents;
      summary.set(key, entry);
    }
  }
  return [...summary.values()];
}

// Use matching time windows, with no admin orders, currency conversions or customer details.
export async function loadOfferReport(days: number) {
  const now = Date.now();
  const period = days * 86_400_000;
  const rows: Sale[] = [];
  for (let start = 0; ; start += 500) {
    const { data, error } = await db().from("orders")
      .select("paid_at,subtotal_cents,currency,refund_cents,analytics_events(properties)")
      .eq("analytics_events.event_name", "order_offer").eq("is_admin_test", false)
      .gte("paid_at", new Date(now - 2 * period).toISOString()).lt("paid_at", new Date(now).toISOString())
      .order("paid_at", { ascending: false }).order("id").range(start, start + 499);
    if (error) throw error;
    rows.push(...data as Sale[]);
    if (data.length < 500) break;
  }
  return compareSales(rows, new Date(now - period).toISOString());
}
