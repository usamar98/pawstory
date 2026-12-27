import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test, type TestContext } from "node:test";
import headers from "next/headers";
import sharp from "sharp";
import { newProfile, sharedMovie } from "../lib/movie";
import { movieBudget } from "../lib/server/video-budget";
import { voiceInput } from "../lib/server/movie-production";
import { chapters } from "../lib/generation/story";
import { filmSpec, includedDurations, motionLimit, videoMotions } from "../lib/video";
import { adminPreviewOwner, tokenHash } from "../lib/server/security";
import { createAdminCookie } from "../lib/server/admin";
import { GET as adminPlans } from "../app/api/admin/video/route";
import { POST as adminComic } from "../app/api/admin/comics/route";
import { GET as orderStatus } from "../app/api/orders/[id]/route";
import { GET as movie } from "../app/api/video/film/route";
import { bindBundleVideo, startBundleFilms, validateBundleVideo } from "../lib/server/bundle-video";
import { recordOffer } from "../lib/server/order-offer";
import { videoProgress } from "../lib/server/paid-video";
import { checkoutSchema } from "../lib/server/input";
import { sweepFilms } from "../lib/server/film";
import { GET as getCapacity } from "../app/api/video/capacity/route";
import { capacityProblem, startVideo, VideoError } from "../lib/client/pet-video";
import { editorText } from "../lib/marketing/video-editor";
import { locales } from "../lib/core";
import { GET as access } from "../app/api/orders/[id]/video/route";

const origin = "https://pawstory-eosin.vercel.app";
const founder = { email: "founder@example.invalid", password_hash: "fixture-only" };

async function setup(t: TestContext) {
  const environment = {
    NEXT_PUBLIC_APP_URL: origin, NEXT_PUBLIC_SUPABASE_URL: "https://db.invalid",
    SUPABASE_SERVICE_ROLE_KEY: "fixture", SESSION_SECRET: "s".repeat(43), FAL_KEY: "test-fal-key", FAL_BILLING_KEY: "",
    RESEND_API_KEY: "test-resend", EMAIL_FROM: "mail@example.invalid", SUPPORT_EMAIL: "help@example.invalid",
    ENABLE_VIDEOS: "", ENABLE_PREVIEWS: "true", DAILY_AI_CENTS: "15000", DAILY_VIDEO_CENTS: "100",
    VIDEO_SESSION_LIMIT: "2", VIDEO_IP_LIMIT: "3", PREVIEW_SESSION_LIMIT: "2", PREVIEW_IP_LIMIT: "8",
    ADMIN_EMAILS: founder.email, NEXT_PUBLIC_ENABLE_ULTIMATE: "false", ENABLE_CHECKOUT: "false",
    CRON_SECRET: "fixture", OPENAI_API_KEY: "fixture", FAL_IMAGE_MODEL: "mock/fixture",
  };
  for (const [key, value] of Object.entries(environment)) {
    const old = process.env[key];
    process.env[key] = value;
    t.after(() => { if (old === undefined) delete process.env[key]; else process.env[key] = old; });
  }
  const route = await import("../app/api/video/route");
  const sessions = new Map<string, string>();
  const browser = "b".repeat(43);
  const recoveredToken = "r".repeat(43);
  sessions.set("pawstory_session", browser);
  t.mock.method(headers, "cookies", async () => ({
    set: (name: string, token: string) => sessions.set(name, token),
    get: (name: string) => ({ value: sessions.get(name) }),
  }));
  const image = await sharp({ create: { width: 400, height: 540, channels: 3, background: "#cd7642" } })
    .withMetadata().png().toBuffer();
  const id = randomUUID();
  const orderId: string = randomUUID();
  const another = randomUUID();
  const photo = new File([new Uint8Array(image)], "test.png", { type: "image/png" });
  function post(overrides: Record<string, string | File> = {}, from = origin, next?: string, order = orderId, adminTest?: string, group = false, companions = 0) {
    const body = new FormData();
    for (const [key, value] of Object.entries({ id, photo, permission: "yes", motion: "run", ratio: "9:16", duration: "60", ...overrides })) {
      body.set(key, value);
    }
    if (group) body.delete("photo");
    for (let n = 0; n < companions; n++) body.append("photo", photo);
    return route.POST(new Request(origin + "/api/video", { method: "POST", headers: {
      origin: from, ...(order && { "x-pawstory-order": order }), ...(next && { "x-pawstory-next": next }),
      ...(adminTest && { "x-pawstory-admin-video": adminTest }),
    }, body }));
  }
  function poll(ticket?: string, test?: string, shot?: number, order = orderId) {
    return movie(new Request(origin + "/api/video/film", { headers: {
      ...(test ? { "x-pawstory-admin-video": test } : { "x-pawstory-order": order }),
      ...(ticket && { "x-pawstory-draft": ticket }), ...(shot !== undefined && { "x-pawstory-scene": String(shot) }),
    } }));
  }
  function tick() {
    for (const row of receipts.values()) if (row.properties) row.properties.checked = 0;
  }
  const calls = {
    reviews: [] as string[], checks:0, temporary:false, clipped:false,
    emails: [] as Request[], locale: "en", emailFailed: false,
    pets: 1, groupReads: 0, frames: [] as number[], scripts: [] as string[],
    credential: { ...founder }, disabled: [] as string[], orderReads: 0,
    testOrders: [] as Record<string, unknown>[], testEmail: founder.email,
    tier: "premium", paidAt: "2026-12-01" as string | null, orderStatus: "completed", admin: false, deleted: false,
    submissions: [] as Request[], polls: 0, downloads: [] as Request[], counters: new Map<string, number>(),
    status: "IN_QUEUE", result: "https://v3b.fal.media/files/b/test/movie.mp4",
    paused: false, lost: false, limit: 15_000, failed: false,
    books: 0, falCents: 10_000 as number | null, billingReads: 0, billingAuth: "",
  };
  const scenes = new Map<string,string>();
  const jobs = new Set<string>();
  const providers = new Map<string, string>();
  const itemId = randomUUID();
  const receipts = new Map<string, { id: number; event_name: string; created_at: string; properties?: { checked: number; startedAt: number; next: number } }>();
  let serial = 1;
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const endpoint = new URL(request.url);
    const equals = (name: string) => endpoint.searchParams.get(name)?.slice(3);
    if (request.url === "https://api.fal.ai/v1/account/billing?expand=credits") {
      calls.billingReads++;
      calls.billingAuth = request.headers.get("authorization")!;
      return calls.falCents === null ? Response.json({}, { status: 403 })
        : Response.json({ credits: { current_balance: calls.falCents / 100, currency: "USD" } });
    }
    if (endpoint.pathname === "/rest/v1/ai_spend_reservations") {
      return Response.json(calls.books ? [{ reserved_cents: calls.books }] : []);
    }
    if (endpoint.pathname === "/rest/v1/rate_limit_windows") {
      if (request.method === "POST") {
        const row = await request.json();
        assert.equal(row.window_seconds, 86400);
        assert.match(row.window_started_at, /T00:00:00Z$/);
        if (calls.counters.has(row.rate_key)) return Response.json({ code: "23505" }, { status: 409 });
        calls.counters.set(row.rate_key, row.hits);
        return new Response(null, { status: 201 });
      }
      const filter = endpoint.searchParams.get("rate_key");
      return Response.json([...calls.counters].filter(([key]) => filter === "eq." + key ||
        (filter?.startsWith("like.") && key.startsWith(filter.slice(5, -1)))).map(([, hits]) => ({ hits })));
    }
    if (endpoint.pathname === "/rest/v1/admin_credentials") {
      return Response.json(equals("email") === calls.credential.email ? [calls.credential] : []);
    }
    if (request.url === "https://api.resend.com/emails") {
      calls.emails.push(request);
      return Response.json({}, { status: calls.emailFailed ? 503 : 200 });
    }
    if (endpoint.pathname === "/rest/v1/order_access_tokens") {
      if (request.method === "POST") return Response.json({});
      const valid = equals("order_id") === orderId && equals("token_hash") === tokenHash(recoveredToken)
        && endpoint.searchParams.get("expires_at")?.startsWith("gt.");
      return Response.json(valid ? [{ order_id: orderId }] : []);
    }
    if (request.url === "https://api.openai.com/v1/responses") {
      const body = await request.json();
      assert.equal(body.store, false);
      if (body.text.format.name === "pet_film_inspection") {
        const images = body.input[1].content.filter((c:{type:string})=>c.type==="input_image");
        assert.equal(images.length,7);
        assert.ok(images.every((img:{image_url:string})=>img.image_url.startsWith("data:image/jpeg;base64,")));
        calls.checks++;
        const reason = calls.reviews.shift();
        if (reason === "unavailable") return Response.json({}, {status:503});
        const check = {action:true,identity:true,visibility:true,continuity:true,realism:true};
        const result = {opening:check,middle:reason ? {...check,[reason]:false} : check,ending:check};
        return Response.json({ id:"resp_mock", object:"response", model:"test", status:"completed",
          output:[{type:"message",role:"assistant",content:[{type:"output_text",text:JSON.stringify(result),annotations:[]}]}] });
      }
      assert.equal(body.text.format.name, "pet_story_movie");
      calls.scripts.push(JSON.stringify(body.input));
      const shots = Array.from({ length: calls.scripts.at(-1)?.includes("exactly 3 consecutive") ? 3 : calls.tier === "basic" ? 6 : 12 }, (_, i) => ({
        line: "Milo explores his garden in chapter " + (i + 1), scene: "A new garden, scene " + i,
        action: "Milo explores patch " + i,
      }));
      return Response.json({ id: "resp_mock", object: "response", model: "test", status: "completed",
        output: [{ type: "message", role: "assistant", content: [{ type: "output_text", text: JSON.stringify({ shots, ...(body.text.format.schema.properties.continuity && { continuity: "A meadow with a pond on the right and a willow on the left." }) }), annotations: [] }] }] });
    }
    if (endpoint.pathname.includes("/film-references/")) {
      if (request.method === "POST") {
        calls.temporary = true;
        return Response.json({Key:endpoint.pathname});
      }
      assert.ok(calls.temporary);
      return new Response(new Uint8Array(image));
    }
    if (request.method === "DELETE" && endpoint.pathname.endsWith("/pawstory-private")) {
      calls.temporary = false;
      return Response.json([]);
    }
    if (endpoint.pathname === "/rest/v1/generated_pages") {
      assert.equal(equals("order_item_id"), itemId);
      return Response.json(Array.from({ length: calls.tier === "basic" ? 18 : 24 }, (_, i) =>
        ({ number: i + 1, text: "Original story page " + (i + 1), dialogue: "" })));
    }
    if (endpoint.pathname.includes("/comics/" + itemId + "/page-")) {
      assert.ok(endpoint.pathname.includes(id + "/comics/" + itemId));
      calls.frames.push(Number(endpoint.pathname.match(/page-(\d+)-art.jpg$/)![1]));
      return new Response(new Uint8Array(image));
    }
    if (endpoint.pathname === "/rest/v1/orders") {
      calls.orderReads++;
      const selected = equals("id")!;
      if (request.method === "PATCH") {
        assert.equal(equals("status"), "paid");
        assert.equal(equals("is_admin_test"), "false");
        const body = await request.json();
        assert.equal(body.completed_at, body.email_sent_at);
        assert.equal(body.status, "completed");
        calls.orderStatus = body.status;
        return Response.json([]);
      }
      return Response.json([orderId, another].includes(selected) ? [{
        id: selected, locale: calls.locale, currency: "USD", total_cents: 3999, tier: calls.tier, status: calls.orderStatus, paid_at: calls.paidAt, project_id: id,
        order_items: [{ id: itemId, title: "Milo and friends", pages: calls.tier === "basic" ? 18 : 24 }],
        is_admin_test: calls.admin, email: calls.admin ? calls.testEmail : "test@example.invalid",
      }] : []);
    }
    if (request.method === "POST" && ["/rest/v1/pets","/rest/v1/pet_images","/rest/v1/previews","/rest/v1/story_projects"].includes(endpoint.pathname)) {
      const row=await request.json();
      if (endpoint.pathname === "/rest/v1/story_projects") {
        assert.equal(row.session_hash,adminPreviewOwner(tokenHash(browser),founder.email,id));
        assert.ok(row.input.movieComic.title);
        assert.equal(row.input.product,"video");
      }
      return new Response(null,{status:201});
    }
    if (request.method === "POST" && /\/(?:previews\/movie-poster|photos\/0-0)\.jpg$/.test(endpoint.pathname))
      return Response.json({Key:endpoint.pathname});
    if (endpoint.pathname === "/rest/v1/pet_images") {
      assert.equal(equals("project_id"), id);
      assert.equal(equals("position"), "0");
      return Response.json([{ object_path: id + "/photos/" + equals("pet_index") + "-0.jpg" }]);
    }
    if (/\/photos\/[0-4]-0\.jpg$/.test(endpoint.pathname)) return new Response(new Uint8Array(image));
    if (endpoint.pathname.endsWith("/previews/cover-art.jpg")) {
      assert.ok(endpoint.pathname.endsWith(id + "/previews/cover-art.jpg"));
      calls.groupReads++;
      return new Response(new Uint8Array(image));
    }
    if (endpoint.pathname === "/rest/v1/story_projects") {
      const hash = calls.admin ? adminPreviewOwner(tokenHash(browser), founder.email, id) : tokenHash(browser);
      if (equals("session_hash") && equals("session_hash") !== hash) return Response.json([]);
      return Response.json([{ id, locale: "en", session_hash: hash, deleted_at: calls.deleted ? "2026-12-02" : null,
        input: { locale: "en", style: "classic", theme: "superhero", pets: Array.from({ length: calls.pets }, (_, n) => ({ name: "Milo " + n, species: "dog", traits: [], photoCount: 1 })) } }]);
    }
    if (endpoint.pathname === "/rest/v1/previews") return Response.json([{ status: "completed", title: "Milo" }]);
    if (endpoint.pathname === "/rest/v1/story_templates") return Response.json([{ id: "superhero" }]);
    if (endpoint.pathname === "/rest/v1/generation_jobs") return Response.json([]);
    if (endpoint.pathname === "/rest/v1/rpc/create_admin_test_comic") {
      calls.testOrders.push(await request.json());
      return Response.json({ result: calls.testOrders.length === 1 ? "created" : "existing", order_id: orderId });
    }
    if (endpoint.pathname === "/rest/v1/analytics_events") {
      if (request.method === "POST") {
        const row = await request.json();
        if (receipts.has(row.dedupe_key)) return Response.json({ code: "23505" }, { status: 409 });
        const receipt = { ...row, id: serial++, created_at: new Date().toISOString() };
        receipts.set(row.dedupe_key, receipt);
        return Response.json(receipt, { status: 201 });
      }
      const patch = request.method === "PATCH" ? await request.json() : null;
      const event = endpoint.searchParams.get("event_name");
      const cutoff = endpoint.searchParams.get("created_at")?.slice(3);
      const when = endpoint.searchParams.get("properties->>next");
      if (endpoint.searchParams.has("orders.status") &&
        (equals("orders.is_admin_test") !== String(calls.admin) || Boolean(calls.paidAt) === calls.admin ||
          !endpoint.searchParams.get("orders.status")!.includes(calls.orderStatus))) return Response.json([]);
      const matches = [...receipts.entries()].filter(([key, row]) =>
        (!equals("dedupe_key") || key === equals("dedupe_key")) && (!equals("id") || row.id === Number(equals("id")))
        && (!event || (event.startsWith("eq.") ? event.slice(3) === row.event_name : event.includes(row.event_name)))
        && (!equals("properties->>checked") || Number(equals("properties->>checked")) === row.properties?.checked)
        && (!when || (when.startsWith("eq.") ? row.properties?.next === Number(when.slice(3))
          : (row.properties?.next ?? Infinity) <= Number(when.split(".")[1])))
        && (!cutoff || row.created_at < cutoff));
      if (patch) {
        for (const [, row] of matches) Object.assign(row, patch);
      }
      if (request.method === "DELETE") for (const [key] of matches) receipts.delete(key);
      return Response.json(matches.map(([, row]) => row));
    }
    if (request.url.startsWith("https://db.invalid/rest/v1/app_settings?")) {
      return Response.json({ generation_paused: calls.paused, daily_ai_cents: calls.limit, disabled_tiers: calls.disabled });
    }
    if (request.url === "https://db.invalid/rest/v1/rpc/take_rate_limit") {
      const { p_key: key, p_limit: limit } = await request.json();
      const hits = calls.counters.get(key) ?? 0;
      if (hits >= limit) return Response.json(false);
      calls.counters.set(key, hits + 1);
      return Response.json(true);
    }
    if (request.method === "POST" && request.url.startsWith("https://queue.fal.run/")) {
      calls.submissions.push(request);
      if (calls.lost) throw new Error("Simulated lost submission");
      const job = randomUUID();
      const url = "https://queue.fal.run/fal-ai/wan/requests/" + job;
      jobs.add(url);
      providers.set(url, endpoint.pathname);
      if (endpoint.pathname.endsWith("/video-to-video/edit")) {
        const input = await request.clone().json();
        scenes.set(url, new URL(input.video_url).pathname.split("/").at(-1)!);
      }
      return Response.json({ request_id: job, status_url: url + "/status", response_url: url });
    }
    if (request.url.endsWith("/status") && jobs.has(request.url.slice(0, -7))) {
      calls.polls++;
      return Response.json({ status: calls.status, error: calls.failed ? "private provider error" : undefined });
    }
    if (providers.get(request.url)?.includes("elevenlabs")) return Response.json({ audio: { url: "https://v3b.fal.media/files/test/speech.mp3" } });
    if (providers.get(request.url) === "/mock/fixture") return Response.json({ images: [{ url: "https://v3b.fal.media/files/test/still.jpg?frame=" + endpoint.pathname.split("/").at(-1) }] });
    if (endpoint.pathname === "/files/test/speech.mp3") return new Response("fake-mp3", { headers: { "Content-Type": "audio/mpeg" } });
    // Give each mock frame distinct bytes so reusing the wrong photo fails the cut test.
    if (endpoint.pathname === "/files/test/still.jpg") return new Response(new Uint8Array(Buffer.concat([image, Buffer.from(endpoint.search)])), { headers: { "Content-Type": "image/jpeg" } });
    if (scenes.has(request.url)) return Response.json({video:{url:"https://v3b.fal.media/files/test/reference/" + scenes.get(request.url)}});
    if (endpoint.pathname.startsWith("/files/test/reference/")) {
      assert.match(request.headers.get("authorization")!, /^Bearer /);
      const data = await readFile("public/motion/v1/" + endpoint.pathname.split("/").at(-1)!);
      return new Response(new Uint8Array(calls.clipped ? data.subarray(0,64) : data),{headers:{"Content-Type":"video/mp4"}});
    }
    if (jobs.has(request.url)) return Response.json({ video: { url: calls.result } });
    if (request.url === "https://rest.fal.ai/storage/auth/token?storage_type=fal-cdn-v3") return Response.json({ token: "download-only" });
    calls.downloads.push(request);
    return new Response("....ftypisom", { headers: { "Content-Type": "video/mp4" } });
  });
  const check = (id = orderId) => access(new Request(origin), { params: Promise.resolve({ id }) });
  const capacity = (adminTest?: string, draft?: string) => getCapacity(new Request(origin + "/api/video/capacity", {
    headers: { ...(adminTest ? { "x-pawstory-admin-video": adminTest } : { "x-pawstory-order": orderId }),
      ...(draft && { "x-pawstory-draft": draft }) },
  }));
  return { post, poll, tick, sessions, calls, photo, check, orderId, another, receipts, recoveredToken, capacity, id };
}

