import { type Locale } from "@/lib/core";
import { phrase } from "@/lib/messages";
import { offerAvailability } from "@/lib/server/config";
import { movieLabels, moviePlanName, moviePlans, movieStart } from "./movie-plans";
import { publicUrl } from "./seo";

export function movieOffers(locale: Locale) {
  if (!offerAvailability(locale).video) return [];
  return (["short"] as const).map((tier, index) => ({
    "@type": "Offer",
    name: moviePlanName(locale, tier),
    description: ["1080p",
      movieLabels[locale].cast[index], phrase(locale, "videoExtras"), "MP4"].join(" · "),
    url: publicUrl(movieStart(locale, tier)),
    price: (moviePlans[tier].cents / 100).toFixed(2),
    priceCurrency: "USD",
  }));
}
