import "server-only";
import { offers, petLimits, type Locale, type Offer } from "@/lib/core";
import { db } from "./db";
import { RequestError } from "./security";

// Permanent fulfillment record, separate from optional visitor analytics
// and the short-lived video setup. Older orders included both products.
// The unique database key fixes the selection before a Stripe URL can exist.
const offerKey = (id: string) => "order_offer:" + id.toLowerCase();

export type OrderTerms = { offer?: Offer; legacy: boolean; petCount: number };
export async function orderTerms(id: string): Promise<OrderTerms> {
  const { data, error } = await db().from("analytics_events").select("properties")
    .eq("dedupe_key", offerKey(id)).maybeSingle();
  if (error) throw error;
  if (!data) return { legacy: true, petCount: 1 };
  const offer = offers.find(value => value === data.properties?.offer);
  if (!offer) throw new RequestError("unavailable", 503);
  const legacy = data.properties.edition !== 2;
  const petCount: number = legacy ? 1 : data.properties.petCount;
  if (!Number.isInteger(petCount) || petCount < 1 || petCount > petLimits[offer]) throw new RequestError("unavailable", 503);
  return { offer, legacy, petCount };
}

export async function orderOffer(id: string) {
  return (await orderTerms(id)).offer;
}

export async function recordOffer(id: string, locale: Locale, offer: Offer, existingSession = false, petCount = 1) {
  if (!existingSession) {
    const { error } = await db().from("analytics_events").insert({
      event_name: "order_offer", dedupe_key: offerKey(id), order_id: id, locale,
      properties: { offer, edition: 2, petCount },
    });
    if (!error) return;
    if (error.code !== "23505") throw error;
  }
  if (await orderOffer(id) !== offer) throw new RequestError("checkoutActive", 409);
}
