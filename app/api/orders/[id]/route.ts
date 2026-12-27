import { privateServicesReady } from "@/lib/server/config";
import { db } from "@/lib/server/db";
import { getOwnedOrder, orderItems } from "@/lib/server/orders";
import { paidVideoTier, testVideoTier, videoProgress } from "@/lib/server/paid-video";
import { assertOrigin, errorResponse, noStore, rateLimit, RequestError } from "@/lib/server/security";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!privateServicesReady()) throw new RequestError("notFound", 404);
    const { id } = await params;
    const order = await getOwnedOrder(id);
    if (!order) throw new RequestError("notFound", 404);
    const hasBook = order.offer !== "video" || !!order.extras?.comic;
    const snapshot: Record<string, unknown> = {
      status: order.status, offer: order.offer, removalRequested: order.removalRequested, projectId: order.project_id,
      ...(order.extras && { extraFilms: order.extras.films.length, photoPack: order.extras.photos, comicBook:!!order.extras.comic }),
      legacy: order.legacy, videoTier: paidVideoTier(order) ?? testVideoTier(order),
    };
    if (snapshot.videoTier) {
      // Film availability must never block a paid reader or book download.
      try { snapshot.videoProgress = await videoProgress(id); }
      catch { console.warn("Order video status unavailable"); }
    }
    if (hasBook && ["paid", "generating"].includes(order.status)) {
      const { data, error } = await db().from("generation_jobs").select("stage,progress,order_items!inner(order_id)")
        .eq("order_items.order_id", id).eq("kind", "comic");
      if (error) throw error;
      const active = data.filter((job) => job.progress < 100).sort((a, b) => b.progress - a.progress);
      snapshot.stage = active[0]?.stage ?? "pending";
      snapshot.progress = data.length ? Math.round(data.reduce((sum, job) => sum + job.progress, 0) / data.length) : 0;
    }
    if (hasBook && order.status === "completed") {
      const items = await orderItems(id);
      const itemIds = items.map((item) => item.id);
      const { data: pages, error: pageError } = await db().from("generated_pages").select("order_item_id,number,text,dialogue")
        .in("order_item_id", itemIds).order("number");
      if (pageError) throw pageError;
      const { data: shares, error: shareError } = await db().from("share_links").select("slug,order_item_id")
        .eq("order_id", id).is("revoked_at", null);
      if (shareError) throw shareError;
      snapshot.items = items.map((item) => ({
        id: item.id, theme: item.theme, title: item.title,
        pdf: Boolean(item.pdf_path), cover: Boolean(item.cover_path), square: Boolean(item.share_square_path), story: Boolean(item.share_story_path),
        pages: pages.filter((page) => page.order_item_id === item.id).map(({ number, text, dialogue }) => ({ number, text, dialogue })),
        share: shares.find((share) => share.order_item_id === item.id)?.slug,
      }));
    }
    return noStore(snapshot);
  } catch (error) { return errorResponse(error); }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertOrigin(request);
    const { id } = await params;
    const order = await getOwnedOrder(id);
    if (!order) throw new RequestError("notFound", 404);
    await rateLimit(`photo-removal:${id}`, 3, 600);
    const { error } = await db().from("story_projects")
      .update({ photos_deletion_requested_at: new Date().toISOString() }).eq("id", order.project_id)
      .is("photos_deletion_requested_at", null);
    if (error) throw error;
    return noStore({ requested: true }, 202);
  } catch (error) { return errorResponse(error); }
}