const selected = () => ({
  id: randomUUID(), permission: true, pet: 0, customMotion: "My dog tilts her head", motion: "custom",
  ratio: "9:16", music: "disco", duration: "120",
} as const);

test("checkout accepts explicit video consent and rejects altered plans, invalid pets and hidden fields", () => {
  const video = selected();
  const checkout = { projectId: randomUUID(), consent: true, tier: "premium", offer: "premium", email: "buyer@example.invalid" };
  assert.ok(checkoutSchema.safeParse({ ...checkout, video }).success);
  assert.ok(checkoutSchema.safeParse(checkout).success);
  for (const patch of [{ permission: false }, { duration: "180" }, { pet: -1 }, { music: "other" }, { customMotion: "" },
    { motion: "run" }, { orderId: randomUUID() }, { cents: 1 }, { adminTest: "true" }, { image_url: "https://example.org" }]) {
    assert.equal(checkoutSchema.safeParse({ ...checkout, video: { ...video, ...patch } }).success, false);
  }
  assert.throws(() => validateBundleVideo(video, "basic", 1), /invalid/);
  assert.throws(() => validateBundleVideo({ ...video, pet: 1 }, "premium", 1), /invalid/);
  assert.throws(() => validateBundleVideo({ ...video, ratio: "1:1" }, "premium", 1), /invalid/);
});

test("the guided admin movie with comic saves a free 18-page order and schedules a short movie", async t => {
  const { calls, sessions, photo, id, orderId, check } = await setup(t);
  Object.assign(calls,{admin:true, tier:"basic", paidAt:null, orderStatus:"generating"});
  const profile = { ...newProfile("en"), name:"Milo", species:"dog", adventure:"superhero" };
  const video = { ...selected(), id, motion:"tilt", customMotion:undefined, duration:"30",
    story:{profile, voice:"deep",subtitles:true}, extras:{photos:false,films:[],comic:true} };
  const start = (change = {}) => {
    const form = new FormData();
    form.append("photo",photo);
    form.append("order",JSON.stringify({ offer:"video", tier:"short", locale:"en", species:"dog", video, ...change }));
    return adminComic(new Request(origin+"/api/admin/comics",{method:"POST",headers:{origin},body:form}));
  };
  assert.equal((await start()).status,403);
  sessions.set("pawstory_admin_session", createAdminCookie(founder));
  for (const change of [{email:founder.email},{video:{...video,extras:undefined}},{tier:"premium"}]) {
    assert.equal((await start(change)).status,422);
  }
  const response=await start();
  assert.deepEqual(await response.json(),{url:"/en/orders/"+orderId});
  assert.equal(calls.testOrders.length,1);
  const trial = calls.testOrders[0];
  assert.equal(trial.p_admin_email,founder.email);
  assert.equal(trial.p_tier,"basic");
  assert.equal((trial.p_items as {pages:number}[])[0].pages,18);
  assert.equal((await (await check()).json()).tier,"short");
  const status = await orderStatus(new Request(origin), { params:Promise.resolve({id:orderId}) });
  const snapshot = await status.json();
  assert.equal(snapshot.comicBook,true);
  assert.equal(snapshot.videoProgress,"scheduled");
  await startBundleFilms();
  assert.equal(calls.scripts.length,1);
  assert.equal(calls.submissions.length,6);
  assert.equal(calls.emails.length,0);
  sessions.delete("pawstory_admin_session");
  assert.equal((await check()).status,403);
});

