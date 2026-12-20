import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import headers from "next/headers";
import { previousOrigin, siteUrl } from "../lib/brand";
import { locales, type Locale } from "../lib/core";
import { sendOrderEmail, senderAddress } from "../lib/server/email";
import { randomToken, tokenHash } from "../lib/server/security";
import { stripeClient } from "../lib/server/stripe";
import { POST as checkout } from "../app/api/checkout/route";
import { POST as recover } from "../app/api/recover/route";
import { GET as download } from "../app/api/orders/[id]/asset/route";
import { GET as share } from "../app/api/share/[slug]/route";

test("new email, checkout and downloads use the brand while legacy orders and shares keep their access", async t => {
  const config = {
    NEXT_PUBLIC_APP_URL: siteUrl, NEXT_PUBLIC_SUPABASE_URL: "https://db.invalid",
    SUPABASE_SERVICE_ROLE_KEY: "fixture", SESSION_SECRET: "s".repeat(44),
    OPENAI_API_KEY: "fixture", FAL_KEY: "fixture", FAL_PREVIEW_MODEL: "fixture", FAL_IMAGE_MODEL: "fixture",
    CRON_SECRET: "fixture", ENABLE_CHECKOUT: "true", ENABLE_PREVIEWS: "true", STRIPE_SECRET_KEY: "sk_test_fixture",
    STRIPE_WEBHOOK_SECRET: "fixture", STRIPE_PRICE_BASIC_USD: "price_fixture",
    EMAIL_FROM: "Old name <verified@example.invalid>", SUPPORT_EMAIL: "help@example.invalid",
    RESEND_API_KEY: "fixture", MERCHANT_NAME: "fixture", MERCHANT_ADDRESS: "fixture",
  };
  for (const [key, value] of Object.entries(config)) {
    const old = process.env[key];
    process.env[key] = value;
    t.after(() => { if (old === undefined) delete process.env[key]; else process.env[key] = old; });
  }
  assert.equal(senderAddress("verified@example.invalid"), "MyPawStory <verified@example.invalid>");
  assert.throws(() => senderAddress("bad\naddress@example.invalid"));
  const id = randomUUID(), projectId = randomUUID(), item = randomUUID();
  const slug = randomToken(), legacyToken = randomToken(), owner = randomToken();
  const jar = new Map<string, string>();
  t.mock.method(headers, "cookies", async () => ({
    get: (key: string) => ({ value: jar.get(key) }),
    set: (key: string, value: string) => jar.set(key, value),
  }));
  let messages = 0;
  const sent = new Set<string>();
  const email = "recipient@example.invalid";
  const order = { id, email, locale: "en" as Locale, consent_at: new Date().toISOString(), total_cents: null, subtotal_cents: 1999, currency: "usd" };
  const art = { id: item, status: "completed", cover_path: projectId + "/cover.jpg", pdf_path: projectId + "/order.pdf" };
  let revoked = false;
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init);
    const url = new URL(req.url);
    if (url.origin === "https://api.resend.com") {
      const body = await req.json();
      assert.equal(body.from, "MyPawStory <verified@example.invalid>");
      assert.equal(body.reply_to, config.SUPPORT_EMAIL);
      assert.match(body.subject, /^MyPawStory · /);
      for (const content of [body.html, body.text]) {
        assert.ok(content.includes(siteUrl + "/" + order.locale + "/recover#"));
        assert.ok(content.includes(siteUrl + "/" + order.locale + "/legal/refunds"));
        assert.ok(content.includes("MyPawStory"));
        assert.doesNotMatch(content, /MyMyPawStory|\bPawStory\b/);
      }
      const token = body.text.match(/recover#([\w-]+)/)[1];
      assert.ok(sent.has(tokenHash(token)));
      messages++;
      return Response.json({});
    }
    assert.equal(url.origin, "https://db.invalid");
    const filter = url.searchParams;
    switch (url.pathname) {
      case "/rest/v1/rpc/take_rate_limit": return Response.json(true);
      case "/rest/v1/order_access_tokens":
        if (req.method === "POST") {
          sent.add((await req.json()).token_hash);
          return new Response(null, { status: 201 });
        }
        return Response.json(filter.get("token_hash") === "eq." + tokenHash(legacyToken) ? [{ order_id: id }] : []);
      case "/rest/v1/orders":
        if (req.method === "PATCH") return Response.json({ id });
        if (filter.get("select") === "stripe_session_id") return Response.json({ stripe_session_id: "cs_test_mock" });
        return Response.json([{ ...order, status: "completed", project_id: projectId }]);
      case "/rest/v1/order_items": return Response.json([art]);
      case "/rest/v1/story_projects": return Response.json([{
        id: projectId, session_hash: tokenHash(owner), locale: "en",
        input: { locale: "en", theme: "superhero", style: "classic", pets: [{ name: "Jolly", species: "dog", traits: [], photoCount: 1 }] },
      }]);
      case "/rest/v1/previews": return Response.json([{ status: "completed", title: "Jolly" }]);
      case "/rest/v1/app_settings": return Response.json({ generation_paused: false, disabled_tiers: [] });
      case "/rest/v1/story_templates": return Response.json([{ id: "superhero" }]);
      case "/rest/v1/rpc/initialize_checkout": return Response.json({ result: "created", order_id: id });
      case "/rest/v1/share_links":
        assert.equal(filter.get("revoked_at"), "is.null");
        return Response.json(revoked ? [] : [{ order_id: id, order_item_id: item }]);
      default:
        assert.ok(url.pathname.startsWith("/storage/v1/object/sign/pawstory-private/" + projectId + "/"));
        return Response.json({ signedURL: "/object/sign/example/file?token=fixture" });
    }
  });
  for (const locale of locales) {
    order.locale = locale;
    for (const kind of ["confirmation", "completion", "recovery"] as const) await sendOrderEmail(kind, order, locale);
  }
  assert.equal(messages, 15);
  order.locale = "en";
  const post = (origin: string, path: string, body: unknown) => new Request(origin + path, {
    method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body),
  });
  const asset = () => download(new Request(previousOrigin + "/api/orders/" + id + "/asset?item=" + item + "&kind=pdf"),
    { params: Promise.resolve({ id }) });
  assert.equal((await asset()).status, 404);
  const response = await recover(post(previousOrigin, "/api/recover", { locale: "de", token: legacyToken }));
  assert.deepEqual(await response.json(), { url: "/de/orders/" + id });
  assert.equal(jar.get("pawstory_order_" + id), legacyToken);
  const pdf = await asset();
  assert.equal(pdf.status, 303);
  assert.equal(new URL(pdf.headers.get("location")!).searchParams.get("download"), "MyPawStory-pdf.pdf");
  const getShare = () => share(new Request(siteUrl + "/api/share/" + slug + "?social=1"), { params: Promise.resolve({ slug }) });
  assert.equal((await getShare()).status, 303);
  revoked = true;
  assert.equal((await getShare()).status, 404);

  jar.set("pawstory_session", owner);
  const stripe = stripeClient();
  t.mock.method(stripe.prices, "retrieve", async () => ({
    active: true, type: "one_time", unit_amount: 1999, currency: "usd", billing_scheme: "per_unit",
  }));
  const returns: string[] = [];
  t.mock.method(stripe.checkout.sessions, "create", async (data: {success_url: string; cancel_url: string}) => {
    returns.push(data.success_url, data.cancel_url);
    return { id: "cs_test_mock", url: "https://checkout.invalid/session" };
  });
  for (const origin of new Set([siteUrl, previousOrigin])) {
    const result = await checkout(post(origin, "/api/checkout", { projectId, email, tier: "basic", consent: true }));
    assert.equal(result.status, 200);
    assert.deepEqual(returns.splice(0), [origin + "/en/orders/" + id, origin + "/en/create?preview=" + projectId]);
  }
});
