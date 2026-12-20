import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import headers from "next/headers";
import { POST } from "../app/api/admin/comics/route";
import { GET } from "../app/api/preview/[id]/route";
import { siteUrl } from "../lib/core";
import { createAdminCookie } from "../lib/server/admin";
import { getOwnedOrder } from "../lib/server/orders";
import { randomToken, tokenHash } from "../lib/server/security";

test("only the signed-in admin who owns a preview can start and open a test without Stripe", async (t) => {
  const credential = { email: "founder@example.test", password_hash: "test-only" };
  const projectId = randomUUID();
  const orderId = randomUUID();
  const owner = randomToken();
  const env = {
    ADMIN_EMAILS: credential.email, NEXT_PUBLIC_SUPABASE_URL: "https://db.invalid", NEXT_PUBLIC_ENABLE_ULTIMATE: "true",
    SUPABASE_SERVICE_ROLE_KEY: "test", SESSION_SECRET: "s".repeat(44), ENABLE_CHECKOUT: "false",
    OPENAI_API_KEY: "fixture", FAL_KEY: "fixture", FAL_IMAGE_MODEL: "fixture", CRON_SECRET: "fixture",
  };
  for (const [key, value] of Object.entries(env)) {
    const previous = process.env[key];
    process.env[key] = value;
    t.after(() => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
  }
  const jar = new Map([["pawstory_session", owner]]);
  t.mock.method(headers, "cookies", async () => ({ get: (key: string) => ({ value: jar.get(key) }) }));
  const orderCalls: Record<string, unknown>[] = [];
  const project = {
    id: projectId, session_hash: tokenHash(owner), locale: "en",
    input: { locale: "en", theme: "superhero", style: "classic", pets: [{ name: "Jolly", species: "dog", traits: [], photoCount: 1 }] },
  };
  t.mock.method(globalThis, "fetch", async (input: URL | RequestInfo, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    assert.equal(url.origin, "https://db.invalid");
    const filter = url.searchParams;
    switch (url.pathname) {
      case "/rest/v1/admin_credentials": return Response.json([credential]);
      case "/rest/v1/rpc/take_rate_limit": return Response.json(true);
      case "/rest/v1/story_projects":
        return Response.json(!filter.has("session_hash") || filter.get("session_hash") === `eq.${project.session_hash}` ? [project] : []);
      case "/rest/v1/previews": return Response.json([{ status: "completed", title: "Jolly" }]);
      case "/rest/v1/app_settings": return Response.json({ generation_paused: false, disabled_tiers: [] });
      case "/rest/v1/story_templates": return Response.json([{ id: "space-explorer" }]);
      case "/rest/v1/orders":
        if (filter.has("project_id")) {
          assert.equal(filter.get("email"), `eq.${credential.email}`);
          assert.equal(filter.get("is_admin_test"), "eq.true");
        }
        return Response.json(orderCalls.length ? [{
          id: orderId, locale: "en", email: credential.email, project_id: projectId, is_admin_test: true, status: "generating",
        }] : []);
      case "/rest/v1/rpc/create_admin_test_comic":
        orderCalls.push(JSON.parse(init?.body as string));
        return Response.json({ result: "created", order_id: orderId });
      default: throw new Error("Unexpected API request");
    }
  });

  const preview = async () => (await GET(new Request(`https://pawstory.test/api/preview/${projectId}`),
    { params: Promise.resolve({ id: projectId }) })).json();
  const start = (extra = {}, origin = siteUrl) => POST(new Request(`${siteUrl}/api/admin/comics`, {
    method: "POST", headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({ projectId, tier: "premium", dedication: "For Jolly", ...extra }),
  }));

  const guest = await preview();
  assert.equal(guest.adminTest, undefined);
  assert.equal(guest.available.premium, false);
  assert.equal((await start({ adminTest: true })).status, 403);
  jar.set("pawstory_admin_session", createAdminCookie(credential, Date.now() - 9 * 3600_000));
  assert.equal((await start()).status, 403);
  jar.set("pawstory_admin_session", createAdminCookie(credential));
  assert.equal((await start({}, "https://other.test")).status, 403);
  assert.equal((await start({ email: "guest@example.test", price: 0 })).status, 422);
  jar.set("pawstory_session", randomToken());
  assert.equal((await start()).status, 404);
  jar.set("pawstory_session", owner);
  project.input.theme = "christmas";
  const retired = await preview();
  assert.equal(retired.title, "Jolly");
  assert.deepEqual(retired.available, { basic: false, premium: false, ultimate: false });
  assert.equal((await start()).status, 404);
  project.input.theme = "space-explorer";
  assert.equal((await preview()).available.ultimate, true);
  process.env.NEXT_PUBLIC_ENABLE_ULTIMATE = "false";
  assert.equal((await start({ tier: "ultimate" })).status, 503);
  assert.equal(orderCalls.length, 0);
  const admin = await preview();
  assert.equal(admin.adminTest, true);
  assert.deepEqual(admin.available, { basic: true, premium: true, ultimate: false });
  assert.deepEqual(await (await start()).json(), { url: `/en/orders/${orderId}` });
  assert.equal(orderCalls.length, 1);
  assert.equal(orderCalls[0].p_admin_email, credential.email);
  assert.equal((orderCalls[0].p_items as { theme: string }[])[0].theme, "space-explorer");
  assert.equal(orderCalls[0].p_session_hash, project.session_hash);
  assert.equal((await preview()).adminOrderId, orderId);
  assert.equal((await getOwnedOrder(orderId))?.is_admin_test, true);
  jar.delete("pawstory_admin_session");
  assert.equal(await getOwnedOrder(orderId), null);
  assert.equal((await preview()).adminOrderId, undefined);
});