test("combined admin order queues both once, protects access and uses no payment, email or customer quota", async t => {
  const { sessions, calls, orderId, id, post, check, poll, tick, receipts } = await setup(t);
  calls.admin = true;
  calls.paidAt = null;
  calls.orderStatus = "generating";
  const video = { ...selected(), id };
  const start = (change = {}) => adminComic(new Request(origin + "/api/admin/comics", {
    method: "POST", headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify({ projectId: id, tier: "premium", video, ...change }),
  }));
  const snapshot = () => orderStatus(new Request(origin), { params: Promise.resolve({ id: orderId }) });
  assert.equal((await start()).status, 403);
  sessions.set("pawstory_admin_session", createAdminCookie(founder));
  for (const change of [{ tier: "basic" }, { video: { ...video, permission: false } }, { video: { ...video, id: randomUUID() } },
    { video: { ...video, pet: 1 } }, { email: founder.email }, { paid: true }]) assert.equal((await start(change)).status, 422);
  calls.falCents = 700;
  assert.deepEqual(await (await start()).json(), { error: "falCredits" });
  assert.equal(calls.testOrders.length, 0);
  calls.falCents = 10000;
  process.env.VIDEO_IP_LIMIT = process.env.VIDEO_SESSION_LIMIT = "0";
  const url = "/en/orders/" + orderId;
  assert.deepEqual(await (await start()).json(), { url });
  assert.equal(calls.testOrders[0].p_admin_email, founder.email);
  assert.equal(calls.testOrders[0].p_daily_ai_cents, 15000 - 100 - 720);
  assert.equal(calls.submissions.length, 0);
  assert.deepEqual(await (await check()).json(), { legacy: false, tier: "premium", adminOrder: true, started: true, scheduled: true });
  assert.equal((await (await snapshot()).json()).videoProgress, "scheduled");
  assert.equal((await post({ duration: "120" })).status, 409);
  assert.doesNotMatch(JSON.stringify([...receipts.values()]), /founder@example|My dog tilts/);
  sessions.delete("pawstory_admin_session");
  assert.equal((await check()).status, 403);
  assert.equal((await snapshot()).status, 404);
  await Promise.all([startBundleFilms(), startBundleFilms()]);
  assert.equal(calls.submissions.length, 6);
  assert.equal((await poll()).status, 403);
  sessions.set("pawstory_admin_session", createAdminCookie(founder));
  assert.deepEqual(await (await start()).json(), { url });
  await startBundleFilms();
  assert.equal(calls.submissions.length, 6);
  assert.equal((await (await snapshot()).json()).videoProgress, "rendering");
  assert.equal(calls.counters.size, 1);
  const [[reservation, units]] = calls.counters;
  assert.match(reservation, /^video:admin-film:/);
  assert.equal(units, 72);
  tick();
  calls.status = "COMPLETED";
  await sweepFilms();
  await sweepFilms();
  assert.equal(calls.emails.length, 0);
  assert.equal((await (await snapshot()).json()).videoProgress, "ready");
  assert.equal((await (await poll()).json()).id, id);
  assert.equal((await poll(id, undefined, 0)).status, 200);
  calls.testEmail = "other@example.invalid";
  assert.equal((await check()).status, 403);
  assert.equal((await poll(id, undefined, 0)).status, 403);
});

test("an interrupted admin setup can be resumed without creating another book or replacing a scheduled video", async t => {
  const { sessions, calls, orderId, id } = await setup(t);
  calls.admin = true;
  calls.paidAt = null;
  calls.orderStatus = "generating";
  sessions.set("pawstory_admin_session", createAdminCookie(founder));
  calls.testOrders.push({ projectId: id }); // RPC already committed, setup has not been written.
  const start = (music = "disco") => adminComic(new Request(origin + "/api/admin/comics", {
    method: "POST", headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify({ projectId: id, tier: "premium", video: { ...selected(), id, music } }),
  }));
  assert.equal((await start()).status, 200);
  assert.equal(await videoProgress(orderId), "scheduled");
  assert.equal((await start()).status, 200);
  assert.equal((await start("gentle")).status, 409);
  await startBundleFilms();
  assert.equal(calls.submissions.length, 6);
});

test("a deferred admin order uses admin capacity and still requires both owner and founder sessions", async t => {
  const { sessions, calls, check, post, capacity, orderId } = await setup(t);
  calls.admin = true;
  calls.paidAt = null;
  calls.tier = "basic";
  process.env.VIDEO_IP_LIMIT = process.env.VIDEO_SESSION_LIMIT = "0";
  assert.equal((await capacity()).status, 403);
  sessions.set("pawstory_admin_session", createAdminCookie(founder));
  assert.deepEqual(await (await check()).json(), { legacy: true, tier: "basic", adminOrder: true, started: false });
  assert.equal((await (await capacity()).json()).falCents, calls.falCents);
  assert.equal((await post({ duration: "60" })).status, 403);
  assert.equal((await post({ duration: "30" })).status, 202);
  assert.equal((await post({ duration: "30" })).status, 409);
  assert.equal(calls.submissions.length, 6);
  sessions.delete("pawstory_session");
  assert.equal((await check(orderId)).status, 403);
});

test("an unpaid customer order or mismatched founder cannot be used to start a combined test", async t => {
  const { sessions, calls, id, orderId, check } = await setup(t);
  sessions.set("pawstory_admin_session", createAdminCookie(founder));
  calls.paidAt = null;
  const owner = adminPreviewOwner(tokenHash(sessions.get("pawstory_session")!), founder.email, id);
  await bindBundleVideo(orderId, owner, "network", false, { ...selected(), id }, "someone@example.invalid");
  assert.equal((await check()).status, 403);
  await startBundleFilms();
  assert.equal(calls.submissions.length, 0);
  calls.admin = true;
  await startBundleFilms();
  assert.equal(calls.submissions.length, 0);
  assert.equal(await videoProgress(orderId), "retry");
});

test("one confirmed payment starts the preconfigured video once without a browser or duplicate fal charges", async t => {
  const { orderId, id, calls, check, sessions, post, receipts, tick } = await setup(t);
  const owner = tokenHash(sessions.get("pawstory_session")!);
  const video = { ...selected(), id };
  calls.orderStatus = "awaiting_payment";
  calls.paidAt = null;
  await bindBundleVideo(orderId, owner, "network", false, video);
  await bindBundleVideo(orderId, owner, "network", true, video);
  await assert.rejects(bindBundleVideo(orderId, owner, "network", true), /checkoutActive/);
  await assert.rejects(bindBundleVideo(orderId, owner, "network", true, { ...video, music: "lofi" }), /checkoutActive/);
  // A receipt timestamp can contain e.g. 14:29:16. Match the standalone aspect ratio.
  assert.doesNotMatch(JSON.stringify([...receipts.values()]), /My dog tilts|network|\b9:16\b/);
  await startBundleFilms();
  assert.equal(calls.submissions.length, 0);
  assert.equal((await check()).status, 403);
  calls.orderStatus = "paid";
  calls.paidAt = "2026-12-01";
  assert.equal(await videoProgress(orderId), "scheduled");
  assert.deepEqual(await (await check()).json(), { legacy: true, tier: "premium", started: true, scheduled: true });
  assert.deepEqual(await (await post()).json(), { error: "videoUsed" });
  sessions.clear();
  await Promise.all([startBundleFilms(), startBundleFilms()]);
  await startBundleFilms();
  assert.equal(calls.submissions.length, 6);
  assert.equal(await videoProgress(orderId), "rendering");
  assert.ok((await calls.submissions[0].json()).prompt.includes(video.customMotion));
  assert.deepEqual(receipts.get("video_setup:" + orderId)?.properties, {});
  tick();
  calls.status = "COMPLETED";
  await sweepFilms();
  assert.equal(await videoProgress(orderId), "ready");
  await startBundleFilms();
  assert.equal(calls.submissions.length, 6);
});

test("an unavailable automatic photo leaves the buyer a clear manual retry without a second payment", async t => {
  const { orderId, id, calls, sessions, post, check } = await setup(t);
  const owner = tokenHash(sessions.get("pawstory_session")!);
  await bindBundleVideo(orderId, owner, "network", false, { ...selected(), id });
  calls.deleted = true;
  await startBundleFilms();
  assert.equal(calls.submissions.length, 0);
  assert.equal((await check()).status, 403);
  calls.deleted = false;
  assert.equal(await videoProgress(orderId), "retry");
  assert.deepEqual(await (await check()).json(), { legacy: true, tier: "premium", started: false });
  assert.equal((await post()).status, 202);
  assert.equal((await post()).status, 409);
});

test("deferred orders retain one manual video and never start automatically", async t => {
  const { orderId, calls, sessions, post } = await setup(t);
  const owner = tokenHash(sessions.get("pawstory_session")!);
  await bindBundleVideo(orderId, owner, "network", false);
  await assert.rejects(bindBundleVideo(orderId, owner, "network", true, selected()), /checkoutActive/);
  await startBundleFilms();
  assert.equal(await videoProgress(orderId), "included");
  assert.equal(calls.submissions.length, 0);
  assert.equal((await post()).status, 202);
  assert.equal((await post()).status, 409);
  assert.equal(calls.submissions.length, 3);
});

test("refunded, paused and over-budget orders cannot trigger automatic production", async t => {
  const { orderId, id, calls, sessions, receipts } = await setup(t);
  const owner = tokenHash(sessions.get("pawstory_session")!);
  await bindBundleVideo(orderId, owner, "network", false, { ...selected(), id });
  calls.orderStatus = "refunded";
  await startBundleFilms();
  calls.orderStatus = "paid";
  calls.paused = true;
  await startBundleFilms();
  assert.equal(calls.submissions.length, 0);
  calls.paused = false;
  calls.books = 14900;
  const job = receipts.get("video_setup:" + orderId)!;
  job.properties!.next = 0;
  await startBundleFilms();
  assert.ok(job.properties!.next > Date.now());
  assert.equal(calls.submissions.length, 0);
  assert.equal(await videoProgress(orderId), "scheduled");
  calls.books = 0;
  job.properties!.next = 0;
  await startBundleFilms();
  assert.equal(calls.submissions.length, 6);
});

test("founder tests require a current admin session at selection, submission and retrieval", async t => {
  const { calls, sessions, post, poll, tick, receipts, orderId } = await setup(t);
  assert.deepEqual(await (await adminPlans()).json(), { tests: [] });
  const cookie = "pawstory_admin_session";
  sessions.set(cookie, createAdminCookie(founder, Date.now() - 9 * 3600_000));
  assert.deepEqual(await (await adminPlans()).json(), { tests: [] });
  sessions.set(cookie, createAdminCookie(founder));
  sessions.delete("pawstory_session");
  const response = await adminPlans();
  assert.match(response.headers.get("cache-control")!, /private, no-store/);
  const { tests } = await response.json();
  assert.deepEqual(tests.map((plan: { tier: string }) => plan.tier), ["short", "basic", "premium"]);
  const [{ id: short }, { id: basic }, { id: premium }] = tests;
  assert.notEqual(short, basic);
  assert.equal((await post({ duration: "60" }, origin, undefined, "", short)).status, 403);
  assert.notEqual(basic, premium);
  assert.ok(!JSON.stringify(tests).includes(founder.email));
  assert.equal((await post({}, origin, undefined, orderId, basic)).status, 403);
  assert.equal((await post({}, origin, undefined, "", "basic")).status, 403);
  assert.equal((await post({}, "https://other.invalid", undefined, "", basic)).status, 403);
  assert.equal((await post({ duration: "120" }, origin, undefined, "", basic)).status, 403);
  sessions.delete(cookie);
  assert.equal((await post({}, origin, undefined, "", basic)).status, 403);
  assert.equal(calls.submissions.length, 0);
  sessions.set(cookie, createAdminCookie(founder));
  const submitted = await post({ duration: "60" }, origin, undefined, "", basic);
  assert.equal(submitted.status, 202);
  assert.ok(sessions.has("pawstory_session"));
  const { ticket } = await submitted.json();
  calls.status = "COMPLETED";
  sessions.delete(cookie);
  assert.equal((await poll(ticket, basic)).status, 403);
  sessions.set(cookie, createAdminCookie(founder));
  calls.credential.password_hash = "replaced";
  assert.equal((await poll(ticket, basic)).status, 403);
  assert.equal(calls.polls, 0);
  sessions.set(cookie, createAdminCookie(calls.credential));
  tick();
  assert.deepEqual((await (await poll(ticket, basic)).json()).ready, [0, 1, 2]);
  const done = await poll(ticket, basic, 2);
  assert.equal(done.status, 200);
  assert.equal(done.headers.get("content-type"), "video/mp4");
  assert.equal(done.headers.get("x-pawstory-next"), null);
  assert.equal(calls.orderReads, 0);
  assert.equal(receipts.size, 1);
  assert.equal(calls.counters.has("video:daily"), false);
});

