import { randomUUID } from "node:crypto";
import { sessionOrigin } from "@/lib/brand";
import type { Locale } from "@/lib/core";
import { prepareComicOrder } from "@/lib/server/comic-order";
import { setting, stripePriceId } from "@/lib/server/config";
import { db, rpc } from "@/lib/server/db";
import { checkoutSchema } from "@/lib/server/input";
import { assertOrigin, errorResponse, noStore, rateLimit, readJson, RequestError, session } from "@/lib/server/security";
import { stripeClient } from "@/lib/server/stripe";

const checkoutLanguages = { en: "en", de: "de", fr: "fr", "pt-br": "pt-BR", es: "es-419" } as const satisfies Record<Locale, string>;
export const runtime = "nodejs";
export const maxDuration = 40;

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const hash = await session();
    if (!hash) throw new RequestError("unauthorized", 403);
    const result = checkoutSchema.safeParse(await readJson(request));
    if (!result.success) throw new RequestError("invalid", 422);
    const { projectId, tier, email } = result.data;
    await rateLimit(`checkout:${hash}`, 12, 600);
    const { locale, market, items } = await prepareComicOrder("purchase", result.data);

    const stripe = stripeClient();
    const priceId = stripePriceId(locale, tier);
    const price = await stripe.prices.retrieve(priceId);
    if (!price.active || price.type !== "one_time" || price.unit_amount !== market[tier] || price.currency !== market.currency
      || price.billing_scheme !== "per_unit" || price.transform_quantity) throw new RequestError("priceChanged", 409);

    const order = await rpc<{ result: string; order_id?: string; stripe_session_id?: string }>("initialize_checkout", {
      p_order_id: randomUUID(), p_project_id: projectId, p_session_hash: hash, p_tier: tier, p_email: email,
      p_subtotal_cents: market[tier], p_currency: market.currency, p_consent_at: new Date().toISOString(),
      p_items: items,
    });
    if (order.result === "conflict") throw new RequestError("checkoutActive", 409);
    const orderId = order.order_id;
    if (!orderId) throw new RequestError("unavailable", 503);
    const orderUrl = `/${locale}/orders/${orderId}`;
    if (order.stripe_session_id) {
      const existing = await stripe.checkout.sessions.retrieve(order.stripe_session_id);
      return noStore({ url: existing.status === "open" && existing.url ? existing.url : orderUrl });
    }

    const metadata = { order_id: orderId };
    const siteUrl = sessionOrigin(new URL(request.url).origin);
    const checkout = await stripe.checkout.sessions.create({
      mode: "payment", line_items: [{ price: priceId, quantity: 1 }], adaptive_pricing: { enabled: false },
      client_reference_id: orderId, metadata, payment_intent_data: { metadata },
      customer_email: email, locale: checkoutLanguages[locale],
      success_url: siteUrl + orderUrl, cancel_url: `${siteUrl}/${locale}/create?preview=${projectId}`,
      billing_address_collection: "auto", automatic_tax: { enabled: setting("STRIPE_AUTOMATIC_TAX") === "true" },
    }, { idempotencyKey: `pawstory-checkout-${orderId}` });
    if (!checkout.url) throw new Error("Stripe hosted session has no URL");
    const { error } = await db().from("orders").update({ stripe_session_id: checkout.id })
      .eq("id", orderId).is("stripe_session_id", null);
    if (error) throw error;
    const { data: saved, error: saveError } = await db().from("orders").select("stripe_session_id").eq("id", orderId).single();
    if (saveError || saved.stripe_session_id !== checkout.id) throw new Error("Stripe session could not be bound to order");
    return noStore({ url: checkout.url });
  } catch (error) { return errorResponse(error); }
}
