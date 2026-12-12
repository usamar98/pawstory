import "server-only";
import Stripe from "stripe";
import { requireSetting } from "./config";

let client: Stripe | undefined;
export function stripeClient() {
  client ??= new Stripe(requireSetting("STRIPE_SECRET_KEY"), { maxNetworkRetries: 1, timeout: 12_000 });
  return client;
}

export function stripeEvent(stripe: Stripe, body: string, signature: string, secret: string) {
  return stripe.webhooks.constructEvent(body, signature, secret);
}
