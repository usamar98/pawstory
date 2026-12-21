import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test, type TestContext } from "node:test";
import headers from "next/headers";
import sharp from "sharp";
import { includedDurations, motionLimit, videoMotions } from "../lib/video";
import { tokenHash } from "../lib/server/security";
import { createAdminCookie } from "../lib/server/admin";
import { GET as adminPlans } from "../app/api/admin/video/route";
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
    ENABLE_VIDEOS: "", ENABLE_PREVIEWS: "true", DAILY_AI_CENTS: "15000", DAILY_VIDEO_CENTS: "100",
    VIDEO_SESSION_LIMIT: "2", VIDEO_IP_LIMIT: "3", PREVIEW_SESSION_LIMIT: "2", PREVIEW_IP_LIMIT: "8",
    ADMIN_EMAILS: founder.email, NEXT_PUBLIC_ENABLE_ULTIMATE: "false", ENABLE_CHECKOUT: "false",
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
  function post(overrides: Record<string, string | File> = {}, from = origin, next?: string, order = orderId, adminTest?: string) {
    const body = new FormData();
    for (const [key, value] of Object.entries({ id, photo, permission: "yes", motion: "run", ratio: "9:16", ...overrides })) {
      body.set(key, value);
    }
    return route.POST(new Request(origin + "/api/video", { method: "POST", headers: {
      origin: from, ...(order && { "x-pawstory-order": order }), ...(next && { "x-pawstory-next": next }),
      ...(adminTest && { "x-pawstory-admin-video": adminTest }),
    }, body }));
  }
  function poll(ticket: string) {
    return route.GET(new Request(origin + "/api/video", { headers: { "x-pawstory-video": ticket } }));
  }
  const calls = {
    credential: { ...founder }, disabled: [] as string[], orderReads: 0,
    tier: "premium", paidAt: "2026-12-01" as string | null, orderStatus: "completed", admin: false, deleted: false,
    submissions: [] as Request[], polls: 0, downloads: [] as Request[], counters: new Map<string, number>(),
    status: "IN_QUEUE", result: "https://v3b.fal.media/files/b/test/movie.mp4",
    paused: false, lost: false, limit: 15_000, failed: false,
    books: 0, falCents: 10_000 as number | null, billingReads: 0, billingAuth: "",
  };
  const jobs = new Set<string>();
  const receipts = new Map<string, { id: number; event_name: string; created_at: string }>();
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
        (filter === "like.video:admin-film:%" && key.startsWith("video:admin-film:"))).map(([, hits]) => ({ hits })));
    }
    if (endpoint.pathname === "/rest/v1/admin_credentials") {
      return Response.json(equals("email") === calls.credential.email ? [calls.credential] : []);
    }
    if (endpoint.pathname === "/rest/v1/order_access_tokens") {
      const valid = equals("order_id") === orderId && equals("token_hash") === tokenHash(recoveredToken)
        && endpoint.searchParams.get("expires_at")?.startsWith("gt.");
      return Response.json(valid ? [{ order_id: orderId }] : []);
    }
    if (endpoint.pathname === "/rest/v1/orders") {
      calls.orderReads++;
      const selected = equals("id")!;
      return Response.json([orderId, another].includes(selected) ? [{
        id: selected, locale: "en", tier: calls.tier, status: calls.orderStatus, paid_at: calls.paidAt, project_id: id,
        is_admin_test: calls.admin, email: "test@example.invalid",
      }] : []);
    }
    if (endpoint.pathname === "/rest/v1/story_projects")
      return Response.json([{ session_hash: tokenHash(browser), deleted_at: calls.deleted ? "2026-12-02" : null }]);
    if (endpoint.pathname === "/rest/v1/analytics_events") {
      if (request.method === "POST") {
        const row = await request.json();
        if (receipts.has(row.dedupe_key)) return Response.json({ code: "23505" }, { status: 409 });
        const receipt = { ...row, id: serial++, created_at: new Date().toISOString() };
        receipts.set(row.dedupe_key, receipt);
        return Response.json(receipt, { status: 201 });
      }
      const match = [...receipts.entries()].find(([key, row]) =>
        (!equals("dedupe_key") || key === equals("dedupe_key")) && (!equals("id") || row.id === Number(equals("id"))));
      if (request.method === "GET") return Response.json(match ? [match[1]] : []);
      if (request.method === "PATCH" && match) {
        match[1].event_name = (await request.json()).event_name;
        return Response.json([match[1]]);
      }
      const cutoff = endpoint.searchParams.get("created_at")?.slice(3);
      if (request.method === "DELETE" && match && (!equals("event_name") || match[1].event_name === equals("event_name"))
        && (!cutoff || match[1].created_at < cutoff)) {
        receipts.delete(match[0]);
        return Response.json([match[1]]);
      }
      return Response.json([]);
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
      return Response.json({ request_id: job, status_url: url + "/status", response_url: url });
    }
    if (request.url.endsWith("/status") && jobs.has(request.url.slice(0, -7))) {
      calls.polls++;
      return Response.json({ status: calls.status, error: calls.failed ? "private provider error" : undefined });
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
  return { post, poll, sessions, calls, photo, check, orderId, another, receipts, recoveredToken, capacity, id };
}

