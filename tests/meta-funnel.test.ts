import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import test, { type TestContext } from "node:test";
import headers from "next/headers";
import { POST as webhook } from "../app/api/webhooks/stripe/route";
import { GET as order } from "../app/api/orders/[id]/route";
import { locales, offers, marketPricing, siteUrl } from "../lib/core";
import { landingPath } from "../lib/marketing/landing-paths";
import { marketingNavigation, marketingStep, metaSettings, metaVisitor, saveMarketingCheckout,
  deliverMarketingPurchases, type Receipt } from "../lib/server/meta";
import { stripeClient } from "../lib/server/stripe";

function setup(t: TestContext) {
  const env = {
    VERCEL: "1", VERCEL_ENV: "production", META_EVENTS_MODE: "live", META_TEST_EVENT_CODE: "",
    NEXT_PUBLIC_META_PIXEL_ID: "29475574262107860", META_ACCESS_TOKEN: "fixture",
    STRIPE_SECRET_KEY: "sk_live_offline", STRIPE_WEBHOOK_SECRET: "whsec_fixture",
    SESSION_SECRET: "x".repeat(40), NEXT_PUBLIC_SUPABASE_URL: "https://db.invalid", SUPABASE_SERVICE_ROLE_KEY: "fixture",
  };
  for (const [k, v] of Object.entries(env)) {
    const old = process.env[k];
    process.env[k] = v;
    t.after(() => { if (old === undefined) delete process.env[k]; else process.env[k] = old; });
  }
  return env;
}

const visitor = "a".repeat(64);
const email = "  EXAMPLE@Example.invalid  ";
const consent = "pawstory_consent=marketing; pawstory_meta_consent=v2";
const customer = (cookie = consent) => new Request(siteUrl + "/de/create?preview=private", {
  headers: { cookie, "user-agent": "customer browser", "x-vercel-forwarded-for": "192.0.2.7", "x-forwarded-for": "192.0.2.88" },
});
const hash = (s: string) => createHash("sha256").update(s).digest("hex");

test("no fabricated attribution, no admin or refusal, separate production and isolated test credentials", async t => {
  setup(t);
  for (const cookie of ["", "pawstory_consent=essential", "pawstory_consent=analytics", consent + "; pawstory_admin_session=owner"]) {
    assert.equal(metaVisitor(customer(cookie), visitor, email), undefined);
  }
  const saved = metaVisitor(customer(), visitor, email)!;
  assert.deepEqual(saved.em, [hash("example@example.invalid")]);
  assert.deepEqual(saved.external_id, [hash("mypawstory:visitor:" + visitor)]);
  assert.equal(saved.client_ip_address, "192.0.2.7");
  assert.equal(saved.fbc, undefined);
  assert.equal(saved.fbp, undefined);
  assert.equal(metaVisitor(customer("pawstory_consent=marketing"), visitor, email)?.em, undefined);
  process.env.VERCEL = "";
  assert.equal(metaVisitor(customer())?.client_ip_address, undefined);
  Object.assign(process.env, { META_EVENTS_MODE: "test", META_TEST_EVENT_CODE: "TEST456", STRIPE_SECRET_KEY: "sk_test_offline" });
  assert.equal(metaSettings(), undefined);
  process.env.VERCEL_ENV = "preview";
  assert.equal(metaSettings(), undefined);
  process.env.NEXT_PUBLIC_META_PIXEL_ID = "123456789";
  assert.equal(metaSettings()?.mode, "test");
});

