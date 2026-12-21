import "server-only";
import Stripe from "stripe";
import type { Locale } from "@/lib/core";
import { marketMethods, type PaymentMethod } from "@/lib/payment-methods";
import { availableMethods, readProfiles, usableProfile } from "@/lib/stripe-profile";
import { stripeClient } from "./stripe";

type CheckoutProfile = { configuration?: string; methods: PaymentMethod[] };
let cache: { stripe: Stripe; expires: number; profile: Promise<CheckoutProfile> } | undefined;

// Cache only the chosen profile ID and public method names. Checkout still
// evaluates live capabilities, device wallets and the buyer's location.
async function checkoutProfile(stripe: Stripe): Promise<CheckoutProfile> {
  if (cache && cache.stripe === stripe && cache.expires > Date.now()) return cache.profile;
  const profile = readProfiles(stripe).then(profiles => {
    const chosen = usableProfile(profiles);
    return { configuration: chosen && !chosen.is_default ? chosen.id : undefined, methods: availableMethods(chosen) };
  }).catch(() => {
    if (cache?.stripe === stripe) cache.expires = Date.now() + 30_000;
    console.warn("Could not read Stripe payment configuration. Using Dashboard checkout defaults.");
    return { methods: [] };
  });
  cache = { stripe, expires: Date.now() + 300_000, profile };
  return profile;
}

export async function storefrontMethods(locale: Locale): Promise<PaymentMethod[]> {
  // Local builds do not need to contact the payment provider.
  if (process.env.VERCEL !== "1" || process.env.VERCEL_ENV !== "production") return [];
  const stripe = stripeClient();
  const { methods } = await checkoutProfile(stripe);
  let country: string | undefined;
  if ((locale === "de" || locale === "fr") && methods.includes("amazon_pay")) {
    // US merchants can present Amazon Pay only in USD.
    country = await stripe.accounts.retrieve(null, {}, { timeout: 2000, maxNetworkRetries: 0 })
      .then(account => account.country).catch(() => undefined);
  }
  return marketMethods(locale, methods, country);
}

export async function createComicCheckout(stripe: Stripe, params: Stripe.Checkout.SessionCreateParams, orderId: string) {
  const { configuration } = await checkoutProfile(stripe);
  const options = { idempotencyKey: `pawstory-checkout-${orderId}` };
  // Hosted Checkout handles Apple Pay and Google Pay through cards. Never
  // force static payment types, which can fail in unsupported currencies.
  const create = (id?: string) => stripe.checkout.sessions.create({
    ...params,
    ...(id ? { payment_method_configuration: id } : {}),
    excluded_payment_method_types: ["oxxo"],
  }, options);
  try {
    return await create(configuration);
  } catch (error) {
    // A configuration can be archived between lookup and submission. Only
    // retry a definite parameter rejection, never an ambiguous payment.
    if (!configuration || !(error instanceof Stripe.errors.StripeInvalidRequestError)
      || error.param !== "payment_method_configuration" || ![400, 404].includes(error.statusCode ?? 0)) throw error;
    cache = undefined;
    return create();
  }
}
