import { db } from "@/lib/server/db";
import { getOwnedOrder, orderItems } from "@/lib/server/orders";
import { assertOrigin, errorResponse, isId, noStore, randomToken, rateLimit, readJson, RequestError } from "@/lib/server/security";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertOrigin(request);
    const { id } = await params;
    const order = await getOwnedOrder(id);
    if (order?.status !== "completed") throw new RequestError("notFound", 404);
    const input = await readJson(request, 256) as { item?: unknown; publish?: unknown } | null;
    if (!input || !isId(input.item) || typeof input.publish !== "boolean") throw new RequestError("invalid", 422);
    await rateLimit(`share:${id}`, 15, 600);
    const item = (await orderItems(id)).find((candidate) => candidate.id === input.item && candidate.status === "completed" && candidate.cover_path);
    if (!item) throw new RequestError("notFound", 404);
    if (!input.publish) {
      const { error } = await db().from("share_links").update({ revoked_at: new Date().toISOString() })
        .eq("order_item_id", item.id).eq("order_id", id).is("revoked_at", null);
      if (error) throw error;
      return noStore({ slug: null });
    }
    const { data: existing, error } = await db().from("share_links").select("slug,revoked_at")
      .eq("order_item_id", item.id).eq("order_id", id).maybeSingle();
    if (error) throw error;
    if (existing && !existing.revoked_at) return noStore({ slug: existing.slug });
    const slug = randomToken();
    const update = existing
      ? db().from("share_links").update({ slug, revoked_at: null, created_at: new Date().toISOString() })
        .eq("order_item_id", item.id).eq("slug", existing.slug).not("revoked_at", "is", null).select("slug").maybeSingle()
      : db().from("share_links").upsert({ slug, order_id: id, order_item_id: item.id },
        { onConflict: "order_item_id", ignoreDuplicates: true }).select("slug").maybeSingle();
    const { data, error: updateError } = await update;
    if (updateError) throw updateError;
    if (data) return noStore({ slug: data.slug });
    const { data: latest } = await db().from("share_links").select("slug").eq("order_item_id", item.id).is("revoked_at", null).maybeSingle();
    if (!latest) throw new RequestError("conflict", 409);
    return noStore({ slug: latest.slug });
  } catch (error) { return errorResponse(error); }
}
