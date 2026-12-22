import assert from "node:assert/strict";
import { test } from "node:test";
import Stripe from "stripe";
import { locales } from "../lib/core";
import { marketMethods, paymentMethods } from "../lib/payment-methods";
import { availableMethods, checkoutProfileName } from "../lib/stripe-profile";
import { createComicCheckout } from "../lib/server/checkout-payments";
import { setupCheckoutProfile, shouldConfigurePayments } from "../scripts/configure-payments";

const profile = (isDefault: boolean, enabled: readonly string[] = ["card"]) => ({
  id: isDefault ? "pmc_default" : "pmc_comics", object: "payment_method_configuration",
  name: isDefault ? "Default" : checkoutProfileName, parent: null, application: null,
  is_default: isDefault, active: true, livemode: false,
  ...Object.fromEntries(paymentMethods.map(key => [key, {
    available: enabled.includes(key), display_preference: { preference: enabled.includes(key) ? "on" : "off", value: enabled.includes(key) ? "on" : "off" },
  }])),
});
const list = (...data: ReturnType<typeof profile>[]) => Response.json({ object: "list", data, has_more: false });
const invalid = (param: string) => Response.json({ error: { type: "invalid_request_error", message: "Not supported", param } }, { status: 400 });

// Exercise the installed Stripe SDK including form encoding, headers, error
// mapping and pagination, without a Stripe account or any outbound requests.
function offlineStripe(handle: (path: string, body: URLSearchParams, headers: Headers) => Response) {
  return new Stripe("sk_test_offline", {
    maxNetworkRetries: 0,
    httpClient: Stripe.createFetchHttpClient(async (url, init) => {
      const request = new Request(url, init);
      return handle(request.method + " " + new URL(request.url).pathname, new URLSearchParams(await request.text()), request.headers);
    }),
  });
}
const configurations = "GET /v1/payment_method_configurations";
const createProfile = "POST /v1/payment_method_configurations";
const checkout = "POST /v1/checkout/sessions";
const checkoutResult = () => Response.json({ id: "cs_paid_fixture", url: "https://checkout.invalid/test" });

test("payment setup requires an enabled Vercel production build for this site", () => {
  const env = { npm_lifecycle_event: "prebuild", VERCEL: "1", VERCEL_ENV: "production", ENABLE_CHECKOUT: "true",
    NEXT_PUBLIC_APP_URL: "https://www.mypawstory.app/", STRIPE_SECRET_KEY: "sk_test_fixture", STRIPE_WEBHOOK_SECRET: "test" };
  assert.ok(shouldConfigurePayments(env));
  for (const overrides of [{ npm_lifecycle_event: "test" }, { VERCEL: "" }, { VERCEL_ENV: "preview" },
    { NEXT_PUBLIC_APP_URL: "https://other.invalid" }, { ENABLE_CHECKOUT: "false" }, { STRIPE_SECRET_KEY: "" }, { STRIPE_WEBHOOK_SECRET: "" }]) {
    assert.equal(shouldConfigurePayments({ ...env, ...overrides }), false);
  }
});

test("creates only a dedicated profile, leaves other apps alone and reuses the result", async () => {
  const standard = profile(true);
  const comics = profile(false, paymentMethods);
  let created = false;
  const writes: string[] = [];
  const stripe = offlineStripe((path, body, headers) => {
    if (path === configurations) return created ? list(standard, comics) : list(standard);
    writes.push(path);
    assert.equal(path, createProfile);
    assert.match(headers.get("idempotency-key")!, /^mypawstory-comics-v1-/);
    assert.equal(body.get("name"), checkoutProfileName);
    for (const key of paymentMethods) assert.equal(body.get(key + "[display_preference][preference]"), "on");
    assert.equal([...body.keys()].length, paymentMethods.length + 1);
    assert.doesNotMatch(body.toString(), /paypal|afterpay|sepa_debit|oxxo|parent/);
    created = true;
    return Response.json(comics);
  });
  assert.equal((await setupCheckoutProfile(stripe))?.id, "pmc_comics");
  assert.equal((await setupCheckoutProfile(stripe))?.id, "pmc_comics");
  assert.deepEqual(writes, [createProfile]);
});

