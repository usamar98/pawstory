import { randomUUID } from "node:crypto";
import { marketPricing, plans, siteUrl, themes, type Locale } from "@/lib/core";
import { salesAvailability, setting, stripePriceId } from "@/lib/server/config";
import { comicReservationCents, packageLimitCents } from "@/lib/server/costs";
import { db, rpc, runtimeSettings } from "@/lib/server/db";
import { checkoutSchema, projectSchema } from "@/lib/server/input";
import { getOwnedPreview } from "@/lib/server/preview";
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
    const { projectId, tier, email, dedication } = result.data;
    await rateLimit(`checkout:${hash}`, 12, 600);
    const preview = await getOwnedPreview(projectId);
    if (preview?.status !== "completed" || preview.project.photos_deleted_at || preview.project.photos_deletion_requested_at) throw new RequestError("notFound", 404);
    const input = projectSchema.parse(preview.project.input);
    if (!salesAvailability(input.locale)[tier]) throw new RequestError("unavailable", 503);
    const controls = await runtimeSettings();
    if (controls.paused || controls.disabledTiers.includes(tier)) throw new RequestError("unavailable", 503);
    const plan = plans[tier];
    if (input.pets.length > plan.maxPets) throw new RequestError("planPets", 422);
    const budget = comicReservationCents(tier);
    if (budget * plan.stories > Math.min(packageLimitCents(tier), controls.dailyAi)) throw new RequestError("unavailable", 503);
    const selectedThemes = plan.stories === 1 ? [input.theme] : [...themes];
    const { data: activeThemes, error: catalogError } = await db().from("story_templates").select("id").in("id", selectedThemes).eq("enabled", true);
    if (catalogError) throw catalogError;
    if (activeThemes.length !== selectedThemes.length) throw new RequestError("unavailable", 503);

    const stripe = stripeClient();
    const priceId = stripePriceId(input.locale, tier);
    const market = marketPricing[input.locale];
    const price = await stripe.prices.retrieve(priceId);
    if (!price.active || price.type !== "one_time" || price.unit_amount !== market[tier] || price.currency !== market.currency
      || price.billing_scheme !== "per_unit" || price.transform_quantity) throw new RequestError("priceChanged", 409);

    const order = await rpc<{ result: string; order_id?: string; stripe_session_id?: string }>("initialize_checkout", {
      p_order_id: randomUUID(), p_project_id: projectId, p_session_hash: hash, p_tier: tier, p_email: email,
      p_subtotal_cents: market[tier], p_currency: market.currency, p_consent_at: new Date().toISOString(),
      p_items: selectedThemes.map((theme) => ({ theme, pages: plan.pages, quality: plan.quality, estimated_cents: budget, dedication: plan.quality === "premium" ? dedication ?? null : null })),
    });
    if (order.result === "conflict") throw new RequestError("checkoutActive", 409);
    const orderId = order.order_id;
    if (!orderId) throw new RequestError("unavailable", 503);
    const orderUrl = `/${input.locale}/orders/${orderId}`;
    if (order.stripe_session_id) {
      const existing = await stripe.checkout.sessions.retrieve(order.stripe_session_id);
      return noStore({ url: existing.status === "open" && existing.url ? existing.url : orderUrl });
    }

    const metadata = { order_id: orderId };
    const checkout = await stripe.checkout.sessions.create({
      mode: "payment", line_items: [{ price: priceId, quantity: 1 }], adaptive_pricing: { enabled: false },
      client_reference_id: orderId, metadata, payment_intent_data: { metadata },
      customer_email: email, locale: checkoutLanguages[input.locale],
      success_url: siteUrl + orderUrl, cancel_url: `${siteUrl}/${input.locale}/create?preview=${projectId}`,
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
