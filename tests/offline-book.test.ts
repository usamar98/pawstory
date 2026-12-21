import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import headers from "next/headers";
import { GET } from "../app/api/orders/[id]/asset/route";
import { bookDownload } from "../lib/generation/offline-book";
import type { OfflineBook } from "../lib/reader";
import { randomToken, tokenHash } from "../lib/server/security";

test("only completed, owned comics can export their finished cover and ordered pages", async t => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.invalid";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "fixture-key";
  const id = randomUUID(), project = randomUUID(), itemId = randomUUID(), owner = randomToken();
  const prefix = project + "/comics/" + itemId + "/";
  const order = { id, project_id: project, locale: "en", status: "completed", email: "private@example.invalid" };
  const injection = '</script><img src="https://example.invalid" onerror="alert(1)">';
  const item = { id: itemId, title: "Milo " + injection, dedication: injection, pages: 2,
    status: "completed", cover_path: prefix + "cover.jpg" };
  const pages = [1, 2].map(number => ({ number, text: "Page " + number, dialogue: injection, path: prefix + "page-" + number + ".jpg" }));
  let session = randomToken();
  const files: string[] = [];
  t.mock.method(headers, "cookies", async () => ({
    get: (key: string) => key === "pawstory_session" ? { value: session } : undefined,
  }));
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    assert.equal(request.method, "GET");
    assert.equal(url.hostname, "db.invalid");
    switch (url.pathname) {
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
        return new Response(Uint8Array.of(255, 216, files.length, 255, 217), { headers: { "Content-Type": "image/jpeg" } });
    }
  });
  const request = (item = itemId) => GET(new Request(`https://example.invalid/api/orders/${id}/asset?item=${item}&kind=book&locale=fr`),
    { params: Promise.resolve({ id }) });
  assert.equal((await request()).status, 404);
  session = owner;
  assert.equal((await request(randomUUID())).status, 404);
  order.status = "refunded";
  assert.equal((await request()).status, 404);
  order.status = "completed";
  item.status = "generating";
  assert.equal((await request()).status, 404);
  item.status = "completed";
  item.pages = 3;
  assert.equal((await request()).status, 404);
  item.pages = 2;
  pages[1].path = project + "/photos/0-1.jpg";
  assert.equal((await request()).status, 404);
  pages[1].path = prefix + "page-2.jpg";
  item.cover_path = "another-project/cover.jpg";
  assert.equal((await request()).status, 404);
  assert.deepEqual(files, []);
  item.cover_path = prefix + "cover.jpg";
  const result = await request();
  assert.equal(result.status, 200);
  assert.match(result.headers.get("cache-control")!, /private, no-store/);
  assert.match(result.headers.get("content-disposition")!, /attachment; filename="MyPawStory-book.html"/);
  const html = await result.text();
  assert.ok(html.endsWith("</html>"));
  assert.match(html, /<html lang="fr-FR">/);
  assert.deepEqual(files, [item.cover_path, pages[0].path, pages[1].path]);
  for (const secret of [owner, project, id, itemId, order.email, injection, "pawstory-private", "fixture-key", "/api/orders/"]) {
    assert.equal(html.includes(secret), false);
  }
  const data: OfflineBook = JSON.parse(html.match(/id="book-data">([^<]+)<\/script>/)![1]);
  assert.equal(data.story.dedication, injection);
  assert.equal(data.story.title, item.title);
  assert.equal(data.story.labels.nextPage, "Page suivante");
  assert.deepEqual(data.story.pages.map(page => page.number), [1, 2]);
  assert.equal(data.images.length, 3);
  assert.deepEqual(data.images.map(image => Buffer.from(image.split(",")[1], "base64")[2]), [1, 2, 3]);
});

test("an interrupted page read fails the export instead of completing a broken book", async () => {
  const response = await bookDownload({
    locale: "en", title: "Milo", pages: [{ number: 1, text: "Hello", dialogue: "" }], dedication: "",
  }, async index => index === 0 ? Uint8Array.of(255, 216, 255, 217) : Uint8Array.of(255, 216));
  await assert.rejects(response.blob(), /Incomplete comic image/);
});
