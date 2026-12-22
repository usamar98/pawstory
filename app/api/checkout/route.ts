import { randomUUID } from "node:crypto";
import { sessionOrigin } from "@/lib/brand";
import { brandName, type Locale } from "@/lib/core";
import { phrase } from "@/lib/messages";
import { bindBundleVideo, validateBundleVideo } from "@/lib/server/bundle-video";
import { prepareComicOrder } from "@/lib/server/comic-order";
import { setting } from "@/lib/server/config";
import { db, rpc } from "@/lib/server/db";
import { checkoutSchema } from "@/lib/server/input";
import { assertOrigin, errorResponse, ipHash, noStore, rateLimit, readJson, RequestError, session } from "@/lib/server/security";
import { saveMarketingCheckout } from "@/lib/server/meta";
import { stripeClient } from "@/lib/server/stripe";
import { createComicCheckout } from "@/lib/server/checkout-payments";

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
    const { projectId, tier, email, video } = result.data;
    if (video && video.id !== projectId) throw new RequestError("invalid", 422);
    await rateLimit(`checkout:${hash}`, 12, 600);
    const { locale, market, items, petCount } = await prepareComicOrder("purchase", result.data);
    if (video) validateBundleVideo(video, tier, petCount);

    // The saved preview determines the market. Use the same minor units for
    // the order and the Stripe line item that the webhook reconciles.
    const amount = market[tier];
    const stripe = stripeClient();
    const order = await rpc<{ result: string; order_id?: string; stripe_session_id?: string }>("initialize_checkout", {
      p_order_id: randomUUID(), p_project_id: projectId, p_session_hash: hash, p_tier: tier, p_email: email,
      p_subtotal_cents: amount, p_currency: market.currency, p_consent_at: new Date().toISOString(),
      p_items: items,
    });
    if (order.result === "conflict") throw new RequestError("checkoutActive", 409);
    const orderId = order.order_id;
    if (!orderId) throw new RequestError("unavailable", 503);
    await bindBundleVideo(orderId, hash, ipHash(request), !!order.stripe_session_id, video);
    const orderUrl = `/${locale}/orders/${orderId}`;
    const saveConsent = (live: boolean) => saveMarketingCheckout(request, hash, orderId, locale, live)
      .catch(() => console.warn("Marketing receipt unavailable"));
    if (order.stripe_session_id) {
      const existing = await stripe.checkout.sessions.retrieve(order.stripe_session_id);
      if (existing.status === "open" && existing.url) await saveConsent(existing.livemode);
      return noStore({ url: existing.status === "open" && existing.url ? existing.url : orderUrl });
    }

    const metadata = { order_id: orderId };
    const siteUrl = sessionOrigin(new URL(request.url).origin);
    const checkout = await createComicCheckout(stripe, {
      mode: "payment", adaptive_pricing: { enabled: false },
      line_items: [{
        quantity: 1,
        price_data: {
          currency: market.currency,
          unit_amount: amount,
          product_data: { name: `${brandName} · ${phrase(locale, tier)} · ${phrase(locale, "bundleTitle")}` },
        },
      }],
      client_reference_id: orderId, metadata, payment_intent_data: { metadata },
      customer_email: email, locale: checkoutLanguages[locale],
      success_url: siteUrl + orderUrl, cancel_url: `${siteUrl}/${locale}/create?preview=${projectId}&tier=${tier}`,
      billing_address_collection: "auto", automatic_tax: { enabled: setting("STRIPE_AUTOMATIC_TAX") === "true" },
    }, orderId);
    if (!checkout.url) throw new Error("Stripe hosted session has no URL");
    const { error } = await db().from("orders").update({ stripe_session_id: checkout.id })
      .eq("id", orderId).is("stripe_session_id", null);
    if (error) throw error;
    const { data: saved, error: saveError } = await db().from("orders").select("stripe_session_id").eq("id", orderId).single();
    if (saveError || saved.stripe_session_id !== checkout.id) throw new Error("Stripe session could not be bound to order");
    await saveConsent(checkout.livemode);
    return noStore({ url: checkout.url });
  } catch (error) { return errorResponse(error); }
}
