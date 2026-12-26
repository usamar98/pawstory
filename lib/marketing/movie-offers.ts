import { type Locale } from "@/lib/core";
import { phrase } from "@/lib/messages";
import { offerAvailability } from "@/lib/server/config";
import { movieLabels, moviePlanName, moviePlans, movieStart, movieTiers } from "./movie-plans";
import { publicUrl } from "./seo";

export function movieOffers(locale: Locale) {
  if (!offerAvailability(locale).video) return [];
  return movieTiers.map((tier, index) => ({
    "@type": "Offer",
    name: moviePlanName(locale, tier),
    description: [phrase(locale, moviePlans[tier].length),
      movieLabels[locale].cast[index], phrase(locale, "videoExtras"), "MP4"].join(" · "),
    url: publicUrl(movieStart(locale, tier)),
    price: (moviePlans[tier].cents / 100).toFixed(2),
    priceCurrency: "USD",
  }));
}
