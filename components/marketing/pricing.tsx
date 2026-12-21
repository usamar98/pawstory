import "@fontsource/dm-sans/latin-900.css";
import Image from "next/image";
import type { CSSProperties } from "react";
import { ArrowRight, BookOpen, Film, Play, Sparkles } from "lucide-react";
import { AdventureCover } from "@/components/adventure-cover";
import Link from "@/components/marketing/store-link";
import { formatPrice, isTierListed, tiers, type Locale, type Tier } from "@/lib/core";
import { homeCopy } from "@/lib/marketing/home-copy";
import { miloPage } from "@/lib/marketing/milo";
import { videoCopy } from "@/lib/marketing/video-copy";
import { comicFeatures, phrase } from "@/lib/messages";
import { previewEnabled, salesAvailability } from "@/lib/server/config";
import { storefrontMethods } from "@/lib/server/checkout-payments";
import { PaymentOptions } from "@/components/payment-options";

// These are decorative moments from the same sample, independent of the page and video allowances.
const frames = { short: [1, 2, 6], medium: [1, 2, 4, 6], long: [1, 2, 3, 4, 5, 6] };

function Filmstrip({ locale, pages }: { locale: Locale; pages: number[] }) {
  return <div className="ps-filmstrip" aria-hidden="true">
    {pages.map(page => <span key={page}>
      <Image src={miloPage(locale, page)} alt="" width={900} height={1200} sizes="180px" />
    </span>)}
  </div>;
}

function PackageContents({ locale }: { locale: Locale }) {
  const shared = comicFeatures(locale, "basic");
  return <div className="ps-contents">
    <h3>{homeCopy[locale].includedTitle}</h3>
    <ul>
      <li>
        <a href="#video" className="ps-perk-art ps-perk-clip" aria-label={videoCopy[locale].sample}>
          <Image src="/art/milo-movie.webp" alt="" fill sizes="164px" />
          <span><Play size={18} fill="currentColor" aria-hidden="true" /></span>
        </a>
        <h4>{shared.video}</h4>
      </li>
      <li>
        <div className="ps-perk-art ps-perk-book" aria-hidden="true">
          <AdventureCover locale={locale} theme="superhero" compact />
        </div>
        <h4>{shared.reader}</h4>
      </li>
      <li>
        <div className="ps-perk-art ps-perk-stories" aria-hidden="true">
          {["classic", "cinematic", "watercolor"].map(art =>
            <Image key={art} src={`/art/${art}.webp`} alt="" width={100} height={125} sizes="100px" />)}
        </div>
        <h4>{shared.choices}</h4>
      </li>
      <li>
        <div className="ps-perk-art ps-perk-covers" aria-hidden="true">
          <Image src="/art/space-explorer.webp" alt="" width={120} height={150} sizes="120px" />
          <Image src="/art/space-explorer.webp" alt="" width={120} height={150} sizes="120px" />
        </div>
        <h4>{shared.covers}</h4>
      </li>
    </ul>
  </div>;
}

export async function Pricing({ locale }: { locale: Locale }) {
  const copy = homeCopy[locale];
  const purchasable = salesAvailability(locale);
  const acceptingOrders = Object.values(purchasable).some(Boolean);
  const strips: Record<Tier, number[]> = isTierListed("ultimate")
    ? { basic: frames.short, premium: frames.medium, ultimate: frames.long }
    : { basic: frames.medium, premium: frames.long, ultimate: frames.long };

  return (
    <section id="pricing" className="ps-pricing ps-block" aria-labelledby="ps-pricing-title">
      <div className="ps-shell">
        <header>
          <h2 id="ps-pricing-title" className="ps-display">{copy.pricingHeadline[0]} <span>{copy.pricingHeadline[1]}</span></h2>
          <p>{acceptingOrders ? copy.pricingIntro : copy.ordersPaused}</p>
        </header>
        <div className="ps-price-grid">
          {tiers.map((tier, index) => {
            if (!isTierListed(tier)) return null;
            const featured = tier === "premium" && purchasable[tier];
            const features = comicFeatures(locale, tier);
            const name = copy.planNames[index];
            return (
              <article className={`ps-plan ps-plan-${tier}${featured ? " ps-plan-featured" : ""}`} key={tier}
                style={{ "--frames": strips[tier].length } as CSSProperties}>
                {featured && <p className="ps-plan-tag">{copy.planTag}</p>}
                <Filmstrip locale={locale} pages={strips[tier]} />
                <h3>{name}</h3>
                <p className="ps-price">{formatPrice(locale, tier)}</p>
                <ul>
                  <li><BookOpen aria-hidden="true" /><span>{features.pages} · {features.pets}</span></li>
                  <li className="ps-included-video">
                    <Film aria-hidden="true" />
                    <span>{features.video} <span className="ps-video-lengths">{features.lengths}</span></span>
                  </li>
                  {features.extras.length > 0 && <li><Sparkles aria-hidden="true" /><span>{features.extras.join(" · ")}</span></li>}
                </ul>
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
        {acceptingOrders && <PaymentOptions locale={locale} methods={await storefrontMethods(locale)} />}
        <PackageContents locale={locale} />
      </div>
    </section>
  );
}
