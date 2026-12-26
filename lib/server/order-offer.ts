import "server-only";
import { baseLocale, offers, petLimits, type Locale, type Offer } from "@/lib/core";
import { regionalFields } from "./regional-locale";
import { movieTiers, type MovieTier } from "@/lib/marketing/movie-plans";
import { db } from "./db";
import { RequestError } from "./security";

// Permanent fulfillment record, separate from optional visitor analytics
// and the short-lived video setup. Older orders included both products.
// The unique database key fixes the selection before a Stripe URL can exist.
const offerKey = (id: string) => "order_offer:" + id.toLowerCase();

export type OrderTerms = { offer?: Offer; movieTier?: MovieTier; legacy: boolean; petCount: number; regionalLocale?: "es-es" };
export async function orderTerms(id: string): Promise<OrderTerms> {
  const { data, error } = await db().from("analytics_events").select("properties")
    .eq("dedupe_key", offerKey(id)).maybeSingle();
  if (error) throw error;
  if (!data) return { legacy: true, petCount: 1 };
  const offer = offers.find(value => value === data.properties?.offer);
  if (!offer) throw new RequestError("unavailable", 503);
  const legacy = data.properties.edition !== 2;
  const petCount: number = legacy ? 1 : data.properties.petCount;
  const movieTier = offer === "video" && !legacy ? movieTiers.find(tier => tier === data.properties.movieTier) : undefined;
  if (offer === "video" && data.properties.movieTier != null && !movieTier) throw new RequestError("unavailable", 503);
  const limit = movieTier === "premium" ? petLimits.premium : petLimits[offer];
  if (!Number.isInteger(petCount) || petCount < 1 || petCount > limit) throw new RequestError("unavailable", 503);
  return { offer, legacy, petCount, ...(movieTier && { movieTier }), ...(data.properties.regionalLocale === "es-es" && { regionalLocale: "es-es" as const }) };
}

export async function orderOffer(id: string) {
  return (await orderTerms(id)).offer;
}

export async function recordOffer(id: string, locale: Locale, offer: Offer, existingSession = false, petCount = 1, movieTier?: MovieTier) {
  if (!existingSession) {
    const { error } = await db().from("analytics_events").insert({
      event_name: "order_offer", dedupe_key: offerKey(id), order_id: id, locale: baseLocale(locale),
      properties: { offer, edition: 2, petCount, ...regionalFields(locale), ...(offer === "video" && movieTier && { movieTier }) },
    });
    if (!error) return;
    if (error.code !== "23505") throw error;
  }
  const saved = await orderTerms(id);
  if (saved.offer !== offer || (!saved.legacy && saved.petCount !== petCount) ||
      (offer === "video" && (saved.movieTier ?? "basic") !== (movieTier ?? "basic"))) {
    throw new RequestError("checkoutActive", 409);
  }
}
