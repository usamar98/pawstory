import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/marketing/store-link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { brandName, formatPrice, isLocale, fulfillmentTier, offers } from "../../../lib/core";
import { comicFeatures, offerName, phrase } from "../../../lib/messages";
import { SampleBook } from "@/components/marketing/sample-book";
import { IllustrationSample } from "@/components/marketing/illustration-sample";
import { comicPath } from "@/lib/marketing/landing-paths";
import { Compare } from "../../../components/marketing/compare";
import { ProductStructuredData } from "../../../components/marketing/product-structured-data";
import { StructuredData } from "../../../components/marketing/structured-data";
import { homeCopy } from "../../../lib/marketing/home-copy";
import { findIntent, landingArt, landingCopy, landingIntents, landingParams, landingPath } from "../../../lib/marketing/landings";
import { breadcrumbSchema, marketingMetadata, pageSchema } from "../../../lib/marketing/seo";
import { offerPath } from "@/lib/marketing/landing-paths";
import { moviePath, videoCopy } from "../../../lib/marketing/video-copy";
import { offerAvailability } from "../../../lib/server/config";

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
  const createPath = comicPath(locale, intent);
  const actionPath = isMemorial ? `/${locale}#examples` : createPath;
  const actionLabel = isMemorial ? copy.examples : phrase(locale, "freePreview");
  const available = offerAvailability(locale);

  return (
    <main id="main-content" className="ps-home ps-landing" data-offer={isMemorial ? undefined : intent}>
      <StructuredData value={pageSchema({
        locale, path: landingPath(locale, intent), title: landing.title, description: landing.description, image: art.image,
      })} />
      <StructuredData value={breadcrumbSchema(locale, landing.title, landingPath(locale, intent))} />
      {!isMemorial && <ProductStructuredData path={landingPath(locale, intent)} locale={locale} name={landing.title} description={landing.description} image={art.image} />}
      <div className="ps-shell">
        <div className="ps-breadcrumb"><Link href={`/${locale}`}>{brandName}</Link><ChevronRight size={17} aria-hidden="true" /><span aria-current="page">{landing.title}</span></div>
        <section className="ps-landing-hero" aria-labelledby="ps-landing-title">
          <div className="ps-offer-copy">
            <h1 id="ps-landing-title" className="ps-display">{landing.headline}</h1>
            <p className="ps-hero-intro">{landing.description}</p>
            <Link className="ps-button" href={actionPath}>{actionLabel}<ArrowRight size={19} aria-hidden="true" /></Link>
            {!isMemorial && <p className="ps-landing-free">
              {copy.guest} · <strong>{phrase(locale, "digitalPrice").replace("{price}", formatPrice(locale, "basic"))}</strong>
              <span>{phrase(locale, "digitalFormat")}</span>
            </p>}
          </div>
          {isMemorial ? <figure className="ps-landing-art">
            <Image src={art.image} alt={artAlt} fill preload sizes="(max-width: 759px) 92vw, 535px" />
            <figcaption className="ps-example-label">{copy.example}</figcaption>
          </figure> : <div className="ps-proof">
            {intent === "superhero" ? <SampleBook locale={locale} /> : intent === "dog" ? <>
              <Compare before={copy.transform.before} after={copy.transform.after} label={copy.transform.slider} example={copy.example} priority />
              <SampleBook locale={locale} linkOnly />
            </> : <IllustrationSample locale={locale} theme="secret-life" image={art.image} alt={artAlt} />}
          </div>}
        </section>
        <div className="ps-landing-details">
          {landing.details.map((detail) => (
            <section key={detail.title}>
              <h2 className="ps-display">{detail.title}</h2>
              <p>{detail.body}</p>
            </section>
          ))}
        </div>
        <section className="ps-landing-question">
          <h2 className="ps-display">{landing.question.title}</h2>
          <p>{landing.question.body}</p>
          {!isMemorial && (
            <p><Link className="ps-text-link" href="#pricing">{copy.pricingTitle}<ArrowRight size={16} aria-hidden="true" /></Link></p>
          )}
        </section>
        {!isMemorial && (
          <section className="ps-landing-prices" id="pricing">
            <h2>{copy.pricingTitle}</h2>
            <p>{phrase(locale, "usdInfo")}</p>
            <ul>{offers.map(id => {
              const tier = fulfillmentTier(id);
              const features = comicFeatures(locale, tier, id);
              const offer = <>
                <strong>{offerName(locale, id)} · {formatPrice(locale, id)}{available[id] && <ArrowUpRight size={16} aria-hidden="true" />}</strong>
                {id !== "video" && <span>{features.pages} · {features.pets}</span>}
                {id !== "comic" && <span className="ps-offer-video">{features.video} · {features.lengths}</span>}
                {id === "video" ? <span>{phrase(locale, "videoExtras")}</span> : <><span>{features.reader}</span><span>{features.resolution}</span></>}
                {features.extras.map(feature => <span key={feature}>{feature}</span>)}
              </>;
              return <li key={id}>{available[id]
                ? <Link href={offerPath(locale, id, intent)}>{offer}</Link>
                : <div>{offer}<span>{phrase(locale, "offerUnavailable")}</span></div>}</li>;
            })}</ul>
            <p>{copy.tax} {phrase(locale, "videoWait")}</p>
            <nav className="ps-offer-help">
              {(["contact", "privacy", "refunds"] as const).map(key =>
                <Link key={key} href={`/${locale}/legal/${key}`}>{phrase(locale, key)}</Link>)}
              <Link href={`/${locale}/recover`}>{phrase(locale, "recovery")}</Link>
            </nav>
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
