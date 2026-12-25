import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronRight, Plus } from "lucide-react";
import { SampleVideo } from "@/components/marketing/sample-video";
import { StructuredData } from "@/components/marketing/structured-data";
import { VideoAccess } from "@/components/studio/video-access";
import { brandName, isLocale, fulfillmentTier, languageTags, marketPricing, offers } from "@/lib/core";
import { comicFeatures, offerName, phrase } from "@/lib/messages";
import { offerPath } from "@/lib/marketing/landing-paths";
import { storefrontMethods } from "@/lib/server/checkout-payments";
import { offerAvailability, previewEnabled, setting } from "@/lib/server/config";
import { breadcrumbSchema, marketingMetadata, pageSchema, publicUrl, publisherId } from "@/lib/marketing/seo";
import { ideaThemes, moviePath, sampleDate, sampleMovie, samplePoster, sampleSeconds, videoCopy } from "@/lib/marketing/video-copy";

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
  const available = offerAvailability(locale);
  const seller = [setting("MERCHANT_NAME"), setting("MERCHANT_ADDRESS"), setting("MERCHANT_DETAILS"), setting("SUPPORT_EMAIL")].filter(Boolean);
  const methods = available.video ? await storefrontMethods(locale) : [];
  const packages = offers.filter(id => id !== "comic" && available[id]);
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
      offers: packages.map(id => {
        const features = comicFeatures(locale, fulfillmentTier(id), id);
        return {
          "@type": "Offer", name: offerName(locale, id), url: publicUrl(offerPath(locale, id)),
          description: [features.lengths, phrase(locale, "videoExtras"), features.pets, id !== "video" && features.pages].filter(Boolean).join(" · "),
          price: (market[id] / 100).toFixed(2), priceCurrency: "USD",
        };
      }),
      video: {
        "@type": "VideoObject", "@id": url + "#milo", publisher: { "@id": publisherId },
        name: copy.sample, description: copy.sampleSummary, thumbnailUrl: publicUrl(samplePoster),
        inLanguage: languageTags[locale], transcript: copy.transcript,
        contentUrl: publicUrl(sampleMovie(locale)), uploadDate: sampleDate, duration: `PT${sampleSeconds}S`,
        width: 720, height: 1280,
      },
    }} />
    <section className="ps-shell movie-intro" aria-labelledby="movie-heading">
      <div className="ps-breadcrumb"><Link href={`/${locale}`}>{brandName}</Link><ChevronRight size={15} aria-hidden="true" />{phrase(locale, "video")}</div>
      <h1 className="ps-display" id="movie-heading">{copy.headline}</h1>
      <p>{copy.description}</p>
      <VideoAccess previewEnabled={previewEnabled()} locale={locale} store={{ seller, methods, available: available.video }} sample={<SampleVideo locale={locale} />} />
    </section>
    <section className="ps-shell ps-block movie-ideas" aria-labelledby="ideas-heading">
      <h2 className="ps-display" id="ideas-heading">{copy.heading}</h2>
      <div className="ps-three-col">
        {copy.ideas.map(([title, detail], index) => {
          return <article key={title}>
            <Image src={`/art/${ideaThemes[index]}.webp`} alt="" width={520} height={310} sizes="(max-width: 760px) 92vw, 370px" />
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
