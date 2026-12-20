import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { brandName, formatPrice, isLocale, tiers } from "../../../lib/core";
import { comicFeatures } from "../../../lib/messages";
import { Compare } from "../../../components/marketing/compare";
import { ProductStructuredData } from "../../../components/marketing/product-structured-data";
import { StructuredData } from "../../../components/marketing/structured-data";
import { homeCopy } from "../../../lib/marketing/home-copy";
import { findIntent, landingArt, landingCopy, landingIntents, landingParams, landingPath } from "../../../lib/marketing/landings";
import { breadcrumbSchema, marketingMetadata, pageSchema } from "../../../lib/marketing/seo";
import { moviePath, videoCopy } from "../../../lib/marketing/video-copy";
import { salesAvailability } from "../../../lib/server/config";

type PageProps = { params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams({ params }: { params: { locale: string } }) {
  return isLocale(params.locale) ? landingParams(params.locale) : [];
}

async function getLanding(params: PageProps["params"]) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const intent = findIntent(locale, slug);
  if (!intent) notFound();
  const art = landingArt[intent];
  const copy = homeCopy[locale];
  const artAlt = art.theme ? copy.themes[art.theme].alt : intent === "memorial" ? copy.styles.watercolor.alt : copy.transform.after;
  return { locale, intent, art, artAlt, copy, landing: landingCopy[locale][intent] };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, intent, artAlt, landing } = await getLanding(params);
  return marketingMetadata({
    locale,
    title: landing.title,
    description: landing.description,
    pathForLocale: (variant) => landingPath(variant, intent),
    image: `/art/social-${intent}.jpg`,
    imageAlt: artAlt,
  });
}

export default async function LandingPage({ params }: PageProps) {
  const { locale, intent, art, artAlt, copy, landing } = await getLanding(params);
  const isMemorial = intent === "memorial";
  const createPath = art.theme ? `/${locale}/create?theme=${art.theme}` : `/${locale}/create`;
  const actionPath = isMemorial ? `/${locale}#examples` : createPath;
  const actionLabel = isMemorial ? copy.examples : copy.create;
  const available = salesAvailability(locale);

  return (
    <main id="main-content" className="ps-home ps-landing">
      <StructuredData value={pageSchema({
        locale, path: landingPath(locale, intent), title: landing.title, description: landing.description, image: art.image,
      })} />
      <StructuredData value={breadcrumbSchema(locale, landing.title, landingPath(locale, intent))} />
      {!isMemorial && <ProductStructuredData path={landingPath(locale, intent)} locale={locale} name={landing.title} description={landing.description} image={art.image} theme={art.theme} />}
      <div className="ps-shell">
        <div className="ps-breadcrumb"><Link href={`/${locale}`}>{brandName}</Link><ChevronRight size={17} aria-hidden="true" /><span aria-current="page">{landing.title}</span></div>
        <section className="ps-landing-hero" aria-labelledby="ps-landing-title">
          <div>
            <h1 id="ps-landing-title" className="ps-display">{landing.headline}</h1>
            <p className="ps-hero-intro">{landing.description}</p>
            <Link className="ps-button" href={actionPath}>{actionLabel}<ArrowRight size={19} aria-hidden="true" /></Link>
            {!isMemorial && <p className="ps-landing-free">{copy.free} · {copy.guest}</p>}
          </div>
          <figure className="ps-landing-art">
            <Image src={art.image} alt={artAlt} fill preload sizes="(max-width: 759px) 92vw, (max-width: 1200px) 46vw, 535px" />
            <figcaption className="ps-example-label">{copy.example}</figcaption>
          </figure>
        </section>
        <div className="ps-landing-details">
          {landing.details.map((detail) => (
            <section key={detail.title}>
              <h2 className="ps-display">{detail.title}</h2>
              <p>{detail.body}</p>
            </section>
          ))}
        </div>
        {intent === "dog" && <div className="ps-landing-compare"><Compare before={copy.transform.before} after={copy.transform.after} label={copy.transform.slider} example={copy.example} /></div>}
        <section className="ps-landing-question">
          <h2 className="ps-display">{landing.question.title}</h2>
          <p>{landing.question.body}</p>
          {!isMemorial && (
            <p><Link className="ps-text-link" href={`/${locale}#pricing`}>{copy.pricingTitle}<ArrowRight size={16} aria-hidden="true" /></Link></p>
          )}
        </section>
        {!isMemorial && Object.values(available).some(Boolean) && (
          <section className="ps-landing-prices">
            <h2>{copy.pricingTitle}</h2>
            <ul>{tiers.map((tier, index) => {
              if (!available[tier]) return null;
              const features = comicFeatures(locale, tier);
              const query = new URLSearchParams({ tier });
              if (art.theme) query.set("theme", art.theme);
              return <li key={tier}>
                <Link href={`/${locale}/create?${query}`}>
                  <strong>{copy.planNames[index]} · {formatPrice(locale, tier)}<ArrowUpRight size={16} aria-hidden="true" /></strong>
                  <span>{features.pages} · {features.pets}</span>
                </Link>
              </li>;
            })}</ul>
            <p>{copy.tax}</p>
          </section>
        )}
      </div>
      <section className="ps-final" aria-labelledby="ps-landing-last">
        <div className="ps-shell">
          <h2 id="ps-landing-last" className="ps-display">{isMemorial ? copy.galleryTitle : copy.last.title}</h2>
          <p>{isMemorial ? copy.galleryIntro : copy.last.body}</p>
          <Link className="ps-button ps-button-light" href={actionPath}>{actionLabel}<ArrowRight size={19} aria-hidden="true" /></Link>
        </div>
      </section>
      <nav className="ps-shell ps-intents" aria-label={copy.landingLinks}>
        <h2>{copy.landingLinks}</h2>
        <ul>{landingIntents.filter((target) => target !== intent).map((target) => <li key={target}><Link href={landingPath(locale, target)}>{landingCopy[locale][target].title}<ArrowUpRight size={15} aria-hidden="true" /></Link></li>)}
          <li><Link href={moviePath(locale)}>{videoCopy[locale].title}<ArrowUpRight size={15} aria-hidden="true" /></Link></li>
        </ul>
      </nav>
    </main>
  );
}
