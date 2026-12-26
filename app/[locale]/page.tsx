import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/marketing/store-link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, Check, Clapperboard, PawPrint, Plus } from "lucide-react";
import { CreatorLinks } from "@/components/site-chrome";
import { SampleVideo } from "@/components/marketing/sample-video";
import { movieSocialImage, samplePoster, videoCopy } from "@/lib/marketing/video-copy";
import { isLocale } from "../../lib/core";
import { MoviePricing } from "@/components/marketing/movie-pricing";
import { movieLabels, movieStart } from "@/lib/marketing/movie-plans";
import { homeCopy } from "../../lib/marketing/home-copy";
import { marketingMetadata, organizationSchema, pageSchema, websiteSchema } from "../../lib/marketing/seo";
import { StructuredData } from "../../components/marketing/structured-data";

import { StoryReel, StoryTrailer } from "@/components/marketing/story-trailer";
import { giftArt, giftStories, isGiftStory, newProfile } from "@/lib/movie";
import { adventureName, synopsis } from "@/lib/movie-copy";

const reelArt = ["birthday", "space-explorer", "the-day-i-found-you", "movie", "pirate-treasure", "superhero", "secret-life", "golden-butterfly", "my-eyes"] as const;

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
    image: movieSocialImage(locale),
    imageAlt: videoCopy[locale].headline,
  });
}

export default async function HomePage({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const copy = homeCopy[locale];
  const createUrl = movieStart(locale);
  const video = videoCopy[locale];
  const labels = movieLabels[locale];
  const start = (
    <Link className="ps-button front-start" href={createUrl}>
      {copy.create}<ArrowRight size={21} aria-hidden="true" />
    </Link>
  );

  return (
    <main id="main-content" className="ps-home ps-front">
      <StructuredData value={websiteSchema()} />
      <StructuredData value={organizationSchema()} />
      <StructuredData value={pageSchema({
        locale, path: `/${locale}`, title: copy.title, description: copy.description, image: samplePoster,
      })} />
      <section className="front-hero" aria-labelledby="ps-home-title">
        <div className="front-lead">
          <h1 id="ps-home-title">
            <span>{copy.hero[0]}
              <svg aria-hidden="true" viewBox="0 0 55 56" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
                <path d="M6 26Q10 12 13 6M19 35Q31 21 41 16M27 47Q40 43 51 44"/>
              </svg>
            </span>{" "}
            <em>{copy.hero[1]}</em>
          </h1>
          <p>{copy.intro}</p>
          {start}
          <ul className="front-notes">
            <li><Check size={15} aria-hidden="true" />{copy.poster}</li>
            <li><Check size={15} aria-hidden="true" />{copy.guest}</li>
          </ul>
        </div>
        <StoryReel pause={copy.pauseReel} resume={copy.resumeReel}>
          {reelArt.map(art => {
            if (art === "movie") return (
              <div className="reel-center" key={art}>
                <StoryTrailer locale={locale} watch={copy.watch} title={video.sample} close={copy.closeMovie} />
              </div>
            );
            const gift = isGiftStory(art);
            const title = gift ? adventureName(locale, art) : copy.themes[art].title;
            const image = gift ? giftArt[art] : art;
            return (
              <Link key={art} className="reel-tile" href={createUrl + (gift ? "&story=" : "&theme=") + art} aria-label={title}>
                <Image src={"/art/" + image + ".webp"} alt="" fill loading="eager" fetchPriority="low"
                  sizes="(max-width: 650px) 34vw, (max-width: 1000px) 21vw, (max-width: 1920px) 15vw, 272px" />
                <span aria-hidden="true">{title}<ArrowUpRight size={18} /></span>
              </Link>
            );
          })}
        </StoryReel>
      </section>
      <div className="ps-sticky-create"><CreatorLinks locale={locale} /></div>

      <section id="examples" className="front-library ps-block" aria-labelledby="ps-gallery-title">
        <div className="ps-shell">
          <header id="themes" className="ps-section-head">
            <h2 id="ps-gallery-title" className="ps-display">{copy.galleryTitle}</h2>
            <p>{copy.galleryIntro}</p>
          </header>
          <div className="story-links">
            {giftStories.map(id => (
              <Link key={id} href={createUrl + "&story=" + id}>
                <span className="story-art">
                  <Image src={"/art/" + giftArt[id] + ".webp"} data-cover={id} alt="" fill sizes="(max-width: 800px) 45vw, (max-width: 1320px) 23vw, 292px" />
                </span>
                <h3>{adventureName(locale, id)}<ArrowUpRight aria-hidden="true" size={20}/></h3>
                <p>{synopsis({ ...newProfile(locale), adventure: id })}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="front-steps ps-shell" aria-labelledby="ps-process-title">
        <h2 id="ps-process-title" className="ps-display">{copy.processTitle}</h2>
        <ol>
          {copy.steps.map((step, index) => (
            <li key={step.title}>
              <span aria-hidden="true">{index + 1}</span>
              <div><h3>{step.title}</h3><p>{step.body}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="ps-shell film-feature" id="video" aria-labelledby="movie-title">
        <div className="movie-stage">
          <Image src="/art/real-pet.webp" alt="" width={190} height={238} sizes="200px" />
          <Image src="/art/milo-coast.webp" alt="" width={190} height={238} sizes="200px" />
          <SampleVideo locale={locale} compact />
        </div>
        <div className="film-synopsis">
          <span><Clapperboard size={19} aria-hidden="true" />{labels.heading}</span>
          <h2 id="movie-title" className="ps-display">{video.sampleTitle}</h2>
          <p>{video.sampleSummary}</p>
          {start}
        </div>
      </section>

      <MoviePricing locale={locale} />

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

      <section className="ps-final" aria-labelledby="ps-final-title">
        <div className="ps-shell">
          <PawPrint size={37} aria-hidden="true" />
          <h2 id="ps-final-title" className="ps-display">{copy.finish}</h2>
          {start}
        </div>
      </section>
    </main>
  );
}