test("founders have no count quota, even after customer windows close, and can only start current durations", async t => {
  const { post, calls, sessions, capacity, poll, tick } = await setup(t);
  sessions.set("pawstory_admin_session", createAdminCookie(founder));
  const { tests: [, { id: basic }, { id: hd }] } = await (await adminPlans()).json();
  process.env.VIDEO_SESSION_LIMIT = process.env.VIDEO_IP_LIMIT = "0";
  calls.counters.set("video:daily", 10);
  const start = (duration: string, key = hd) => post({ id: randomUUID(), duration }, origin, undefined, "", key);
  for (const duration of ["5", "10", "15", "20", "25", "30", "180"]) {
    assert.equal((await start(duration)).status, 403);
  }
  assert.equal((await start("30", basic)).status, 403);
  assert.equal((await start("120", basic)).status, 403);
  assert.equal((await start("180", basic)).status, 403);
  assert.equal(calls.submissions.length, 0);
  const { ticket } = await (await start("120")).json();
  assert.equal((await poll(ticket, basic)).status, 404);
  assert.equal((await start("60")).status, 403);
  assert.equal((await start("60", basic)).status, 202);
  assert.equal((await start("60", basic)).status, 202);
  assert.equal((await start("120")).status, 202);
  assert.equal(calls.submissions.length, 18);
  assert.equal(calls.counters.get("video:daily"), 10);
  assert.equal([...calls.counters.keys()].filter(k => !k.startsWith("video:admin-film:")).length, 1);
  assert.equal((await (await capacity(hd)).json()).remaining, Math.floor((14900 - 2160) / 120));
  assert.equal((await (await capacity(basic)).json()).sceneCents, 120);
  calls.status = "COMPLETED";
  tick();
  await sweepFilms();
  assert.equal(calls.polls, 18);
  assert.equal(calls.emails.length, 0);
  assert.equal((await poll(ticket, hd, 5)).status, 200);
  assert.equal(calls.orderReads, 0);
  calls.disabled.push("premium");
  assert.deepEqual(await (await start("120")).json(), { error: "planDisabled" });
  calls.paused = true;
  assert.deepEqual(await (await start("60", basic)).json(), { error: "paused" });
});

test("an existing admin film stopped at scene 11 can resume without a fresh customer slot", async t => {
  const { nextScene } = await import("../lib/server/video");
  const { calls, id, sessions, post, capacity } = await setup(t);
  sessions.set("pawstory_admin_session", createAdminCookie(founder));
  const { tests: [, , { id: adminTest }] } = await (await adminPlans()).json();
  calls.counters.set("video:daily", 10);
  calls.counters.set("video:submit:" + id + ":10", 1);
  const next = nextScene(tokenHash(sessions.get("pawstory_session")!), {
    adminTest, id, motion: "run", ratio: "9:16", duration: "180", index: 9,
  }, Date.now() - 86400_000);
  calls.falCents = 260;
  const resume = () => post({ index: "10", duration: "180" }, origin, next, "", adminTest);
  assert.equal((await resume()).status, 202);
  assert.equal((await (await capacity(adminTest, id)).json()).reserved, 26);
  assert.deepEqual(await (await resume()).json(), { error: "sceneReplay" });
  assert.equal(calls.counters.get("video:daily"), 10);
  assert.equal(calls.submissions.length, 1);
});

test("balance checks are private, optional and enforce the estimate before submitting any scene", async t => {
  const { calls, sessions, capacity, post } = await setup(t);
  const cookie = "pawstory_admin_session";
  assert.equal((await capacity("x".repeat(43))).status, 403);
  assert.deepEqual(await (await capacity()).json(), { remaining: 125, reserved: 0 });
  assert.equal(calls.billingReads, 0);
  sessions.set(cookie, createAdminCookie(founder));
  const { tests: [, , { id }] } = await (await adminPlans()).json();
  const submit = () => post({ duration: "120" }, origin, undefined, "", id);
  calls.falCents = 719;
  const response = await capacity(id);
  assert.match(response.headers.get("cache-control")!, /private, no-store/);
  assert.equal(capacityProblem(await response.json(), 6), "falCredits");
  assert.equal(calls.billingAuth, "Key test-fal-key");
  process.env.FAL_BILLING_KEY = "test-read-only";
  assert.deepEqual(await (await submit()).json(), { error: "falCredits" });
  assert.equal(calls.billingAuth, "Key test-read-only");
  calls.falCents = 720;
  calls.books = 14181;
  assert.deepEqual(await (await submit()).json(), { error: "adminBudget" });
  assert.equal(calls.counters.size, 0);
  assert.equal(calls.submissions.length, 0);
  calls.books = 14180;
  calls.falCents = null;
  assert.equal((await (await capacity(id)).json()).falCents, null);
  assert.equal((await submit()).status, 202);
  assert.equal(calls.submissions[0].headers.get("authorization"), "Key test-fal-key");
  sessions.delete(cookie);
  assert.equal((await capacity(id)).status, 403);
  assert.deepEqual(await (await capacity()).json(), { remaining: 0, reserved: 0 });
});

test("competing admin films cannot reserve the same remaining budget", async t => {
  const { calls, sessions, post, receipts } = await setup(t);
  sessions.set("pawstory_admin_session", createAdminCookie(founder));
  const { tests: [, , { id }] } = await (await adminPlans()).json();
  calls.books = 14180;
  const results = await Promise.all([1, 2].map(() => post({ id: randomUUID(), duration: "120" }, origin, undefined, "", id)));
  assert.deepEqual(results.map(r => r.status).sort(), [202, 429]);
  assert.deepEqual(await results.find(r => r.status === 429)!.json(), { error: "adminBudget" });
  assert.equal(receipts.size, 1);
  assert.equal(calls.submissions.length, 6);
});

test("customer windows are enforced separately even with a founder cookie and report the right reason", async t => {
  const { calls, sessions, post, capacity, receipts } = await setup(t);
  sessions.set("pawstory_admin_session", createAdminCookie(founder));
  for (const [setting, reason] of [["VIDEO_SESSION_LIMIT", "sessionLimit"], ["VIDEO_IP_LIMIT", "networkLimit"]]) {
    process.env[setting] = "0";
    assert.deepEqual(await (await capacity()).json(), { remaining: 10, reserved: 0, blocked: reason });
    assert.deepEqual(await (await post({ id: randomUUID() })).json(), { error: reason });
    assert.equal(receipts.size, 0);
    process.env[setting] = "2";
  }
  assert.equal(calls.submissions.length, 0);
  assert.equal(calls.billingReads, 0);
  assert.equal(capacityProblem({ remaining: 1, reserved: 0 }, 6), "capacity");
  assert.equal(capacityProblem({ remaining: 0, reserved: 0 }, 36), "capacity");
});

test("the editor distinguishes quota failures in all languages", async t => {
  let code = "";
  t.mock.method(globalThis, "fetch", async () => Response.json({ error: code }, { status: 429 }));
  const plan = { adminTest: "x", id: randomUUID(), motion: "run", ratio: "auto", duration: "120", index: 0 } as const;
  for (const key of ["sessionLimit", "networkLimit", "burstLimit", "sceneReplay", "adminBudget", "budgetBusy",
    "planDisabled", "generationPaused", "falCredits", "capacity"] as const) {
    code = key === "generationPaused" ? "paused" : key;
    await assert.rejects(startVideo(new File([], "pet.jpg"), plan, new AbortController().signal),
      error => error instanceof VideoError && error.reason === key);
    for (const locale of locales) assert.ok(editorText(locale)[key].length > 10);
  }
});

test("even a paid comic cannot authorize a film, replace its offer or trigger background video production", async t => {
  const { orderId, post, check, poll, calls, capacity, sessions, id } = await setup(t);
  await recordOffer(orderId, "en", "comic");
  await recordOffer(orderId, "en", "comic", true);
  await assert.rejects(recordOffer(orderId, "en", "bundle"), /checkoutActive/);
  await assert.rejects(recordOffer(orderId, "en", "video", true), /checkoutActive/);
  assert.equal((await check()).status, 403);
  assert.equal((await post()).status, 403);
  assert.equal((await poll()).status, 403);
  assert.equal((await capacity()).status, 403);
  await bindBundleVideo(orderId, tokenHash(sessions.get("pawstory_session")!), "network", false, { ...selected(), id });
  await startBundleFilms();
  assert.equal(calls.submissions.length, 0);
});

test("only the owner of a paid, active legacy order can use its included video", async t => {
  const { post, check, orderId, calls, sessions, receipts } = await setup(t);
  assert.equal((await post({}, origin, undefined, "")).status, 403);
  assert.equal((await check(randomUUID())).status, 403);
  const owner = sessions.get("pawstory_session")!;
  sessions.delete("pawstory_session");
  assert.equal((await check()).status, 403);
  assert.equal((await post()).status, 403);
  sessions.set("pawstory_session", owner);
  for (const status of ["pending", "expired", "refunded", "cancelled"]) {
    calls.orderStatus = status;
    assert.equal((await post()).status, 403);
  }
  calls.orderStatus = "paid";
  calls.paidAt = null;
  assert.equal((await post()).status, 403);
  calls.paidAt = "2026-12-01";
  calls.admin = true;
  assert.equal((await post()).status, 403);
  calls.admin = false;
  calls.deleted = true;
  assert.equal((await check()).status, 403);
  calls.deleted = false;
  calls.tier = "basic";
  calls.counters.clear(); // Test plan validation separately from the five-minute ingress window.
  assert.deepEqual(includedDurations("basic"), ["60"]);
  assert.deepEqual(includedDurations("basic", true), ["30"]);
  for (const tier of ["premium", "ultimate"] as const) {
    assert.deepEqual(includedDurations(tier), ["120"]);
    assert.deepEqual(includedDurations(tier, true), ["60", "120"]);
  }
  for (const duration of ["5", "10", "15", "20", "25", "60", "120", "180"]) assert.equal((await post({ duration })).status, 403);
  assert.equal(receipts.size, 0);
  assert.equal(calls.submissions.length, 0);
  assert.deepEqual(await (await check(orderId)).json(), { legacy: true, tier: "basic", started: false });
  assert.equal((await post({ duration: "30" })).status, 202);
});

test("private order recovery works in a new session only for the purchased order", async t => {
  const { sessions, orderId, another, recoveredToken, check, post, calls } = await setup(t);
  sessions.delete("pawstory_session");
  sessions.set("pawstory_order_" + orderId, recoveredToken);
  sessions.set("pawstory_order_" + another, recoveredToken);
  assert.equal((await check(another)).status, 403);
  assert.equal((await check()).status, 200);
  assert.equal((await post({ duration: "120" })).status, 202);
  assert.ok(sessions.get("pawstory_session"));
  assert.equal(calls.submissions.length, 6);
});

