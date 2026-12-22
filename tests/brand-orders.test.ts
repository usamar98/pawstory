import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import headers from "next/headers";
import type Stripe from "stripe";
import { previousOrigin, siteUrl } from "../lib/brand";
import { languageTags, locales, marketPricing, themes, tiers, type Locale } from "../lib/core";
import { phrase } from "../lib/messages";
import { salesAvailability } from "../lib/server/config";
import { sendOrderEmail, senderAddress } from "../lib/server/email";
import { randomToken, tokenHash } from "../lib/server/security";
import { stripeClient } from "../lib/server/stripe";
import { checkoutProfileName } from "../lib/stripe-profile";
import { POST as checkout } from "../app/api/checkout/route";
import { POST as recover } from "../app/api/recover/route";
import { GET as download } from "../app/api/orders/[id]/asset/route";
import { GET as share } from "../app/api/share/[slug]/route";

test("new email, checkout and downloads use the brand while legacy orders and shares keep their access", async t => {
  const config = {
    NEXT_PUBLIC_APP_URL: siteUrl, NEXT_PUBLIC_SUPABASE_URL: "https://db.invalid",
    SUPABASE_SERVICE_ROLE_KEY: "fixture", SESSION_SECRET: "s".repeat(44),
    OPENAI_API_KEY: "fixture", FAL_KEY: "fixture", FAL_PREVIEW_MODEL: "fixture", FAL_IMAGE_MODEL: "fixture",
    CRON_SECRET: "fixture", ENABLE_CHECKOUT: "true", ENABLE_PREVIEWS: "true", ENABLE_VIDEOS: "true", STRIPE_SECRET_KEY: "sk_test_fixture",
    STRIPE_WEBHOOK_SECRET: "fixture", NEXT_PUBLIC_ENABLE_ULTIMATE: "false", STRIPE_AUTOMATIC_TAX: "false",
    EMAIL_FROM: "Old name <verified@example.invalid>", SUPPORT_EMAIL: "help@example.invalid",
    RESEND_API_KEY: "fixture", MERCHANT_NAME: "", MERCHANT_ADDRESS: "",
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
  let previewLocale: Locale = "en";
  let checkoutTier = "basic";
  let resume = false;
  let scheduled = false;
  const initialized: { p_tier: string; p_currency: string; p_subtotal_cents: number }[] = [];
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init);
    const url = new URL(req.url);
    if (url.origin === "https://api.resend.com") {
      const body = await req.json();
      assert.equal(body.from, "MyPawStory <verified@example.invalid>");
      assert.equal(body.reply_to, config.SUPPORT_EMAIL);
      assert.match(body.subject, /^MyPawStory · /);
      assert.ok(body.html.includes(`lang="${languageTags[order.locale]}"`));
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
        id: projectId, session_hash: tokenHash(owner), locale: previewLocale,
        input: { locale: previewLocale, theme: "superhero", style: "classic", pets: [{ name: "Jolly", species: "dog", traits: [], photoCount: 1 }] },
      }]);
      case "/rest/v1/previews": return Response.json([{ status: "completed", title: "Jolly" }]);
      case "/rest/v1/analytics_events": {
        if (req.method === "POST") {
          const draft = await req.json();
          assert.equal(draft.event_name, scheduled ? "video_scheduled" : "video_later");
          if (scheduled) assert.ok(draft.properties.sealed);
          assert.doesNotMatch(JSON.stringify(draft), /Milo dances/);
          assert.equal(draft.order_id, id);
          return new Response(null, { status: 201 });
        }
        return Response.json([]);
      }
      case "/rest/v1/app_settings": return Response.json({ generation_paused: false, disabled_tiers: [] });
      case "/rest/v1/story_templates": return Response.json(themes.slice(0, checkoutTier === "ultimate" ? 3 : 1).map(id => ({ id })));
      case "/rest/v1/rpc/initialize_checkout":
        initialized.push(await req.json());
        return Response.json(resume ? { result: "existing", order_id: id, stripe_session_id: "cs_existing" }
          : { result: "created", order_id: id });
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

  const sessions: Stripe.Checkout.SessionCreateParams[] = [];
  const profiles = t.mock.method(stripe.paymentMethodConfigurations, "list", () => [
    { id: "pmc_default", is_default: true, active: true, card: { available: true } },
    { id: "pmc_comics", name: checkoutProfileName, is_default: false, active: true, card: { available: true } },
  ]);
  const lookup = t.mock.method(stripe.prices, "retrieve", async () => assert.fail("Unexpected Stripe catalog request"));
  t.mock.method(stripe.checkout.sessions, "create", async (data: Stripe.Checkout.SessionCreateParams) => {
    sessions.push(data);
    return { id: "cs_test_mock", url: "https://checkout.invalid/session" };
  });
  const purchase = (origin: string, extra = {}) => checkout(post(origin, "/api/checkout", {
    projectId, email, tier: checkoutTier, consent: true, ...extra,
  }));

  // Seller disclosures are optional for Checkout. Customer support remains required.
  delete process.env.MERCHANT_NAME;
  delete process.env.MERCHANT_ADDRESS;
  delete process.env.SUPPORT_EMAIL;
  assert.deepEqual(salesAvailability("en"), { basic: false, premium: false, ultimate: false });
  assert.equal((await purchase(siteUrl)).status, 503);
  process.env.SUPPORT_EMAIL = config.SUPPORT_EMAIL;
  assert.deepEqual(salesAvailability("en"), { basic: true, premium: true, ultimate: false });
  assert.equal((await purchase(siteUrl, { tier: "ultimate" })).status, 503);
  for (const field of ["amount", "currency", "locale", "price", "price_data", "unit_amount",
    "payment_method_configuration", "payment_method_types", "allowed_payment_method_types", "excluded_payment_method_types"]) {
    assert.equal((await purchase(siteUrl, { [field]: 1 })).status, 422);
  }
  const selected = { id: projectId, pet: 0, motion: "custom", customMotion: "Milo dances", duration: "30", ratio: "auto", music: "gentle", permission: true };
  for (const forbidden of [{ id: randomUUID() }, { pet: 1 }, { permission: false }, { duration: "120" }, { music: "invalid" }]) {
    assert.equal((await purchase(siteUrl, { video: { ...selected, ...forbidden } })).status, 422);
  }
  assert.equal(initialized.length, 0);
  assert.equal(sessions.length, 0);

  process.env.NEXT_PUBLIC_ENABLE_ULTIMATE = "true";
  for (const locale of locales) for (const tier of tiers) {
    previewLocale = locale;
    checkoutTier = tier;
    const market = marketPricing[locale];
    const origin = locale === "en" && tier === "basic" ? previousOrigin : siteUrl;
    scheduled = tier !== "ultimate";
    const result = await purchase(origin, scheduled ? { video: { ...selected, duration: tier === "basic" ? "30" : "120" } } : {});
    assert.equal(result.status, 200, locale + "/" + tier);
    const saved = initialized.shift()!;
    const session = sessions.shift()!;
    assert.equal(saved.p_tier, tier);
    assert.equal(saved.p_subtotal_cents, market[tier]);
    assert.equal(saved.p_currency, market.currency);
    assert.equal(session.mode, "payment");
    assert.doesNotMatch(JSON.stringify(session), /Milo dances|customMotion|gentle|sealed/);
    assert.equal(session.payment_method_configuration, "pmc_comics");
    assert.equal("payment_method_types" in session, false);
    assert.equal("automatic_payment_methods" in session, false);
    assert.equal(session.locale, { en: "en", de: "de", fr: "fr", "pt-br": "pt-BR", es: "es-419" }[locale]);
    assert.deepEqual(session.line_items, [{
      quantity: 1, price_data: {
        currency: saved.p_currency, unit_amount: saved.p_subtotal_cents,
        product_data: { name: `MyPawStory · ${phrase(locale, tier)} · ${phrase(locale, "bundleTitle")}` },
      },
    }]);
    assert.equal(session.success_url, origin + "/" + locale + "/orders/" + id);
    assert.equal(session.cancel_url, origin + "/" + locale + "/create?preview=" + projectId + "&tier=" + tier);
    assert.equal(session.metadata?.order_id, id);
    assert.equal(session.adaptive_pricing?.enabled, false);
  }
  resume = true;
  t.mock.method(stripe.checkout.sessions, "retrieve", async (sessionId: string) => {
    assert.equal(sessionId, "cs_existing");
    return { status: "open", url: "https://checkout.invalid/saved" };
  });
  assert.deepEqual(await (await purchase(siteUrl)).json(), { url: "https://checkout.invalid/saved" });
  assert.equal(sessions.length, 0);
  assert.equal(lookup.mock.callCount(), 0);
  assert.equal(profiles.mock.callCount(), 1);
});
