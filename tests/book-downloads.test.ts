import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import headers from "next/headers";
import { GET } from "../app/api/orders/[id]/asset/route";
import { PDFDocument, PDFName } from "pdf-lib";
import { strFromU8, unzipSync } from "fflate";
import { renderBookPdf } from "../lib/generation/book-pdf";
import { renderEpub } from "../lib/generation/epub";
import { randomToken, tokenHash } from "../lib/server/security";

test("only completed, owned comics can export their finished cover and ordered pages", async t => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.invalid";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "fixture-key";
  const id = randomUUID(), project = randomUUID(), itemId = randomUUID(), owner = randomToken();
  const prefix = project + "/comics/" + itemId + "/";
  const order = { id, project_id: project, locale: "fr", status: "completed", email: "private@example.invalid" };
  const injection = '</script><img src="https://example.invalid" onerror="alert(1)">';
  const item = { id: itemId, title: "Milo " + injection, dedication: injection, pages: 2, pdf_path: prefix + "comic.pdf",
    status: "completed", cover_path: prefix + "cover.jpg" };
  const pages = [1, 2].map(number => ({ number, text: "Page " + number, dialogue: injection, path: prefix + "page-" + number + ".jpg" }));
  let session = randomToken();
  const files: string[] = [];
  const print = await originalPdf(4);
  t.mock.method(headers, "cookies", async () => ({
    get: (key: string) => key === "pawstory_session" ? { value: session } : undefined,
  }));
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    assert.equal(request.method, "GET");
    assert.equal(url.hostname, "db.invalid");
    switch (url.pathname) {
      case "/rest/v1/analytics_events": return Response.json([]);
      case "/rest/v1/orders": return Response.json([order]);
      case "/rest/v1/story_projects": return Response.json([{ session_hash: tokenHash(owner), photos_deleted_at: "2026-01-01" }]);
      case "/rest/v1/order_items":
        assert.equal(url.searchParams.get("order_id"), "eq." + id);
        return Response.json([item]);
      case "/rest/v1/generated_pages":
        assert.equal(url.searchParams.get("order_item_id"), "eq." + itemId);
        assert.equal(url.searchParams.get("order"), "number.asc");
        return Response.json(pages);
      default:
        files.push(url.pathname.replace(/^\/storage\/v1\/object\/(authenticated\/)?pawstory-private\//, ""));
        if (files.at(-1) === prefix + "comic.pdf") return new Response(new Uint8Array(print), { headers: { "Content-Type": "application/pdf" } });
        return new Response(Uint8Array.of(255, 216, files.length, 255, 217), { headers: { "Content-Type": "image/jpeg" } });
    }
  });
  const request = (kind: string, selected = itemId) => GET(new Request(`https://example.invalid/api/orders/${id}/asset?item=${selected}&kind=${kind}`),
    { params: Promise.resolve({ id }) });
  const denied = async (selected = itemId) => {
    for (const kind of ["book-pdf", "epub"]) assert.equal((await request(kind, selected)).status, 404);
  };
  await denied();
  session = owner;
  await denied(randomUUID());
  order.status = "refunded";
  await denied();
  order.status = "completed";
  item.status = "generating";
  await denied();
  item.status = "completed";
  assert.equal((await request("book")).status, 404);
  item.pages = 3;
  assert.equal((await request("epub")).status, 404);
  item.pages = 2;
  pages[1].path = project + "/photos/0-1.jpg";
  assert.equal((await request("epub")).status, 404);
  pages[1].path = prefix + "page-2.jpg";
  item.cover_path = "another-project/cover.jpg";
  item.pdf_path = project + "/comics/" + randomUUID() + "/comic.pdf";
  await denied();
  assert.deepEqual(files, []);
  item.cover_path = prefix + "cover.jpg";
  item.pdf_path = prefix + "comic.pdf";

  async function download(kind: string, suffix: string, type: string) {
    const result = await request(kind);
    assert.equal(result.status, 200);
    assert.equal(result.headers.get("content-type"), type);
    assert.match(result.headers.get("cache-control")!, /private, no-store/);
    assert.equal(result.headers.get("content-disposition"), `attachment; filename="MyPawStory-book.${suffix}"`);
    const bytes = new Uint8Array(await result.arrayBuffer());
    assert.equal(Number(result.headers.get("x-book-bytes")), bytes.byteLength);
    return bytes;
  }
  const pdf = await PDFDocument.load(await download("book-pdf", "pdf", "application/pdf"));
  assert.equal(pdf.getPageCount(), 3);
  assert.equal(pdf.getTitle(), item.title);
  assert.deepEqual(files, [item.pdf_path]);
  const bytes = await download("epub", "epub", "application/epub+zip");
  assert.deepEqual(files, [item.pdf_path, item.cover_path, pages[0].path, pages[1].path]);
  assert.equal(strFromU8(bytes.slice(30, 58)), "mimetypeapplication/epub+zip");
  const zip = unzipSync(bytes);
  const packageXml = strFromU8(zip["EPUB/package.opf"]);
  assert.match(packageXml, /<dc:language>fr-FR<\/dc:language>/);
  assert.match(packageXml, /pre-paginated/);
  assert.deepEqual([...packageXml.matchAll(/idref="([^"]+)"/g)].map(match => match[1]), ["cover", "dedication", "page-1", "page-2"]);
  assert.match(strFromU8(zip["EPUB/dedication.xhtml"]), /Dédicace/);
  assert.match(strFromU8(zip["EPUB/page-1.xhtml"]), /&lt;\/script&gt;/);
  for (const [i, name] of ["cover", "page-1", "page-2"].entries()) {
    assert.deepEqual(Array.from(zip["EPUB/images/" + name + ".jpg"]), [255, 216, i + 2, 255, 217]);
  }
  for (const [name, file] of Object.entries(zip)) {
    if (name.endsWith(".jpg")) continue;
    const text = strFromU8(file);
    assert.doesNotMatch(text, /<script|href="https?:|src="https?:/);
    for (const secret of [owner, project, id, itemId, order.email, injection, "pawstory-private", "fixture-key", "/api/orders/"]) {
      assert.equal(text.includes(secret), false);
    }
  }
});

