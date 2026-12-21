import Stripe from "stripe";
import { apexOrigin, previousOrigin, siteUrl } from "../lib/brand";
import { paymentMethods } from "../lib/payment-methods";
import { availableMethods, checkoutProfileName, readProfiles, usableProfile } from "../lib/stripe-profile";

// Run only on a production deployment of this storefront. Never change the
// default configuration, or override Dashboard edits to an existing profile.
export function shouldConfigurePayments(env: Readonly<Record<string, string | undefined>>) {
  return env.npm_lifecycle_event === "prebuild" && env.VERCEL === "1" && env.VERCEL_ENV === "production"
    && [siteUrl, apexOrigin, previousOrigin].includes(env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "") ?? "")
    && env.ENABLE_CHECKOUT?.trim() === "true" && !!env.STRIPE_WEBHOOK_SECRET?.trim()
    && /^(?:sk|rk)_(?:live|test)_/.test(env.STRIPE_SECRET_KEY?.trim() ?? "");
}

export async function setupCheckoutProfile(stripe: Stripe) {
  const profiles = await readProfiles(stripe);
  const { standard, comics } = profiles;
  if (comics || !standard?.active || !standard.card?.available) return usableProfile(profiles);

  // Stripe omits methods the account cannot configure. A display preference
  // never grants a missing capability or accepts additional merchant terms.
  let requested = paymentMethods.filter(key => !!standard[key]);
  if (requested.every(key => standard[key]?.display_preference.value === "on")) return standard;

  while (requested.length > 1) {
    const preferences = Object.fromEntries(requested.map(key => [key, { display_preference: { preference: "on" } }]));
    try {
      const created = await stripe.paymentMethodConfigurations.create(
        { name: checkoutProfileName, ...preferences },
        { idempotencyKey: "mypawstory-comics-v1-" + requested.join("-"), timeout: 5000, maxNetworkRetries: 1 },
      );
      return usableProfile({ standard, comics: created });
    } catch (error) {
      // Only a definitive validation error on one optional method permits
      // another create. Never resubmit a different payload after a timeout.
      if (!(error instanceof Stripe.errors.StripeInvalidRequestError) || error.statusCode !== 400) throw error;
      const rejected = error.param?.split(/[.\[]/)[0];
      if (!rejected || rejected === "card" || !requested.some(key => key === rejected)) throw error;
      requested = requested.filter(key => key !== rejected);
    }
  }
  return standard;
}

if (shouldConfigurePayments(process.env)) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!.trim());
  setupCheckoutProfile(stripe).then(profile => {
    console.info("Stripe checkout configuration", profile?.is_default ? "default" : "MyPawStory", availableMethods(profile));
  }).catch(() => {
    // A restricted key or Stripe outage must not take card checkout offline.
    console.warn("Could not prepare the MyPawStory payment configuration. Existing Stripe Checkout settings remain available.");
  });
}
