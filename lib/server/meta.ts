import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { isLocale, siteUrl, type Locale } from "@/lib/core";
import { comicIntent } from "@/lib/marketing/landing-paths";
import { setting } from "./config";
import { db } from "./db";
import { keyedHash } from "./security";

type EventName = "ViewContent" | "PhotoAdded" | "CoverReady" | "InitiateCheckout" | "Purchase";
const userData = z.object({
  client_user_agent: z.string().min(1).max(512),
  fbp: z.string().regex(/^fb\.1\.\d{13}\.\d{1,16}$/),
  fbc: z.string().regex(/^fb\.1\.\d{13}\.[\w-]{8,400}$/).optional(),
});

const defaultPixel = "29475574262107860";

// Browser events need only the public Pixel ID. An explicit off switch,
// preview build or Test Events configuration must never produce live views.
function browserPixelConfig() {
  if (setting("VERCEL_ENV") !== "production") return { state: "nonProduction" } as const;
  const mode = setting("META_EVENTS_MODE");
  if (mode === "off") return { state: "off" } as const;
  if (mode === "test" || setting("META_TEST_EVENT_CODE")) return { state: "testing" } as const;
  const id = setting("NEXT_PUBLIC_META_PIXEL_ID") || defaultPixel;
  if (!["", "live"].includes(mode) || !/^\d{5,25}$/.test(id)) return { state: "invalid" } as const;
  return { state: "configured", id } as const;
}

export function browserPixelId() {
  return browserPixelConfig().id;
}

export function metaSettings() {
  const mode = setting("META_EVENTS_MODE");
  const pixel = mode === "live" ? browserPixelId() : setting("NEXT_PUBLIC_META_PIXEL_ID");
  const code = setting("META_TEST_EVENT_CODE");
  if (!pixel || !/^\d{5,25}$/.test(pixel) || !setting("META_ACCESS_TOKEN")) return;
  if (mode === "test" && !/^(sk|rk)_live_/.test(setting("STRIPE_SECRET_KEY")) && /^TEST\w{1,60}$/.test(code)) return { mode, pixel, code } as const;
  if (mode === "live" && /^(sk|rk)_live_/.test(setting("STRIPE_SECRET_KEY")) && !code && setting("VERCEL_ENV") === "production") return { mode, pixel } as const;
}

// Only expose configuration status. Event receipt is visible in Events Manager.
export function metaStatus() {
  return { pixel: browserPixelConfig(), api: metaSettings()?.mode ?? "inactive" } as const;
}

export function metaVisitor(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  const read = (key: string) => cookie.split(";").map(v => v.trim()).find(v => v.startsWith(key + "="))?.slice(key.length + 1);
  if (read("pawstory_consent") !== "marketing" || read("pawstory_admin_session")) return;
  const parsed = userData.safeParse({
    client_user_agent: request.headers.get("user-agent")?.slice(0, 512),
    fbp: read("_fbp"), fbc: read("_fbc"),
  });
  return parsed.success ? parsed.data : undefined;
}

type MarketingEvent = {
  name: EventName;
  locale: Locale;
  visitor: z.infer<typeof userData>;
  id?: string;
  path?: string;
  payment?: { cents: number; currency: string; paidAt: string };
};

// Only send allowlisted fields. Never forward requests, referrers, form contents or order URLs.
export async function sendMeta({ name, visitor, locale, id = randomUUID(), path, payment }: MarketingEvent) {
  const config = metaSettings();
  const person = userData.safeParse(visitor);
  if (!config || !person.success || !isLocale(locale)) return false;
  if (name === "ViewContent" && (!path || !comicIntent(locale, path))) return false;
  if (name === "Purchase" && (!payment || !Number.isSafeInteger(payment.cents) || payment.cents <= 0 ||
    !/^(usd|eur|brl|mxn)$/i.test(payment.currency) || !Number.isFinite(Date.parse(payment.paidAt)))) return false;
  const event = {
    event_name: name, event_id: id, action_source: "website",
    event_time: Math.floor((payment ? Date.parse(payment.paidAt) : Date.now()) / 1000),
    event_source_url: siteUrl + (name === "ViewContent" ? path : `/${locale}/create`),
    user_data: person.data,
    ...(payment && { custom_data: { value: payment.cents / 100, currency: payment.currency.toUpperCase() } }),
  };
  try {
    const response = await fetch(`https://graph.facebook.com/v25.0/${config.pixel}/events`, {
      method: "POST", signal: AbortSignal.timeout(3500), redirect: "error",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + setting("META_ACCESS_TOKEN") },
      body: JSON.stringify({ data: [event], ...(config.code && { test_event_code: config.code }) }),
    });
    return response.ok && (await response.json()).events_received === 1;
  } catch { return false; }
}

