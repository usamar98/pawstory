import assert from "node:assert/strict";
import { test } from "node:test";
import { POST } from "../app/api/admin/password-reset/route";
import { adminResetAction, authenticateAdmin, createAdminCookie, verifyAdminCookie } from "../lib/server/admin";
import { hashAdminPassword } from "../lib/server/admin-password";
import { requestAdminReset } from "../lib/server/admin-recovery";
import { siteUrl } from "../lib/brand";

const address = "founder@example.test";
const resetRequest = { action: "request", email: address, locale: "en" };
const plain = "my original password";
const replacement = "a better password for a founder";
function submit(body: object, origin = siteUrl) {
  return POST(new Request(siteUrl + "/api/admin/password-reset", {
    method: "POST", headers: { origin, "Content-Type": "application/json" }, body: JSON.stringify(body),
  }));
}

test("email recovery protects existing founders, expires links and invalidates old sessions", async t => {
  const settings = {
    NEXT_PUBLIC_SUPABASE_URL: "https://db.invalid", SUPABASE_SERVICE_ROLE_KEY: "fixture",
    SESSION_SECRET: "offline-test-" + "x".repeat(40), ADMIN_EMAILS: address + ",unregistered@example.test",
    ADMIN_SETUP_CODE: "q".repeat(43), RESEND_API_KEY: "mock-mail-only", EMAIL_FROM: "sender@example.test",
  };
  for (const [key, value] of Object.entries(settings)) {
    const old = process.env[key];
    process.env[key] = value;
    t.after(() => { if (old === undefined) delete process.env[key]; else process.env[key] = old; });
  }

  const credential = { email: address, password_hash: await hashAdminPassword(plain) };
  let reset: { email: string; token_hash: string; expires_at: string } | undefined;
  const messages: { to: string[]; subject: string; text: string; html: string }[] = [];
  const limits: string[] = [];
  let blocked = false;
  let migrationApplied = true;
  t.mock.method(globalThis, "fetch", async (input: URL | RequestInfo, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const body = init?.body ? JSON.parse(String(init.body)) : null;
    if (url.href === "https://api.resend.com/emails") {
      messages.push(body);
      return Response.json({ id: "mock" });
    }
    assert.equal(url.origin, "https://db.invalid");
    switch (url.pathname) {
      case "/rest/v1/rpc/take_rate_limit":
        limits.push(body.p_key);
        return Response.json(!blocked);
      case "/rest/v1/admin_credentials":
        assert.equal(init?.method, "GET");
        return Response.json(url.searchParams.get("email") === "eq." + address ? [credential] : []);
      case "/rest/v1/admin_password_resets": {
        if (init?.method === "HEAD") return new Response(null, { status: migrationApplied ? 200 : 404 });
        if (init?.method === "POST") {
          assert.equal(url.searchParams.get("on_conflict"), "email");
          reset = body;
          return new Response(null, { status: 201 });
        }
        const valid = reset && url.searchParams.get("token_hash") === "eq." + reset.token_hash
          && reset.expires_at > String(url.searchParams.get("expires_at")).slice(3);
        return Response.json(valid ? [{ email: address }] : []);
      }
      case "/rest/v1/rpc/redeem_admin_password_reset":
        if (!reset || body.p_token_hash !== reset.token_hash || body.p_email !== address) return Response.json(false);
        credential.password_hash = body.p_password_hash;
        reset = undefined;
        return Response.json(true);
      default:
        assert.fail("Unexpected API path " + url.pathname);
    }
  });

  const issue = async (email: string) => {
    const tasks: (() => Promise<void>)[] = [];
    await requestAdminReset(email, "de", task => tasks.push(task));
    assert.equal(tasks.length, 1);
    await tasks[0]();
  };
  assert.equal((await submit(resetRequest, "https://other.invalid")).status, 403);
  assert.equal((await submit({ ...resetRequest, redirect: "https://other.invalid" })).status, 400);
  assert.equal((await submit({ ...resetRequest, locale: "../../" })).status, 400);
  assert.equal((await submit({ action: "reset", token: "short", password: plain, confirmPassword: plain })).status, 400);
  assert.equal(limits.length, 0);
  assert.deepEqual(adminResetAction.parse({ ...resetRequest, email: address.toUpperCase() }), resetRequest);
  blocked = true;
  assert.equal((await submit(resetRequest)).status, 429);
  blocked = false;
  migrationApplied = false;
  assert.equal((await submit(resetRequest)).status, 503);
  migrationApplied = true;
  assert.ok(limits.some(key => key.startsWith("owner-reset:request:email:")));
  assert.ok(limits.every(key => !key.includes(address)));
  await issue("customer@example.test");
  await issue("unregistered@example.test");
  assert.equal(messages.length, 0);
  const cookie = createAdminCookie(credential);
  await issue(address);
  const first = messages[0];
  assert.deepEqual(first.to, [address]);
  const link = new URL(first.text.split("\n\n")[1]);
  assert.equal(link.origin + link.pathname, siteUrl + "/de/admin/reset");
  assert.equal(link.search, "");
  const oldToken = link.hash.slice(1);
  assert.match(oldToken, /^[\w-]{43}$/);
  assert.ok(first.html.includes(link.href));
  assert.ok(!JSON.stringify(first).includes(credential.password_hash));
  assert.ok(reset && !JSON.stringify(reset).includes(oldToken));
  assert.match(reset.token_hash, /^[a-f0-9]{64}$/);
  assert.ok(Math.abs(Date.parse(reset.expires_at) - Date.now() - 1_800_000) < 10_000);
  assert.deepEqual(await verifyAdminCookie(cookie), { email: address });
  const change = (token: string, password = replacement, confirmPassword = password) =>
    submit({ action: "reset", token, password, confirmPassword });
  reset.expires_at = new Date(Date.now() - 1000).toISOString();
  assert.equal((await change(oldToken)).status, 400);
  await issue(address);
  const token = new URL(messages[1].text.split("\n\n")[1]).hash.slice(1);
  assert.notEqual(token, oldToken);
  assert.equal((await change(oldToken)).status, 400);
  assert.equal((await change(token, "too short")).status, 400);
  assert.equal((await change(token, replacement, plain)).status, 400);
  assert.equal((await change(token, settings.ADMIN_SETUP_CODE)).status, 400);
  process.env.ADMIN_EMAILS = "someone-else@example.test";
  assert.equal((await change(token)).status, 400);
  process.env.ADMIN_EMAILS = settings.ADMIN_EMAILS;
  assert.deepEqual(await verifyAdminCookie(cookie), { email: address });
  const response = await change(token);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  assert.equal(response.headers.has("set-cookie"), false);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal((await change(token)).status, 400);
  assert.equal(await verifyAdminCookie(cookie), undefined);
  assert.equal(await authenticateAdmin(address, plain), null);
  assert.equal((await authenticateAdmin(address, replacement))?.email, address);
  assert.equal(messages.length, 2);
});
