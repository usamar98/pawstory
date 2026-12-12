import assert from "node:assert/strict";
import { test } from "node:test";
import { adminPasswordState, adminSessionAction, authenticateAdmin, createAdminCookie, setUpAdminPassword, verifyAdminCookie } from "../lib/server/admin";
import { hashAdminPassword, verifyAdminPassword } from "../lib/server/admin-password";

test("founder password setup and sign-in accept full Unicode passwords", async () => {
  const password = "Café with a long phrase";
  const hash = await hashAdminPassword(password);
  assert.match(hash, /^scrypt-v1:[A-Za-z0-9_-]{22}:[A-Za-z0-9_-]{43}$/);
  assert.notEqual(hash, await hashAdminPassword(password));
  assert.equal(await verifyAdminPassword(password.normalize("NFD"), hash), true);
  assert.equal(await verifyAdminPassword(password + ".", hash), false);
});

test("only an allowlisted founder with the setup code can set a password once", async (t) => {
  const address = "founder@example.test";
  const setupCode = "test-bootstrap-code-" + "r".repeat(43);
  const password = "First private passphrase";
  const otherPassword = "Second private passphrase";
  const settings = {
    NEXT_PUBLIC_SUPABASE_URL: "https://db.invalid",
    SUPABASE_SERVICE_ROLE_KEY: "offline-fixture",
    SESSION_SECRET: "session-fixture-" + "k".repeat(32),
    ADMIN_EMAILS: address,
    ADMIN_SETUP_CODE: "",
    ADMIN_TOKEN: setupCode,
  };
  for (const [key, value] of Object.entries(settings)) {
    const before = process.env[key];
    process.env[key] = value;
    t.after(() => {
      if (before === undefined) delete process.env[key];
      else process.env[key] = before;
    });
  }

  const credentials = new Map<string, { email: string; password_hash: string }>();
  t.mock.method(globalThis, "fetch", async (input: URL | RequestInfo, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    assert.equal(url.href.startsWith("https://db.invalid/rest/v1/admin_credentials"), true);
    if (init?.method === "POST") {
      assert.match(new Headers(init.headers).get("prefer") ?? "", /resolution=ignore-duplicates/);
      const row = JSON.parse(init.body as string);
      if (credentials.has(row.email)) return Response.json([], { status: 201 });
      credentials.set(row.email, row);
      return Response.json(row, { status: 201 });
    }
    const filter = url.searchParams.get("email") ?? "";
    if (filter.startsWith("in.")) return Response.json([...credentials.keys()].map((email) => ({ email })));
    const row = credentials.get(filter.slice(3));
    return Response.json(row ? [row] : []);
  });

  assert.deepEqual(await adminPasswordState(), { hasPassword: false, canSetPassword: true });
  assert.equal(adminSessionAction.safeParse({ action: "login", email: address, secret: setupCode }).success, false);
  await assert.rejects(setUpAdminPassword("customer@example.test", setupCode, password, password), { message: "unauthorized" });
  await assert.rejects(setUpAdminPassword(address, "wrong code", password, password), { message: "unauthorized" });
  await assert.rejects(setUpAdminPassword(address, setupCode, "short", "short"), { message: "passwordLength" });
  await assert.rejects(setUpAdminPassword(address, setupCode, password, otherPassword), { message: "passwordMismatch" });
  await assert.rejects(setUpAdminPassword(address, setupCode, setupCode, setupCode), { message: "passwordMatchesSetupCode" });

  const first = await setUpAdminPassword(address, setupCode, password, password);
  await assert.rejects(setUpAdminPassword(address, setupCode, otherPassword, otherPassword), { message: "passwordAlreadySet" });
  assert.equal(credentials.get(address)?.password_hash, first.password_hash);
  assert.deepEqual(await adminPasswordState(), { hasPassword: true, canSetPassword: false });

  delete process.env.ADMIN_TOKEN;
  assert.equal(await authenticateAdmin(address, setupCode), null);
  assert.equal(await authenticateAdmin(address, otherPassword), null);
  assert.deepEqual(await authenticateAdmin(address, password), first);

  const now = Date.now();
  const cookie = createAdminCookie(first, now);
  assert.deepEqual(await verifyAdminCookie(cookie, now), { email: address });
  assert.equal(await verifyAdminCookie(cookie + "0", now), undefined);
  assert.equal(await verifyAdminCookie(cookie, now + 8 * 60 * 60 * 1000), undefined);
  credentials.delete(address);
  assert.equal(await verifyAdminCookie(cookie, now), undefined);
});