test("founder tests require a current admin session at selection, submission and retrieval", async t => {
  const { calls, sessions, post, poll, receipts, orderId } = await setup(t);
  assert.deepEqual(await (await adminPlans()).json(), { tests: [] });
  const cookie = "pawstory_admin_session";
  sessions.set(cookie, createAdminCookie(founder, Date.now() - 9 * 3600_000));
  assert.deepEqual(await (await adminPlans()).json(), { tests: [] });
  sessions.set(cookie, createAdminCookie(founder));
  sessions.delete("pawstory_session");
  const response = await adminPlans();
  assert.match(response.headers.get("cache-control")!, /private, no-store/);
  const { tests } = await response.json();
  assert.deepEqual(tests.map((plan: { tier: string }) => plan.tier), ["basic", "premium"]);
  const [{ id: basic }, { id: premium }] = tests;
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
  const submitted = await post({}, origin, undefined, "", basic);
  assert.equal(submitted.status, 202);
  assert.ok(sessions.has("pawstory_session"));
  const { ticket } = await submitted.json();
  calls.status = "COMPLETED";
  sessions.delete(cookie);
  assert.equal((await poll(ticket)).status, 403);
  sessions.set(cookie, createAdminCookie(founder));
  calls.credential.password_hash = "replaced";
  assert.equal((await poll(ticket)).status, 403);
  assert.equal(calls.polls, 0);
  sessions.set(cookie, createAdminCookie(calls.credential));
  const done = await poll(ticket);
  assert.equal(done.status, 200);
  assert.equal(done.headers.get("content-type"), "video/mp4");
  assert.equal(done.headers.get("x-pawstory-next"), null);
  assert.equal(calls.orderReads, 0);
  assert.equal(receipts.size, 0);
  assert.equal(calls.counters.has("video:daily"), false);
});

