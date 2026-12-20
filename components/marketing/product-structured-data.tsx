import { brandName, marketPricing, tiers, type Locale } from "../../lib/core";
import { comicIntent, comicPath } from "@/lib/marketing/landing-paths";
import { homeCopy } from "../../lib/marketing/home-copy";
import { comicFeatures } from "@/lib/messages";
import { publicUrl } from "../../lib/marketing/seo";
import { salesAvailability } from "../../lib/server/config";
import { StructuredData } from "./structured-data";

export function ProductStructuredData({ locale, path, name, description, image }: {
  locale: Locale;
  path: string;
  name: string;
  description: string;
  image: string;
}) {
  const available = salesAvailability(locale);
  const market = marketPricing[locale];
  const offers = tiers.flatMap((tier, index) => {
    if (!available[tier]) return [];
    const intent = comicIntent(locale, path);
    const { video, lengths } = comicFeatures(locale, tier);
    return [{
      "@type": "Offer",
      name: homeCopy[locale].planNames[index],
      description: `${video} · ${lengths}`,
      url: publicUrl(comicPath(locale, intent, tier)),
      price: (market[tier] / 100).toFixed(2),
      priceCurrency: market.currency.toUpperCase(),
    }];
  });

  if (offers.length === 0) return null;
  return <StructuredData value={{
    "@context": "https://schema.org",
    "@type": "Product", "@id": publicUrl(path) + "#comic",
    mainEntityOfPage: { "@id": publicUrl(path) + "#webpage" },
    name,
    description,
    image: publicUrl(image),
    brand: { "@type": "Brand", name: brandName },
    offers,
  }} />;
}
