import { test } from "node:test";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import headers from "next/headers";
import { siteUrl, locales, usdPrices, petLimits } from "../lib/core";
import { adventures, giftStories, baseTheme, sharedMovie, newProfile, suggestedStory, isGiftStory } from "../lib/movie";
import { adventureName, synopsis } from "../lib/movie-copy";
import { guide } from "../lib/guide-copy";
import { filmChoiceSchema, movieChoiceSchema, projectSchema, storedFilmChoiceSchema, storedProjectSchema } from "../lib/server/input";
import { giftFile, deliverable } from "../lib/gift";
import { privateSurface, pixelPath } from "../lib/marketing/meta-events";
import { tokenHash } from "../lib/server/security";
import { POST as open } from "../app/api/gift/route";
import { POST as publish, DELETE as revoke, GET as current } from "../app/api/orders/[id]/gift/route";

test("every gift story has translated titles, distinct synopses and supported solo and shared inputs in all locales", () => {
  assert.deepEqual(usdPrices, { comic: 1999, video: 1999, bundle: 2999, premium: 3999 });
  assert.deepEqual(petLimits, { comic: 1, video: 1, bundle: 2, premium: 5 });
  for (const locale of locales) {
    assert.equal(new Set(giftStories.map(key => adventureName(locale, key))).size, 8);
    assert.equal(new Set(giftStories.map(adventure => synopsis({ ...newProfile(locale), adventure }))).size, 8);
    assert.equal(privateSurface("/" + locale + "/gift"), true);
    assert.equal(pixelPath(locale, "/" + locale + "/gift"), undefined);
    assert.ok(guide(locale, "wrapped").length > 5);
    for (const adventure of giftStories) {
      const gift = { recipient: "partner", occasion: "adoption", message: "Pour toi ♥" };
      const profile = { ...newProfile(locale), adventure, name: "Milo", gift };
      const solo = movieChoiceSchema.parse({ ...sharedMovie(), profile });
      assert.deepEqual(solo.profile?.gift, gift);
      const project = { locale, adventure, theme: baseTheme(adventure), style: "classic", gift,
        pets: [{ name: "Milo", species: "dog", traits: [], photoCount: 1 }] };
      assert.deepEqual(projectSchema.parse(project).gift, gift);
      for (const invalid of [{ occasion: "not-listed" }, { recipient: "invalid" }, { message: "<script>" }, { message: "x".repeat(201) }]) {
        assert.ok(!projectSchema.safeParse({ ...project, gift: { ...gift, ...invalid } }).success);
        assert.ok(!movieChoiceSchema.safeParse({ ...sharedMovie(), profile: { ...profile, gift: { ...gift, ...invalid } } }).success);
      }
    }
  }
});

test("retired stories are only accepted for existing books and scheduled movies", () => {
  assert.ok(isGiftStory("golden-butterfly"));
  assert.ok(!isGiftStory("heaven") && !adventures.some(id => String(id) === "heaven"));
  assert.equal(suggestedStory.memorial, "by-your-side");
  const legacy = { locale: "en", theme: "the-day-i-found-you", style: "classic", adventure: "heaven",
    pets: [{ name: "Milo", species: "dog", traits: [], photoCount: 1 }] };
  assert.equal(storedProjectSchema.parse(legacy).adventure, "heaven");
  assert.equal(projectSchema.safeParse(legacy).success, false);
  const film = { id: randomUUID(), duration: "60", permission: true, motion: "tilt", ratio: "auto", pet: 0, music: "gentle",
    story: { ...sharedMovie(), profile: { ...newProfile("en"), name: "Milo", adventure: "heaven" } } };
  assert.equal(storedFilmChoiceSchema.parse(film).story?.profile?.adventure, "heaven");
  assert.equal(filmChoiceSchema.safeParse(film).success, false);
  assert.equal(movieChoiceSchema.safeParse(film.story).success, false);
  film.story.profile.adventure = "golden-butterfly";
  assert.equal(filmChoiceSchema.parse(film).story?.profile?.adventure, "golden-butterfly");
  assert.equal(filmChoiceSchema.safeParse({ ...film, duration: "30" }).success, false);
});

test("gift scopes stay within completed orders and exact delivered book paths", () => {
  const order = { status: "completed", paid_at: "now", is_admin_test: false };
  assert.ok(deliverable(order, false));
  for (const status of ["refunded", "generating", "payment_failed", "paid"]) assert.ok(!deliverable({ ...order, status }, true));
  assert.ok(!deliverable({ ...order, paid_at: null }, true));
  assert.ok(!deliverable({ ...order, is_admin_test: true }, false));
  assert.ok(deliverable({ ...order, is_admin_test: true, paid_at: null }, true));
  const item = { id: "book", pages: 18, pdf_path: "a/comics/book/comic.pdf" };
  assert.equal(giftFile("a", item, 18), "a/comics/book/page-18.jpg");
  for (const page of [0, 19, -1, 1.5]) assert.equal(giftFile("a", item, page), undefined);
  assert.equal(giftFile("a", { ...item, pdf_path: "a/photos/0-0.jpg" }), undefined);
  assert.equal(giftFile("other", item), undefined);
});

