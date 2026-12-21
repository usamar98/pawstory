import { brandName } from "@/lib/brand";
import { renderBookPdf } from "@/lib/generation/book-pdf";
import { renderEpub } from "@/lib/generation/epub";
import { themeName } from "@/lib/messages";
import { db, readPrivate, signPrivate } from "@/lib/server/db";
import { getOwnedOrder, orderItems } from "@/lib/server/orders";
import { errorResponse, isId, privateRedirect, RequestError } from "@/lib/server/security";

function attachment(bytes: Uint8Array, format: "pdf" | "epub") {
  // Send a streaming response for books over the platform's buffered response
  // limit. The client checks the decoded byte count before offering the file.
  let offset = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      const chunk = bytes.subarray(offset, offset + 64 * 1024);
      controller.enqueue(chunk);
      offset += chunk.length;
      if (offset === bytes.length) controller.close();
    },
  });
  return new Response(stream, { headers: {
    "Content-Type": format === "pdf" ? "application/pdf" : "application/epub+zip",
    "Content-Disposition": `attachment; filename="${brandName}-book.${format}"`,
    "X-Book-Bytes": String(bytes.length),
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
    "X-Content-Type-Options": "nosniff",
  } });
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const order = await getOwnedOrder(id);
    if (order?.status !== "completed") throw new RequestError("notFound", 404);
    const query = new URL(request.url).searchParams;
    const itemId = query.get("item");
    const kind = query.get("kind");
    if (!isId(itemId)) throw new RequestError("notFound", 404);
    const item = (await orderItems(id)).find((candidate) => candidate.id === itemId && candidate.status === "completed");
    if (!item) throw new RequestError("notFound", 404);
    if (kind === "book-pdf" || kind === "epub") {
      const prefix = `${order.project_id}/comics/${item.id}/`;
      if (!Number.isInteger(item.pages) || item.pages < 1 || item.pages > 24) {
        throw new RequestError("notFound", 404);
      }
      const title = item.title ?? themeName(order.locale, item.theme);
      if (kind === "book-pdf") {
        if (item.pdf_path !== prefix + "comic.pdf") throw new RequestError("notFound", 404);
        const original = await readPrivate(item.pdf_path);
        return attachment(await renderBookPdf(original, item.pages, order.locale, title), "pdf");
      }
      if (item.cover_path !== prefix + "cover.jpg") throw new RequestError("notFound", 404);
      const { data, error } = await db().from("generated_pages").select("number,path,text,dialogue")
        .eq("order_item_id", itemId).order("number");
      if (error) throw error;
      if (data.length !== item.pages || data.some((page, i) =>
        page.number !== i + 1 || page.path !== prefix + `page-${i + 1}.jpg`)) {
        throw new RequestError("notFound", 404);
      }
      const paths = [item.cover_path, ...data.map(page => page.path)];
      const epub = await renderEpub({ title, locale: order.locale, dedication: item.dedication, pages: data },
        index => readPrivate(paths[index]));
      return attachment(epub, "epub");
    }
    let path = { pdf: item.pdf_path, cover: item.cover_path, square: item.share_square_path, story: item.share_story_path }[kind ?? ""];
    let filename = `${brandName}-${kind}.${kind === "pdf" ? "pdf" : "jpg"}`;
    if (kind === "page") {
      const number = Number(query.get("page"));
      if (!Number.isInteger(number) || number < 1 || number > 24) throw new RequestError("notFound", 404);
      const { data, error } = await db().from("generated_pages").select("path").eq("order_item_id", itemId).eq("number", number).maybeSingle();
      if (error) throw error;
      path = data?.path;
      filename = `${brandName}-page-${number}.jpg`;
    }
    if (typeof path !== "string" || !path.startsWith(`${order.project_id}/`)) throw new RequestError("notFound", 404);
    return privateRedirect(await signPrivate(path, 90, kind === "pdf" || query.has("download") ? filename : undefined));
  } catch (error) { return errorResponse(error); }
}
