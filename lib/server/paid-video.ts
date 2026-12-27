import "server-only";
import { productionTier, type MovieTier, type VideoTier } from "@/lib/marketing/movie-plans";
import type { MovieExtras } from "@/lib/movie-extras";
import type { BundleProgress } from "@/lib/video";
import { tiers } from "@/lib/core";
import { db } from "./db";
import { getOwnedOrder, type OrderSummary } from "./orders";
import { RequestError } from "./security";

type VideoOrder = Pick<OrderSummary, "paid_at" | "status" | "is_admin_test" | "tier" | "offer"> & { movieTier?: MovieTier; extras?: MovieExtras };

// A customer order always requires Stripe confirmation, even for an admin.
export function paidVideoTier(order: VideoOrder | null): VideoTier | undefined {
  if (!order?.paid_at || order.offer === "comic" || order.is_admin_test || !["paid", "generating", "completed", "generation_failed"].includes(order.status)) return;
  if (order.offer === "video" && order.movieTier) {
    return productionTier(order.movieTier) === order.tier ? order.movieTier : undefined;
  }
  return tiers.find(tier => tier === order.tier);
}

// Only call after getOwnedOrder verifies the founder cookie, email and
// project ownership, or after the worker verifies a sealed admin request.
export function testVideoTier(order: VideoOrder | null): VideoTier | undefined {
  if (order?.is_admin_test !== true || order.offer === "comic" || order.paid_at !== null ||
    !["generating", "completed", "generation_failed"].includes(order.status)) return;
  if (order.offer === "video") return order.extras?.comic && order.tier === "basic" && order.movieTier === "short" ? "short" : undefined;
  return tiers.find(tier => tier === order.tier);
}

export async function requireVideoOrder(orderId: string) {
  const order = await getOwnedOrder(orderId);
  const tier = paidVideoTier(order) ?? testVideoTier(order);
  if (!tier || !order) throw new RequestError("orderRequired", 403);
  return { tier, extras: order.extras, book: !order.legacy && order.offer !== "video", bookReady: order.status === "completed",
    adminOrder: order.is_admin_test === true, legacy: order.legacy,
    groupSize: order.petCount > 1 ? order.petCount : undefined, projectId: order.project_id };
}

// Use the existing service-only fulfillment ledger, independent of optional
// analytics consent. New films use index zero for the entire order.
// The unique key survives UTC rollovers. It also serializes competing tabs.
const key = (orderId: string, index: number) => `video_scene:${orderId}:${index}`;
// Allow a lost submission to recover once its 30-minute ticket has expired.
const staleBefore = () => new Date(Date.now() - 35 * 60_000).toISOString();

export const setupKey = (orderId: string) => "video_setup:" + orderId;

async function setupProgress(orderId: string) {
  const { data, error } = await db().from("analytics_events").select("event_name")
    .eq("dedupe_key", setupKey(orderId)).maybeSingle();
  if (error) throw error;
  if (data?.event_name === "video_scheduled" || data?.event_name === "video_starting") return "scheduled";
  return data?.event_name === "video_requested" ? "retry" : "included";
}

export async function videoScheduled(orderId: string) {
  return (await setupProgress(orderId)) === "scheduled";
}

export async function videoProgress(orderId: string): Promise<BundleProgress> {
  const { data, error } = await db().from("analytics_events").select("event_name,created_at")
    .eq("dedupe_key", key(orderId, 0)).maybeSingle();
  if (error) throw error;
  if (data?.event_name === "video_expired") return "expired";
  if (data?.event_name === "video_review_failed") return "qualityHold";
  if (["video_ready", "video_complete", "video_delivered"].includes(data?.event_name)) return "ready";
  if (data?.event_name === "video_rendering") return "rendering";
  if (data?.event_name === "video_pending" && Date.parse(data.created_at) >= Date.parse(staleBefore())) return "scheduled";
  return setupProgress(orderId);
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
