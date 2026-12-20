import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test, type TestContext } from "node:test";
import headers from "next/headers";
import { siteUrl, locales, marketPricing } from "../lib/core";
import { comicIntent, comicPath, landingPath, languagePath } from "../lib/marketing/landing-paths";
import { POST, DELETE } from "../app/api/analytics/route";
import { deliverMarketingPurchases, metaSettings, metaVisitor, reportPurchase, saveMarketingCheckout, type Receipt } from "../lib/server/meta";

function setup(t: TestContext) {
  const config = {
    VERCEL_ENV: "development", META_EVENTS_MODE: "test", META_TEST_EVENT_CODE: "TEST123",
    STRIPE_SECRET_KEY: "sk_test_fake", NEXT_PUBLIC_META_PIXEL_ID: "12345678", META_ACCESS_TOKEN: "test-only",
    NEXT_PUBLIC_SUPABASE_URL: "https://db.invalid", SUPABASE_SERVICE_ROLE_KEY: "test-only", SESSION_SECRET: "a".repeat(44),
  };
  for (const [key, value] of Object.entries(config)) {
    const old = process.env[key];
    process.env[key] = value;
    t.after(() => { if (old === undefined) delete process.env[key]; else process.env[key] = old; });
  }
  t.mock.method(headers, "cookies", async () => ({ get: () => ({ value: "a".repeat(43) }) }));
}

function request(consent: string, body: Record<string, unknown> = {}) {
  return new Request(siteUrl + "/api/analytics", {
    method: "POST", headers: { origin: siteUrl, "content-type": "application/json", "user-agent": "fixture-browser",
      cookie: "_fbp=fb.1.1700000000000.1234567890; _fbc=fb.1.1700000000000.valid-click; pawstory_consent=" + consent },
    body: JSON.stringify({ locale: "de", properties: {}, attribution: {}, ...body }),
  });
}

test("comic links keep only validated ad presets, prices and market when switching language", () => {
  assert.deepEqual(locales.map(lang => [marketPricing[lang].currency, marketPricing[lang].basic, marketPricing[lang].premium]),
    [["usd",1999,3999],["eur",1999,3999],["eur",1999,3999],["brl",5900,11900],["mxn",24900,49900]]);
  for (const locale of locales) for (const intent of ["cat", "dog", "superhero"] as const) {
    const path = landingPath(locale, intent);
    assert.equal(comicIntent(locale, path), intent);
    assert.equal(comicIntent(locale, path + "//private"), undefined);
    for (const tier of ["basic", "premium"] as const) {
      const target = new URL(comicPath(locale, intent, tier) + "&token=private", siteUrl);
      assert.equal(target.searchParams.get("theme"), intent === "dog" ? null : intent === "cat" ? "secret-life" : "superhero");
      assert.equal(target.searchParams.get("tier"), tier);
      const switched = new URL(languagePath(locale, "fr", target), siteUrl);
      assert.equal(switched.searchParams.get("species"), intent === "superhero" ? null : intent);
      assert.equal(switched.searchParams.has("token"), false);
      assert.equal(switched.searchParams.get("tier"), tier);
    }
  }
});

test("marketing is opt-in and isolates live Stripe, sandbox and admin activity", t => {
  setup(t);
  assert.equal(metaSettings()?.mode, "test");
  assert.equal(metaVisitor(request("essential")), undefined);
  assert.equal(metaVisitor(request("analytics")), undefined);
  assert.equal(metaVisitor(request("marketing; pawstory_admin_session=admin")), undefined);
  assert.equal(metaVisitor(request("marketing"))?.fbc, "fb.1.1700000000000.valid-click");
  process.env.STRIPE_SECRET_KEY = "sk_live_dummy";
  assert.equal(metaSettings(), undefined);
  process.env.META_EVENTS_MODE = "live";
  process.env.META_TEST_EVENT_CODE = "";
  assert.equal(metaSettings(), undefined);
  process.env.VERCEL_ENV = "production";
  assert.equal(metaSettings()?.mode, "live");
  process.env.META_EVENTS_MODE = "off";
  assert.equal(metaSettings(), undefined);
});

