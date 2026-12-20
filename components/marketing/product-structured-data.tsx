import { brandName, marketPricing, tiers, type Locale } from "../../lib/core";
import { homeCopy } from "../../lib/marketing/home-copy";
import { publicUrl } from "../../lib/marketing/seo";
import { salesAvailability } from "../../lib/server/config";
import { StructuredData } from "./structured-data";

export function ProductStructuredData({ locale, path, name, description, image, theme }: {
  locale: Locale;
  path: string;
  name: string;
  description: string;
  image: string;
  theme?: string;
}) {
  const available = salesAvailability(locale);
  const market = marketPricing[locale];
  const offers = tiers.flatMap((tier, index) => {
    if (!available[tier]) return [];
    const params = new URLSearchParams({ tier });
    if (theme) params.set("theme", theme);
    return [{
      "@type": "Offer",
      name: homeCopy[locale].planNames[index],
      url: publicUrl(`/${locale}/create?${params}`),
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