test("matching navigation, upload and cover IDs in every language with optional cookies and bounded Meta retries", async t => {
  setup(t);
  const events: {event_id: string; event_name: string; event_time: number; event_source_url: string}[] = [];
  let failures = 2;
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init);
    assert.equal(req.url, "https://graph.facebook.com/v25.0/29475574262107860/events");
    const body = await req.json();
    assert.ok(!body.test_event_code);
    assert.doesNotMatch(JSON.stringify(body), /fixture|private|@|preview=|192\.0\.2\.88/);
    events.push(body.data[0]);
    if (failures-- > 0) return Response.json({ error: "private" }, { status: 503 });
    return Response.json({ events_received: 1 });
  });
  await marketingNavigation(customer(), visitor, "de", "/de", randomUUID());
  assert.equal(events.length, 3);
  assert.deepEqual(events[0], events[2]);
  events.length = 0;
  for (const locale of locales) {
    const project = randomUUID();
    assert.deepEqual(await marketingNavigation(customer(), visitor, locale, "/" + locale + "/orders/" + project, randomUUID()), []);
    assert.deepEqual(await marketingNavigation(customer(), visitor, locale, "/" + locale + "/admin", randomUUID()), []);
    const actions = [
      ...await marketingNavigation(customer(), visitor, locale, landingPath(locale, "dog"), randomUUID()),
      ...await marketingNavigation(customer(), visitor, locale, "/" + locale + "/pet-video-maker", randomUUID()),
      ...await marketingStep(customer(), visitor, locale, project, "PhotoAdded"),
      ...await marketingStep(customer(), visitor, locale, project, "CoverReady"),
    ];
    assert.deepEqual(actions.map(a => a.name), ["PageView", "ViewContent", "PageView", "ViewContent", "PhotoAdded", "CoverReady"]);
    assert.deepEqual(actions[3].data?.content_ids, ["video"]);
    assert.deepEqual(events.map(e => [e.event_name, e.event_id, e.event_source_url]), actions.map(a => [a.name, a.id, siteUrl + a.path]));
    assert.doesNotMatch(JSON.stringify(actions), new RegExp(project));
    events.length = 0;
  }
});