test("a failed first render releases the claim and a stale ticket cannot fulfill a replacement", async t => {
  const { post, poll, tick, check, calls, receipts } = await setup(t);
  const first = await (await post()).json();
  tick();
  calls.failed = true;
  calls.status = "COMPLETED";
  assert.equal((await poll(first.ticket)).status, 422);
  assert.equal(receipts.size, 0);
  assert.equal((await (await check()).json()).started, false);
  const second = await (await post({ id: randomUUID() })).json();
  calls.failed = false;
  assert.equal((await poll(first.ticket)).status, 404);
  assert.equal((await poll(second.ticket)).status, 200);
  assert.equal(receipts.size, 1);
});

test("one order can start only one movie across concurrent tabs, casing and day changes", async t => {
  const { post, poll, check, orderId, another, calls, receipts } = await setup(t);
  const ids = [randomUUID(), randomUUID()];
  const results = await Promise.all(ids.map((id, i) =>
    post({ id, duration: "60" }, origin, undefined, i ? orderId.toUpperCase() : orderId)));
  assert.deepEqual(results.map(r => r.status).sort(), [202, 409]);
  assert.equal(calls.submissions.length, 3);
  assert.deepEqual(await (await check()).json(), { legacy: true, tier: "premium", started: true });
  const winner = results.findIndex(r => r.status === 202);
  const { ticket } = await results[winner].json();
  calls.orderStatus = "refunded";
  assert.equal((await poll(ticket)).status, 403);
  assert.equal(calls.polls, 0);
  calls.orderStatus = "completed";
  calls.status = "COMPLETED";
  assert.equal((await poll(ticket)).status, 200);
  assert.equal((await poll(ticket, undefined, undefined, another)).status, 404);
  assert.equal((await post({ id: ids[winner], index: "1" }, origin, ticket)).status, 410);
  for (const receipt of receipts.values()) receipt.created_at = "2025-01-01T00:00:00Z";
  calls.counters.clear();
  assert.equal((await post({ id: randomUUID() })).status, 409);
  assert.equal((await post({ duration: "60" }, origin, undefined, another)).status, 202);
  assert.equal(calls.submissions.length, 6);
});

test("signed continuations allow next-day resumption, expire, and stop at the selected duration", async (t) => {
  await setup(t);
  const { nextScene, verifyContinuation } = await import("../lib/server/video");
  const plan = { id: randomUUID(), motion: "tilt", ratio: "auto", duration: "30", index: 4 } as const;
  const last = { ...plan, index: 5 };
  const now = Date.now();
  const proof = nextScene("owner", plan, now)!;
  assert.doesNotThrow(() => verifyContinuation("owner", last, proof, now + 86_400_000));
  assert.throws(() => verifyContinuation("owner", last, proof, now + 8 * 86_400_000), /expired/);
  assert.equal(nextScene("owner", last, now), undefined);
});

test("every pet movement has a unique short prompt and a full six-shot sequence", async () => {
  const { scenePrompt } = await import("../lib/generation/video");
  const shorts = new Set<string>();
  for (const motion of videoMotions) {
    const plan = { id: randomUUID(), motion, ratio: "auto", index: 0, customMotion: "Roll onto the soft rug" } as const;
    const short = scenePrompt({ ...plan, duration: "5" });
    assert.equal(short.includes(plan.customMotion), motion === "custom");
    shorts.add(short);
    const scenes = Array.from({ length: 6 }, (_, index) => scenePrompt({ ...plan, duration: "30", index }));
    assert.equal(new Set(scenes).size, 6);
    for (const scene of scenes) {
      assert.match(scene, /Preserve the same pet/);
      assert.equal(scene.includes(plan.customMotion), motion === "custom");
    }
  }
  assert.equal(shorts.size, videoMotions.length);
});

test("only custom movements accept text and the ledger omits it", async t => {
  const { post, calls, receipts } = await setup(t);
  calls.tier = "basic";
  const custom = { motion: "custom", duration: "30" };
  for (const customMotion of ["", "  ", "a", "https://example.com", "a".repeat(motionLimit + 1), "😀1234"]) {
    assert.equal((await post({ ...custom, customMotion })).status, 422);
  }
  assert.equal((await post(custom)).status, 422);
  assert.equal((await post({ duration: "30", motion: "spin", customMotion: "New action" })).status, 422);
  assert.equal(calls.submissions.length, 0);
  assert.equal(calls.counters.get("video:daily"), undefined);
  const customMotion = "Lève la patte, puis tourne la tête. " + "猫".repeat(132);
  const first = await post({ ...custom, customMotion });
  assert.equal(first.status, 202);
  const { ticket } = await first.json();
  assert.ok(!ticket.includes(customMotion));
  assert.ok(!JSON.stringify([...receipts.values()]).includes(customMotion));
  assert.equal(calls.submissions.length, 6);
  for (const request of calls.submissions) {
    assert.match(request.url, /wan\/v2.2-a14b\/image-to-video\/turbo$/);
    const data = await request.json();
    assert.equal(data.resolution, "720p");
    assert.equal(data.video_write_mode, "fast");
    assert.equal(data.video_quality, "high");
    assert.ok(data.prompt.includes(customMotion));
    assert.ok(data.enable_safety_checker && data.enable_output_safety_checker);
  }
});

test("Full HD uses 3 or 6 independent 20-second LTX shots and authenticated private playback", async t => {
  const { post, poll, tick, calls, receipts, check, another: other, orderId, sessions, recoveredToken } = await setup(t);
  for (const duration of ["5", "10", "15", "20", "25", "30", "180"]) {
    assert.equal((await post({ duration })).status, 403);
  }
  assert.equal((await post({ ratio: "1:1" })).status, 403);
  assert.equal((await post({ duration: "60", index: "1" })).status, 410);
  assert.equal(calls.submissions.length, 0);
  for (const [order, duration, count] of [[orderId, "60", 3], [other, "120", 6]] as const) {
    const start = await post({ duration, music: "disco", id: randomUUID() }, origin, undefined, order);
    assert.equal(start.status, 202);
    const { ticket } = await start.json();
    const prompts = new Set<string>(), images = new Set<string>();
    for (const request of calls.submissions.slice(-count)) {
      assert.equal(request.url, "https://queue.fal.run/fal-ai/ltx-2.3/image-to-video/fast");
      assert.equal(request.headers.get("x-fal-store-io"), "0");
      assert.deepEqual(JSON.parse(request.headers.get("x-fal-object-lifecycle-preference")!),
        { expiration_duration_seconds: 86400, initial_acl: { default: "hide" } });
      const data = await request.json();
      assert.equal(data.duration, 20);
      assert.equal(data.fps, 25);
      assert.equal(data.resolution, "1080p");
      assert.equal(data.generate_audio, false);
      assert.equal(data.aspect_ratio, "9:16");
      assert.equal(data.enable_safety_checker, true);
      assert.equal(data.end_image_url, undefined);
      assert.match(data.image_url, /^data:image\/jpeg;base64,/);
      assert.equal((await sharp(Buffer.from(data.image_url.split(",")[1], "base64")).metadata()).exif, undefined);
      prompts.add(data.prompt);
      images.add(data.image_url);
    }
    assert.equal(prompts.size, count);
    assert.equal(images.size, 1);
    assert.equal((await poll(ticket, undefined, 0, order)).status, 404);
    calls.status = "COMPLETED";
    tick();
    const status = await (await poll(undefined, undefined, undefined, order)).json();
    assert.equal(status.music, "disco");
    assert.equal(status.id, ticket);
    assert.equal(status.duration, duration);
    assert.deepEqual(status.ready, Array.from({ length: count }, (_, index) => index));
    assert.doesNotMatch(JSON.stringify(status), /https|fal\.run|request_id/);
    const file = await poll(ticket, undefined, count - 1, order);
    assert.equal(file.status, 200);
    assert.match(file.headers.get("cache-control")!, /private, no-store/);
    assert.equal(await file.text(), "....ftypisom");
    assert.equal(calls.downloads.at(-1)?.headers.get("authorization"), "Bearer download-only");
  }
  assert.equal(calls.submissions.length, 9);
  assert.equal(calls.polls, 9);
  sessions.delete("pawstory_session");
  assert.equal((await poll()).status, 403);
  sessions.set("pawstory_order_" + orderId, recoveredToken);
  assert.equal((await poll()).status, 200);
  const row = receipts.get("video_scene:" + orderId + ":0")!;
  row.properties!.startedAt -= 86400_001;
  assert.equal((await poll()).status, 410);
  assert.equal((await (await check()).json()).started, true);
});

for (const [pets, offer, tier, duration, scenes] of [[2, "bundle", "basic", "60", 3], [5, "premium", "premium", "120", 6]] as const) {
  for (const mode of ["admin", "paid", "deferred"]) {
    test(`${mode} group film uses the private cover of all ${pets} pets in all ${scenes} shots`, async t => {
      const { id, orderId, calls, sessions, post, check } = await setup(t);
      calls.pets = pets;
      calls.tier = tier;
      const video = { ...selected(), id, duration };
      if (mode === "admin") {
        calls.paidAt = null;
        calls.admin = true;
        calls.orderStatus = "generating";
        sessions.set("pawstory_admin_session", createAdminCookie(founder));
        const testOrder = (choice: string) => adminComic(new Request(origin + "/api/admin/comics", {
          method: "POST", headers: { origin, "Content-Type": "application/json" },
          body: JSON.stringify({ projectId: id, tier: choice === "premium" ? "premium" : "basic", offer: choice,
            ...(choice !== "comic" && { video }) }),
        }));
        assert.equal((await testOrder("comic")).status, 422);
        if (pets === 5) assert.equal((await testOrder("bundle")).status, 422);
        assert.equal((await testOrder(offer)).status, 200);
        assert.equal(calls.testOrders.length, 1);
        assert.equal((calls.testOrders[0].p_items as { pages: number }[])[0].pages, pets === 2 ? 18 : 24);
      } else {
        await recordOffer(orderId, "en", offer, false, pets);
        const owner = tokenHash(sessions.get("pawstory_session")!);
        await bindBundleVideo(orderId, owner, "network", false, mode === "paid" ? video : undefined);
      }
      assert.equal((await (await check()).json()).groupSize, pets);
      if (mode === "deferred") {
        assert.equal((await post({ duration })).status, 422);
        assert.equal((await post({ duration }, origin, undefined, orderId, undefined, true)).status, 202);
      } else await startBundleFilms();
      assert.equal(calls.groupReads, 1);
      assert.equal(calls.submissions.length, scenes);
      for (const request of calls.submissions) {
        const body = await request.json();
        assert.match(body.prompt, new RegExp("exactly " + pets + " pets together"));
        assert.equal(body.duration, 20);
        assert.equal(body.resolution, "1080p");
      }
      assert.equal(calls.emails.length, 0);
    });
  }
}

