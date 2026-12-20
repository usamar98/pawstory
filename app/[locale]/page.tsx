import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Clapperboard, Film, LockKeyhole, Mail, PawPrint, Plus, ShieldCheck } from "lucide-react";
import { AdventureCover } from "@/components/adventure-cover";
import { SampleBook } from "@/components/marketing/sample-book";
import { SampleVideo } from "@/components/marketing/sample-video";
import { moviePath, videoCopy } from "@/lib/marketing/video-copy";
import { phrase } from "@/lib/messages";
import { formatPrice, isLocale, isTierListed, plans, themes, type Locale, type Style, type Tier } from "../../lib/core";
import { previewEnabled, salesAvailability } from "../../lib/server/config";
import { homeCopy } from "../../lib/marketing/home-copy";
import { landingCopy, landingIntents, landingPath } from "../../lib/marketing/landings";
import { marketingMetadata, organizationSchema, pageSchema, websiteSchema } from "../../lib/marketing/seo";
import { Compare } from "../../components/marketing/compare";
import { ProductStructuredData } from "../../components/marketing/product-structured-data";
import { StructuredData } from "../../components/marketing/structured-data";

const styleOrder: Style[] = ["classic", "cinematic", "watercolor"];
const tierOrder: Tier[] = ["basic", "premium", "ultimate"];
const heroImage = "/art/superhero.webp";
const stripArt = ["birthday", "space-explorer", "superhero", "pirate-treasure", "the-day-i-found-you", "secret-life"];
const stepImages = ["/art/real-pet.webp", "/art/comic-pet.webp", "/art/hero-book.webp"];
const trustIcons = [LockKeyhole, ShieldCheck, Mail];

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const copy = homeCopy[locale];

  return marketingMetadata({
    locale,
    title: copy.title,
    description: copy.description,
    pathForLocale: (variant) => `/${variant}`,
    image: "/art/social-home.jpg",
    imageAlt: copy.heroAlt,
  });
}