test("buyer can issue and revoke a private gift, read by a guest without order credentials, raw photos or generation access", async t => {
  const env = { SESSION_SECRET: "s".repeat(35), NEXT_PUBLIC_SUPABASE_URL: "https://db.invalid", SUPABASE_SERVICE_ROLE_KEY: "fixture" };
  for (const [key, value] of Object.entries(env)) {
    const prior = process.env[key];
    process.env[key] = value;
    t.after(() => { if (prior === undefined) delete process.env[key]; else process.env[key] = prior; });
  }
  const session = "v".repeat(43), id = randomUUID(), project_id = randomUUID(), item = randomUUID();
  let owner = true;
  t.mock.method(headers, "cookies", async () => ({
    get: (key: string) => key === "pawstory_session" && owner ? { value: session } : undefined,
  }));
  const order = { id, status: "completed", paid_at: "now" as string | null, is_admin_test: false, locale: "de", project_id, email: "secret@example.invalid" };
  const project = { input: { gift: { message: "For you ♥" }, pets: [{ habits: "private" }] }, session_hash: tokenHash(session) };
  let entry: { properties: { digest: string; expires: number } } | undefined;
  const film = { id: randomUUID(), duration: "60", startedAt: Date.now(), shots: Array(3).fill("https://example.invalid/secret"), music: "playful" };
  let deleted = false;
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init);
    const url = new URL(req.url), q = url.searchParams;
    assert.equal(url.origin, "https://db.invalid");
    const one = (value: unknown) => Response.json(value ? [value] : []);
    switch (url.pathname) {
      case "/rest/v1/rpc/take_rate_limit": return Response.json(true);
      case "/rest/v1/orders": assert.equal(q.get("id"), "eq." + id); return one(order);
      case "/rest/v1/story_projects": return one(deleted ? undefined : project);
      case "/rest/v1/order_items":
        assert.equal(q.get("order_id"), "eq." + id);
        return one({ id: item, title: "Milo", pages: 1, pdf_path: project_id + "/comics/" + item + "/comic.pdf", status: "completed" });
      case "/rest/v1/generated_pages": return one({ number: 1, text: "hello", dialogue: "" });
      case "/rest/v1/analytics_events": {
        const key = q.get("dedupe_key");
        if (key === "eq.order_offer:" + id) return one({ properties: { offer: "bundle", edition: 2, petCount: 1 } });
        if (key === "eq.video_scene:" + id + ":0") return one({ properties: film, created_at: new Date().toISOString() });
        if (req.method === "POST") {
          entry = await req.json();
          return new Response(null, { status: 201 });
        }
        if (req.method === "DELETE") {
          assert.equal(q.get("order_id"), "eq." + id);
          entry = undefined;
          return new Response(null, { status: 204 });
        }
        if (!key && q.get("properties->>digest") !== "eq." + entry?.properties.digest) return one(null);
        return one(entry);
      }
      default: throw new Error("Unexpected request " + url.pathname);
    }
  });
  const context = { params: Promise.resolve({ id }) };
  const request = (method: string, origin = siteUrl) => new Request(siteUrl + "/api/orders/" + id + "/gift", { method, headers: { origin } });
  const read = (token: string, kind = "open", index = 0) => open(new Request(siteUrl + "/api/gift", { method: "POST",
    headers: { origin: siteUrl, "Content-Type": "application/json" }, body: JSON.stringify({ token, kind, index }) }));
  assert.equal((await publish(request("POST", "https://foreign.invalid"), context)).status, 403);
  order.paid_at = null;
  assert.equal((await publish(request("POST"), context)).status, 404);
  order.paid_at = "now";
  const { token } = await (await publish(request("POST"), context)).json();
  assert.equal(token.length, 43);
  assert.ok(!JSON.stringify(entry).includes(token));
  assert.equal((await (await current(request("GET"), context)).json()).token, token);
  owner = false;
  assert.equal((await publish(request("POST"), context)).status, 404);
  assert.equal((await revoke(request("DELETE"), context)).status, 404);
  const res = await read(token);
  assert.match(res.headers.get("cache-control")!, /no-store/);
  const delivered = await res.json();
  assert.equal(delivered.message, "For you ♥");
  assert.equal(delivered.film.duration, "60");
  assert.equal(delivered.books[0].title, "Milo");
  for (const secret of [order.email, id, project_id, token, "private", film.shots[0]]) assert.ok(!JSON.stringify(delivered).includes(secret));
  assert.equal((await read("z".repeat(43))).status, 404);
  assert.equal((await read(token, "photo")).status, 404);
  assert.equal((await read(token, "scene", 4)).status, 404);
  order.status = "refunded";
  assert.equal((await read(token)).status, 404);
  order.status = "completed";
  deleted = true;
  assert.equal((await read(token)).status, 404);
  deleted = false;
  film.startedAt -= 25 * 3600_000;
  assert.equal((await (await read(token)).json()).film, undefined);
  entry!.properties.expires = 0;
  assert.equal((await read(token)).status, 404);
  owner = true;
  const fresh = await (await publish(request("POST"), context)).json();
  assert.notEqual(fresh.token, token);
  assert.equal((await read(token)).status, 404);
  assert.equal((await read(fresh.token)).status, 200);
  assert.equal((await revoke(request("DELETE"), context)).status, 200);
  assert.equal((await read(fresh.token)).status, 404);
});
