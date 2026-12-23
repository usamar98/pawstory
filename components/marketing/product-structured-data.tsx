import { brandName, fulfillmentTier, marketPricing, offers as products, type Locale } from "../../lib/core";
import { comicIntent, offerPath } from "@/lib/marketing/landing-paths";
import { comicFeatures, offerName } from "@/lib/messages";
import { publicUrl } from "../../lib/marketing/seo";
import { offerAvailability } from "../../lib/server/config";
import { StructuredData } from "./structured-data";

export function ProductStructuredData({ locale, path, name, description, image }: {
  locale: Locale;
  path: string;
  name: string;
  description: string;
  image: string;
}) {
  const available = offerAvailability(locale);
  const market = marketPricing[locale];
  const offers = products.flatMap(product => {
    const tier = fulfillmentTier(product);
    if (!available[product]) return [];
    const intent = comicIntent(locale, path);
    const { video, lengths, pages, pets, reader } = comicFeatures(locale, tier, product);
    return [{
      "@type": "Offer",
      name: offerName(locale, product),
      description: [product !== "video" && `${pages} · ${pets} · ${reader}`, product !== "comic" && `${video} · ${lengths}`].filter(Boolean).join(" · "),
      url: publicUrl(offerPath(locale, product, intent)),
      price: (market[product] / 100).toFixed(2),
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