export default async function HomePage({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const copy = homeCopy[locale];
  const createUrl = `/${locale}/create`;
  const video = videoCopy[locale];

  return (
    <main id="main-content" className="ps-home ps-front">
      <StructuredData value={websiteSchema()} />
      <StructuredData value={organizationSchema()} />
      <StructuredData value={pageSchema({
        locale, path: `/${locale}`, title: copy.title, description: copy.description, image: heroImage,
      })} />
      <ProductStructuredData path={`/${locale}`} locale={locale} name={copy.title} description={copy.description} image={heroImage} />
      <div className="ps-opening">
        <section className="ps-hero-panel" aria-labelledby="ps-home-title">
          <div className="ps-hero ps-shell">
            <div className="ps-hero-content">
              <h1 id="ps-home-title" className="ps-display">{copy.hero[0]} <span>{copy.hero[1]}</span></h1>
              <p className="ps-hero-intro">{copy.intro}</p>
              <div className="ps-actions">
                <Link className="ps-button" href={createUrl}>{copy.create}<ArrowRight size={19} aria-hidden="true" /></Link>
                <Link className="ps-button ps-button-outline" href={moviePath(locale)}><Film size={19} aria-hidden="true" />{video.cta}</Link>
              </div>
              <ul className="ps-hero-notes">
                <li><Check size={16} aria-hidden="true" />{copy.free}</li>
                <li><Check size={16} aria-hidden="true" />{copy.guest}</li>
              </ul>
            </div>
            <SampleBook locale={locale} />
          </div>
        </section>
        <a className="ps-example-strip" href="#examples">
          <div className="ps-strip-images" aria-hidden="true">
            {stripArt.map((art) => (
              <div key={art}>
                <Image src={`/art/${art}.webp`} alt="" fill sizes="(max-width: 599px) 33vw, (max-width: 1536px) 17vw, 260px" />
              </div>
            ))}
          </div>
          <span className="ps-example-label">{copy.examples}<ArrowDown size={13} aria-hidden="true" /></span>
        </a>
      </div>
      <div className="ps-sticky-create"><Link className="ps-button" href={createUrl}>{copy.create}<ArrowRight size={19} aria-hidden="true" /></Link></div>

      <section className="ps-shell movie-spotlight" aria-labelledby="movie-title" id="video">
        <div className="movie-story">
          <span className="movie-kicker"><Clapperboard size={20} aria-hidden="true" />{phrase(locale, "video")}</span>
          <h2 id="movie-title" className="ps-display">{video.headline}</h2>
          <p>{video.pitch}</p>
          <Link className="ps-button ps-button-light" href={moviePath(locale)}>{video.cta}<ArrowRight size={19} aria-hidden="true"/></Link>
        </div>
        <div className="movie-stage">
          <Image src="/art/real-pet.webp" alt="" width={190} height={238} />
          <Image src="/art/milo-coast.webp" alt="" width={190} height={238} />
          <SampleVideo locale={locale} />
        </div>
      </section>

      <section className="ps-transform ps-shell ps-block" aria-labelledby="ps-transform-title">
        <div>
          <h2 id="ps-transform-title" className="ps-display">{copy.transform.title}</h2>
          <p>{copy.transform.body}</p>
        </div>
        <Compare before={copy.transform.before} after={copy.transform.after} label={copy.transform.slider} example={copy.example} />
      </section>

      <section id="examples" className="ps-gallery ps-block" aria-labelledby="ps-gallery-title">
        <div className="ps-shell">
          <header id="themes" className="ps-section-head">
            <h2 id="ps-gallery-title" className="ps-display">{copy.galleryTitle}</h2>
            <p>{copy.galleryIntro}</p>
          </header>
          <div className="ps-theme-grid">
            {themes.map((theme) => {
              const story = copy.themes[theme];
              return (
                <article className="ps-theme-card" key={theme}>
                  <Link href={`${createUrl}?theme=${theme}`}>
                    <AdventureCover locale={locale} theme={theme} />
                    <div className="ps-theme-content">
                      <p className="ps-art-caption">{copy.example}</p>
                      <h3>{story.title}</h3>
                      <p>{story.body}</p>
                      <span className="ps-text-link">{copy.choose}<ArrowUpRight size={17} aria-hidden="true" /></span>
                    </div>
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="ps-shell ps-block ps-process" aria-labelledby="ps-process-title">
        <header className="ps-section-head">
          <h2 id="ps-process-title" className="ps-display">{copy.processTitle}</h2>
        </header>
        <ol className="ps-steps ps-three-col">
          {copy.steps.map((step, index) => (
            <li key={step.title}>
              <div className="ps-step-image">
                <Image src={stepImages[index]} alt="" fill sizes="(max-width: 599px) 92vw, (max-width: 950px) 31vw, 394px" />
                <span className="ps-example-label">{copy.example}</span>
              </div>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="styles" className="ps-styles ps-block" aria-labelledby="ps-styles-title">
        <div className="ps-shell">
          <header className="ps-section-head">
            <h2 id="ps-styles-title" className="ps-display">{copy.styleTitle}</h2>
            <p>{copy.styleIntro}</p>
          </header>
          <div className="ps-three-col ps-style-grid">
            {styleOrder.map((style) => {
              const sample = copy.styles[style];
              return (
                <Link className="ps-style-card" href={`${createUrl}?style=${style}`} key={style}>
                  <div className="ps-style-image">
                    <Image src={`/art/${style}.webp`} alt={sample.alt} fill sizes="(max-width: 599px) 92vw, (max-width: 899px) 31vw, 375px" />
                    <span className="ps-example-label">{copy.example}</span>
                  </div>
                  <div className="ps-style-content">
                    <div><h3>{sample.title}</h3><p>{sample.body}</p></div>
                    <ArrowUpRight size={23} aria-hidden="true" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <Pricing locale={locale} />

      <section id="faq" className="ps-faq ps-block" aria-labelledby="ps-faq-title">
        <div className="ps-shell ps-faq-inner">
          <h2 id="ps-faq-title" className="ps-display">{copy.faqTitle}</h2>
          <div className="ps-questions">
            {copy.faq.map((question) => (
              <details key={question.title}>
                <summary>{question.title}<Plus size={20} aria-hidden="true" /></summary>
                <p>{question.body}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="ps-shell ps-trust">
        <div className="ps-three-col">
          {copy.trust.map((item, index) => {
            const Icon = trustIcons[index];
            return <div key={item.title} className="ps-trust-item"><Icon size={24} aria-hidden="true" /><h2>{item.title}</h2><p>{item.body}</p></div>;
          })}
        </div>
        <Link className="ps-text-link" href={`/${locale}/legal/privacy`}>{copy.privacyLink}<ArrowUpRight size={16} aria-hidden="true" /></Link>
      </section>

      <section className="ps-final" aria-labelledby="ps-final-title">
        <div className="ps-shell">
          <PawPrint size={37} aria-hidden="true" />
          <h2 id="ps-final-title" className="ps-display">{copy.last.title}</h2>
          <p>{copy.last.body}</p>
          <Link className="ps-button ps-button-light" href={createUrl}>{copy.create}<ArrowRight size={19} aria-hidden="true" /></Link>
        </div>
      </section>

      <nav className="ps-shell ps-intents" aria-label={copy.landingLinks}>
        <h2>{copy.landingLinks}</h2>
        <ul>{landingIntents.map((intent) => <li key={intent}><Link href={landingPath(locale, intent)}>{landingCopy[locale][intent].title}</Link></li>)}</ul>
      </nav>
    </main>
  );
}

function Pricing({ locale }: { locale: Locale }) {
  const copy = homeCopy[locale];
  const purchasable = salesAvailability(locale);
  const acceptingOrders = Object.values(purchasable).some(Boolean);
  const hasBundle = isTierListed("ultimate");

  return (
    <section id="pricing" className="ps-pricing ps-shell ps-block" aria-labelledby="ps-pricing-title">
      <header className="ps-section-head">
        <h2 id="ps-pricing-title" className="ps-display">{copy.pricingTitle}</h2>
        <p>{acceptingOrders ? copy.pricingIntro : copy.ordersPaused}</p>
      </header>
      <div className={`ps-price-grid${hasBundle ? " ps-price-grid-three" : ""}`}>
        {tierOrder.map((tier, index) => {
          if (!isTierListed(tier)) return null;
          const plan = plans[tier];
          return (
            <article className={`ps-plan${tier === "premium" && purchasable[tier] ? " ps-plan-featured" : ""}`} key={tier}>
              {tier === "premium" && purchasable[tier] && <p className="ps-plan-tag">{copy.planTag}</p>}
              <h3>{copy.planNames[index]}</h3>
              <p className="ps-plan-description">{copy.planDescriptions[index]}</p>
              <p className="ps-price"><strong>{formatPrice(locale, tier)}</strong><span>{copy.priceUnit}</span></p>
              <ul>{copy.planFeatures[index].map((feature) => <li key={feature}><Check size={18} aria-hidden="true" />{feature.replace("{pages}", `${plan.pages}`).replace("{stories}", `${plan.stories}`)}</li>)}</ul>
              {purchasable[tier]
                ? <Link className={tier === "premium" ? "ps-button" : "ps-button ps-button-outline"} href={`/${locale}/create?tier=${tier}`}>{copy.available}<ArrowRight size={18} aria-hidden="true" /></Link>
                : <p className="ps-plan-unavailable">{copy.unavailable}</p>}
            </article>
          );
        })}
      </div>
      {acceptingOrders ? <p className="ps-tax-note">{copy.tax}</p> : (
        <div className="ps-actions ps-pricing-options">
          {previewEnabled() && <Link className="ps-button" href={`/${locale}/create`}>{copy.available}<ArrowRight size={18} aria-hidden="true" /></Link>}
          <a className="ps-button ps-button-outline" href="#examples">{copy.examples}</a>
        </div>
      )}
    </section>
  );
}
