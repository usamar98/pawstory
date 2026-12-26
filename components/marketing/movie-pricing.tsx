import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import Link from "./store-link";
import { PaymentOptions } from "@/components/payment-options";
import { brandName, type Locale } from "@/lib/core";
import { homeCopy } from "@/lib/marketing/home-copy";
import { movieLabels, moviePrice, movieStart, movieTiers } from "@/lib/marketing/movie-plans";
import { movieOffers } from "@/lib/marketing/movie-offers";
import { publicUrl } from "@/lib/marketing/seo";
import { samplePoster } from "@/lib/marketing/video-copy";
import { phrase, videoLengthLabel } from "@/lib/messages";
import { storefrontMethods } from "@/lib/server/checkout-payments";
import { StructuredData } from "./structured-data";

const previews = [
  ["birthday", "space-explorer", "pirate-treasure"],
  ["real-pet", "milo-run", "milo-story"],
  ["milo-coast", "cinematic", "the-day-i-found-you"],
];

export async function MoviePricing({ locale }: { locale: Locale }) {
  const copy = homeCopy[locale];
  const labels = movieLabels[locale];
  const offers = movieOffers(locale);
  const home = publicUrl("/" + locale);
  return <section className="film-prices ps-block" id="pricing" aria-labelledby="film-prices-title">
    {offers.length > 0 && <StructuredData value={{
      "@context": "https://schema.org", "@type": "Product", "@id": home + "#movie",
      mainEntityOfPage: { "@id": home + "#webpage" }, name: copy.title, description: copy.description,
      image: publicUrl(samplePoster), brand: { "@type": "Brand", name: brandName }, offers,
    }} />}
    <div className="ps-shell">
      <header className="ps-section-head">
        <h2 id="film-prices-title" className="ps-display">{copy.pricingHeadline[0]} <em>{copy.pricingHeadline[1]}</em></h2>
        <p>{labels.note}</p>
      </header>
      <div className="film-plans">
        {movieTiers.map((tier, index) => (
          <article key={tier} data-tier={tier}>
            <div className="movie-strip" aria-hidden="true">
              {previews[index].map(image => <Image key={image} src={"/art/" + image + ".webp"} alt="" width={224} height={192} sizes="150px"/>)}
            </div>
            <div className="movie-rate"><h3>{labels.plans[index]}</h3><strong>{moviePrice(locale, tier)}</strong></div>
            <p><Check size={18} aria-hidden="true" />{videoLengthLabel(locale, tier)} · MP4</p>
            <p><Check size={18} aria-hidden="true" />{labels.cast[index]}</p>
            {offers.length > 0 ? <Link href={movieStart(locale, tier)} className="ps-button">
              {labels.cta[index]}<ArrowRight size={18} aria-hidden="true" />
            </Link> : <p>{copy.unavailable}</p>}
          </article>
        ))}
      </div>
      {offers.length > 0 && <>
        <p className="ps-tax-note">{copy.tax} {phrase(locale, "videoWait")}</p>
        <PaymentOptions locale={locale} methods={await storefrontMethods(locale)} />
      </>}
    </div>
  </section>;
}