test("respects already configured, merchant-disabled, ineligible and archived methods", async () => {
  const standard = profile(true, paymentMethods);
  for (const profiles of [[standard], [standard, profile(false)], [standard, { ...profile(false), active: false }]]) {
    const stripe = offlineStripe(path => { assert.equal(path, configurations); return list(...profiles); });
    const chosen = await setupCheckoutProfile(stripe);
    if (profiles[1]?.active) assert.deepEqual(availableMethods(chosen), ["card"]);
    else assert.equal(chosen?.id, "pmc_default");
  }
  assert.deepEqual(availableMethods(undefined), []);
});

test("a rejected optional method never disables card checkout or replays a changed payload with the same key", async () => {
  const keys = new Set<string>();
  const stripe = offlineStripe((path, body, headers) => {
    if (path === configurations) return list(profile(true));
    assert.equal(path, createProfile);
    keys.add(headers.get("idempotency-key")!);
    assert.equal(body.get("card[display_preference][preference]"), "on");
    if (body.has("klarna[display_preference][preference]")) return invalid("klarna[display_preference][preference]");
    return Response.json(profile(false, ["card", "apple_pay", "google_pay"]));
  });
  assert.deepEqual(availableMethods(await setupCheckoutProfile(stripe)), ["card", "apple_pay", "google_pay"]);
  assert.equal(keys.size, 2);
});

test("currency and merchant filters use only account-enabled methods in every locale", () => {
  const wallets = ["card", "apple_pay", "google_pay", "link"];
  assert.deepEqual(marketMethods("en", paymentMethods, "US"), [...wallets, "amazon_pay", "klarna", "cashapp"]);
  for (const locale of ["de", "fr"] as const) {
    assert.deepEqual(marketMethods(locale, paymentMethods, "DE"), [...wallets, "amazon_pay"]);
    assert.deepEqual(marketMethods(locale, paymentMethods, "US"), [...wallets, "amazon_pay"]);
  }
  assert.deepEqual(marketMethods("pt-br", paymentMethods), [...wallets, "amazon_pay"]);
  assert.deepEqual(marketMethods("es", paymentMethods), [...wallets, "amazon_pay"]);
  for (const locale of locales) assert.deepEqual(marketMethods(locale, ["card"]), ["card"]);
});

test("a restricted profile key preserves dynamic checkout with the original order idempotency key", async () => {
  const calls: string[] = [];
  const stripe = offlineStripe((path, body, headers) => {
    calls.push(path);
    if (path === configurations) return Response.json({ error: { type: "invalid_request_error", message: "Permission denied" } }, { status: 403 });
    assert.equal(path, checkout);
    assert.equal(body.has("payment_method_configuration"), false);
    assert.equal(body.has("payment_method_types[0]"), false);
    assert.equal(headers.get("idempotency-key"), "pawstory-checkout-123");
    assert.equal(body.get("excluded_payment_method_types[0]"), "oxxo");
    return checkoutResult();
  });
  assert.equal((await createComicCheckout(stripe, { mode: "payment" }, "123")).id, "cs_paid_fixture");
  assert.deepEqual(calls, [configurations, checkout]);
});

test("only an explicit configuration rejection allows a retry, with no duplicate order", async () => {
  for (const param of ["payment_method_configuration", "currency"]) {
    const attempts: string[] = [];
    const stripe = offlineStripe((path, body, headers) => {
      if (path === configurations) return list(profile(true), profile(false, paymentMethods));
      assert.equal(path, checkout);
      attempts.push(headers.get("idempotency-key")!);
      if (body.get("payment_method_configuration") === "pmc_comics") return invalid(param);
      return checkoutResult();
    });
    const response = createComicCheckout(stripe, { mode: "payment" }, "456");
    if (param === "currency") await assert.rejects(response, /Not supported/);
    else assert.equal((await response).id, "cs_paid_fixture");
    assert.equal(attempts.length, param === "currency" ? 1 : 2);
    assert.deepEqual([...new Set(attempts)], ["pawstory-checkout-456"]);
  }
});
