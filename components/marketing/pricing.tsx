import Link from "@/components/marketing/store-link";
import { ArrowRight, Check, Film, Star } from "lucide-react";
import { AdventureCover } from "@/components/adventure-cover";
import { formatPrice, isTierListed, tiers, type ActiveTheme, type Locale, type Tier } from "@/lib/core";
import { homeCopy } from "@/lib/marketing/home-copy";
import { comicFeatures, phrase } from "@/lib/messages";
import { previewEnabled, salesAvailability } from "@/lib/server/config";

const covers: Record<Tier, ActiveTheme> = { basic: "space-explorer", premium: "superhero", ultimate: "birthday" };

function FeatureList({ features }: { features: string[] }) {
  return <ul>{features.map(feature => (
    <li key={feature}><Check size={17} strokeWidth={2.5} aria-hidden="true" />{feature}</li>
  ))}</ul>;
}

export function Pricing({ locale }: { locale: Locale }) {
  const copy = homeCopy[locale];
  const purchasable = salesAvailability(locale);
  const acceptingOrders = Object.values(purchasable).some(Boolean);

  return (
    <section id="pricing" className="ps-pricing ps-shell ps-block" aria-labelledby="ps-pricing-title">
      <header className="ps-section-head">
        <h2 id="ps-pricing-title" className="ps-display">{copy.comparisonTitle}</h2>
        <p>{acceptingOrders ? copy.pricingIntro : copy.ordersPaused}</p>
      </header>
      <div className={`ps-price-grid${isTierListed("ultimate") ? "" : " ps-price-grid-two"}`}>
        {tiers.map((tier, index) => {
          if (!isTierListed(tier)) return null;
          const featured = tier === "premium" && purchasable[tier];
          const features = comicFeatures(locale, tier);
          const name = copy.planNames[index];
          return (
            <article className={`ps-plan ps-plan-${tier}${featured ? " ps-plan-featured" : ""}`} key={tier}>
              {featured && <p className="ps-plan-tag"><Star size={13} fill="currentColor" aria-hidden="true" />{copy.planTag}</p>}
              <header>
                <div>
                  <h3>{name}</h3>
                  <p className="ps-price"><strong>{formatPrice(locale, tier)}</strong>{phrase(locale, "payOnce")}</p>
                </div>
                <AdventureCover locale={locale} theme={covers[tier]} compact />
              </header>
              <div className="ps-included-video"><Film size={22} aria-hidden="true" /><div>
                <strong>{features.video}</strong><span>{features.lengths}</span>
              </div></div>
              <FeatureList features={[features.pages, features.pets, features.choices, features.reader, features.covers, ...features.extras]} />
              {purchasable[tier]
                ? <Link className={featured ? "ps-button" : "ps-button ps-button-outline"} href={`/${locale}/create?tier=${tier}`}>
                    {copy.available}<span className="ps-sr-only"> ({name})</span><ArrowRight size={18} aria-hidden="true" />
                  </Link>
                : <p className="ps-plan-unavailable">{copy.unavailable}</p>}
            </article>
          );
        })}
      </div>
      {acceptingOrders ? <p className="ps-tax-note">{copy.tax} {phrase(locale, "videoWait")}</p> : (
        <div className="ps-actions ps-pricing-options">
          {previewEnabled() && <Link className="ps-button" href={`/${locale}/create`}>{copy.available}<ArrowRight size={18} aria-hidden="true" /></Link>}
          <a className="ps-button ps-button-outline" href="#examples">{copy.examples}</a>
        </div>
      )}
    </section>
  );
}
