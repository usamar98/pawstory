import { randomUUID } from "node:crypto";
import { sessionOrigin } from "@/lib/brand";
import { brandName, fulfillmentTier, type Locale } from "@/lib/core";
import { cinema } from "@/lib/cinema-copy";
import { additionalFilmCents, movieComicCents, photoPackCents } from "@/lib/movie-extras";
import { moviePlanName, moviePlans } from "@/lib/marketing/movie-plans";
import { offerName } from "@/lib/messages";
import { recordOffer } from "@/lib/server/order-offer";
import { videoOrder } from "@/lib/server/video-order";
import { bindBundleVideo, validateBundleVideo } from "@/lib/server/bundle-video";
import { prepareComicOrder } from "@/lib/server/comic-order";
import { setting, videoEnabled } from "@/lib/server/config";
import { db, rpc } from "@/lib/server/db";
import { checkoutSchema } from "@/lib/server/input";
import { assertOrigin, errorResponse, ipHash, noStore, rateLimit, readJson, RequestError, session } from "@/lib/server/security";
import type Stripe from "stripe";
import { marketingStep, saveMarketingCheckout } from "@/lib/server/meta";
import { stripeClient } from "@/lib/server/stripe";
import { createComicCheckout } from "@/lib/server/checkout-payments";

const checkoutLanguages = { en: "en", de: "de", fr: "fr", "pt-br": "pt-BR", es: "es-419", "es-es": "es" } as const satisfies Record<Locale, string>;
export const runtime = "nodejs";
export const maxDuration = 40;

async function bookOrder(request: Request, hash: string) {
  const result = checkoutSchema.safeParse(await readJson(request));
  if (!result.success) throw new RequestError("invalid", 422);
  const { projectId, tier, email, video, offer } = result.data;
  if (fulfillmentTier(offer) !== tier || (offer === "comic" && video) || (video && video.id !== projectId)) throw new RequestError("invalid", 422);
  const { locale, market, items, petCount } = await prepareComicOrder("purchase", result.data);
  if (offer !== "comic" && !videoEnabled()) throw new RequestError("unavailable", 503);
  if (video) validateBundleVideo(video, tier, petCount);

  // The saved preview determines the market. Use the same minor units for
  // the order and the Stripe line item that the webhook reconciles.
  const amount = market[offer];
  const order = await rpc<{ result: string; order_id?: string; stripe_session_id?: string }>("initialize_checkout", {
    p_order_id: randomUUID(), p_project_id: projectId, p_session_hash: hash, p_tier: tier, p_email: email,
    p_subtotal_cents: amount, p_currency: market.currency, p_consent_at: new Date().toISOString(),
    p_items: items,
  });
  if (order.result === "conflict") throw new RequestError("checkoutActive", 409);
  if (!order.order_id) throw new RequestError("unavailable", 503);
  return { offer, email, projectId, video, locale, market, petCount, amount, movieTier: undefined, orderId: order.order_id, sessionId: order.stripe_session_id };
}

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const standalone = request.headers.get("content-type")?.startsWith("multipart/form-data") === true;
    const hash = await session(standalone);
    if (!hash) throw new RequestError("unauthorized", 403);
    await rateLimit(`checkout:${hash}`, 12, 600);
    const { offer, email, projectId, video, locale, market, orderId, sessionId, petCount, amount, movieTier } = standalone
      ? await videoOrder(request, hash) : await bookOrder(request, hash);
    const stripe = stripeClient();
    await recordOffer(orderId, locale, offer, !!sessionId, petCount, movieTier, video?.extras);
    if (offer !== "comic") await bindBundleVideo(orderId, hash, ipHash(request), !!sessionId, video);
    const orderUrl = `/${locale}/orders/${orderId}`;
    const marketing = async (checkout: Stripe.Checkout.Session, fresh: boolean) => {
      if (!checkout.url || checkout.status !== "open" || checkout.mode !== "payment" ||
        checkout.client_reference_id !== orderId || checkout.metadata?.order_id !== orderId ||
        checkout.amount_subtotal !== amount || checkout.currency !== market.currency) return [];
      try {
        const steps = fresh && standalone
          ? await marketingStep(request, hash, locale, projectId, "PhotoAdded", true) : [];
        const events = await saveMarketingCheckout(request, hash, orderId, locale, checkout.livemode, {
          offer, email, cents: checkout.amount_total ?? amount, currency: market.currency, fresh,
        });
        return [...steps, ...events];
      } catch { console.warn("Marketing receipt unavailable"); return []; }
    };
    if (sessionId) {
      const existing = await stripe.checkout.sessions.retrieve(sessionId);
      if (existing.status === "open" && existing.url) await marketing(existing, false);
      return noStore({ url: existing.status === "open" && existing.url ? existing.url : orderUrl });
    }

    const metadata = { order_id: orderId, offer, ...(movieTier && { movie_tier: movieTier }) };
    const siteUrl = sessionOrigin(new URL(request.url).origin);
    const line = (name: string, unit_amount: number, quantity = 1) => ({
      quantity, price_data: { currency: market.currency, unit_amount, product_data: { name: brandName + " · " + name } },
    });
    const items = movieTier ? [line(moviePlanName(locale, movieTier), moviePlans[movieTier].cents)] :
      [line(offerName(locale, offer), amount)];
    if (video?.extras?.photos) items.push(line(cinema(locale, "pack"), photoPackCents));
    if (video?.extras?.comic) items.push(line(cinema(locale, "comicBook"), movieComicCents));
    if (video?.extras?.films.length) items.push(line(cinema(locale, "moreFilms"), additionalFilmCents, video.extras.films.length));
    const checkout = await createComicCheckout(stripe, {
      mode: "payment", adaptive_pricing: { enabled: false },
      line_items: items,
      client_reference_id: orderId, metadata, payment_intent_data: { metadata },
      customer_email: email, locale: checkoutLanguages[locale],
      success_url: siteUrl + orderUrl, cancel_url: offer === "video" ? `${siteUrl}/${locale}/pet-video-maker#resume=${projectId}` : `${siteUrl}/${locale}/create?preview=${projectId}&offer=${offer}`,
      billing_address_collection: "auto", automatic_tax: { enabled: setting("STRIPE_AUTOMATIC_TAX") === "true" },
    }, orderId);
    if (!checkout.url) throw new Error("Stripe hosted session has no URL");
    const { error } = await db().from("orders").update({ stripe_session_id: checkout.id })
      .eq("id", orderId).is("stripe_session_id", null);
    if (error) throw error;
    const { data: saved, error: saveError } = await db().from("orders").select("stripe_session_id").eq("id", orderId).single();
    if (saveError || saved.stripe_session_id !== checkout.id) throw new Error("Stripe session could not be bound to order");
    const events = await marketing(checkout, true);
    return noStore({ url: checkout.url, ...(events.length && { events }) });
  } catch (error) { return errorResponse(error); }
}
