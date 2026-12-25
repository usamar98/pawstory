import { z } from "zod";
import { giftFile, type GiftContents } from "@/lib/gift";
import { themeName } from "@/lib/messages";
import { renderBookPdf } from "@/lib/generation/book-pdf";
import { openFalMedia } from "@/lib/generation/fal";
import { attachment } from "@/lib/server/book-response";
import { db, readPrivate } from "@/lib/server/db";
import { missing, openGift } from "@/lib/server/gifts";
import { orderItems } from "@/lib/server/orders";
import { assertOrigin, errorResponse, ipHash, noStore, rateLimit, readJson } from "@/lib/server/security";

export const runtime = "nodejs";
export const maxDuration = 60;
const requestSchema = z.strictObject({
  token: z.string().length(43), kind: z.enum(["open", "page", "pdf", "scene", "voice"]),
  index: z.int().min(0).max(35).default(0), page: z.int().min(1).max(24).optional(),
});

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const result = requestSchema.safeParse(await readJson(request, 512));
    if (!result.success) missing();
    const { token, kind, index, page } = result.data;
    const ip = ipHash(request);
    await rateLimit("gift-reader:" + ip, 240, 600);
    const gift = await openGift(token);
    if (kind === "scene" || kind === "voice") {
      const film = await gift.film();
      const url = kind === "voice" ? film?.speech?.[index] : film?.shots[index];
      if (typeof url !== "string") missing();
      const stream = await openFalMedia(url, kind === "voice" ? "audio" : "video");
      return new Response(stream, { headers: { "Content-Type": kind === "voice" ? "audio/mpeg" : "video/mp4",
        "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
    }
    const items = (await orderItems(gift.id)).filter(item => item.status === "completed" && giftFile(gift.project, item));
    const title = (item: typeof items[number]) => item.title || themeName(gift.locale, item.theme);
    if (kind === "open") {
      const books = await Promise.all(items.map(async item => {
        const { data, error } = await db().from("generated_pages").select("number,text,dialogue")
          .eq("order_item_id", item.id).order("number");
        if (error) throw error;
        if (data.length !== item.pages || data.some((p, i) => p.number !== i + 1)) missing();
        return { title: title(item), pages: data };
      }));
      const film = (await gift.film())?.info;
      if (!books.length && !film) missing();
      return noStore<GiftContents>({ books, film, locale: gift.locale, message: gift.message });
    }
    const item = items[index];
    if (!item || (kind === "page" && page === undefined)) missing();
    const path = giftFile(gift.project, item, kind === "page" ? page : undefined);
    if (!path) missing();
    if (kind === "pdf") {
      await rateLimit("gift-pdf:" + ip, 12, 600);
      return attachment(await renderBookPdf(await readPrivate(path), item.pages, gift.locale, title(item)), "pdf");
    }
    const bytes = await readPrivate(path);
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store" } });
  } catch (error) { return errorResponse(error); }
}