test("a paid standalone film starts once and finishes with a video email and no comic progress or assets", async t => {
  const { id, orderId, calls, sessions, check, tick } = await setup(t);
  calls.tier = "basic";
  calls.orderStatus = "paid";
  calls.locale = "fr";
  const owner = tokenHash(sessions.get("pawstory_session")!);
  const status = async () => (await orderStatus(new Request(origin), { params: Promise.resolve({ id: orderId }) })).json();
  await recordOffer(orderId, "fr", "video");
  await bindBundleVideo(orderId, owner, "network", false, { ...selected(), id, duration: "60", ratio: "auto" });
  assert.deepEqual(await (await check()).json(), { legacy: false, tier: "basic", started: true, scheduled: true });
  assert.deepEqual(await status(), { legacy: false, status: "paid", offer: "video", removalRequested: false, projectId: id,
    videoTier: "basic", videoProgress: "scheduled" });
  await Promise.all([startBundleFilms(), startBundleFilms()]);
  assert.equal(calls.submissions.length, 3);
  calls.status = "COMPLETED";
  tick();
  await sweepFilms();
  await sweepFilms();
  await sweepFilms();
  assert.equal(calls.emails.length, 1);
  assert.match((await calls.emails[0].json()).text, /\/fr\/recover#/);
  assert.deepEqual(await status(), { legacy: false, status: "completed", offer: "video", removalRequested: false, projectId: id,
    videoTier: "basic", videoProgress: "ready" });
});

test("background completion recovers without a browser and sends a single private localized order link", async t => {
  const { post, calls, tick, receipts, poll, orderId } = await setup(t);
  const start = await post();
  assert.equal(start.status, 202);
  calls.status = "COMPLETED";
  calls.locale = "de";
  tick();
  await sweepFilms();
  assert.equal(calls.polls, 3);
  assert.equal(calls.submissions.length, 3);
  assert.equal((await (await poll()).json()).ready.length, 3);
  calls.emailFailed = true;
  await assert.rejects(sweepFilms(), /film_maintenance_failed/);
  calls.emailFailed = false;
  await sweepFilms();
  await sweepFilms();
  assert.equal(calls.emails.length, 2);
  assert.equal(calls.emails[0].headers.get("idempotency-key"), calls.emails[1].headers.get("idempotency-key"));
  const content = await calls.emails[1].json();
  assert.deepEqual(content.to, ["test@example.invalid"]);
  assert.match(content.subject, /Videoszenen/);
  assert.match(content.text, /\/de\/recover#.{43}/);
  assert.doesNotMatch(JSON.stringify(content), /fal\.media|queue\.fal|test-fal-key/);
  const row = receipts.get("video_scene:" + orderId + ":0")!;
  assert.equal(row.event_name, "video_complete");
  row.created_at = "2025-01-01T00:00:00Z";
  await sweepFilms();
  assert.equal(row.event_name, "video_expired");
  assert.deepEqual(row.properties, {});
  assert.equal(calls.submissions.length, 3);
  assert.equal((await post({ id: randomUUID() })).status, 409);
});

test("unauthorized media hosts are never sent bearer credentials", async t => {
  const { post, calls, tick, poll } = await setup(t);
  await post();
  calls.status = "COMPLETED";
  calls.result = "https://example.invalid/files/test.mp4";
  tick();
  assert.equal((await poll()).status, 422);
  assert.equal(calls.downloads.length, 0);
});

test("lowering the daily ceiling cannot release already spent money to a new film", async t => {
  const { calls, capacity, post } = await setup(t);
  calls.tier = "basic";
  calls.books = 980;
  calls.limit = 1000;
  assert.deepEqual(await (await capacity()).json(), { remaining: 2, reserved: 0 });
  assert.deepEqual(await (await post({ duration: "30" })).json(), { error: "capacity" });
  assert.equal(calls.submissions.length, 0);
  calls.limit = 900;
  assert.equal((await (await capacity()).json()).remaining, 0);
  calls.limit = 1040;
  assert.equal((await post({ duration: "30" })).status, 202);
  assert.equal((await (await capacity()).json()).remaining, 0);
});

test("a paid film reserves its entire cost once and leaves only unspent cents for books and admin", async t => {
  const { post, calls, tick, poll, another } = await setup(t);
  const { budgetSnapshot, utcDay } = await import("../lib/server/ai-budget");
  const limits = { dailyAi: 900, dailyVideos: 10 };
  calls.limit = 1000;
  calls.books = 280;
  assert.equal((await post({ duration: "120" })).status, 202);
  tick();
  await Promise.all([poll(), poll()]);
  assert.equal(calls.polls, 6);
  assert.equal(calls.submissions.length, 6);
  assert.deepEqual(await budgetSnapshot(limits, utcDay()), { admin: 0, customers: 72, pool: 280, books: 280, remaining: 0 });
  assert.deepEqual(await (await post({ id: randomUUID() }, origin, undefined, another)).json(), { error: "capacity" });
  assert.equal(calls.submissions.length, 6);
});

test("invalid requests, paused generation and exhausted video allocations never reach fal", async (t) => {
  const { post, calls, receipts } = await setup(t);
  assert.equal((await post({}, "https://elsewhere.invalid")).status, 403);
  assert.equal((await post({ permission: "no" })).status, 422);
  assert.equal((await post({ photo: new File(["invalid"], "pet.jpg") })).status, 422);
  assert.equal((await post({ model: "other/provider" })).status, 422);
  assert.equal((await post({ motion: "arbitrary" })).status, 422);
  assert.equal((await post({ ratio: "bad" })).status, 422);
  calls.paused = true;
  assert.equal((await post()).status, 503);
  calls.paused = false;
  calls.limit = 0;
  assert.equal((await post()).status, 429);
  calls.limit = 360;
  calls.counters.set("video:daily", 5);
  assert.deepEqual(await (await post()).json(), { error: "capacity" });
  process.env.ENABLE_VIDEOS = "false";
  assert.equal((await post()).status, 503);
  assert.equal(calls.submissions.length, 0);
  assert.equal(receipts.size, 0);
});

test("uncertain submission never retries and expired video handles cannot be replayed", async (t) => {
  const { post, calls } = await setup(t);
  calls.lost = true;
  assert.deepEqual(await (await post()).json(), { error: "unconfirmed" });
  assert.equal((await post()).status, 409);
  assert.equal(calls.submissions.length, 3);
  const { videoTicket, videoForTicket } = await import("../lib/server/video");
  const now = Date.now();
  const id = randomUUID();
  const ticket = videoTicket("owner", id, now);
  assert.equal(videoForTicket("owner", ticket, now).id, id);
  assert.throws(() => videoForTicket("owner", ticket, now + 1_800_000), /expired/);
  assert.throws(() => videoForTicket("owner", ticket.replace(id, randomUUID()), now), /notFound/);
  const { splitAiBudget } = await import("../lib/server/config");
  assert.deepEqual(splitAiBudget(15000), { dailyAi: 14900, dailyVideos: 10 });
  assert.deepEqual(splitAiBudget(555), { dailyAi: 505, dailyVideos: 5 });
});

test("all languages, story chapter boundaries, subtitle controls and plan budgets", () => {
  for (const locale of locales) {
    const line = { locale, lines: ["Once", "Together"], title: "Milo", ...sharedMovie() };
    const speech = voiceInput(line, 0);
    assert.equal(speech.language_code, locale.split("-")[0]);
    assert.equal(speech.voice, "Rachel");
    assert.equal(speech.next_text, "Together");
    assert.equal(voiceInput({ ...line, voice: "deep" }, 1).voice, "Daniel");
  }
  for (const duration of ["60", "120"] as const) {
    const { count, seconds, cents } = filmSpec(duration, true);
    assert.equal(count, Number(duration) / 10);
    assert.equal(seconds, 10);
    assert.equal(count * cents, Number(duration) * 6);
    const pages = Array.from({ length: count === 6 ? 18 : 24 }, (_, i) => ({ number: i + 1, text: String(i), dialogue: "" }));
    const book = { pages, title: "Hello", locale: "en" as const };
    const groups = chapters(book, count);
    assert.deepEqual(groups.flatMap(g => g.pages), pages);
    assert.equal(groups.at(-1)?.frame, pages.length);
    assert.equal(groups[0].frame, 1);
    assert.throws(() => chapters({ ...book, pages: pages.slice(1) }, count));
    assert.ok(movieBudget(duration, "solo-voice").units > movieBudget(duration, "book-voice").units);
    assert.ok(movieBudget(duration, "book-voice").units > movieBudget(duration).units);
  }
});

test("premium bundle waits for the delivered comic, uses its original pages and protects all 12 voice clips", async t => {
  const { id, orderId, calls, sessions, receipts, tick, poll, post } = await setup(t);
  calls.orderStatus = "generating";
  calls.pets = 5;
  calls.locale = "de";
  const owner = tokenHash(sessions.get("pawstory_session")!);
  await recordOffer(orderId, "de", "premium", false, 5);
  await bindBundleVideo(orderId, owner, "network", false, { ...selected(), id, motion: "tilt", customMotion: undefined, story: sharedMovie() });
  await startBundleFilms();
  assert.equal(calls.submissions.length, 0);
  assert.equal(calls.scripts.length, 0);
  assert.equal(await videoProgress(orderId), "scheduled");
  calls.orderStatus = "completed";
  receipts.get("video_setup:" + orderId)!.properties!.next = 0;
  await Promise.all([startBundleFilms(), startBundleFilms()]);
  assert.equal(calls.scripts.length, 1);
  assert.match(calls.scripts[0], /Original story page 24/);
  assert.match(calls.scripts[0], /de-DE/);
  assert.equal(calls.groupReads, 0);
  assert.deepEqual(calls.frames.sort((a,b) => a-b), [1,4,6,8,10,12,14,16,18,20,22,24]);
  assert.equal(calls.submissions.length, 24);
  const shots = calls.submissions.filter(r => r.url.includes("ltx-2.3"));
  assert.equal(shots.length, 12);
  const last = await shots[11].json();
  assert.equal(last.duration, 10);
  assert.match(last.prompt, /Milo explores patch 11/);
  assert.match(last.prompt, /illustration/);
  assert.ok(!("end_image_url" in last));
  calls.status = "COMPLETED";
  tick();
  await sweepFilms();
  const state = await (await poll()).json();
  assert.equal(state.screenplay.title, "Milo and friends");
  assert.equal(state.ready.length, 12);
  assert.equal(state.screenplay.lines.length, 12);
  assert.doesNotMatch(JSON.stringify(state), /fal\.media|queue\.fal|still.jpg/);
  const audio = (index: number) => movie(new Request(origin, { headers: {
    "x-pawstory-order": orderId, "x-pawstory-draft": id, "x-pawstory-scene": String(index), "x-pawstory-narration": "1",
  } }));
  assert.equal((await audio(11)).headers.get("content-type"), "audio/mpeg");
  assert.equal((await audio(12)).status, 422);
  assert.equal((await poll(id, undefined, 11)).headers.get("content-type"), "video/mp4");
  assert.equal((await post({ motion: "tilt", duration: "120", story: JSON.stringify(sharedMovie()) }, origin, undefined, orderId, undefined, true)).status, 409);
  sessions.clear();
  assert.equal((await audio(11)).status, 403);
});

for (const mode of ["customer", "admin"] as const) {
  test(mode + " Premium movie uses all five private photos in 12 scenes without a comic", async t => {
    const { calls, sessions, post, id, orderId, poll, tick, check } = await setup(t);
    calls.tier = "premium";
    calls.pets = 5;
    calls.orderStatus = "paid";
    const companions = Array.from({ length: 4 }, (_, index) => ({
      name: "Luna" + index, species: "cat" as const, personality: "curious",
    }));
    const profile = { ...newProfile("de"), name: "Milo", adventure: "birthday" as const, companions };
    const story = { voice: "warm" as const, subtitles: true, profile };
    let admin: string | undefined;
    if (mode === "admin") {
      sessions.set("pawstory_admin_session", createAdminCookie(founder));
      const { tests } = await (await adminPlans()).json();
      const send = (plan: string, count: number) => post({
        duration: "120", motion: "tilt", story: JSON.stringify(story),
      }, origin, undefined, "", plan, false, count);
      const plan = (tier: string) => tests.find((item: { tier: string }) => item.tier === tier).id as string;
      admin = plan("premium");
      assert.equal((await send(plan("basic"), 4)).status, 422);
      assert.equal((await send(admin, 3)).status, 422);
      assert.equal(calls.submissions.length, 0);
      assert.equal((await send(admin, 4)).status, 202);
      assert.equal(calls.orderReads + calls.testOrders.length, 0);
      assert.ok(![...calls.counters.keys()].some(key => /^video:(?:session|ip|daily)/.test(key)));
    } else {
      await recordOffer(orderId, "de", "video", false, 5, "premium");
      assert.equal((await (await check()).json()).groupSize, 5);
      await bindBundleVideo(orderId, tokenHash(sessions.get("pawstory_session")!), "net", false, {
        ...selected(), id, duration: "120", ratio: "auto", motion: "tilt", customMotion: undefined, story,
      });
      await startBundleFilms();
    }
    assert.equal(calls.groupReads + calls.books, 0);
    assert.equal(calls.scripts.length, 1);
    assert.match(calls.scripts[0], /Luna3/);
    assert.equal(calls.submissions.length, 24);
    const frames = calls.submissions.filter(req => req.url.endsWith("/fixture"));
    assert.equal(frames.length, 12);
    for (const frame of frames) {
      const request = await frame.json();
      assert.equal(request.image_urls.length, 5);
      assert.match(request.prompt, /exactly 5 pets together/);
    }
    calls.status = "COMPLETED";
    tick();
    await poll(id, admin);
    const shots = calls.submissions.filter(req => req.url.includes("ltx-2.3"));
    assert.equal(shots.length, 12);
    const animation = await shots[0].json();
    assert.equal(animation.resolution, "1080p");
    assert.match(animation.prompt, /exactly 5 pets together/);
  });
}

test("admin standalone movie renders its own cinematic shots once, without payments, mail or a customer allowance", async t => {
  const { calls, sessions, post, id, poll, tick } = await setup(t);
  calls.tier = "basic";
  sessions.set("pawstory_admin_session", createAdminCookie(founder));
  const { tests } = await (await adminPlans()).json();
  const admin = tests.find((plan: { tier: string }) => plan.tier === "basic").id;
  const profile = { ...newProfile("pt-br"), name: "Milo", toy: "ball", adventure: "original", idea: "A ball rolls to the moon" };
  const send = (story: object) => post({ motion: "tilt", story: JSON.stringify(story) }, origin, undefined, "", admin);
  const settings = { voice: "off", subtitles: true, profile };
  assert.equal((await send({ ...settings, voice: "cloned" })).status, 422);
  assert.equal((await send({ ...settings, profile: { ...profile, idea: "" } })).status, 422);
  assert.equal((await send({ ...settings, prompt: "replace" })).status, 422);
  assert.equal(calls.submissions.length, 0);
  assert.equal((await send(settings)).status, 202);
  assert.match(calls.scripts[0], /A ball rolls to the moon/);
  assert.match(calls.scripts[0], /single achievable task/);
  assert.match(calls.scripts[0], /customer's safe idea as the primary plot/);
  assert.doesNotMatch(calls.scripts[0], /costume accessory/);
  assert.match(calls.scripts[0], /pt-BR/);
  assert.equal(calls.submissions.length, 6);
  assert.ok(calls.submissions.every(r => r.url.endsWith("/fixture")));
  assert.equal((await calls.submissions[0].json()).aspect_ratio, "9:16");
  calls.status = "COMPLETED";
  tick();
  await Promise.all([poll(id, admin), sweepFilms()]);
  assert.equal(calls.submissions.length, 12);
  tick();
  const film = await (await poll(id, admin)).json();
  assert.equal(film.screenplay.voice, "off");
  assert.equal(film.screenplay.continuous, true);
  assert.deepEqual(film.ready, [0,1,2,3,4,5]);
  assert.equal(calls.emails.length + calls.orderReads + calls.testOrders.length, 0);
  assert.ok(![...calls.counters.keys()].some(k => /^video:(?:session|ip|daily)/.test(k)));
  assert.equal((await send(settings)).status, 429);
  assert.equal(calls.submissions.length, 12);
});

test("Mini grants just 30 seconds for paid and founder movies and keeps legacy motion separate", async t => {
  const { calls, sessions, orderId, check, post } = await setup(t);
  calls.tier = "basic";
  await recordOffer(orderId, "en", "video", false, 1, "short");
  assert.equal((await (await check()).json()).tier, "short");
  await assert.rejects(recordOffer(orderId, "en", "video", true, 1, "basic"), /checkoutActive/);
  const story = JSON.stringify({ ...sharedMovie(), profile: { ...newProfile("en"), name: "Milo", adventure: "birthday" } });
  for (const duration of ["60", "120"]) assert.equal((await post({ duration, motion: "tilt", story })).status, 403);
  assert.equal((await post({ duration: "30" })).status, 403);
  sessions.set("pawstory_admin_session", createAdminCookie(founder));
  const { tests } = await (await adminPlans()).json();
  const admin = tests.find((plan: { tier: string }) => plan.tier === "short").id;
  assert.equal((await post({ duration: "30", motion: "tilt", story }, origin, undefined, "", admin)).status, 202);
  assert.match(calls.scripts[0], /exactly 3 consecutive/);
  assert.equal(calls.submissions.filter(r => r.url.endsWith("/fixture")).length, 3);
  assert.equal(calls.emails.length + calls.testOrders.length, 0);
});

test("a deferred book movie enforces entitlements and accepts only the owned comic as its source", async t => {
  const { post, calls, orderId, check } = await setup(t);
  calls.tier = "basic";
  calls.pets = 2;
  await recordOffer(orderId, "en", "bundle", false, 2);
  assert.equal((await (await check()).json()).bookReady, true);
  const body = { motion: "tilt", story: JSON.stringify({ ...sharedMovie(), profile: { ...newProfile("en"), name: "Other", idea: "A hidden island" } }) };
  assert.equal((await post(body, origin, undefined, orderId, undefined, true)).status, 422);
  body.story = JSON.stringify({ voice: "off", subtitles: false });
  assert.equal((await post(body)).status, 422);
  assert.equal((await post(body, origin, undefined, orderId, undefined, true)).status, 202);
  assert.equal(calls.submissions.length, 6);
  assert.equal(calls.frames.length, 6);
  assert.match(calls.scripts[0], /Original story page 18/);
});

for (const [duration, chapters] of [["30", 3], ["60", 6]] as const) {
  test(duration + "s paid movie waits for payment, keeps setup sealed, completes speech and animation once and sends a single notification", async t => {
    const { calls, id, orderId, sessions, receipts, tick, poll } = await setup(t);
    calls.tier = "basic";
    calls.orderStatus = "awaiting_payment";
    calls.paidAt = null;
    calls.locale = "fr";
    const profile = { ...newProfile("fr"), name: "Lune", memory: "a private memory", adventure: "birthday" as const, idea: "Le ruban violet" };
    const movieTier = duration === "30" ? "short" : undefined; // Older standard orders omitted the marker.
    await recordOffer(orderId, "fr", "video", false, 1, movieTier);
    await bindBundleVideo(orderId, tokenHash(sessions.get("pawstory_session")!), "net", false, {
      ...selected(), id, duration, ratio: "auto", motion: "tilt", customMotion: undefined,
      story: { voice: "deep", subtitles: false, profile },
    });
    assert.doesNotMatch(JSON.stringify(receipts.get("video_setup:" + orderId)), /Lune|private memory|ruban violet|profile/);
    await startBundleFilms();
    assert.equal(calls.scripts.length + calls.submissions.length, 0);
    calls.orderStatus = "paid";
    calls.paidAt = "2026-12-01";
    await Promise.all([startBundleFilms(), startBundleFilms()]);
    assert.equal(calls.scripts.length, 1);
    assert.match(calls.scripts[0], /Le ruban violet/);
    assert.match(calls.scripts[0], /birthday surprise/i);
    assert.equal(calls.submissions.length, 2 * chapters);
    assert.equal((await calls.submissions[0].json()).aspect_ratio, "9:16");
    const voice = await calls.submissions.find(r => r.url.includes("elevenlabs"))!.json();
    assert.deepEqual([voice.voice, voice.language_code, voice.enable_safety_checker], ["Daniel", "fr", true]);
    assert.doesNotMatch(JSON.stringify(voice), /private memory/);
    calls.status = "COMPLETED";
    tick();
    await sweepFilms();
    assert.equal(calls.submissions.length, 3 * chapters);
    const shot = await calls.submissions.at(-1)!.json();
    assert.equal(shot.resolution, "1080p");
    assert.equal(shot.duration, 10);
    assert.equal(await videoProgress(orderId), "rendering");
    assert.equal(calls.emails.length, 0);
    tick();
    await Promise.all([sweepFilms(), poll()]);
    assert.equal(await videoProgress(orderId), "ready");
    const { screenplay, ready } = await (await poll()).json();
    assert.equal(screenplay.lines[0], voice.text);
    assert.equal(screenplay.subtitles, false);
    assert.equal(ready.length, chapters);
    await sweepFilms();
    await sweepFilms();
    assert.equal(calls.emails.length, 1);
    assert.equal(calls.submissions.length, 3 * chapters);
  });
}

test("full movie order renders four distinct stories and six protected backstage photos under one paid claim", async t => {
  const { calls, id, orderId, sessions, tick, poll } = await setup(t);
  calls.tier = "basic";
  calls.locale = "fr";
  calls.orderStatus = "paid";
  const extras = { photos: true, films: ["boat","key","rocket"] as ("boat"|"key"|"rocket")[] };
  const profile = { ...newProfile("fr"), name: "Lune", gender: "girl" as const, breed: "Corgi", birthDate:"2022-04-28",
    look: { size:"small", build:"slim", tail:"curled", curl:"tight" } as const,
    adventure: "human-birthday" as const, concept: "cake" as const,
    gift: { recipient:"friend" as const, occasion:"celebration" as const, message:"Private note" } };
  await recordOffer(orderId,"fr","video",false,1,"short",extras);
  await assert.rejects(recordOffer(orderId,"fr","video",true,1,"short",{ ...extras, comic:true }), /checkoutActive/);
  await assert.rejects(recordOffer(orderId,"fr","video",true,1,"short",{ ...extras, photos:false }));
  await bindBundleVideo(orderId,tokenHash(sessions.get("pawstory_session")!),"net",false,{
    ...selected(), id, extras, motion:"tilt", duration:"30", customMotion:undefined,
    story:{ profile, voice:"deep", subtitles:true },
  });
  await Promise.all([startBundleFilms(),startBundleFilms()]);
  assert.equal(calls.scripts.length,4);
  for (const match of [/birthday cake/i, /paper boat/i, /little key/i, /stranded rocket/i])
    assert.equal(calls.scripts.filter(s => match.test(s)).length,1);
  for (const script of calls.scripts) {
    assert.match(script,/Corgi/);
    assert.match(script,/small for a dog, slim build, tightly curled tail/);
    assert.doesNotMatch(script,/Private note/);
  }
  assert.equal(calls.submissions.length,30);
  const artwork = (await Promise.all(calls.submissions.map(req=>req.clone().json()))).filter(data=>data.prompt);
  assert.equal(artwork.length,18);
  for (const still of artwork) assert.match(still.prompt,/small for a dog, slim build, tightly curled tail/);
  const pending = await (await poll()).json();
  assert.deepEqual(pending.ready,[]);
  assert.equal(pending.extraScripts,undefined);
  calls.status="COMPLETED";
  tick();
  await sweepFilms();
  assert.equal(calls.submissions.length,42);
  for (const still of artwork.slice(0, 12)) {
    assert.match(still.prompt, /Photoreal live-action/);
    assert.match(still.prompt, /willow on the left/);
  }
  const takes = await Promise.all(calls.submissions.slice(30).map(req=>req.clone().json()));
  assert.equal(new Set(takes.map(shot=>shot.image_url)).size,12);
  for (const [index, shot] of takes.entries()) {
    assert.equal(shot.duration, 10);
    assert.equal(shot.fps, 25);
    assert.equal(shot.resolution, "1080p");
    assert.equal(shot.enable_safety_checker,true);
    assert.match(shot.prompt,/live-action/);
    assert.match(shot.prompt,/willow on the left/);
    assert.doesNotMatch(shot.prompt,/illustration|costumes/);
    if (index%3 === 2) {
      assert.ok(!("end_image_url" in shot), "do not bridge independent films");
      assert.doesNotMatch(shot.prompt,/Arrive at this pose/);
      assert.match(shot.prompt,/Finish the task/);
    } else {
      assert.equal(shot.end_image_url,takes[index+1].image_url);
      assert.ok(shot.prompt.includes("Arrive at this pose: A new garden, scene " + ((index%3)+1)));
    }
  }
  assert.equal(calls.emails.length,0);
  tick();
  await sweepFilms();
  await sweepFilms();
  assert.equal(calls.emails.length,1);
  const status = await (await poll()).json();
  assert.equal(status.photoCount,6);
  assert.equal(status.screenplay.continuous,true);
  assert.equal(status.extraScripts.every((s:{ continuous?:boolean })=>s.continuous),true);
  assert.doesNotMatch(JSON.stringify(status),/willow|data:image/);
  assert.equal(new Set([status.screenplay.title,...status.extraScripts.map((s: { title: string })=>s.title)]).size,4);
  assert.deepEqual(status.ready,[0,1,2]);
  assert.doesNotMatch(JSON.stringify(status),/fal.media|request_id/);
  const media = (i:number, headers:Record<string,string>) => movie(new Request("https://example.invalid/api/video/film",{
    headers:{ "x-pawstory-order":orderId, "x-pawstory-draft":id, "x-pawstory-scene":String(i), ...headers },
  }));
  const photo = await media(5,{"x-pawstory-photo":"1"});
  assert.equal(photo.status,200);
  assert.equal(photo.headers.get("content-type"),"image/jpeg");
  assert.equal((await sharp(Buffer.from(await photo.arrayBuffer())).metadata()).format,"jpeg");
  assert.equal((await media(6,{"x-pawstory-photo":"1"})).status,404);
  assert.equal((await media(11,{})).headers.get("content-type"),"video/mp4");
  assert.equal((await media(11,{"x-pawstory-narration":"1"})).headers.get("content-type"),"audio/mpeg");
  assert.equal((await media(12,{})).status,422);
  assert.equal((await media(1,{"x-pawstory-photo":"1","x-pawstory-narration":"1"})).status,422);
  calls.paidAt=null;
  assert.equal((await media(0,{"x-pawstory-photo":"1"})).status,403);
});

test("selected movie follows the source, gates downloads and email, and re-edits only the wrong action under concurrent polls", async t => {
  const { calls, id, orderId, sessions, tick, poll, receipts } = await setup(t);
  calls.tier = "basic";
  calls.orderStatus = "paid";
  calls.reviews.push("action");
  const extras = {photos:true,films:["boat" as const]};
  const profile = { ...newProfile("en"), name:"Poppy", concept:"catch-sun" as const, adventure:"first-adventure" as const,
    gift:{recipient:"friend" as const,occasion:"everyday" as const,message:"For my friend"} };
  await recordOffer(orderId,"en","video",false,1,"short",extras);
  await bindBundleVideo(orderId,tokenHash(sessions.get("pawstory_session")!),"net",false,{
    ...selected(), id, extras, motion:"tilt", duration:"30", customMotion:undefined,
    story:{profile,voice:"warm",subtitles:true},
  });
  await Promise.all([startBundleFilms(),startBundleFilms()]);
  const edits = () => calls.submissions.filter(request=>request.url.endsWith("/video-to-video/edit"));
  assert.equal(edits().length,3);
  assert.equal(calls.scripts.length,1); // The separately purchased boat, never the selected film
  const payloads = await Promise.all(edits().map(request=>request.clone().json()));
  for (const [i,request] of edits().entries()) {
    assert.equal(request.url,"https://queue.fal.run/fal-ai/kling-video/o3/pro/video-to-video/edit");
    assert.equal(request.headers.get("x-fal-store-io"),"0");
    assert.equal(JSON.parse(request.headers.get("x-fal-object-lifecycle-preference")!).initial_acl.default,"hide");
    assert.equal(payloads[i].video_url,"https://www.mypawstory.app/motion/v1/catch-sun-"+(i+1)+".mp4");
    assert.deepEqual(payloads[i].image_urls,payloads[0].image_urls);
    assert.doesNotMatch(payloads[i].prompt,/For my friend/);
  }
  assert.equal(calls.temporary,false);
  assert.doesNotMatch(JSON.stringify([...receipts.values()]),/data:image/);
  calls.status="COMPLETED";
  tick();
  await sweepFilms(); // animate the extra
  tick();
  await sweepFilms(); // poll the extra and queue inspection
  assert.equal((await poll(id,undefined,0)).status,404);
  assert.deepEqual((await (await poll()).json()).ready,[]);
  assert.equal(calls.emails.length,0);
  tick();
  await Promise.all([sweepFilms(),poll()]);
  assert.equal(calls.checks,1);
  assert.equal(edits().length,4);
  const correction = await edits()[3].clone().json();
  assert.equal(correction.video_url,payloads[1].video_url);
  assert.deepEqual(correction.image_urls,payloads[1].image_urls);
  assert.match(correction.prompt,/contact points/);
  assert.equal(calls.emails.length,0);
  assert.equal((await poll(id,undefined,2)).status,404);
  tick();
  await sweepFilms();
  tick();
  const status = await (await poll()).json();
  assert.deepEqual(status.ready,[0,1,2]);
  assert.equal(status.screenplay.star,"Poppy");
  assert.match(status.screenplay.lines[0],/Poppy/);
  assert.equal(status.photoCount,6);
  assert.equal(status.extraScripts.length,1);
  assert.doesNotMatch(JSON.stringify(status),/fal.media|request_id|data:image|retried/);
  assert.equal((await poll(id,undefined,1)).status,200);
  assert.equal(calls.checks,2);
  await sweepFilms();
  await sweepFilms();
  assert.equal(calls.emails.length,1);
  assert.equal(edits().length,4);
});

async function testCat(t:TestContext) {
  const suite = await setup(t);
  const {calls, sessions, post} = suite;
  calls.tier = "basic";
  sessions.set("pawstory_admin_session",createAdminCookie(founder));
  const { tests } = await (await adminPlans()).json();
  const admin = tests.find((plan:{tier:string})=>plan.tier==="short").id;
  const profile = {...newProfile("es-es"),name:"Luna",species:"cat",concept:"room-for-two",adventure:"favorite-person"};
  const result = await post({motion:"tilt",duration:"30",story:JSON.stringify({voice:"off",subtitles:true,profile})},origin,undefined,"",admin);
  assert.equal(result.status,202);
  assert.equal(calls.submissions.length,3);
  assert.equal(calls.temporary,true);
  calls.status="COMPLETED";
  return {...suite,admin};
}

test("free admin cat test holds a repeated identity mismatch, never resubmits or exposes a scene",async t=>{
  const {calls,tick,poll,id,admin} = await testCat(t);
  calls.reviews.push("identity","identity");
  for(let i=0;i<4;i++) {tick(); await sweepFilms();}
  for(let i=0;i<2;i++) {
    const response = await poll(id,admin);
    assert.equal(response.status,422);
    assert.equal((await response.json()).error,"qualityHold");
    tick();
    await sweepFilms();
  }
  assert.equal((await poll(id,admin,1)).status,422);
  assert.equal(calls.checks,2);
  assert.equal(calls.submissions.length,4);
  assert.equal(calls.temporary,false);
  assert.equal(calls.emails.length,0);
  assert.equal(calls.orderReads,0);
  assert.equal(calls.testOrders.length,0);
});

test("damaged output cannot bypass review or the admin AI budget",async t=>{
  const {calls,tick,poll,id,admin} = await testCat(t);
  calls.clipped=true;
  calls.limit=0;
  tick();
  await sweepFilms();
  tick();
  await sweepFilms();
  assert.equal((await (await poll(id,admin)).json()).error,"qualityHold");
  assert.equal(calls.checks,0);
  assert.equal(calls.submissions.length,3);
  assert.equal(calls.temporary,false);
});

test("an unavailable inspector retries only the inspection and never auto-approves a paid film",async t=>{
  const {calls,id,orderId,sessions,tick,poll} = await setup(t);
  calls.tier="basic";
  calls.orderStatus="paid";
  const profile={...newProfile("en"),name:"Poppy",concept:"red-stage" as const,adventure:"birthday" as const};
  await recordOffer(orderId,"en","video",false,1,"short");
  await bindBundleVideo(orderId,tokenHash(sessions.get("pawstory_session")!),"net",false,{
    ...selected(),id,motion:"tilt",duration:"30",customMotion:undefined,story:{profile,voice:"off",subtitles:true},
  });
  await startBundleFilms();
  calls.status="COMPLETED";
  calls.reviews.push("unavailable","unavailable");
  for(let i=0;i<4;i++){tick();await sweepFilms();}
  assert.equal(await videoProgress(orderId),"qualityHold");
  assert.equal((await poll(id,undefined,2)).status,422);
  assert.equal(calls.checks,2);
  assert.equal(calls.submissions.length,3);
  assert.equal(calls.emails.length,0);
});

test("a recovered inspection completes an admin movie with no new render, mail, checkout or customer quota",async t=>{
  const {calls,tick,poll,id,admin} = await testCat(t);
  calls.reviews.push("unavailable");
  for(let i=0;i<3;i++){ tick(); await sweepFilms(); }
  const result = await (await poll(id,admin)).json();
  assert.deepEqual(result.ready,[0,1,2]);
  assert.equal(result.screenplay.locale,"es-es");
  assert.match(result.screenplay.lines[0],/Luna/);
  assert.equal(calls.checks,2);
  assert.equal(calls.submissions.length,3);
  assert.equal(calls.emails.length,0);
  assert.equal(calls.orderReads,0);
  assert.equal(calls.temporary,false);
  assert.ok(![...calls.counters.keys()].some(k=>/^video:(session|ip):/.test(k)));
});

test("a request to delete the original photo stops a scheduled gallery review before sending images",async t=>{
  const {calls,id,orderId,sessions,tick} = await setup(t);
  calls.tier="basic";
  calls.orderStatus="paid";
  const profile={...newProfile("en"),name:"Poppy",concept:"red-stage" as const,adventure:"birthday" as const};
  await recordOffer(orderId,"en","video",false,1,"short");
  await bindBundleVideo(orderId,tokenHash(sessions.get("pawstory_session")!),"net",false,{
    ...selected(),id,motion:"tilt",duration:"30",customMotion:undefined,story:{profile,voice:"off",subtitles:true},
  });
  await startBundleFilms();
  calls.status="COMPLETED";
  tick();
  await sweepFilms();
  calls.deleted=true;
  tick();
  await sweepFilms();
  assert.equal(await videoProgress(orderId),"qualityHold");
  assert.equal(calls.checks,0);
  assert.equal(calls.submissions.length,3);
  assert.equal(calls.emails.length,0);
});
