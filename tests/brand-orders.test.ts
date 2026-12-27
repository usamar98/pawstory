import { newProfile, sharedMovie } from "../lib/movie";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import headers from "next/headers";
import type Stripe from "stripe";
import { previousOrigin, siteUrl } from "../lib/brand";
import { baseLocale, languageTags, locales, marketPricing, themes, bookOffers, fulfillmentTier, type Locale } from "../lib/core";
import { readProject, storeProject } from "../lib/server/regional-locale";
import sharp from "sharp";
import { offerName, phrase } from "../lib/messages";
import { offerAvailability, salesAvailability } from "../lib/server/config";
import { sendOrderEmail, senderAddress } from "../lib/server/email";
import { randomToken, tokenHash } from "../lib/server/security";
import { stripeClient } from "../lib/server/stripe";
import { checkoutProfileName } from "../lib/stripe-profile";
import { POST as checkout } from "../app/api/checkout/route";
import { POST as recover } from "../app/api/recover/route";
import { GET as download } from "../app/api/orders/[id]/asset/route";
import { GET as share } from "../app/api/share/[slug]/route";

test("regional story inputs retain the requested Spanish edition on the existing database schema", () => {
  const mexico = { locale: "es", name: "Milo" } as const;
  const spain = { ...mexico, locale: "es-es" } as const;
  assert.deepEqual(storeProject(mexico), mexico);
  assert.equal(readProject(mexico).locale, "es");
  assert.deepEqual(storeProject(spain), { ...mexico, regionalLocale: "es-es" });
  assert.equal(readProject(storeProject(spain)).locale, "es-es");
  assert.equal(readProject({ locale: "de", regionalLocale: "es-es" }).locale, "de");
});

