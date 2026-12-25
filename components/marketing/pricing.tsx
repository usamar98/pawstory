import "@fontsource/dm-sans/latin-900.css";
import Image from "next/image";
import type { CSSProperties } from "react";
import { ArrowRight, BookOpen, Film, Play, Plus, Sparkles } from "lucide-react";
import { AdventureCover } from "@/components/adventure-cover";
import Link from "@/components/marketing/store-link";
import { bundleSavings, formatPrice, formatUSD, fulfillmentTier, offers, type Locale } from "@/lib/core";
import { offerPath } from "@/lib/marketing/landing-paths";
import { homeCopy } from "@/lib/marketing/home-copy";
import { miloPage } from "@/lib/marketing/milo";
import { samplePoster, videoCopy } from "@/lib/marketing/video-copy";
import { comicFeatures, offerName, phrase } from "@/lib/messages";
import { previewEnabled, offerAvailability } from "@/lib/server/config";
import { storefrontMethods } from "@/lib/server/checkout-payments";
import { PaymentOptions } from "@/components/payment-options";

// These are decorative moments from the same sample, independent of the page and video allowances.
const frames = {
  comic: [1, 2, 6],
  video: ["real-pet", "milo-movie", "milo-story"],
  bundle: [1, 4, "milo-story"],
  premium: [3, 5, "milo-run"],
};

function Filmstrip({ locale, pages }: { locale: Locale; pages: (number | string)[] }) {
  return <div className="ps-filmstrip" aria-hidden="true">
    {pages.map(page => <span key={page}>
      {page === "milo-story"
        ? <Image className="ps-story-frame" src={samplePoster} alt="" width={720} height={1280} sizes="180px" />
        : <Image src={typeof page === "number" ? miloPage(locale, page) : `/art/${page}.webp`} alt="" width={900} height={1200} sizes="180px" />}
    </span>)}
  </div>;
}

function PackageContents({ locale }: { locale: Locale }) {
  const shared = comicFeatures(locale, "basic");
  return <div className="ps-contents">
    <ul>
      <li>
        <a href="#video" className="ps-perk-art ps-perk-clip" aria-label={videoCopy[locale].sample}>
          <Image src={samplePoster} alt="" fill sizes="164px" />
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
  const purchasable = offerAvailability(locale);
  const acceptingOrders = Object.values(purchasable).some(Boolean);

  return (
    <section id="pricing" className="ps-pricing ps-block" aria-labelledby="ps-pricing-title">
      <div className="ps-shell">
        <header>
          <h2 id="ps-pricing-title" className="ps-display">{copy.pricingHeadline[0]} <span>{copy.pricingHeadline[1]}</span></h2>
          <p>{acceptingOrders ? phrase(locale, "usdInfo") : copy.ordersPaused}</p>
        </header>
        <div className="ps-price-grid">
          {offers.map(id => {
            const tier = fulfillmentTier(id);
            const featured = id === "bundle" && purchasable[id];
            const features = comicFeatures(locale, tier, id);
            const name = offerName(locale, id);
            return (
              <article className={`ps-plan ps-plan-${id}${featured ? " ps-plan-featured" : ""}`} key={id}
                style={{ "--frames": frames[id].length } as CSSProperties}>
                {featured && <p className="ps-plan-tag">{copy.planTag}</p>}
                <Filmstrip locale={locale} pages={frames[id]} />
                <h3>{name}</h3>
                <p className="ps-price">{formatPrice(locale, id)}</p>
                <ul>
                  {id !== "video" && <li><BookOpen aria-hidden="true" /><span>{features.pages} · {features.pets}</span></li>}
                  {id !== "comic" && <li className="ps-included-video">
                    <Film aria-hidden="true" />
                    <span>{features.video} <span className="ps-video-lengths">{features.lengths}</span></span>
                  </li>}
                  {id === "comic" && <li><Sparkles aria-hidden="true" /><span>{features.reader}</span></li>}
                  {id === "video" && <li><Sparkles aria-hidden="true" /><span>{phrase(locale, "videoExtras")} · MP4</span></li>}
                  {id === "bundle" && <li className="ps-offer-saving"><Sparkles aria-hidden="true" /><span>{phrase(locale, "saveBoth").replace("{price}", formatUSD(locale, bundleSavings))}</span></li>}
                  {features.extras.length > 0 && <li><Sparkles aria-hidden="true" /><span>{features.extras.join(" · ")}</span></li>}
                </ul>
                {purchasable[id]
                  ? <Link className={featured ? "ps-button" : "ps-button ps-button-outline"} href={offerPath(locale, id)}>
                      {id === "video" ? videoCopy[locale].cta : id === "comic" ? copy.available : phrase(locale, "chooseBundle")}<span className="ps-sr-only"> ({name})</span><ArrowRight size={18} aria-hidden="true" />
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
        <details className="more-art">
          <summary><h3>{phrase(locale, "compareOptions")}<Plus size={20} aria-hidden="true" /></h3></summary>
          <PackageContents locale={locale} />
        </details>
      </div>
    </section>
  );
}
