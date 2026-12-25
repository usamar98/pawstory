import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/marketing/store-link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, BookOpen, Check, Clapperboard, PawPrint, Plus } from "lucide-react";
import { AdventureCover } from "@/components/adventure-cover";
import { CreatorLinks } from "@/components/site-chrome";
import { SampleBook } from "@/components/marketing/sample-book";
import { SampleReader } from "@/components/marketing/sample-reader";
import { miloComic, miloPage } from "@/lib/marketing/milo";
import { SampleVideo } from "@/components/marketing/sample-video";
import { moviePath, videoCopy } from "@/lib/marketing/video-copy";
import { phrase } from "@/lib/messages";
import { isLocale, themes, type Style } from "../../lib/core";
import { Pricing } from "@/components/marketing/pricing";
import { homeCopy } from "../../lib/marketing/home-copy";
import { landingCopy, landingIntents, landingPath } from "../../lib/marketing/landings";
import { marketingMetadata, organizationSchema, pageSchema, websiteSchema } from "../../lib/marketing/seo";
import { Compare } from "../../components/marketing/compare";
import { ProductStructuredData } from "../../components/marketing/product-structured-data";
import { StructuredData } from "../../components/marketing/structured-data";

import { StoryTrailer } from "@/components/marketing/story-trailer";
import { giftArt, giftStories, newProfile } from "@/lib/movie";
import { adventureName, synopsis } from "@/lib/movie-copy";

const styleOrder: Style[] = ["classic", "cinematic", "watercolor"];
const heroImage = "/art/superhero.webp";
const reelArt = ["birthday", "space-explorer", "the-day-i-found-you", "movie", "superhero", "pirate-treasure", "secret-life"] as const;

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
  const comic = miloComic[locale];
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
        locale, path: `/${locale}`, title: copy.title, description: copy.description, image: heroImage,
      })} />
      <ProductStructuredData path={`/${locale}`} locale={locale} name={copy.title} description={copy.description} image={heroImage} />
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
        <div className="front-reel">
          {reelArt.map(art => {
            if (art === "movie") return (
              <div className="reel-center" key={art}>
                <StoryTrailer locale={locale} watch={copy.watch} title={video.sample} close={copy.closeMovie} />
              </div>
            );
            const picture = <Image src={"/art/" + art + ".webp"} alt="" fill sizes="(max-width: 600px) 38vw, (max-width: 1000px) 24vw, (max-width: 1600px) 16vw, 248px" />;
            if (art === "superhero") return (
              <div className="reel-tile" key={art}>
                {picture}<SampleBook locale={locale} linkOnly />
              </div>
            );
            return (
              <Link key={art} className="reel-tile" href={createUrl + "?theme=" + art} aria-label={copy.themes[art].title}>
                {picture}
                <span aria-hidden="true">{copy.themes[art].title}<ArrowUpRight size={18} /></span>
              </Link>
            );
          })}
        </div>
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
              <Link key={id} href={createUrl + "?story=" + id}>
                <span className="story-art">
                  <Image src={"/art/" + giftArt[id] + ".webp"} data-cover={id} alt="" fill sizes="(max-width: 800px) 45vw, (max-width: 1320px) 23vw, 292px" />
                </span>
                <h3>{adventureName(locale, id)}<ArrowUpRight aria-hidden="true" size={20}/></h3>
                <p>{synopsis({ ...newProfile(locale), adventure: id })}</p>
              </Link>
            ))}
          </div>
          <details className="more-art">
            <summary>{copy.more}<Plus size={20} aria-hidden="true" /></summary>
            <div className="ps-theme-grid">
              {themes.map((theme) => {
                const story = copy.themes[theme];
                return (
                  <article className="ps-theme-card" key={theme}>
                    <Link href={`${createUrl}?theme=${theme}`}>
                      <AdventureCover locale={locale} theme={theme} />
                      <div className="ps-theme-content">
                        <h3>{story.title}</h3>
                        <p>{story.body}</p>
                        <span className="ps-text-link">{copy.choose}<ArrowUpRight size={17} aria-hidden="true" /></span>
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          </details>
          <details className="more-art" id="styles">
            <summary>{copy.styleTitle}<Plus size={20} aria-hidden="true" /></summary>
            <div className="ps-three-col ps-style-grid">
              {styleOrder.map((style) => {
                const sample = copy.styles[style];
                return (
                  <Link className="ps-style-card" href={`${createUrl}?style=${style}`} key={style}>
                    <div className="ps-style-image">
                      <Image src={`/art/${style}.webp`} alt={sample.alt} fill sizes="(max-width: 599px) 92vw, (max-width: 899px) 31vw, 375px" />
                    </div>
                    <div className="ps-style-content">
                      <div><h3>{sample.title}</h3><p>{sample.body}</p></div>
                      <ArrowUpRight size={23} aria-hidden="true" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </details>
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

      <div className="ps-shell ps-showcase" id="video">
        <section className="ps-showcase-card movie-spotlight" aria-labelledby="movie-title">
          <header>
            <span className="showcase-kicker"><Clapperboard size={19} aria-hidden="true" />{phrase(locale, "video")}</span>
            <h2 id="movie-title" className="ps-display">{video.sampleTitle}</h2>
          </header>
          <div className="movie-stage">
            <Image src="/art/real-pet.webp" alt="" width={190} height={238} sizes="200px" />
            <Image src="/art/milo-coast.webp" alt="" width={190} height={238} sizes="200px" />
            <SampleVideo locale={locale} compact />
          </div>
          <Link className="ps-button ps-button-light" href={moviePath(locale)}>{video.cta}<ArrowRight size={19} aria-hidden="true" /></Link>
        </section>
        <section className="ps-showcase-card comic-spotlight" aria-labelledby="comic-title">
          <header>
            <span className="showcase-kicker"><BookOpen size={19} aria-hidden="true" />{comic.label}</span>
            <h2 id="comic-title" className="ps-display">{comic.title}</h2>
          </header>
          <SampleReader
            pages={comic.pages.map(([caption, dialogue], index) => ({
              src: miloPage(locale, index + 1), alt: `${phrase(locale, "page")} ${index + 1}. ${caption} “${dialogue}”`,
            }))}
            labels={{
              title: comic.title, expand: comic.expand, close: phrase(locale, "closeBook"),
              previous: phrase(locale, "prevPage"), next: phrase(locale, "nextPage"), page: phrase(locale, "page"),
            }}
          />
          <Link className="ps-button" href={createUrl}>{phrase(locale, "create")}<ArrowRight size={19} aria-hidden="true" /></Link>
        </section>
      </div>

      <Pricing locale={locale} />

      <section id="faq" className="ps-faq ps-block" aria-labelledby="ps-faq-title">
        <div className="ps-shell ps-faq-inner">
          <div>
            <h2 id="ps-faq-title" className="ps-display">{copy.faqTitle}</h2>
            <Compare before={copy.transform.before} after={copy.transform.after} label={copy.transform.slider} example={copy.example} />
          </div>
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

      <nav className="ps-shell ps-intents" aria-label={copy.landingLinks}>
        <h2>{copy.landingLinks}</h2>
        <ul>{landingIntents.map((intent) => <li key={intent}><Link href={landingPath(locale, intent)}>{landingCopy[locale][intent].title}</Link></li>)}</ul>
      </nav>
    </main>
  );
}