test("new email, checkout and downloads use the brand while legacy orders and shares keep their access", async t => {
  const config = {
    NEXT_PUBLIC_APP_URL: siteUrl, NEXT_PUBLIC_SUPABASE_URL: "https://db.invalid",
    SUPABASE_SERVICE_ROLE_KEY: "fixture", SESSION_SECRET: "s".repeat(44),
    OPENAI_API_KEY: "fixture", FAL_KEY: "fixture", FAL_PREVIEW_MODEL: "fixture", FAL_IMAGE_MODEL: "fixture",
    CRON_SECRET: "fixture", ENABLE_CHECKOUT: "true", ENABLE_PREVIEWS: "true", ENABLE_VIDEOS: "true", STRIPE_SECRET_KEY: "sk_test_fixture",
    STRIPE_WEBHOOK_SECRET: "fixture", NEXT_PUBLIC_ENABLE_ULTIMATE: "false", STRIPE_AUTOMATIC_TAX: "false",
    EMAIL_FROM: "Old name <verified@example.invalid>", SUPPORT_EMAIL: "help@example.invalid",
    RESEND_API_KEY: "fixture", MERCHANT_NAME: "", MERCHANT_ADDRESS: "",
    META_ACCESS_TOKEN: "fixture", META_EVENTS_MODE: "test", NEXT_PUBLIC_META_PIXEL_ID: "123456789",
    META_TEST_EVENT_CODE: "TEST123", VERCEL_ENV: "development",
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
  let spanishOrder = false;
  let movieMail: "confirmation" | "completion" | undefined;
  const sent = new Set<string>();
  const email = "recipient@example.invalid";
  const order = { id, email, locale: "en" as Locale, consent_at: new Date().toISOString(), total_cents: null, subtotal_cents: 1999, currency: "usd" };
  const art = { id: item, status: "completed", cover_path: projectId + "/cover.jpg", pdf_path: projectId + "/order.pdf" };
  let revoked = false;
  let previewLocale: Locale = "en";
  let checkoutTier = "basic";
  let resume = false;
  let sku = "bundle";
  let activeOrder = id as string;
  const standalone: Record<string, unknown>[] = [];
  const markers: string[] = [];
  const soldBooks: {order_id:string; pages:number; quality:string; theme:string}[] = [];
  const comicProjects: {theme:string; pets:{name:string}[]; movieComic:{title:string}}[] = [];
  let failBook = false;
  const conversions: string[] = [];
  const marketing = { cookie: "pawstory_consent=marketing; pawstory_meta_consent=v2", "user-agent": "browser" };
  let scheduled = false;
  const initialized: { p_items: { pages: number; offer: string }[]; p_tier: string; p_currency: string; p_subtotal_cents: number }[] = [];
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init);
    const url = new URL(req.url);
    if (url.hostname === "graph.facebook.com") {
      const packet = await req.json();
      assert.equal(packet.test_event_code, "TEST123");
      assert.doesNotMatch(JSON.stringify(packet), /Luna|cat.jpg|Milo|private|@|checkout.invalid|cs_test_mock|payment_intent/);
      const e = packet.data[0];
      conversions.push(e.event_name === "InitiateCheckout" ? e.custom_data.content_ids[0] : e.event_name);
      return Response.json({ events_received: 1 });
    }
    if (url.origin === "https://api.resend.com") {
      const body = await req.json();
      assert.equal(body.from, "MyPawStory <verified@example.invalid>");
      assert.equal(body.reply_to, config.SUPPORT_EMAIL);
      assert.match(body.subject, /^MyPawStory · /);
      assert.ok(body.html.includes(`lang="${languageTags[order.locale]}"`));
      if (movieMail) {
        assert.ok(body.text.includes(phrase(order.locale, movieMail === "confirmation" ? "movieComicConfirm" : "comicReady")));
        if (movieMail === "confirmation") {
          assert.ok(body.text.includes(phrase(order.locale,"payConsent")));
          assert.match(body.text,/78/);
        }
      }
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
    if (url.pathname.startsWith("/storage/v1/object/pawstory-private/")) return Response.json({ Key: "ok" });
    switch (url.pathname) {
      case "/rest/v1/rpc/take_rate_limit": return Response.json(true);
      case "/rest/v1/order_access_tokens":
        if (req.method === "POST") {
          sent.add((await req.json()).token_hash);
          return new Response(null, { status: 201 });
        }
        return Response.json(filter.get("token_hash") === "eq." + tokenHash(legacyToken) ? [{ order_id: id }] : []);
      case "/rest/v1/orders":
        if (req.method === "POST") {
          const sale = await req.json();
          standalone.push(sale);
          activeOrder = sale.id;
          return new Response(null, { status: 201 });
        }
        if (req.method === "PATCH") return Response.json({ id });
        if (filter.get("select") === "stripe_session_id") return Response.json({ stripe_session_id: "cs_test_mock" });
        return Response.json([{ ...order, status: "completed", project_id: projectId }]);
      case "/rest/v1/order_items":
        if (req.method === "POST") {
          assert.equal(filter.get("on_conflict"),"order_id,theme");
          if (failBook) return Response.json({message:"Storage unavailable"},{status:400});
          soldBooks.push(await req.json());
          return new Response(null,{status:201});
        }
        return Response.json([art]);
      case "/rest/v1/pets":
      case "/rest/v1/pet_images": return new Response(null, { status: 201 });
      case "/rest/v1/story_projects":
        if (req.method === "POST") {
          const {input} = await req.json();
          if (input.movieComic) comicProjects.push(input);
          return new Response(null, { status: 201 });
        }
        return Response.json([{
        id: projectId, session_hash: tokenHash(owner), locale: baseLocale(previewLocale),
        input: storeProject({ locale: previewLocale, theme: "superhero", style: "classic", pets: [{ name: "Jolly", species: "dog", traits: [], photoCount: 1 }] }),
      }]);
      case "/rest/v1/previews": return Response.json([{ status: "completed", title: "Jolly" }]);
      case "/rest/v1/analytics_events": {
        if (req.method === "POST") {
          const draft = await req.json();
          assert.notEqual(draft.locale, "es-es", "the database stores the Spanish language, with the edition in the order terms");
          if (draft.event_name === "meta_checkout") return Response.json([{ id: 1 }]);
          if (draft.event_name === "order_offer") {
            markers.push(draft.properties.offer);
            assert.equal(draft.order_id, activeOrder);
            return new Response(null, { status: 201 });
          }
          assert.equal(draft.event_name, scheduled ? "video_scheduled" : "video_later");
          if (scheduled) assert.ok(draft.properties.sealed);
          assert.doesNotMatch(JSON.stringify(draft), /Milo dances|favorite pillow|voice|subtitles/);
          assert.equal(draft.order_id, activeOrder);
          return new Response(null, { status: 201 });
        }
        if (movieMail && filter.get("dedupe_key")?.includes("order_offer")) {
          return Response.json([{properties:{offer:"video",edition:2,petCount:1,movieTier:"short",
            extras:{photos:false,comic:true,films:[]},regionalLocale:order.locale === "es-es" ? "es-es" : undefined}}]);
        }
        if (spanishOrder && filter.get("dedupe_key")?.includes("order_offer")) {
          return Response.json([{ properties: { offer: "video", edition: 2, petCount: 1, regionalLocale: "es-es" } }]);
        }
        return Response.json(resume && filter.get("dedupe_key")?.includes("order_offer") ? [{properties:{offer: "comic"}}] : []);
      }
      case "/rest/v1/app_settings": return Response.json({ generation_paused: false, disabled_tiers: [] });
      case "/rest/v1/story_templates":
        if (filter.get("id")?.startsWith("eq.")) return Response.json(themes.filter(id=>filter.get("id")==="eq."+id).map(id=>({id})));
        return Response.json(themes.slice(0, checkoutTier === "ultimate" ? 3 : 1).map(id => ({ id })));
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
  assert.equal(messages, locales.length * 3);
  spanishOrder = true;
  order.locale = "es-es";
  await sendOrderEmail("video", { ...order, locale: "es" }, "es");
  assert.equal(messages, locales.length * 3 + 1);
  spanishOrder = false;
  for (const locale of locales) {
    order.locale = locale;
    for (const kind of ["confirmation","completion"] as const) {
      movieMail = kind;
      await sendOrderEmail(kind, { ...order, subtotal_cents:7800 }, baseLocale(locale));
    }
  }
  assert.equal(messages,locales.length*5+1);
  movieMail=undefined;
  order.locale = "en";
  const post = (origin: string, path: string, body: unknown) => new Request(origin + path, {
    method: "POST", headers: { origin, ...marketing, "content-type": "application/json" }, body: JSON.stringify(body),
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
    const total = data.line_items?.reduce((sum, item) => sum + (item.quantity ?? 1) * (item.price_data?.unit_amount ?? 0), 0);
    return { id: "cs_test_mock", url: "https://checkout.invalid/session", livemode: false, status: "open",
      metadata: data.metadata, client_reference_id: data.client_reference_id, currency: "usd", mode: "payment",
      amount_subtotal: total, amount_total: total };
  });
  const purchase = (origin: string, extra = {}) => checkout(post(origin, "/api/checkout", {
    projectId, email, offer: sku, tier: checkoutTier, consent: true, ...extra,
  }));

  // Seller disclosures are optional for Checkout. Customer support remains required.
  delete process.env.MERCHANT_NAME;
  delete process.env.MERCHANT_ADDRESS;
  delete process.env.SUPPORT_EMAIL;
  assert.deepEqual(salesAvailability("en"), { basic: false, premium: false, ultimate: false });
  assert.equal((await purchase(siteUrl)).status, 503);
  process.env.SUPPORT_EMAIL = config.SUPPORT_EMAIL;
  assert.deepEqual(salesAvailability("en"), { basic: true, premium: true, ultimate: false });
  process.env.ENABLE_VIDEOS = "false";
  assert.deepEqual(offerAvailability("fr"), { comic: true, video: false, bundle: false, premium: false });
  assert.equal((await purchase(siteUrl)).status, 503);
  process.env.ENABLE_VIDEOS = "true";
  process.env.ENABLE_PREVIEWS = "false";
  assert.deepEqual(offerAvailability("fr"), { comic: false, video: true, bundle: false, premium: false });
  process.env.ENABLE_PREVIEWS = "true";
  assert.equal((await purchase(siteUrl, { tier: "ultimate" })).status, 422);
  for (const field of ["amount", "currency", "locale", "price", "price_data", "unit_amount",
    "payment_method_configuration", "payment_method_types", "allowed_payment_method_types", "excluded_payment_method_types"]) {
    assert.equal((await purchase(siteUrl, { [field]: 1 })).status, 422);
  }
  const selected = { id: projectId, pet: 0, motion: "custom", customMotion: "Milo dances", duration: "60", ratio: "auto", music: "gentle", permission: true };
  for (const forbidden of [{ id: randomUUID() }, { pet: 1 }, { permission: false }, { duration: "120" }, { duration: "30" }, { music: "invalid" }]) {
    assert.equal((await purchase(siteUrl, { video: { ...selected, ...forbidden } })).status, 422);
  }
  for (const extra of [{ offer: "comic", video: selected }, { offer: "video" }, { offer: "premium" }, { offer: undefined }]) {
    assert.equal((await purchase(siteUrl, extra)).status, 422);
  }
  assert.equal(initialized.length, 0);
  assert.equal(sessions.length, 0);

  process.env.NEXT_PUBLIC_ENABLE_ULTIMATE = "true";
  for (const locale of locales) for (const product of bookOffers) {
    const tier = fulfillmentTier(product);
    sku = product;
    previewLocale = locale;
    checkoutTier = tier;
    const market = marketPricing[locale];
    const origin = locale === "en" && tier === "basic" ? previousOrigin : siteUrl;
    scheduled = product !== "comic";
    const result = await purchase(origin, scheduled ? { video: { ...selected, duration: tier === "basic" ? "60" : "120" } } : {});
    assert.equal(result.status, 200, locale + "/" + tier);
    assert.deepEqual(conversions.splice(0), [product]);
    const saved = initialized.shift()!;
    const session = sessions.shift()!;
    assert.equal(saved.p_tier, tier);
    assert.equal(saved.p_items[0].pages, product === "premium" ? 24 : 18);
    assert.equal(saved.p_items[0].offer, product);
    assert.equal(markers.pop(), product);
    assert.equal(saved.p_subtotal_cents, market[product]);
    assert.equal(saved.p_subtotal_cents, { comic: 1999, bundle: 2999, premium: 3999 }[product]);
    assert.equal(saved.p_currency, "usd");
    assert.equal(saved.p_currency, market.currency);
    assert.equal(session.mode, "payment");
    assert.doesNotMatch(JSON.stringify(session), /Milo dances|customMotion|gentle|sealed/);
    assert.equal(session.payment_method_configuration, "pmc_comics");
    assert.equal("payment_method_types" in session, false);
    assert.equal("automatic_payment_methods" in session, false);
    assert.equal(session.locale, { en: "en", de: "de", fr: "fr", "pt-br": "pt-BR", es: "es-419", "es-es": "es" }[locale]);
    assert.deepEqual(session.line_items, [{
      quantity: 1, price_data: {
        currency: saved.p_currency, unit_amount: saved.p_subtotal_cents,
        product_data: { name: `MyPawStory · ${offerName(locale, product)}` },
      },
    }]);
    assert.equal(session.success_url, origin + "/" + locale + "/orders/" + id);
    assert.equal(session.cancel_url, origin + "/" + locale + "/create?preview=" + projectId + "&offer=" + product);
    assert.equal(session.metadata?.order_id, id);
    assert.equal(session.adaptive_pricing?.enabled, false);
  }
  const bytes = await sharp({ create: { width: 320, height: 320, channels: 3, background: "orange" } }).jpeg().toBuffer();
  const solo = (locale: Locale, extra = {}, photos = 1) => {
    const form = new FormData();
    form.append("order", JSON.stringify({ offer: "video", locale, species: "cat", email, consent: true, video: selected, ...extra }));
    for (let n = 0; n < photos; n++) form.append("photo", new Blob([new Uint8Array(bytes)], { type: "image/jpeg" }), "cat.jpg");
    return checkout(new Request(siteUrl + "/api/checkout", { method: "POST", headers: { origin: siteUrl, ...marketing }, body: form }));
  };
  for (const change of [{ offer: "comic" }, { tier: "premium" }, { tier: "ultimate" }, { consent: false }, { price: 0 }, { admin: true },
    { video: { ...selected, pet: 1 } }, { video: { ...selected, duration: "120" } }]) {
    assert.equal((await solo("en", change)).status, 422);
  }
  assert.equal(standalone.length, 0);
  scheduled = true;
  for (const locale of locales) {
    selected.id = randomUUID();
    const result = await solo(locale, { tier: "short", video: { ...selected, duration: "30", motion: "tilt", customMotion: undefined,
      story: { ...sharedMovie(), profile: { ...newProfile(locale), name: "Luna", species: "cat", adventure: "found-me" } } } });
    assert.equal(result.status, 200);
    assert.deepEqual(conversions.splice(0), ["PhotoAdded", "video"]);
    const sale = standalone.shift()!;
    assert.equal(sale.locale, baseLocale(locale));
    assert.equal(sale.subtotal_cents, 4900);
    assert.equal(sale.currency, "usd");
    assert.equal(sale.project_id, selected.id);
    assert.equal(markers.pop(), "video");
    const entry = sessions.shift()!;
    assert.equal(entry.metadata?.offer, "video");
    if (locale === "es-es" || locale === "es") assert.equal(entry.locale, locale === "es-es" ? "es" : "es-419");
    assert.equal(entry.line_items?.[0].price_data?.unit_amount, 4900);
    assert.equal(entry.line_items?.[0].price_data?.currency, "usd");
    assert.equal(entry.cancel_url, siteUrl + "/" + locale + "/pet-video-maker#resume=" + selected.id);
    assert.doesNotMatch(JSON.stringify(entry), /Milo dances|customMotion|gentle|sealed/);
    assert.equal(initialized.length, 0);
  }
  // Exercise the full checkout adapter in each language with a private
  // movie profile. The story belongs in the sealed setup, never in Stripe.
  for (const locale of locales) {
    selected.id = randomUUID();
    const movie = { ...selected, customMotion: undefined, motion: "tilt", story: {
      ...sharedMovie(), profile: { ...newProfile(locale), name: "Luna", species: "cat", memory: "favorite pillow", idea: "Find a tiny compass" },
    } };
    assert.equal((await solo(locale, { video: movie, species: "dog" })).status, 422);
    assert.equal((await solo(locale, { video: { ...movie, story: sharedMovie() } })).status, 422);
    assert.equal((await solo(locale, { video: movie })).status, 422);
    const mini = { ...movie, duration: "30", id: randomUUID() };
    for (const tier of ["basic", "premium"]) assert.equal((await solo(locale, { tier, video: mini })).status, 422);
    assert.equal((await solo(locale, { tier: "short", video: movie })).status, 422);
    assert.equal((await solo(locale, { tier: "short", video: { ...mini, duration: "120" } })).status, 422);
    assert.equal((await solo(locale, { tier: "short", video: { ...mini, story: undefined } })).status, 422);
    assert.equal((await solo(locale, { tier: "short", video: mini })).status, 200);
    const short = standalone.shift()!;
    assert.equal(short.tier, "basic");
    assert.equal(short.subtotal_cents, 4900);
    assert.equal(markers.pop(), "video");
    const receipt = sessions.shift()!;
    assert.equal(receipt.metadata?.movie_tier, "short");
    assert.equal(receipt.line_items?.[0].price_data?.unit_amount, 4900);
    assert.equal(receipt.line_items?.[0].price_data?.currency, "usd");
    assert.doesNotMatch(JSON.stringify(receipt), /Mini|Luna|favorite pillow|tiny compass|profile|warm|sealed/);
    const companions = Array.from({ length: 4 }, (_, n) => ({ name: "Milo" + n, species: "dog", personality: "bouncy" }));
    const cast = { ...movie.story.profile, companions };
    const video = { ...movie, id: randomUUID(), duration: "120", story: { ...movie.story, profile: cast } };
    assert.equal((await solo(locale, { tier: "short", video: { ...video, duration: "30" } }, 5)).status, 422);
    assert.equal((await solo(locale, { tier: "basic", video }, 5)).status, 422);
    assert.equal((await solo(locale, { tier: "basic", video: { ...video, duration: "60" } }, 5)).status, 422);
    assert.equal((await solo(locale, { tier: "premium", video }, 4)).status, 422);
    const tooMany = { ...cast, companions: [...companions, companions[0]] };
    assert.equal((await solo(locale, { tier: "premium", video: { ...video, story: { ...video.story, profile: tooMany } } }, 6)).status, 422);
    assert.equal((await solo(locale, { tier: "premium", video }, 5)).status, 422);
    for (const extras of [{ photos: true, films: ["ball","ball"] }, { photos: false, films: ["invalid"] },
      { photos: true, films: ["ball","sun","snow","rocket"] }, { photos: true, films: [], price: 0 }])
      assert.equal((await solo(locale, { video: { ...mini, extras } })).status, 422);
    const extras = { photos: true, films: ["ball","snow","rocket"] };
    const order = { ...mini, id: randomUUID(), extras };
    assert.equal((await solo(locale, { video: order })).status, 200);
    assert.equal(standalone.shift()!.subtotal_cents, 13250);
    assert.equal(markers.pop(), "video");
    const paid = sessions.shift()!;
    assert.equal(paid.metadata?.offer, "video");
    assert.deepEqual(paid.line_items?.map(item => [item.price_data?.unit_amount, item.quantity]), [[4900, 1], [1000, 1], [2450, 3]]);
    assert.equal(paid.line_items?.[0].price_data?.currency, "usd");
    assert.doesNotMatch(JSON.stringify(paid), /Luna|Milo|bouncy|tiny compass|sealed/);
    assert.equal(soldBooks.length,0);
    assert.equal(comicProjects.length,0);
    for (const all of [false,true]) {
      const chosen = { comic:true, photos:all, films:all ? extras.films : [] };
      const response = await solo(locale, {video:{ ...mini, id:randomUUID(), extras:chosen }});
      assert.equal(response.status,200,await response.text());
      const sale = standalone.shift()!;
      assert.equal(sale.subtotal_cents,all ? 16150 : 7800);
      const item = soldBooks.shift()!;
      const project = comicProjects.shift()!;
      assert.equal(item.order_id,sale.id);
      assert.equal(item.pages,18);
      assert.equal(item.quality,"standard");
      assert.equal(project.theme,item.theme);
      assert.ok(project.movieComic.title);
      assert.equal(project.pets[0].name,"Luna");
      assert.equal(markers.pop(),"video");
      const receipt = sessions.shift()!;
      assert.deepEqual(receipt.line_items?.map(line=>[line.price_data?.unit_amount,line.quantity]),
        all ? [[4900,1],[1000,1],[2900,1],[2450,3]] : [[4900,1],[2900,1]]);
      assert.doesNotMatch(JSON.stringify(receipt), /Luna|Milo|bouncy|tiny compass|sealed/);
    }
    if (locale === locales.at(-1)) {
      failBook = true;
      const failed = await solo(locale,{video:{ ...mini, id:randomUUID(), extras:{...extras, comic:true} }});
      assert.ok(failed.status >= 500);
      assert.equal(sessions.length,0,"never charge for an item that failed to save");
      failBook = false;
    }
    assert.equal(initialized.length, 0);
  }
  sku = "comic";
  checkoutTier = "basic";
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
