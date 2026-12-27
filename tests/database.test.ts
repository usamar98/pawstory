import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import sharp from "sharp";
import { prepareComicReferences } from "../lib/server/comic-references";
import { adminPreviewOwner, keyedHash } from "../lib/server/security";
import { storedProjectSchema } from "../lib/server/input";
import { readProject, storeProject } from "../lib/server/regional-locale";
import { themes } from "../lib/core";
import { stripeClient } from "../lib/server/stripe";
import { POST as stripeWebhook } from "../app/api/webhooks/stripe/route";

const migration = "supabase/migrations/20261212085423_pawstory_storefront.sql";
const metricsMigration = "supabase/migrations/20261212091306_pawstory_owner_metrics.sql";
const founderPasswordMigration = "supabase/migrations/20261212181027_pawstory_founder_passwords.sql";
const adminTestMigration = "supabase/migrations/20261212202950_pawstory_admin_test_comics.sql";
const adventureMigration = "supabase/migrations/20261220133238_pawstory_more_adventures.sql";
const adminResetMigration = "supabase/migrations/20261221114712_pawstory_founder_password_reset.sql";
const owner = "a".repeat(64);
const visitorIp = "b".repeat(64);
const payloadHash = "c".repeat(64);

async function database() {
  const db = new PGlite();
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create schema storage;
    create table storage.buckets (
      id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]
    );
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text);
    alter table storage.objects enable row level security;
    grant usage on schema storage to anon, authenticated;
    grant select, insert on storage.objects to anon, authenticated;
    create policy unrelated_broad_policy on storage.objects for all to anon using (true) with check (true);
  `);
  await db.exec(await readFile(migration, "utf8"));
  await db.exec(await readFile(metricsMigration, "utf8"));
  await db.exec(await readFile(founderPasswordMigration, "utf8"));
  await db.exec(await readFile(adminTestMigration, "utf8"));
  await db.exec(await readFile(adventureMigration, "utf8"));
  await db.exec(await readFile(adminResetMigration, "utf8"));
  await db.exec(await readFile("supabase/migrations/20261223115854_pawstory_pet_packages.sql", "utf8"));
  return db;
}

test("founder password hashes are private and the service role can only insert or read", async (t) => {
  const db = await database();
  t.after(() => db.close());
  const address = "founder@example.test";
  const original = `scrypt-v1:${"a".repeat(22)}:${"b".repeat(43)}`;
  const replacement = `scrypt-v1:${"c".repeat(22)}:${"d".repeat(43)}`;
  for (const role of ["anon", "authenticated"]) {
    await db.exec(`set role ${role}`);
    await assert.rejects(db.query("select password_hash from public.admin_credentials"), /permission denied/);
    await assert.rejects(db.query("insert into public.admin_credentials (email, password_hash) values ($1, $2)", [address, original]), /permission denied/);
    await db.exec("reset role");
  }
  await db.exec("set role service_role");
  await db.query("insert into public.admin_credentials (email, password_hash) values ($1, $2)", [address, original]);
  const conflict = await db.query("insert into public.admin_credentials (email, password_hash) values ($1, $2) on conflict (email) do nothing returning email", [address, replacement]);
  assert.deepEqual(conflict.rows, []);
  await assert.rejects(db.query("update public.admin_credentials set password_hash = $1 where email = $2", [replacement, address]), /permission denied/);
  const stored = await db.query("select password_hash from public.admin_credentials where email = $1", [address]);
  assert.deepEqual(stored.rows, [{ password_hash: original }]);
});

test("only a matching unexpired founder reset can rotate a password once", async (t) => {
  const db = await database();
  t.after(() => db.close());
  const address = "founder@example.test";
  const original = `scrypt-v1:${"a".repeat(22)}:${"b".repeat(43)}`;
  const replacement = `scrypt-v1:${"c".repeat(22)}:${"d".repeat(43)}`;
  const digest = "e".repeat(64);
  const redeem = (email = address, key = digest, hash = replacement) =>
    value<boolean>(db, "public.redeem_admin_password_reset($1, $2, $3)", [email, key, hash]);
  await db.query("insert into public.admin_credentials (email, password_hash) values ($1, $2)", [address, original]);
  await db.exec(await readFile(adminResetMigration, "utf8"));
  for (const role of ["anon", "authenticated"]) {
    await db.exec(`set role ${role}`);
    await assert.rejects(db.query("select * from public.admin_password_resets"), /permission denied/);
    await assert.rejects(redeem(), /permission denied/);
    await assert.rejects(db.query("select pawstory_founder.redeem_reset('x','y','z')"), /permission denied/);
    await db.exec("reset role");
  }
  await db.exec("set role service_role");
  await db.query("insert into public.admin_password_resets values ($1,$2,now() - interval '1 minute')", [address, digest]);
  assert.equal(await redeem(), false);
  await db.query("update public.admin_password_resets set expires_at = now() + interval '30 minutes' where email = $1", [address]);
  assert.equal(await redeem("other@example.test"), false);
  assert.equal(await redeem(address, "0".repeat(64)), false);
  await assert.rejects(redeem(address, digest, "invalid"), /check constraint/);
  const stored = () => value<string>(db, "(select password_hash from public.admin_credentials where email = $1)", [address]);
  assert.equal(await stored(), original);
  assert.equal(await redeem(), true);
  assert.equal(await redeem(address, digest, original), false);
  assert.equal(await stored(), replacement);
  assert.equal(await value<boolean>(db, "not exists(select from public.admin_password_resets)"), true);
});

async function value<T>(db: PGlite, expression: string, parameters: unknown[] = []) {
  const result = await db.query<{ result: T }>(`select ${expression} as result`, parameters);
  return result.rows[0].result;
}

type ProjectResult = { result: string; project_id?: string; status?: string };
type CheckoutResult = { result: string; order_id?: string; stripe_session_id?: string };
type Job = { id: string; stage: string; run_token: string; kind: string; progress: number; failures: number; state: unknown };

function reserve(db: PGlite, id: string, { session = owner, ip = visitorIp, hash = payloadHash, sessionLimit = 2, budget = 50, locale = "fr", theme = "christmas" } = {}) {
  return value<ProjectResult>(db, "reserve_preview($1,$2,$3,$4,$5,$6,$7,18,$8,10,$9,500)", [
    id, session, ip, hash,
    { locale, theme, style: "classic", pets: [{ name: "Éclair", species: "dog", photoCount: 1 }] },
    { ref: "anniversary" }, [{ pet_index: 0, position: 0, object_path: `${id}/photos/0.webp` }], sessionLimit, budget,
  ]);
}

test("admin previews are private and separate from the customer's session and network limits in Postgres", async t => {
  const db = await database();
  const secret = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = "fixture-only".repeat(4);
  t.after(() => {
    if (secret === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = secret;
    return db.close();
  });
  await db.exec("set role service_role");
  await db.exec("update app_settings set preview_session_limit = 1, preview_ip_limit = 1");
  for (let i = 0; i < 4; i++) {
    const id = randomUUID();
    const session = adminPreviewOwner(owner, "founder@example.test", id);
    const ip = keyedHash("admin-preview-network", session);
    const admit = () => reserve(db, id, { session, ip, budget: 90, theme: "superhero" });
    assert.equal((await admit()).result, "reserved");
    assert.equal((await admit()).result, "existing");
    assert.equal(await value(db, "activate_preview($1,$2)", [id, owner]), false);
    assert.equal(await value(db, "activate_preview($1,$2)", [id, session]), true);
  }
  assert.equal((await reserve(db, randomUUID(), { budget: 90 })).result, "reserved");
  assert.equal((await reserve(db, randomUUID(), { budget: 90, ip: "d".repeat(64) })).result, "limited");
  assert.equal((await reserve(db, randomUUID(), { budget: 90, session: "e".repeat(64) })).result, "limited");
  const id = randomUUID();
  const session = adminPreviewOwner(owner, "founder@example.test", id);
  assert.equal((await reserve(db, id, { budget: 90, session, ip: keyedHash("admin-preview-network", session) })).result, "budget");
  assert.equal(await value(db, "(select sum(reserved_cents)::int from ai_spend_reservations)"), 90);
});

test("five chosen views fit existing preview reservation, activation and cleanup for one to five pets", async (t) => {
  const db = await database();
  t.after(() => db.close());
  const bytes = await sharp({ create: { width: 200, height: 150, channels: 3, background: "#ba8a32" } }).jpeg().toBuffer();
  const file = new File([new Uint8Array(bytes)], "test.jpg", { type: "image/jpeg" });
  await db.exec("update app_settings set preview_session_limit = 5");
  for (const counts of [[5], [3, 2], [1, 2, 2], [1, 1, 2, 1], [1, 1, 1, 1, 1]]) {
    const id = randomUUID();
    const form = new FormData();
    const pets = counts.map((photoCount, i) => {
      for (let j = 0; j < photoCount; j++) form.append(`photo-${i}-${j}`, file);
      return { name: "Milo " + i, species: "dog" as const, traits: [], photoCount };
    });
    const { input, images, requestHash } = await prepareComicReferences(form, { locale: "en", theme: "superhero", style: "classic", pets }, id);
    const refs = images.map(({ pet_index, position, object_path }) => ({ pet_index, position, object_path }));
    const reserveViews = () => value<ProjectResult>(db, "reserve_preview($1,$2,$3,$4,$5,$6,$7,18,5,10,100,500)",
      [id, owner, visitorIp, requestHash, input, {}, refs]);
    assert.equal((await reserveViews()).result, "reserved");
    assert.equal((await reserveViews()).project_id, id);
    const stored = await value(db, "(select input from story_projects where id = $1)", [id]);
    assert.deepEqual(storedProjectSchema.parse(stored), input);
    assert.equal(await value(db, "activate_preview($1,$2)", [id, owner]), true);
    await db.query("update generation_jobs set status = 'failed' where project_id = $1", [id]);
    await db.query("update story_projects set photos_deletion_requested_at = now() where id = $1", [id]);
    assert.deepEqual((await db.query("select * from claim_photo_cleanup(10)")).rows,
      [{ project_id: id, paths: refs.map(ref => ref.object_path) }]);
    assert.equal(await value(db, "finish_photo_cleanup($1)", [id]), true);
    assert.equal(await value(db, "(select count(*)::int from pet_images)"), 0);
  }
});

test("each listed theme can start a preview and catalog updates respect owner settings", async (t) => {
  const db = await database();
  t.after(() => db.close());
  for (const theme of themes) {
    const id = randomUUID();
    const result = await reserve(db, id, { theme, sessionLimit: 10, budget: 500 });
    assert.equal(result.result, "reserved", theme);
    assert.equal(await value(db, "(select theme from story_projects where id = $1)", [id]), theme);
  }
  await db.exec("update public.story_templates set enabled = false where id = 'birthday'");
  await db.exec(await readFile(adventureMigration, "utf8"));
  assert.equal(await value(db, "(select enabled from story_templates where id='birthday')"), false);
});

function activate(db: PGlite, project: string, session = owner) {
  return value<boolean>(db, "activate_preview($1,$2)", [project, session]);
}

async function claim(db: PGlite, dailyLimit = 500) {
  const result = await db.query<Job>("select * from claim_generation_jobs(1,1,45,$1,50)", [dailyLimit]);
  return result.rows[0];
}

function finish(db: PGlite, job: Job, stage: string, preview: unknown = null, comic: unknown = null, delaySeconds = 0) {
  return value<boolean>(db, "finish_generation_job($1,$2,$3,$4,35,$5,3,$6,$7)", [
    job.id, job.run_token, stage, { provider_receipts: ["request-1"] }, delaySeconds, preview, comic,
  ]);
}

async function completePreview(db: PGlite, project: string, locale = "fr") {
  assert.equal((await reserve(db, project, { locale })).result, "reserved");
  assert.equal(await activate(db, project), true);
  assert.equal(await activate(db, project), true);
  const job = await claim(db);
  assert.equal(job.kind, "preview");
  const result = {
    title: "Éclair sauve Noël", intro: "L’aventure commence dans la neige.",
    cover_path: `${project}/preview/cover.jpg`, character: { fur: "golden" },
  };
  assert.equal(await finish(db, job, "completed", result), true);
  assert.equal(await finish(db, job, "completed", result), false);
  const events = await db.query("select event_name, locale, attribution, properties from analytics_events where project_id = $1 order by id", [project]);
  const eventContext = { locale, attribution: { ref: "anniversary" }, properties: { theme: "christmas", style: "classic" } };
  assert.deepEqual(events.rows, [
    { event_name: "preview_requested", ...eventContext }, { event_name: "preview_completed", ...eventContext },
  ]);
}

function initialize(db: PGlite, order: string, project: string, email = "guest@example.test", currency = "eur") {
  return value<CheckoutResult>(db, "initialize_checkout($1,$2,$3,'basic',$4,1999,$5,$6,now())", [
    order, project, owner, email, currency,
    [{ theme: "christmas", pages: 6, quality: "standard", estimated_cents: 150 }],
  ]);
}

function event(db: PGlite, order: string, type: string, outcome: string, eventId: string, {
  subtotal = 1999, total = 2099, tax = 100, refund = null, email = null, currency = "eur",
}: { subtotal?: number | null; total?: number | null; tax?: number | null; refund?: number | null; email?: string | null; currency?: string } = {}) {
  return value<string>(db, "record_stripe_event($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)", [
    eventId, type, outcome, order, `cs_${order}`, `pi_${order}`, currency, subtotal, total, tax, refund, email,
  ]);
}

test("the migration keeps MyPawStory tables, RPCs and storage private", async () => {
  const db = await database();
  try {
    assert.equal(await value(db, "(select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity)"), 0);
    assert.equal(await value(db, "has_table_privilege('authenticated','public.orders','SELECT')"), false);
    assert.equal(await value(db, "has_table_privilege('anon','public.order_recovery_requests','INSERT')"), false);
    assert.equal(await value(db, "has_function_privilege('anon','public.take_rate_limit(text,integer,integer)','EXECUTE')"), false);
    assert.equal(await value(db, "has_function_privilege('authenticated','public.owner_metrics(timestamptz)','EXECUTE')"), false);
    assert.equal(await value(db, "has_table_privilege('anon','public.owner_ad_spend','SELECT')"), false);
    assert.equal(await value(db, "has_function_privilege('service_role','public.take_rate_limit(text,integer,integer)','EXECUTE')"), true);
    assert.equal(await value(db, "(select public from storage.buckets where id = 'pawstory-private')"), false);
    await db.exec("insert into storage.objects (bucket_id) values ('pawstory-private'), ('other-bucket'); set role anon;");
    assert.deepEqual(await value(db, "(select array_agg(bucket_id) from storage.objects)"), ["other-bucket"]);
    await assert.rejects(db.query("insert into storage.objects (bucket_id) values ('pawstory-private')"), /row-level security/);
    await assert.rejects(db.query("select * from public.story_projects"), /permission denied/);
    await db.exec("reset role; set role service_role;");
    assert.equal(await value(db, "take_rate_limit('preview-ingress',2,3600)"), true);
    assert.equal(await value(db, "take_rate_limit('preview-ingress',2,3600)"), true);
    assert.equal(await value(db, "take_rate_limit('preview-ingress',2,3600)"), false);
  } finally {
    await db.close();
  }
});

type Revenue = {
  currency: string; gross_cents: number; tax_cents: number; refund_cents: number; fee_cents: number;
  fee_known_orders: number; paid_orders: number; average_order_cents: number | null;
  ad_spend_cents: number | null; estimated_contribution_cents: number | null;
};
type OwnerReport = {
  visitors: number; landing_views: number; paid_orders: number; conversion_rate: number | null;
  previews: number; previews_requested: number; ai_estimated_usd_cents: number; failed_jobs: number;
  revenue: Revenue[]; countries: { value: string; currency: string; orders: number; gross_cents: number }[];
  recent_failed_jobs: { id: string; can_retry: boolean }[];
};

test("founder metrics keep currency, fee coverage and consented visitor counts separate", async () => {
  const db = await database();
  try {
    await db.exec("set role service_role;");
    const usdProject = randomUUID();
    const eurProject = randomUUID();
    const usdOrder = randomUUID();
    const eurOrder = randomUUID();
    await completePreview(db, usdProject, "en");
    await completePreview(db, eurProject);
    await db.query("update story_projects set attribution = '{\"country\":\"US\",\"utm_source\":\"newsletter\"}' where id = $1", [usdProject]);
    assert.equal((await initialize(db, usdOrder, usdProject, "usd@example.test", "usd")).result, "created");
    assert.equal((await initialize(db, eurOrder, eurProject)).result, "created");
    assert.equal(await event(db, usdOrder, "checkout.session.completed", "paid", "evt_usd", { currency: "usd", total: 2199, tax: 200 }), "paid");
    assert.equal(await event(db, eurOrder, "checkout.session.completed", "paid", "evt_eur"), "paid");
    await db.query("update orders set payment_fee_cents = 100 where id = $1", [usdOrder]);
    await db.exec("insert into owner_ad_spend (spend_date, currency, amount_cents) values ((now() at time zone 'UTC')::date, 'usd', 90)");
    await db.query("insert into analytics_events (event_name, session_hash) values ('landing_viewed',$1), ('landing_viewed',$1), ('landing_viewed',$2), ('landing_viewed',null)", [owner, "d".repeat(64)]);
    await db.query("update generation_jobs set status = 'failed', state = '{\"llmPending\":true}', error_code = 'story_submission_unconfirmed' where project_id = $1 and kind = 'comic'", [eurProject]);

    const report = await value<OwnerReport>(db, "owner_metrics()");
    assert.equal(report.paid_orders, 2);
    assert.equal(report.landing_views, 4);
    assert.equal(report.visitors, 2);
    assert.equal(report.conversion_rate, 0.5);
    assert.equal(report.previews, 2);
    assert.equal(report.previews_requested, 2);
    assert.equal(report.ai_estimated_usd_cents, 6);
    assert.equal(report.failed_jobs, 1);
    assert.equal(report.recent_failed_jobs[0].can_retry, false);
    assert.deepEqual(report.revenue, [
      { currency: "eur", gross_cents: 2099, tax_cents: 100, refund_cents: 0, fee_cents: 0,
        fee_known_orders: 0, average_order_cents: 2099, ad_spend_cents: null, paid_orders: 1, estimated_contribution_cents: null },
      { currency: "usd", gross_cents: 2199, tax_cents: 200, refund_cents: 0, fee_cents: 100,
        fee_known_orders: 1, average_order_cents: 2199, ad_spend_cents: 90, paid_orders: 1, estimated_contribution_cents: 1806 },
    ]);
    assert.ok(report.countries.some((entry) => entry.value === "US" && entry.currency === "usd"));
    assert.doesNotMatch(JSON.stringify(report), /usd@example\.test|pet_images|provider_receipts/);

    assert.equal(await event(db, usdOrder, "refund.created", "refunded", "evt_refund", { currency: "usd", total: 2199, tax: 200, refund: 100 }), "refunded");
    const afterRefund = await value<OwnerReport>(db, "owner_metrics()");
    assert.equal(afterRefund.revenue[1].estimated_contribution_cents, null);
  } finally {
    await db.close();
  }
});

test("preview admission is idempotent, budgeted, owner-scoped and fenced by a lease", async () => {
  const db = await database();
  try {
    await db.exec("set role service_role;");
    const project = randomUUID();
    assert.deepEqual(await reserve(db, project), { result: "reserved", project_id: project, status: "awaiting_upload" });
    assert.equal((await reserve(db, project)).result, "existing");
    assert.equal((await reserve(db, project, { hash: "d".repeat(64) })).result, "conflict");
    assert.equal((await reserve(db, project, { session: "d".repeat(64) })).result, "conflict");
    assert.equal((await reserve(db, randomUUID(), { sessionLimit: 1 })).result, "limited");
    assert.equal((await reserve(db, randomUUID(), { budget: 20 })).result, "budget");
    assert.equal(await activate(db, project, "d".repeat(64)), false);
    assert.equal(await claim(db), undefined);
    assert.equal((await initialize(db, randomUUID(), project)).result, "unavailable");
    assert.equal(await activate(db, project), true);

    const original = await claim(db);
    assert.equal(original.kind, "preview");
    assert.equal(await claim(db), undefined);
    await db.query("update generation_jobs set lease_expires_at = now() - interval '1 minute' where id = $1", [original.id]);
    const resumed = await claim(db);
    assert.equal(resumed.id, original.id);
    assert.notEqual(resumed.run_token, original.run_token);
    assert.equal(await finish(db, original, "character"), false);
    assert.equal(await finish(db, resumed, "character", null, null, 15), true);
    const secondProject = randomUUID();
    assert.equal((await reserve(db, secondProject)).result, "reserved");
    assert.equal(await activate(db, secondProject), true);
    assert.equal(await claim(db), undefined);
    await db.query("update generation_jobs set available_at = now() where id = $1", [resumed.id]);
    const checkpoint = await claim(db);
    assert.equal(checkpoint.stage, "character");
    assert.equal(checkpoint.progress, 35);
    assert.deepEqual(checkpoint.state, { provider_receipts: ["request-1"] });
    assert.equal(await value(db, "fail_generation_job($1,$2,'transient',true,0,3)", [checkpoint.id, checkpoint.run_token]), true);
    const retry = await claim(db);
    assert.equal(retry.failures, 1);
    assert.equal(await value(db, "fail_generation_job($1,$2,'provider_permanent',false,0,3)", [retry.id, retry.run_token]), true);
    assert.equal(await value(db, "(select status from previews where project_id = $1)", [project]), "failed");
    assert.equal(await value(db, "retry_generation_job($1)", [retry.id]), true);
    await db.query("update generation_jobs set available_at = now() + interval '10 seconds' where project_id = $1", [secondProject]);
    const next = await claim(db);
    assert.equal(next.stage, "character");
    await db.query("update generation_jobs set state = '{\"llmPending\": true}'::jsonb where id = $1", [next.id]);
    assert.equal(await value(db, "fail_generation_job($1,$2,'story_submission_unconfirmed',false,0,3)", [next.id, next.run_token]), true);
    assert.equal(await value(db, "retry_generation_job($1)", [next.id]), false);
  } finally {
    await db.close();
  }
});

test("a confirmed refund arriving before the paid event prevents a later generation job", async () => {
  const db = await database();
  try {
    await db.exec("set role service_role;");
    const project = randomUUID();
    const order = randomUUID();
    await completePreview(db, project);
    assert.equal((await initialize(db, order, project)).result, "created");
    assert.equal(await event(db, order, "checkout.session.completed", "pending", "evt_pending"), "pending");
    assert.equal(await event(db, order, "refund.created", "refunded", "evt_refund_first", { refund: 2099 }), "refunded");
    assert.equal(await event(db, order, "checkout.session.async_payment_succeeded", "paid", "evt_paid_late"), "ignored");
    assert.equal(await value(db, "(select status from orders where id = $1)", [order]), "refunded");
    assert.equal(await value(db, "(select tax_cents from payments where order_id = $1)", [order]), 100);
    assert.equal(await value(db, "(select count(*)::int from generation_jobs where kind = 'comic')"), 0);
    assert.equal((await initialize(db, randomUUID(), project)).result, "created");
  } finally {
    await db.close();
  }
});

test("package migration binds real pet counts to USD prices and finishes 18/24 pages with zero-price admin orders", async t => {
  const db = await database();
  t.after(() => db.close());
  // Running the manual SQL file a second time is safe.
  await db.exec(await readFile("supabase/migrations/20261223115854_pawstory_pet_packages.sql", "utf8"));
  await db.exec("set role service_role");
  const admin = "founder@example.test";
  await db.query("insert into admin_credentials(email,password_hash) values ($1,$2)", [
    admin, "scrypt-v1:" + "a".repeat(22) + ":" + "b".repeat(43),
  ]);
  for (const [count, offer, tier, cents, pages, quality] of [
    [1, "comic", "basic", 1999, 18, "standard"],
    [2, "bundle", "basic", 2999, 18, "standard"],
    [5, "premium", "premium", 3999, 24, "premium"],
  ] as const) {
    for (const testOrder of [false, true]) {
      const id = randomUUID();
      const session = id.replaceAll("-", "").repeat(2);
      const pets = Array.from({ length: count }, (_, n) => ({ name: "Pet " + n, species: n % 2 ? "cat" : "dog", traits: [], photoCount: 1 }));
      const images = pets.map((_, pet_index) => ({ pet_index, position: 0, object_path: id + "/photos/" + pet_index + "-0.jpg" }));
      const locale = count === 2 ? "es-es" : count === 5 ? "es" : "en";
      const input = storeProject({ locale, theme: "superhero", style: "classic", pets });
      const preview = await value<ProjectResult>(db, "reserve_preview($1,$2,$3,$4,$5,$6,$7,18,5,10,1000,4000)",
        [id, session, session, payloadHash, input, {}, images]);
      assert.equal(preview.result, "reserved");
      const [stored] = (await db.query<{ locale: string; input: typeof input }>("select locale,input from story_projects where id=$1", [id])).rows;
      assert.equal(stored.locale, locale === "es-es" ? "es" : locale);
      assert.equal(storedProjectSchema.parse(readProject(stored.input)).locale, locale);
      assert.equal(await activate(db, id, session), true);
      const job = await claim(db, 4000);
      assert.equal(await finish(db, job, "completed", { title: "Adventure", intro: "Together", cover_path: id + "/cover.jpg", character: { pets } }), true);
      const item = { offer, theme: "superhero", quality, pages, estimated_cents: pages === 24 ? 278 : 155 };
      const checkout = (itemData: object, price: number, production: string) => testOrder
        ? value<CheckoutResult>(db, "create_admin_test_comic($1,$2,$3,$4,$5,'usd',$6,4000)", [id, session, admin, production, price, [itemData]])
        : value<CheckoutResult>(db, "initialize_checkout($1,$2,$3,$4,$5,$6,'usd',$7,now())",
            [randomUUID(), id, session, production, "buyer@example.test", price, [itemData]]);
      assert.equal((await checkout({ ...item, pages: 12 }, cents, tier)).result, "unavailable");
      assert.equal((await checkout(item, cents - 1, tier)).result, "unavailable");
      if (count > 1) assert.equal((await checkout({ ...item, offer: "comic", pages: 18, quality: "standard" }, 1999, "basic")).result, "unavailable");
      if (count > 2) assert.equal((await checkout({ ...item, offer: "bundle", pages: 18, quality: "standard" }, 2999, "basic")).result, "unavailable");
      const order = await checkout(item, cents, tier);
      assert.equal(order.result, "created");
      assert.equal(await value(db, "(select pages from order_items where order_id=$1)", [order.order_id]), pages);
      assert.equal(await value(db, "(select subtotal_cents from orders where id=$1)", [order.order_id]), testOrder ? 0 : cents);
      if (!testOrder) continue;
      const work = await claim(db, 4000);
      assert.equal(work.kind, "comic");
      assert.ok(await finish(db, work, "completed", null, {
        title: "Pals", cover_path: id + "/cover.jpg", pdf_path: id + "/book.pdf",
        pages: Array.from({ length: pages }, (_, i) => ({ number: i + 1, path: id + "/page-" + i + ".jpg", text: "Hello", dialogue: "" })),
      }));
      assert.equal(await value(db, "(select count(*)::int from generated_pages p join order_items i on i.id=p.order_item_id where i.order_id=$1)", [order.order_id]), pages);
    }
  }
  assert.equal(await value(db, "(select count(*)::int from payments)"), 0);
});

test("admin tests need a private preview, reserve spend once and skip payment and email", async (t) => {
  const db = await database();
  t.after(() => db.close());
  const admin = "founder@example.test";
  const project = randomUUID();
  const start = (id = project, session = owner, limit = 500) =>
    value<CheckoutResult>(db, "create_admin_test_comic($1,$2,$3,'basic',1999,'eur',$4,$5)", [
      id, session, admin, [{ theme: "christmas", pages: 6, quality: "standard", estimated_cents: 150 }], limit,
    ]);
  for (const role of ["anon", "authenticated"]) {
    await db.exec(`set role ${role}`);
    await assert.rejects(start(), /permission denied/);
    await db.exec("reset role");
  }
  await db.exec("set role service_role");
  await completePreview(db, project);
  assert.equal((await start()).result, "unavailable");
  await db.query("insert into admin_credentials (email, password_hash) values ($1,$2)", [
    admin, `scrypt-v1:${"a".repeat(22)}:${"b".repeat(43)}`,
  ]);
  assert.equal((await start(project, visitorIp)).result, "unavailable");
  assert.equal((await start(project, owner, 160)).result, "budget");
  await db.exec("update app_settings set generation_paused = true");
  assert.equal((await start()).result, "unavailable");
  await db.exec("update app_settings set generation_paused = false");
  const created = await start();
  assert.equal(created.result, "created");
  assert.ok(created.order_id);
  assert.deepEqual(await start(), { result: "existing", order_id: created.order_id });
  assert.equal((await initialize(db, randomUUID(), project, admin)).result, "conflict");
  assert.equal(await value(db, "(select count(*)::int from orders)"), 1);
  assert.equal(await value(db, "(select sum(reserved_cents)::int from ai_spend_reservations where kind = 'comic')"), 150);
  await assert.rejects(db.exec("update orders set paid_at = now()"), /orders_checkout_or_admin_test/);
  const job = await claim(db);
  assert.equal(job.kind, "comic");
  assert.equal(await finish(db, job, "completed", null, {
    title: "Test", cover_path: `${project}/comic/cover.jpg`, pdf_path: `${project}/comic/comic.pdf`,
    pages: Array.from({ length: 6 }, (_, i) => ({
      number: i + 1, path: `${project}/comic/page-${i + 1}.jpg`, text: "Test", dialogue: "Bonjour",
    })),
  }), true);
  assert.deepEqual((await db.query("select is_admin_test, status, subtotal_cents, total_cents, paid_at, consent_at, stripe_session_id, confirmation_sent_at, email_sent_at from orders")).rows, [{
    is_admin_test: true, status: "completed", subtotal_cents: 0, total_cents: 0, paid_at: null,
    consent_at: null, stripe_session_id: null, confirmation_sent_at: null, email_sent_at: null,
  }]);
  assert.equal(await value(db, "(select count(*)::int from payments)"), 0);
  assert.equal(await value(db, "(select count(*)::int from analytics_events where order_id is not null)"), 0);
  assert.equal((await value<{ paid_orders: number }>(db, "owner_metrics()")).paid_orders, 0);

  const other = randomUUID();
  await completePreview(db, other);
  assert.equal((await initialize(db, randomUUID(), other, admin)).result, "created");
  assert.equal((await start(other)).result, "conflict");
  assert.equal(await value(db, "(select status from orders where project_id = $1)", [other]), "checkout_pending");
  await assert.rejects(db.query("update orders set consent_at = null where project_id = $1", [other]), /orders_checkout_or_admin_test/);
});

test("signed sandbox webhooks accept an attributed Premium order once and reject unverified returns", async t => {
  const databaseClient = await database();
  t.after(() => databaseClient.close());
  const keys = {
    NEXT_PUBLIC_SUPABASE_URL: "https://orders.invalid", SUPABASE_SERVICE_ROLE_KEY: "fixture",
    STRIPE_SECRET_KEY: "sk_test_offline", STRIPE_WEBHOOK_SECRET: "whsec_offline",
  };
  for (const [key, val] of Object.entries(keys)) {
    const previous = process.env[key];
    process.env[key] = val;
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
  }
  const project = randomUUID(), order = randomUUID();
  await databaseClient.exec("set role service_role;");
  await completePreview(databaseClient, project, "fr");
  await databaseClient.query("update story_projects set attribution = $1 where id = $2",
    [{ utm_source: "meta", utm_campaign: "test-premium", marketing_consent: true }, project]);
  const result = await value<CheckoutResult>(databaseClient, "initialize_checkout($1,$2,$3,'premium',$4,3999,'eur',$5,now())", [
    order, project, owner, "example@example.invalid",
    [{ theme: "christmas", pages: 12, quality: "premium", estimated_cents: 150, dedication: "Pour toi" }],
  ]);
  assert.equal(result.result, "created");
  const stripe = stripeClient();
  t.mock.method(stripe.paymentIntents, "retrieve", async () => ({ latest_charge: null }));
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init);
    assert.equal(req.url, "https://orders.invalid/rest/v1/rpc/record_stripe_event");
    const data = await req.json();
    const args = ["event_id","event_type","outcome","order_id","session_id","payment_intent_id","currency","subtotal_cents","total_cents","tax_cents","refund_cents","email"];
    return Response.json(await value<string>(databaseClient, "record_stripe_event($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)",
      args.map(key => data["p_" + key])));
  });
  const payload = (eventId: string, type: string, status: string) => JSON.stringify({
    id: eventId, type, livemode: false,
    data: { object: { id: "cs_test_fixture", mode: "payment", metadata: { order_id: order },
      client_reference_id: order, currency: "eur", amount_subtotal: 3999, amount_total: 4199,
      total_details: { amount_tax: 200 }, payment_intent: "pi_fixture", payment_status: status } },
  });
  const post = (body: string, header = stripe.webhooks.generateTestHeaderString({ payload: body, secret: keys.STRIPE_WEBHOOK_SECRET })) =>
    stripeWebhook(new Request("https://www.mypawstory.app/api/webhooks/stripe", {
      method: "POST", headers: { "stripe-signature": header }, body,
    }));
  const pending = payload("evt_waiting", "checkout.session.completed", "unpaid");
  const verified = payload("evt_test_premium", "checkout.session.async_payment_succeeded", "paid");
  assert.equal((await post(verified, "invalid")).status, 400);
  assert.equal((await post(pending)).status, 200);
  assert.equal(await value(databaseClient, "(select status from orders where id = $1)", [order]), "awaiting_payment");
  assert.equal(await value(databaseClient, "(select count(*)::int from generation_jobs where kind='comic')"), 0);
  assert.equal(await value(databaseClient, "(select count(*)::int from payments)"), 0);
  assert.equal((await post(verified)).status, 200);
  assert.equal((await post(verified)).status, 200);
  assert.equal((await post(payload("evt_late", "checkout.session.completed", "paid"))).status, 200);
  assert.deepEqual((await databaseClient.query("select locale,attribution->>'utm_campaign' campaign,properties->>'amount' amount,properties->>'tier' tier from analytics_events where event_name = 'purchase_completed'")).rows,
    [{ locale: "fr", campaign: "test-premium", amount: "4199", tier: "premium" }]);
  assert.equal(await value(databaseClient, "(select count(*)::int from generation_jobs where kind='comic')"), 1);
});

test("abandoned and expired checkouts never record a purchase, and a new payment attributes once", async () => {
  const db = await database();
  try {
    await db.exec("set role service_role;");
    const project = randomUUID(), first = randomUUID(), retry = randomUUID();
    await completePreview(db, project, "de");
    await db.query("update story_projects set attribution = $1 where id = $2",
      [{ utm_source: "meta", utm_campaign: "test", marketing_consent: true }, project]);
    assert.equal((await initialize(db, first, project)).result, "created");
    assert.equal((await initialize(db, randomUUID(), project)).order_id, first);
    assert.equal(await event(db, first, "checkout.session.expired", "failed", "expired"), "failed");
    assert.equal(await value(db, "(select count(*)::int from analytics_events where event_name = 'purchase_completed')"), 0);
    assert.equal((await initialize(db, retry, project)).result, "created");
    assert.equal(await event(db, retry, "checkout.session.completed", "paid", "ok"), "paid");
    assert.equal(await event(db, retry, "checkout.session.completed", "paid", "ok"), "duplicate");
    const result = await db.query("select order_id,locale,attribution->>'utm_campaign' campaign,properties->>'currency' currency,properties->>'amount' amount from analytics_events where event_name = 'purchase_completed'");
    assert.deepEqual(result.rows, [{ order_id: retry, locale: "de", campaign: "test", currency: "eur", amount: "2099" }]);
  } finally { await db.close(); }
});

for (const [movieTier, tier, subtotal] of [[undefined, "basic", 1999], ["short", "basic", 1900], ["basic", "basic", 2900], ["premium", "premium", 4900], ["short", "basic", 7800]] as const) {
  const comic = subtotal === 7800;
  test(comic ? "a $78 movie payment queues exactly one 18-page comic even after a duplicate webhook" :
    "a standalone " + (movieTier ?? "legacy") + " USD video payment has one receipt, no previews or comic jobs and supports a refund", async t => {
    const db = await database();
    t.after(() => db.close());
    await db.exec("set role service_role");
    const project = randomUUID(), order = randomUUID();
    await db.query(`insert into story_projects(id,session_hash,ip_hash,request_hash,locale,theme,style,input)
      values($1,$2,$3,$4,'pt-br','superhero','classic',$5)`, [project, owner, visitorIp, payloadHash,
      { product: "video", locale: "pt-br", pets: [{ species: "cat", photoCount: 1 }] }]);
    await db.query("insert into pets(project_id,pet_index,name,species,details) values($1,0,'Pet','cat',$2)", [project, { product: "video" }]);
    await db.query("insert into pet_images(project_id,pet_index,position,object_path) values($1,0,0,$2)", [project, project + "/photos/0-0.jpg"]);
    await db.query(`insert into orders(id,project_id,email,locale,tier,currency,subtotal_cents,consent_at)
      values($1,$2,'video@example.test','pt-br',$3,'usd',$4,now())`, [order, project, tier, subtotal]);
    if (comic) {
      const add = () => db.query(`insert into order_items(order_id,theme,pages,quality,estimated_cents,dedication)
        values($1,'superhero',18,'standard',155,null) on conflict(order_id,theme) do nothing`, [order]);
      await add();
      await add();
      assert.equal(await value(db, "(select count(*)::int from generation_jobs)"), 0);
    }
    const record = () => db.query(`insert into analytics_events(event_name,dedupe_key,order_id,locale,properties)
      values('order_offer',$1,$2,'pt-br',$3)`, ["order_offer:" + order, order, { offer: "video", ...(movieTier && { edition: 2, petCount: 1, movieTier }), ...(comic && {extras:{photos:false,films:[],comic:true}}) }]);
    const paid = { subtotal, total: subtotal + 100, currency: "usd" };
    await record();
    await assert.rejects(event(db, order, "checkout.session.completed", "paid", "wrong_amount",
      { ...paid, subtotal: subtotal - 1, total: paid.total - 1 }), /does not match/);
    await assert.rejects(record(), /duplicate key/);
    await assert.rejects(event(db, order, "checkout.session.completed", "paid", "old_currency", { ...paid, currency: "brl" }), /does not match/);
    assert.equal(await event(db, order, "checkout.session.completed", "paid", "success", paid), "paid");
    assert.equal(await event(db, order, "checkout.session.completed", "paid", "success", paid), "duplicate");
    assert.equal(await value(db, "(select count(*)::int from payments where order_id=$1)", [order]), 1);
    assert.equal(await value(db, "(select count(*)::int from order_items)"), Number(comic));
    assert.equal(await value(db, "(select count(*)::int from previews)"), 0);
    assert.equal(await value(db, "(select count(*)::int from generation_jobs)"), Number(comic));
    if (comic) assert.equal(await value(db, "(select pages from order_items i join generation_jobs j on i.id=j.order_item_id where i.order_id=$1 and j.kind='comic')",[order]),18);
    assert.equal(await event(db, order, "charge.refunded", "refunded", "refund", { ...paid, refund: paid.total }), "refunded");
    assert.equal(await value(db, "(select status from orders where id=$1)", [order]), "refunded");
  });
}

test("only the service role can reserve, release and fulfill a unique video scene per order", async t => {
  const db = await database();
  t.after(() => db.close());
  await db.exec("set role service_role");
  const project = randomUUID(), order = randomUUID();
  await completePreview(db, project, "de");
  assert.equal((await initialize(db, order, project)).result, "created");
  assert.equal(await event(db, order, "checkout.session.completed", "paid", "ok"), "paid");
  const key = `video_scene:${order}:0`;
  const reserve = () => db.query<{ id: number }>(
    "insert into public.analytics_events (event_name, dedupe_key, order_id) values ('video_pending', $1, $2) returning id", [key, order]);
  const release = () => db.query("delete from public.analytics_events where dedupe_key = $1 and event_name = 'video_pending'", [key]);
  const first = (await reserve()).rows[0].id;
  await assert.rejects(reserve(), /duplicate key/);
  assert.equal((await release()).affectedRows, 1);
  const second = (await reserve()).rows[0].id;
  assert.notEqual(first, second);
  assert.equal((await db.query("update public.analytics_events set event_name = 'video_delivered' where id = $1", [second])).affectedRows, 1);
  assert.equal((await release()).affectedRows, 0);
  await assert.rejects(reserve(), /duplicate key/);
  for (const role of ["anon", "authenticated"]) {
    await db.exec(`reset role; set role ${role}`);
    await assert.rejects(reserve(), /permission denied/);
    await assert.rejects(release(), /permission denied/);
  }
});

test("verified paid fulfillment is atomic, resumable and handles photo cleanup and refunds", async () => {
  const db = await database();
  try {
    await db.exec("set role service_role;");
    const project = randomUUID();
    const order = randomUUID();
    const other = randomUUID();
    await completePreview(db, project);
    assert.equal((await initialize(db, order, project)).result, "created");
    assert.equal((await initialize(db, other, project)).order_id, order);
    assert.equal((await initialize(db, other, project, "different@example.test")).result, "conflict");
    assert.equal(await event(db, order, "checkout.session.completed", "pending", "evt_pending"), "pending");
    assert.equal(await value(db, "(select count(*)::int from generation_jobs where kind = 'comic')"), 0);
    assert.equal(await claim(db), undefined);
    await assert.rejects(event(db, order, "checkout.session.async_payment_succeeded", "paid", "evt_paid", { subtotal: 123 }), /does not match/);
    assert.equal(await event(db, order, "checkout.session.async_payment_succeeded", "paid", "evt_paid", { email: "actual@example.test" }), "paid");
    assert.equal(await event(db, order, "checkout.session.async_payment_succeeded", "paid", "evt_paid"), "duplicate");
    assert.equal(await event(db, order, "checkout.session.completed", "paid", "evt_paid2", { email: "stale@example.test" }), "ignored");
    assert.equal(await value(db, "(select email from orders where id = $1)", [order]), "actual@example.test");
    assert.equal(await value(db, "(select count(*)::int from generation_jobs where kind = 'comic')"), 1);
    assert.equal(await value(db, "(select count(*)::int from analytics_events where event_name = 'purchase_completed')"), 1);
    assert.equal(await value(db, "(select count(*)::int from referrals where order_id = $1)", [order]), 1);
    assert.equal(await claim(db), undefined);
    await db.query("update orders set confirmation_sent_at = now() where id = $1", [order]);
    assert.equal(await claim(db, 100), undefined);
    const job = await claim(db);
    assert.equal(job.kind, "comic");

    await db.query("update story_projects set photos_deletion_requested_at = now() where id = $1", [project]);
    assert.equal((await db.query("select * from claim_photo_cleanup(10)")).rows.length, 0);
    assert.equal(await event(db, order, "charge.refunded", "refunded", "evt_partial", { refund: 200 }), "refunded");
    assert.equal(await value(db, "(select status from orders where id = $1)", [order]), "paid");
    assert.equal(await event(db, order, "charge.refunded", "refunded", "evt_older", { refund: 199 }), "refunded");
    assert.equal(await value(db, "(select refund_cents from orders where id = $1)", [order]), 200);

    const comic = {
      title: "Éclair sauve Noël", cover_path: `${project}/comic/cover.jpg`, pdf_path: `${project}/comic/comic.pdf`,
      pages: Array.from({ length: 6 }, (_, i) => ({
        number: i + 1, path: `${project}/comic/page-${i + 1}.jpg`, text: "La forêt était glacée.", dialogue: "À nous deux !",
      })),
    };
    await assert.rejects(finish(db, job, "completed", null, { ...comic, pages: comic.pages.slice(1) }), /page entitlement/);
    assert.equal(await finish(db, job, "completed", null, comic), true);
    assert.equal(await value(db, "(select status from orders where id = $1)", [order]), "completed");
    assert.equal(await value(db, "(select count(*)::int from generated_pages)"), 6);
    assert.equal(await value(db, "(select count(*)::int from share_links)"), 0);

    assert.deepEqual((await db.query("select * from claim_photo_cleanup(10)")).rows, [{ project_id: project, paths: [`${project}/photos/0.webp`] }]);
    assert.equal((await db.query("select * from claim_photo_cleanup(10)")).rows.length, 0);
    assert.equal(await value(db, "finish_photo_cleanup($1)", [project]), true);
    assert.equal(await value(db, "(select count(*)::int from pet_images)"), 0);
    assert.equal(await value(db, "(select count(*)::int from generated_pages)"), 6);

    await db.query("insert into share_links (slug, order_id, order_item_id) select 'approved_artwork_sample', order_id, id from order_items where order_id = $1", [order]);
    assert.equal(await event(db, order, "charge.refunded", "refunded", "evt_full", { refund: 2099 }), "refunded");
    assert.equal(await value(db, "(select status from orders where id = $1)", [order]), "refunded");
    assert.equal(await value(db, "(select status from payments where order_id = $1)", [order]), "refunded");
    assert.equal(await value(db, "(select revoked_at is not null from share_links where order_id = $1)", [order]), true);
    assert.equal(await event(db, order, "checkout.session.completed", "paid", "evt_late_paid"), "ignored");
  } finally {
    await db.close();
  }
});
