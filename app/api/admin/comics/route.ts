import { adminSession } from "@/lib/server/admin";
import { fulfillmentTier } from "@/lib/core";
import { videoOrder } from "@/lib/server/video-order";
import { recordOffer } from "@/lib/server/order-offer";
import { movieBudget } from "@/lib/server/video-budget";
import { videoCents as unitCents } from "@/lib/server/config";
import { bindBundleVideo, validateBundleVideo } from "@/lib/server/bundle-video";
import { prepareComicOrder } from "@/lib/server/comic-order";
import { bookBudgetRpc } from "@/lib/server/ai-budget";
import { adminComicSchema } from "@/lib/server/input";
import { getOwnedOrder } from "@/lib/server/orders";
import { testVideoTier, videoProgress } from "@/lib/server/paid-video";
import { assertOrigin, errorResponse, ipHash, noStore, readJson, RequestError, session } from "@/lib/server/security";

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const admin = await adminSession();
    if (!admin) throw new RequestError("adminRequired", 403);
    if (request.headers.get("content-type")?.startsWith("multipart/form-data")) {
      const hash = await session(true);
      if (!hash) throw new RequestError("unauthorized", 403);
      const order = await videoOrder(request, hash, admin.email);
      const { orderId, locale, video, movieTier, owner } = order;
      await recordOffer(orderId, locale, "video", false, 1, movieTier, video.extras);
      const progress = await videoProgress(orderId);
      if (progress === "included" || progress === "scheduled") {
        await bindBundleVideo(orderId, owner, ipHash(request), progress === "scheduled", video, admin.email);
      }
      return noStore({ url:`/${locale}/orders/${orderId}` });
    }
    const parsed = adminComicSchema.safeParse(await readJson(request, 4096));
    if (!parsed.success) throw new RequestError("invalid", 422);

    const { projectId, tier, video } = parsed.data;
    const offer = parsed.data.offer ?? (tier === "premium" ? "premium" : "bundle");
    if (fulfillmentTier(offer) !== tier || (offer === "comic" && video) || (video && video.id !== projectId)) throw new RequestError("invalid", 422);
    const mode = video?.story && (video.story.voice === "off" ? "book" : "book-voice");
    const videoCents = video ? movieBudget(video.duration, mode).units * unitCents : 0;
    const { locale, market, items, controls, ownerHash, petCount } = await prepareComicOrder("admin-test", { ...parsed.data, offer }, videoCents);
    if (video) validateBundleVideo(video, tier, petCount);
    const order = await bookBudgetRpc<{ result: string; order_id?: string }>("create_admin_test_comic", {
      p_project_id: projectId, p_session_hash: ownerHash, p_admin_email: admin.email, p_tier: tier,
      p_catalog_cents: market[offer], p_currency: market.currency, p_items: items,
    }, controls, videoCents);
    if (order.result === "conflict") throw new RequestError("checkoutActive", 409);
    if (order.result === "budget") throw new RequestError("adminBudget", 429);
    if (!order.order_id) throw new RequestError("unavailable", 503);
    if (order.result === "created") await recordOffer(order.order_id, locale, offer, false, petCount);
    else if (parsed.data.offer) {
      // Never change an earlier test's products on a repeated request.
      const previous = await getOwnedOrder(order.order_id);
      if (!previous || previous.project_id !== projectId || previous.tier !== tier ||
        (previous.offer ?? (previous.tier === "basic" ? "bundle" : "premium")) !== offer) {
        throw new RequestError("checkoutActive", 409);
      }
    }
    if (video) {
      // The order RPC can commit before the setup write returns. A retry
      // can complete that handoff, but must never restart a claimed film.
      if (order.result === "existing") {
        const existing = await getOwnedOrder(order.order_id);
        if (!existing || existing.project_id !== projectId || testVideoTier(existing) !== tier) {
          throw new RequestError("conflict", 409);
        }
      }
      const progress = order.result === "created" ? "included" : await videoProgress(order.order_id);
      if (progress === "included" || progress === "scheduled") {
        await bindBundleVideo(order.order_id, ownerHash, ipHash(request), progress === "scheduled", video, admin.email);
      }
    }
    return noStore({ url: `/${locale}/orders/${order.order_id}` });
  } catch (error) { return errorResponse(error); }
}
