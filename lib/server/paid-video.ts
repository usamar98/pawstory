import "server-only";
import { tiers, type Tier } from "@/lib/core";
import { db } from "./db";
import { getOwnedOrder, type OrderSummary } from "./orders";
import { RequestError } from "./security";

// Only Stripe-confirmed orders unlock a movie. A private link to an unpaid
// order, an admin test or a public share never grants a video allowance.
export function paidVideoTier(order: OrderSummary | null): Tier | undefined {
  if (!order?.paid_at || order.is_admin_test || !["paid", "generating", "completed", "generation_failed"].includes(order.status)) return;
  return tiers.find(tier => tier === order.tier);
}

export async function requireVideoOrder(orderId: string | null) {
  const tier = orderId && paidVideoTier(await getOwnedOrder(orderId));
  if (!tier) throw new RequestError("orderRequired", 403);
  return tier;
}

// Use the existing service-only fulfillment ledger, independent of optional
// analytics consent. No image, prompt, provider URL or customer data is stored.
// The unique key survives UTC rollovers. It also serializes competing tabs.
const key = (orderId: string, index: number) => `video_scene:${orderId}:${index}`;
// Allow a lost submission to recover once its 30-minute ticket has expired.
const staleBefore = () => new Date(Date.now() - 35 * 60_000).toISOString();

export async function videoStarted(orderId: string) {
  const { data, error } = await db().from("analytics_events").select("event_name,created_at")
    .eq("dedupe_key", key(orderId, 0)).maybeSingle();
  if (error) throw error;
  return !!data && (data.event_name === "video_delivered" || Date.parse(data.created_at) >= Date.parse(staleBefore()));
}

export async function claimScene(orderId: string, index: number) {
  const dedupe_key = key(orderId, index);
  const ledger = () => db().from("analytics_events");
  const insert = () => ledger().insert({ order_id: orderId, event_name: "video_pending", dedupe_key }).select("id").single();
  let result = await insert();
  if (result.error?.code === "23505") {
    const { data, error } = await ledger().delete().eq("dedupe_key", dedupe_key).eq("event_name", "video_pending")
      .lt("created_at", staleBefore()).select("id");
    if (error) throw error;
    if (data.length) result = await insert();
  }
  if (result.error?.code === "23505") throw new RequestError("videoUsed", 409);
  if (result.error) throw result.error;
  return result.data!.id as number;
}

export async function releaseScene(receipt: number) {
  const { error } = await db().from("analytics_events").delete().eq("id", receipt).eq("event_name", "video_pending");
  if (error) throw error;
}

export async function deliverScene(receipt: number) {
  // Repeated downloads are idempotent. A late provider response for an expired
  // claim must never finalize a newer attempt or mint a fresh continuation.
  const { data, error } = await db().from("analytics_events").update({ event_name: "video_delivered" })
    .eq("id", receipt).in("event_name", ["video_pending", "video_delivered"]).select("id").maybeSingle();
  if (error) throw error;
  if (!data) throw new RequestError("expired", 410);
}
