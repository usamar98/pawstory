import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronRight, Dog, EyeClosed, PawPrint, Plus } from "lucide-react";
import { SampleVideo } from "@/components/marketing/sample-video";
import { StructuredData } from "@/components/marketing/structured-data";
import { VideoAccess } from "@/components/studio/video-access";
import { brandName, formatPrice, isLocale, isTierListed, languageTags, marketPricing, tiers } from "@/lib/core";
import { comicFeatures, phrase } from "@/lib/messages";
import { salesAvailability } from "@/lib/server/config";
import { breadcrumbSchema, marketingMetadata, pageSchema, publicUrl, publisherId } from "@/lib/marketing/seo";
import { moviePath, sampleDate, sampleMovie, samplePoster, videoCopy } from "@/lib/marketing/video-copy";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const copy = videoCopy[locale];
  return marketingMetadata({
    locale, title: copy.title, description: copy.description, pathForLocale: moviePath,
    image: `/art/video-${locale}.jpg`, imageAlt: copy.headline,
  });
}

export default async function MoviePage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const copy = videoCopy[locale];
  const url = publicUrl(moviePath(locale));
  const market = marketPricing[locale];
  const available = salesAvailability(locale);
  const packages = tiers.filter(isTierListed).map(tier => ({
    tier, name: phrase(locale, tier), features: comicFeatures(locale, tier), href: `/${locale}/create?tier=${tier}`,
  }));
  return <main className="ps-home movie-page" id="main-content">
    <StructuredData value={pageSchema({
      locale, path: moviePath(locale), title: copy.title, description: copy.description, image: samplePoster, app: true,
    })} />
    <StructuredData value={breadcrumbSchema(locale, phrase(locale, "video"), moviePath(locale))} />
    <StructuredData value={{
      "@context": "https://schema.org", "@type": "WebApplication", "@id": url + "#app",
      publisher: { "@id": publisherId },
      url, name: copy.title, description: copy.description, inLanguage: languageTags[locale],
      applicationCategory: "MultimediaApplication", operatingSystem: "Web", isAccessibleForFree: false,
      offers: packages.filter(item => available[item.tier]).map(({ tier, name, href, features }) => ({
        "@type": "Offer", name, url: publicUrl(href), description: `${features.video} · ${features.lengths}`,
        price: (market[tier] / 100).toFixed(2), priceCurrency: market.currency.toUpperCase(),
      })),
      video: {
        "@type": "VideoObject", "@id": url + "#milo", publisher: { "@id": publisherId },
        name: copy.sample, description: copy.transcript, thumbnailUrl: publicUrl(samplePoster),
        contentUrl: publicUrl(sampleMovie), uploadDate: sampleDate, duration: "PT30S",
        width: 720, height: 1280,
      },
    }} />
    <section className="ps-shell movie-intro" aria-labelledby="movie-heading">
      <div className="ps-breadcrumb"><Link href={`/${locale}`}>{brandName}</Link><ChevronRight size={15} aria-hidden="true" />{phrase(locale, "video")}</div>
      <h1 className="ps-display" id="movie-heading">{copy.headline}</h1>
      <p>{copy.description}</p>
      <VideoAccess locale={locale} sample={<SampleVideo locale={locale} />} offers={
        <section className="movie-controls movie-bundles">
          <h2>{phrase(locale, "videoBundle")}</h2>
          <p>{phrase(locale, "videoUnlock")}</p>
          <ul>{packages.map(({ tier, name, features, href }) => {
            const label = <>
              <span><strong>{name}</strong><small>{features.lengths}</small></span>
              <strong>{formatPrice(locale, tier)}</strong>
            </>;
            return <li key={tier}>{available[tier]
              ? <Link href={href}>{label}<ArrowRight size={18} aria-hidden="true" /></Link>
              : <div>{label}<small>{phrase(locale, "offerUnavailable")}</small></div>}
            </li>;
          })}</ul>
          <p className="movie-wait">{phrase(locale, "videoWait")}</p>
          <nav>
            <Link href={`/${locale}#pricing`}>{phrase(locale, "pricing")}</Link>
            <Link href={`/${locale}/recover`}>{phrase(locale, "videoRecover")}</Link>
          </nav>
        </section>
      } />
    </section>
    <section className="ps-shell ps-block movie-ideas" aria-labelledby="ideas-heading">
      <h2 className="ps-display" id="ideas-heading">{copy.heading}</h2>
      <div className="ps-three-col">
        {copy.ideas.map(([title, detail], index) => {
          const Icon = [Dog, PawPrint, EyeClosed][index];
          return <article key={title}>
            <Icon size={25} aria-hidden="true" />
            <h3>{title}</h3><p>{detail}</p>
          </article>;
        })}
      </div>
      <Link href={`/${locale}#examples`} className="ps-text-link">{phrase(locale, "examples")}<ArrowRight size={18} aria-hidden="true" /></Link>
    </section>
    <section className="ps-faq ps-block" aria-labelledby="video-faq">
      <div className="ps-shell ps-faq-inner">
        <h2 className="ps-display" id="video-faq">{copy.questions}</h2>
        <div className="ps-questions">{copy.answers.map(([question, answer]) => <details key={question}>
          <summary>{question}<Plus size={20} aria-hidden="true"/></summary><p>{answer}</p>
        </details>)}</div>
      </div>
    </section>
  </main>;
}