async function originalPdf(count: number) {
  const pdf = await PDFDocument.create();
  for (let n = 0; n < count; n++) pdf.addPage([540, 720]).drawText("Leaf " + n);
  return pdf.save();
}

test("existing print PDFs keep their cover, dedication and story pairs at every book size", async () => {
  for (const [pages, dedication] of [[6, 0], [12, 1], [5, 0], [12, 0], [18, 0], [24, 1], [24, 0]] as const) {
    const original = await originalPdf(1 + dedication + pages);
    const doc = await PDFDocument.load(await renderBookPdf(original, pages, "de", "Bär und Löwe"));
    assert.equal(doc.getTitle(), "Bär und Löwe");
    assert.equal(doc.getPageCount(), 1 + dedication + Math.ceil(pages / 2));
    assert.equal(doc.catalog.get(PDFName.of("PageLayout"))?.toString(), "/SinglePage");
    for (const page of doc.getPages()) assert.deepEqual(page.getSize(), { width: 864, height: 612 });
  }
  await assert.rejects(renderBookPdf(await originalPdf(4), 6, "en", "Milo"), /Incomplete/);
});

test("EPUBs reject truncated artwork and omit unsupplied dedications", async () => {
  const story = { locale: "en" as const, title: "Milo", pages: [{ number: 1, text: "Hello", dialogue: "" }], dedication: "" };
  await assert.rejects(renderEpub(story, async () => Uint8Array.of(255, 216)), /Incomplete/);
  const zip = unzipSync(await renderEpub(story, async () => Uint8Array.of(255, 216, 255, 217)));
  assert.ok(!zip["EPUB/dedication.xhtml"]);
  assert.doesNotMatch(strFromU8(zip["EPUB/package.opf"]), /dedication/);
});