test("a verified admin completes 36 scenes at exhausted customer limits and can start further tests", async t => {
  const { calls, sessions, post, poll, receipts, photo, capacity, id } = await setup(t);
  sessions.set("pawstory_admin_session", createAdminCookie(founder));
  process.env.NEXT_PUBLIC_ENABLE_ULTIMATE = "true";
  const { tests } = await (await adminPlans()).json();
  const [, { id: premium }, { id: ultimate }] = tests;
  process.env.NEXT_PUBLIC_ENABLE_ULTIMATE = "false";
  assert.equal((await post({}, origin, undefined, "", ultimate)).status, 403);
  const testScene = (index: string, next?: string, plan = premium) =>
    post({ duration: "180", index, ...(["5", "11", "17", "23", "29"].includes(index) && { anchor: photo }) }, origin, next, "", plan);
  calls.disabled = ["premium"];
  assert.equal((await testScene("0")).status, 503);
  calls.disabled = [];
  calls.paused = true;
  assert.equal((await testScene("0")).status, 503);
  calls.paused = false;
  assert.equal(calls.submissions.length, 0);
  calls.counters.set("video:daily", 10);
  process.env.VIDEO_SESSION_LIMIT = "0";
  process.env.VIDEO_IP_LIMIT = "0";
  calls.limit = 500;
  // Ten customer scenes already used before the owner lowered the daily budget.
  calls.books = 40;
  assert.deepEqual(await (await capacity(premium)).json(), { remaining: 36, reserved: 0, sceneCents: 10, falCents: 10000 });
  const first = await testScene("0");
  assert.equal(first.status, 202);
  assert.deepEqual(await (await testScene("0")).json(), { error: "sceneReplay" });
  const snapshot = await (await capacity(premium, id)).json();
  assert.equal(snapshot.remaining, 0);
  assert.equal(snapshot.reserved, 36);
  assert.equal(capacityProblem(snapshot, 35), undefined);
  calls.status = "COMPLETED";
  let next = (await poll((await first.json()).ticket)).headers.get("x-pawstory-next")!;
  assert.ok(next);
  process.env.NEXT_PUBLIC_ENABLE_ULTIMATE = "true";
  assert.equal((await testScene("1", next, ultimate)).status, 410);
  for (let index = 1; index < 36; index++) {
    const response = await testScene(String(index), next);
    assert.equal(response.status, 202, "scene " + (index + 1));
    if (index === 1) assert.deepEqual(await (await testScene("1", next)).json(), { error: "sceneReplay" });
    const delivered = await poll((await response.json()).ticket);
    assert.equal(delivered.status, 200);
    next = delivered.headers.get("x-pawstory-next")!;
    assert.equal(Boolean(next), index < 35);
  }
  assert.equal(calls.submissions.length, 36);
  assert.equal(calls.billingReads, 3);
  assert.deepEqual(await (await post({ id: randomUUID() }, origin, undefined, "", premium)).json(), { error: "adminBudget" });
  calls.limit = 15000;
  for (let n = 0; n < 13; n++) assert.equal((await post({ id: randomUUID() }, origin, undefined, "", premium)).status, 202);
  assert.equal(calls.counters.get("video:daily"), 10);
  assert.equal([...calls.counters.keys()].some(key => /^video:(session|ip|ingress|continuation):/.test(key)), false);
  assert.equal(calls.orderReads, 0);
  assert.equal(receipts.size, 0);
  assert.equal(calls.submissions.length, 49);
});

test("an existing admin film stopped at scene 11 can resume without a fresh customer slot", async t => {
  const { nextScene } = await import("../lib/server/video");
  const { calls, id, sessions, post, capacity } = await setup(t);
  sessions.set("pawstory_admin_session", createAdminCookie(founder));
  const { tests: [, { id: adminTest }] } = await (await adminPlans()).json();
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
  assert.deepEqual(await (await capacity()).json(), { remaining: 10, reserved: 0 });
  assert.equal(calls.billingReads, 0);
  sessions.set(cookie, createAdminCookie(founder));
  const { tests: [, { id }] } = await (await adminPlans()).json();
  const submit = () => post({ duration: "180" }, origin, undefined, "", id);
  calls.falCents = 359;
  const response = await capacity(id);
  assert.match(response.headers.get("cache-control")!, /private, no-store/);
  assert.equal(capacityProblem(await response.json(), 36), "falCredits");
  assert.equal(calls.billingAuth, "Key test-fal-key");
  process.env.FAL_BILLING_KEY = "test-read-only";
  assert.deepEqual(await (await submit()).json(), { error: "falCredits" });
  assert.equal(calls.billingAuth, "Key test-read-only");
  calls.falCents = 360;
  calls.books = 14541;
  assert.deepEqual(await (await submit()).json(), { error: "adminBudget" });
  assert.equal(calls.counters.size, 0);
  assert.equal(calls.submissions.length, 0);
  calls.books = 14540;
  calls.falCents = null;
  assert.equal((await (await capacity(id)).json()).falCents, null);
  assert.equal((await submit()).status, 202);
  assert.equal(calls.submissions[0].headers.get("authorization"), "Key test-fal-key");
  sessions.delete(cookie);
  assert.equal((await capacity(id)).status, 403);
  assert.deepEqual(await (await capacity()).json(), { remaining: 10, reserved: 0 });
});

