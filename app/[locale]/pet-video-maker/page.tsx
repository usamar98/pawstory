import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronRight, Dog, EyeClosed, PawPrint, Plus } from "lucide-react";
import { SampleVideo } from "@/components/marketing/sample-video";
import { StructuredData } from "@/components/marketing/structured-data";
import { VideoMaker } from "@/components/studio/video-maker";
import { brandName, isLocale, languageTags } from "@/lib/core";
import { phrase } from "@/lib/messages";
import { breadcrumbSchema, marketingMetadata, pageSchema, publicUrl, publisherId } from "@/lib/marketing/seo";
import { moviePath, sampleDate, sampleMovie, samplePoster, videoCopy } from "@/lib/marketing/video-copy";
import { editorText } from "@/lib/marketing/video-editor";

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
  const text = editorText(locale);
  return <main className="ps-home movie-page" id="main-content">
    <StructuredData value={pageSchema({
      locale, path: moviePath(locale), title: copy.title, description: copy.description, image: samplePoster, app: true,
    })} />
    <StructuredData value={breadcrumbSchema(locale, phrase(locale, "video"), moviePath(locale))} />
    <StructuredData value={{
      "@context": "https://schema.org", "@type": "WebApplication", "@id": url + "#app",
      publisher: { "@id": publisherId },
      url, name: copy.title, description: copy.description, inLanguage: languageTags[locale],
      applicationCategory: "MultimediaApplication", operatingSystem: "Web", isAccessibleForFree: true,
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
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
      <VideoMaker text={text} sample={<SampleVideo locale={locale} />} />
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
