import "server-only";
import { offers, type Locale, type Offer } from "@/lib/core";
import { db } from "./db";
import { RequestError } from "./security";

// Permanent fulfillment record, separate from optional visitor analytics
// and the short-lived video setup. Older orders included both products.
// The unique database key fixes the selection before a Stripe URL can exist.
const offerKey = (id: string) => "order_offer:" + id.toLowerCase();

export async function orderOffer(id: string): Promise<Offer | undefined> {
  const { data, error } = await db().from("analytics_events").select("properties")
    .eq("dedupe_key", offerKey(id)).maybeSingle();
  if (error) throw error;
  if (!data) return;
  const offer = offers.find(value => value === data.properties?.offer);
  if (!offer) throw new RequestError("unavailable", 503);
  return offer;
}

export async function recordOffer(id: string, locale: Locale, offer: Offer, existingSession = false) {
  if (!existingSession) {
    const { error } = await db().from("analytics_events").insert({
      event_name: "order_offer", dedupe_key: offerKey(id), order_id: id, locale,
      properties: { offer },
    });
    if (!error) return;
    if (error.code !== "23505") throw error;
  }
  if (await orderOffer(id) !== offer) throw new RequestError("checkoutActive", 409);
}