test("competing admin films cannot reserve the same remaining budget", async t => {
  const { calls, sessions, post, receipts } = await setup(t);
  sessions.set("pawstory_admin_session", createAdminCookie(founder));
  const { tests: [, { id }] } = await (await adminPlans()).json();
  calls.books = 14540;
  const results = await Promise.all([1, 2].map(() => post({ id: randomUUID(), duration: "180" }, origin, undefined, "", id)));
  assert.deepEqual(results.map(r => r.status).sort(), [202, 429]);
  assert.deepEqual(await results.find(r => r.status === 429)!.json(), { error: "adminBudget" });
  assert.equal(receipts.size, 0);
  assert.equal(calls.submissions.length, 1);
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
  assert.equal(capacityProblem({ remaining: 1, reserved: 0 }, 36), undefined);
  assert.equal(capacityProblem({ remaining: 0, reserved: 0 }, 36), "capacity");
});

test("the editor distinguishes quota failures in all languages", async t => {
  let code = "";
  t.mock.method(globalThis, "fetch", async () => Response.json({ error: code }, { status: 429 }));
  const plan = { adminTest: "x", id: randomUUID(), motion: "run", ratio: "auto", duration: "180", index: 0 } as const;
  for (const key of ["sessionLimit", "networkLimit", "burstLimit", "sceneReplay", "adminBudget", "budgetBusy",
    "planDisabled", "generationPaused", "falCredits", "capacity"] as const) {
    code = key === "generationPaused" ? "paused" : key;
    await assert.rejects(startVideo(new File([], "pet.jpg"), plan, new AbortController().signal),
      error => error instanceof VideoError && error.reason === key);
    for (const locale of locales) assert.ok(editorText(locale)[key].length > 10);
  }
});

test("only the owner of a paid, active comic order can use its included video", async t => {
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
  const short = ["5", "10", "15", "20", "25", "30", "60"];
  assert.deepEqual(includedDurations("basic"), short);
  for (const tier of ["premium", "ultimate"] as const)
    assert.deepEqual(includedDurations(tier), [...short, "120", "180"]);
  for (const duration of ["120", "180"]) assert.equal((await post({ duration })).status, 403);
  assert.equal(receipts.size, 0);
  assert.equal(calls.submissions.length, 0);
  assert.deepEqual(await (await check(orderId)).json(), { tier: "basic", started: false });
  assert.equal((await post({ duration: "60" })).status, 202);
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
  assert.equal(calls.submissions.length, 1);
});

test("a failed first render releases the claim and a stale ticket cannot fulfill a replacement", async t => {
  const { post, poll, check, calls, receipts } = await setup(t);
  const first = await (await post()).json();
  calls.failed = true;
  calls.status = "COMPLETED";
  assert.equal((await poll(first.ticket)).status, 422);
  assert.equal(receipts.size, 0);
  assert.equal((await (await check()).json()).started, false);
  const second = await (await post({ id: randomUUID() })).json();
  calls.failed = false;
  assert.equal((await poll(first.ticket)).status, 410);
  assert.equal((await poll(second.ticket)).status, 200);
  assert.equal(receipts.size, 1);
});

