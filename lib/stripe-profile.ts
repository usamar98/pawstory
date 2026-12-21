import type Stripe from "stripe";
import { paymentMethods, type PaymentMethod } from "./payment-methods";

export const checkoutProfileName = "MyPawStory comics";
type Profile = Stripe.PaymentMethodConfiguration;

export async function readProfiles(stripe: Stripe) {
  let standard: Profile | undefined, comics: Profile | undefined;
  for await (const profile of stripe.paymentMethodConfigurations.list({ limit: 100 }, { timeout: 2500, maxNetworkRetries: 0 })) {
    if (profile.application || profile.parent) continue;
    if (profile.is_default) standard = profile;
    else if (profile.name === checkoutProfileName) comics = profile;
  }
  return { standard, comics };
}

export function usableProfile({ comics, standard }: Awaited<ReturnType<typeof readProfiles>>) {
  if (comics?.active && comics.card?.available) return comics;
  return standard?.active && standard.card?.available ? standard : undefined;
}

export function availableMethods(profile?: Profile): PaymentMethod[] {
  return paymentMethods.filter(method => profile?.[method]?.available);
}