test("only marketing consent sends allowlisted steps, with one rendered cover and no private content", async t => {
  setup(t);
  const id = randomUUID();
  const sent: string[] = [];
  let rendered = false;
  let deleted = false;
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init);
    const url = new URL(req.url);
    if (url.hostname === "graph.facebook.com") {
      const payload = await req.json();
      const event = payload.data[0];
      assert.equal(payload.test_event_code, "TEST123");
      assert.equal(JSON.stringify(payload).includes(id), false);
      assert.doesNotMatch(JSON.stringify(payload), /private|dog\.jpg|Milo|referral|utm_|@|\?/);
      sent.push(event.event_name);
      return Response.json({ events_received: 1 });
    }
    assert.equal(url.hostname, "db.invalid");
    if (url.pathname.endsWith("/take_rate_limit")) return Response.json(true);
    if (url.pathname.endsWith("/story_projects")) return Response.json([{ id, locale: "de", input: { theme: "secret-life" } }]);
    if (url.pathname.endsWith("/previews")) return Response.json([{ status: "completed", cover_path: "cover.jpg" }]);
    if (req.method === "DELETE") { deleted = true; return new Response(null, { status: 204 }); }
    const row = await req.json();
    if (row.event_name === "cover_ready") {
      if (rendered) return Response.json({ code: "23505" }, { status: 409 });
      rendered = true;
    }
    return new Response(null, { status: 201 });
  });
  const view = { event: "landing_viewed", path: landingPath("de","cat") };
  for (const value of ["essential", "analytics"]) assert.equal((await POST(request(value, view))).status, 204);
  for (const body of [{ ...view, path: "/de/orders/private" }, view, { event: "photo_uploaded" },
    { event: "cover_ready", projectId: id }, { event: "cover_ready", projectId: id }, { event: "checkout_started" }]) {
    const res = await POST(request("marketing", { ...body, properties: { file: "dog.jpg", name: "Milo" }, attribution: { utm_source: "private" } }));
    assert.equal(res.status, 204, body.event);
  }
  assert.deepEqual(sent, ["ViewContent", "PhotoAdded", "CoverReady", "InitiateCheckout"]);
  assert.equal((await POST(request("marketing", { event: "purchase_completed" }))).status, 422);
  assert.equal((await DELETE(request("essential"))).status, 204);
  assert.equal(deleted, true);
});

test("payment reports use the confirmed gross total, retry safely and clear browser identifiers after delivery", async t => {
  setup(t);
  const order = randomUUID();
  const session = "a".repeat(64);
  const paid = { paid_at: new Date().toISOString(), currency: "eur", total_cents: 2234, is_admin_test: false, status: "completed" };
  let state = "";
  let receipt: Receipt | undefined;
  const attempts: string[] = [];
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init);
    const url = new URL(req.url);
    if (url.hostname === "graph.facebook.com") {
      const payload = await req.json();
      const event = payload.data[0];
      assert.equal(event.event_name, "Purchase");
      assert.deepEqual(event.custom_data, { currency: "EUR", value: 22.34 });
      assert.equal(event.event_source_url, siteUrl + "/de/create");
      assert.equal(JSON.stringify(payload).includes(order), false);
      assert.equal(JSON.stringify(payload).includes(session), false);
      attempts.push(event.event_id);
      return Response.json({ events_received: 1 });
    }
    assert.equal(url.hostname, "db.invalid");
    if (req.method === "DELETE") return new Response(null, { status: 204 });
    if (req.method === "GET") return Response.json(state === "meta_checkout" ? [receipt] : []);
    const row = await req.json();
    if (req.method === "POST") {
      state = row.event_name;
      receipt = { ...row, id: 3, orders: paid };
      return new Response(null, { status: 201 });
    }
    if (row.event_name === "meta_sending") {
      const claimed = state === "meta_checkout";
      if (claimed) state = "meta_sending";
      return Response.json(claimed ? [{ id: 3 }] : []);
    }
    if (row.event_name === "meta_purchase_sent") {
      assert.deepEqual(row.properties, {});
      assert.equal(row.session_hash, null);
      state = row.event_name;
    }
    return new Response(null, { status: 204 });
  });
  await saveMarketingCheckout(request("marketing"), session, order, "de", true);
  assert.equal(state, "");
  await saveMarketingCheckout(request("marketing"), session, order, "de", false);
  assert.ok(receipt);
  for (const changes of [{ status: "payment_failed" }, { status: "checkout_pending" }, { status: "refunded" },
    { paid_at: null }, { is_admin_test: true }]) {
    assert.equal(await reportPurchase({ ...receipt, orders: { ...paid, ...changes } }), false);
  }
  assert.equal(attempts.length, 0);
  await Promise.all([deliverMarketingPurchases(), deliverMarketingPurchases()]);
  await deliverMarketingPurchases();
  assert.equal(state, "meta_purchase_sent");
  assert.equal(attempts.length, 1);
});