test("one order can start only one movie across concurrent tabs, casing and day changes", async t => {
  const { post, poll, check, orderId, another, calls, receipts } = await setup(t);
  const ids = [randomUUID(), randomUUID()];
  const results = await Promise.all(ids.map((id, i) =>
    post({ id, duration: "15" }, origin, undefined, i ? orderId.toUpperCase() : orderId)));
  assert.deepEqual(results.map(r => r.status).sort(), [202, 409]);
  assert.equal(calls.submissions.length, 1);
  assert.deepEqual(await (await check()).json(), { tier: "premium", started: true });
  const winner = results.findIndex(r => r.status === 202);
  const { ticket } = await results[winner].json();
  calls.orderStatus = "refunded";
  assert.equal((await poll(ticket)).status, 403);
  assert.equal(calls.polls, 0);
  calls.orderStatus = "completed";
  calls.status = "COMPLETED";
  const next = (await poll(ticket)).headers.get("x-pawstory-next")!;
  assert.ok(next);
  assert.equal((await poll(ticket)).status, 200);
  const continuation = { id: ids[winner], duration: "15", index: "1" };
  assert.equal((await post(continuation, origin, next, another)).status, 410);
  assert.equal((await post(continuation, origin, next)).status, 202);
  for (const receipt of receipts.values()) receipt.created_at = "2025-01-01T00:00:00Z";
  calls.counters.clear();
  assert.equal((await post({ id: randomUUID() })).status, 409);
  assert.equal((await post({ duration: "10" }, origin, undefined, another)).status, 202);
  assert.equal(calls.submissions.length, 3);
});