test("a signed paid webhook delivers once without a browser for each product, including delayed payment, retries and failures", async t => {
  const env = setup(t);
  const stripe = stripeClient();
  t.mock.method(stripe.paymentIntents, "retrieve", async () => ({ latest_charge: null }));
  t.mock.method(headers, "cookies", async () => ({ get: () => ({ value: "a".repeat(43) }) }));
  let row: Receipt | undefined;
  let state = "";
  const sent: {event_id: string; event_name: string; custom_data: unknown; user_data: {em: string[]; client_ip_address: string}}[] = [];
  const purchaseIds = new Set<string>();
  let rejectMeta = false;
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init);
    const url = new URL(req.url);
    if (url.hostname === "graph.facebook.com") {
      const payload = await req.json();
      assert.doesNotMatch(JSON.stringify(payload), /example.invalid|private|stripe|checkout\.invalid|203\.0\.113|@/i);
      sent.push(payload.data[0]);
      return Response.json({ events_received: rejectMeta ? 0 : 1 }, { status: rejectMeta ? 400 : 200 });
    }
    assert.equal(url.hostname, "db.invalid");
    if (url.pathname.endsWith("/rpc/record_stripe_event")) {
      const data = await req.json();
      if (data.p_outcome === "paid" && !row!.orders.paid_at) {
        row!.orders = { paid_at: new Date().toISOString(), status: "paid", currency: data.p_currency,
          total_cents: data.p_total_cents, is_admin_test: false };
      }
      return Response.json("ok");
    }
    if (req.method === "GET") {
      if (url.pathname.endsWith("/orders")) return Response.json([{ id: row?.order_id, project_id: randomUUID(), status: row?.orders.status,
        locale: "de", tier: "basic", is_admin_test: false, paid_at: row?.orders.paid_at }]);
      if (url.pathname.endsWith("/story_projects")) return Response.json([{ session_hash: hash("a".repeat(43)) }]);
      if (url.pathname.endsWith("/generation_jobs")) return Response.json([]);
      if (url.searchParams.has("dedupe_key")) return Response.json([{ properties: { offer: "comic", edition: 2, petCount: 1 } }]);
      return Response.json(state === "meta_checkout" && row?.orders.paid_at ? [row] : []);
    }
    if (req.method === "DELETE") return new Response(null, { status: 204 });
    const data = await req.json();
    if (req.method === "POST") {
      if (row) return Response.json([]);
      row = { ...data, id: 1, orders: { paid_at: null, status: "awaiting_payment" } };
      state = "meta_checkout";
      return Response.json([{ id: 1 }]);
    }
    if (data.event_name === "meta_sending") {
      if (state !== "meta_checkout") return Response.json([]);
      state = "meta_sending";
      return Response.json([{ id: 1 }]);
    }
    if (data.event_name === "meta_purchase_sent") state = data.event_name;
    return new Response(null, { status: 204 });
  });
  for (const offer of offers) {
    row = undefined;
    sent.length = 0;
    const id = randomUUID();
    const cents = marketPricing.de[offer];
    const details = { offer, email, cents, currency: "usd", fresh: true };
    const capture = () => saveMarketingCheckout(customer(), visitor, id, "de", true, details);
    const responses = (await Promise.all([capture(), capture()])).flat();
    assert.equal(responses.length, 1);
    assert.equal(responses[0].id, sent[0].event_id);
    assert.equal(sent[0].event_name, "InitiateCheckout");
    assert.equal(responses[0].data?.value, cents / 100);
    assert.deepEqual(responses[0].data, sent[0].custom_data);
    assert.deepEqual(await saveMarketingCheckout(customer(), visitor, id, "de", true, { ...details, fresh: false }), []);
    await deliverMarketingPurchases();
    assert.equal(sent.length, 1);
    const pay = (type: string, status: string, bad = false) => {
      const payload = JSON.stringify({ id: "evt_fixture", type, livemode: true, data: { object: {
        id: "cs_fixture", metadata: { order_id: id }, client_reference_id: id, currency: "usd", mode: "payment",
        payment_status: status, amount_subtotal: cents, amount_total: cents + 101, total_details: { amount_tax: 101 }, payment_intent: "pi_fixture",
      } } });
      const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: env.STRIPE_WEBHOOK_SECRET });
      return webhook(new Request(siteUrl + "/api/webhooks/stripe", { method: "POST",
        headers: { "stripe-signature": bad ? "invalid" : signature, "x-vercel-forwarded-for": "203.0.113.7" }, body: payload }));
    };
    assert.equal((await pay("checkout.session.completed", "paid", true)).status, 400);
    for (const type of ["checkout.session.completed", "checkout.session.async_payment_failed", "checkout.session.expired"]) {
      assert.equal((await pay(type, "unpaid")).status, 200);
    }
    // A visit to the order route cannot be the conversion trigger.
    const refresh = () => order(new Request(siteUrl + "/api/orders/" + id), { params: Promise.resolve({ id }) });
    if (offer === "comic") assert.equal((await refresh()).status, 200);
    assert.equal(sent.length, 1);
    const event = offer === "premium" ? "checkout.session.async_payment_succeeded" : "checkout.session.completed";
    rejectMeta = offer === "comic";
    const results = await Promise.all([pay(event, "paid"), pay(event, "paid")]);
    assert.ok(results.every(res => res.status === 200));
    if (rejectMeta) {
      assert.equal(state, "meta_sending");
      rejectMeta = false;
      state = "meta_checkout"; // crashed/failed lease after cron's reclaim window
      await deliverMarketingPurchases();
      assert.equal(sent[1].event_id, sent[2].event_id);
    }
    await deliverMarketingPurchases();
    if (offer === "comic") {
      for (let i = 0; i < 2; i++) assert.equal((await (await refresh()).json()).status, "paid");
    }
    assert.equal(state, "meta_purchase_sent");
    assert.equal(sent.filter(e => e.event_name === "Purchase").length, offer === "comic" ? 2 : 1);
    assert.equal(sent[1].user_data.client_ip_address, "192.0.2.7");
    assert.deepEqual(sent[1].user_data.em, [hash("example@example.invalid")]);
    assert.deepEqual(sent[1].custom_data, { currency: "USD", value: (cents + 101) / 100, content_type: "product",
      content_name: "MyPawStory " + offer, content_ids: [offer] });
    purchaseIds.add(sent[1].event_id);
  }
  assert.equal(purchaseIds.size, 4);
});