// Capture consent at checkout, including when an open session is resumed. Do not
// put click identifiers or private data in Stripe metadata or the return URL.
export async function saveMarketingCheckout(request: Request, sessionHash: string, orderId: string, locale: Locale, live: boolean) {
  const config = metaSettings();
  if (!config || live !== (config.mode === "live")) return;
  const visitor = metaVisitor(request);
  const key = "meta_checkout:" + orderId;
  if (!visitor) {
    await db().from("analytics_events").delete().in("event_name", ["meta_checkout", "meta_sending"]).eq("dedupe_key", key);
    return;
  }
  const { error } = await db().from("analytics_events").upsert({
    dedupe_key: key, event_name: "meta_checkout", session_hash: sessionHash, order_id: orderId, locale,
    properties: { visitor, mode: config.mode, pixel: config.pixel },
  }, { onConflict: "dedupe_key", ignoreDuplicates: true });
  if (error) console.warn("Marketing checkout could not be saved");
}

export type Receipt = {
  id: number; locale: Locale; order_id: string;
  properties: { visitor: z.infer<typeof userData>; mode: string; pixel: string };
  orders: { paid_at: string | null; total_cents: number | null; currency: string; status: string; is_admin_test: boolean };
};

export async function reportPurchase(row: Receipt) {
  const config = metaSettings();
  const order = row.orders;
  if (!config || row.properties.mode !== config.mode || row.properties.pixel !== config.pixel ||
    !order?.paid_at || !order.total_cents || order.is_admin_test || order.status === "refunded" ||
    !row.order_id || !["paid", "generating", "completed", "generation_failed"].includes(order.status)) return false;
  return sendMeta({
    name: "Purchase", id: keyedHash("meta-purchase", row.order_id), locale: row.locale, visitor: row.properties.visitor,
    payment: { cents: order.total_cents, currency: order.currency, paidAt: order.paid_at },
  });
}

// The signed Stripe webhook atomically sets paid_at and the actual amount.
// Cron retries failed reports independently from payment processing. Event IDs
// remain stable if the provider accepted a request just before a network error.
export async function deliverMarketingPurchases() {
  const config = metaSettings();
  const expiry = new Date(Date.now() - 6 * 86_400_000).toISOString();
  const events = () => db().from("analytics_events");
  await events().delete().in("event_name", ["meta_checkout", "meta_sending"]).lt("created_at", expiry);
  if (!config) return;
  await events().update({ event_name: "meta_checkout" }).eq("event_name", "meta_sending")
    .lt("properties->>leasedAt", new Date(Date.now() - 10 * 60_000).toISOString());
  const { data, error } = await events()
    .select("id,locale,order_id,properties,orders!inner(paid_at,total_cents,currency,status,is_admin_test)")
    .eq("event_name", "meta_checkout").gte("created_at", expiry)
    .eq("properties->>mode", config.mode).eq("properties->>pixel", config.pixel)
    .not("orders.paid_at", "is", null).eq("orders.is_admin_test", false).neq("orders.status", "refunded")
    .order("created_at").limit(12).returns<Receipt[]>();
  if (error) throw new Error("Marketing receipts unavailable");
  await Promise.all(data.map(async row => {
    const { data: claimed, error: claimError } = await events().update({
      event_name: "meta_sending", properties: { ...row.properties, leasedAt: new Date().toISOString() },
    }).eq("id", row.id).eq("event_name", "meta_checkout").select("id");
    if (claimError) throw new Error("Marketing receipt lease unavailable");
    if (!claimed?.length) return;
    if (!await reportPurchase(row)) { console.warn("Marketing purchase pending"); return; }
    // Keep a marker without the browser data so retries cannot recreate the event.
    const { error } = await events().update({ properties: {}, event_name: "meta_purchase_sent", session_hash: null })
      .eq("id", row.id).eq("event_name", "meta_sending");
    if (error) throw new Error("Could not mark marketing receipt sent");
  }));
}