test("a long movie requires each completed scene and spends one fal allowance per five seconds", async (t) => {
  const { post, poll, calls, photo, sessions } = await setup(t);
  const shots = { duration: "180" };
  for (const duration of ["-1", "0", "31", "600"]) assert.equal((await post({ duration })).status, 422);
  assert.equal((await post({ ...shots, index: "36" })).status, 422);
  assert.equal((await post({ ...shots, index: "1" })).status, 410);
  let next: string | undefined;
  const prompts = new Set();
  for (let index = 0; index <= 10; index++) {
    const fields = { ...shots, index: String(index), ...(index === 5 && { anchor: photo }) };
    if (index === 1) {
      assert.equal((await post({ ...fields, duration: "60" }, origin, next)).status, 410);
      assert.equal((await post({ ...fields, motion: "tilt" }, origin, next)).status, 410);
      const owner = sessions.get("pawstory_session")!;
      sessions.set("pawstory_session", "x".repeat(43));
      assert.equal((await post(fields, origin, next)).status, 403);
      sessions.set("pawstory_session", owner);
    }
    const r = await post(fields, origin, next);
    if (index === 10) {
      assert.deepEqual(await r.json(), { error: "capacity" });
      assert.deepEqual(await (await post(fields, origin, next)).json(), { error: "capacity" });
      break;
    }
    assert.equal(r.status, 202);
    const { ticket } = await r.json();
    assert.equal((await post(fields, origin, next)).status, 409);
    const input = await calls.submissions[index].json();
    prompts.add(input.prompt);
    assert.equal(!!input.end_image_url, index === 5);
    calls.status = "IN_PROGRESS";
    assert.equal((await poll(ticket)).headers.get("x-pawstory-next"), null);
    calls.status = "COMPLETED";
    const done = await poll(ticket);
    next = done.headers.get("x-pawstory-next")!;
    assert.ok(next);
  }
  assert.equal(prompts.size, 10);
  assert.equal(calls.submissions.length, 10);
  assert.equal(calls.counters.get("video:daily"), 10);
  assert.equal([...calls.counters.entries()].find(([k]) => k.startsWith("video:session:"))?.[1], 1);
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

test("only custom movements accept text and signed scene tickets bind it without carrying it", async t => {
  const { post, poll, calls } = await setup(t);
  const custom = { motion: "custom", duration: "30" };
  for (const customMotion of ["", "  ", "a", "https://example.com", "a".repeat(motionLimit + 1), "😀1234"]) {
    assert.equal((await post({ ...custom, customMotion })).status, 422);
  }
  assert.equal((await post(custom)).status, 422);
  assert.equal((await post({ motion: "spin", customMotion: "New action" })).status, 422);
  assert.equal(calls.submissions.length, 0);
  assert.equal(calls.counters.get("video:daily"), undefined);
  const customMotion = "Lève la patte, puis tourne la tête. " + "猫".repeat(132);
  const first = await post({ ...custom, customMotion });
  assert.equal(first.status, 202);
  const { ticket } = await first.json();
  assert.ok(ticket.length < 512);
  const payload = JSON.parse(Buffer.from(ticket.split(".")[2], "base64url").toString());
  assert.ok(payload.motionRef);
  assert.equal(payload.customMotion, undefined);
  const input = await calls.submissions[0].json();
  assert.ok(input.prompt.includes(customMotion));
  assert.ok(input.enable_safety_checker && input.enable_output_safety_checker);
  calls.status = "COMPLETED";
  const token = (await poll(ticket)).headers.get("x-pawstory-next")!;
  const more = { ...custom, index: "1" };
  assert.equal((await post({ ...more, customMotion: "Different movement" }, origin, token)).status, 410);
  assert.equal((await post({ ...more, customMotion }, origin, token)).status, 202);
  assert.ok((await calls.submissions[1].json()).prompt.includes(customMotion));
  assert.equal(calls.counters.get("video:daily"), 2);
});

test("one photo becomes a single safety-checked Wan request and the owner can poll and fetch a private MP4", async (t) => {
  const { post, poll, calls, sessions } = await setup(t);
  const started = await post();
  assert.equal(started.status, 202);
  const { ticket } = await started.json();
  assert.doesNotMatch(ticket, /http|test-fal-key/);
  assert.equal((await post()).status, 409);
  assert.equal(calls.submissions.length, 1);
  const request = calls.submissions[0];
  assert.equal(request.url, "https://queue.fal.run/fal-ai/wan/v2.2-a14b/image-to-video/turbo");
  assert.equal(request.headers.get("authorization"), "Key test-fal-key");
  assert.equal(request.headers.get("x-fal-no-retry"), "1");
  assert.equal(request.headers.get("x-fal-store-io"), "0");
  assert.match(request.headers.get("x-fal-object-lifecycle-preference")!, /hide/);
  const payload = await request.json();
  assert.match(payload.prompt, /runs playfully/);
  assert.equal(payload.enable_safety_checker && payload.enable_output_safety_checker, true);
  assert.equal(payload.resolution, "720p");
  assert.equal(payload.aspect_ratio, "9:16");
  assert.match(payload.image_url, /^data:image\/jpeg;base64,/);
  assert.equal((await sharp(Buffer.from(payload.image_url.split(",")[1], "base64")).metadata()).exif, undefined);
  const session = sessions.get("pawstory_session")!;
  sessions.set("pawstory_session", "x".repeat(43));
  assert.equal((await poll(ticket)).status, 404);
  sessions.set("pawstory_session", session);
  assert.equal((await poll(ticket + ".bad")).status, 404);
  assert.equal(calls.polls, 0);
  assert.deepEqual(await (await poll(ticket)).json(), { status: "queued" });
  calls.status = "IN_PROGRESS";
  assert.deepEqual(await (await poll(ticket)).json(), { status: "generating" });
  calls.status = "COMPLETED";
  calls.paused = true; // Pausing new jobs should never block already-paid results.
  const complete = await poll(ticket);
  assert.equal(complete.headers.get("content-type"), "video/mp4");
  assert.match(complete.headers.get("cache-control")!, /no-store/);
  assert.equal(await complete.text(), "....ftypisom");
  assert.equal(calls.downloads[0].headers.get("authorization"), "Bearer download-only");
  calls.result = "https://unexpected.invalid/files/test.mp4";
  assert.equal((await poll(ticket)).status, 422);
  assert.equal(calls.downloads.length, 1);
  calls.failed = true;
  assert.deepEqual(await (await poll(ticket)).json(), { error: "failed" });
  assert.equal(calls.submissions.length, 1);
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
  calls.limit = 500;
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
  assert.equal(calls.submissions.length, 1);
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
