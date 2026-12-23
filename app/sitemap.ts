import type { MetadataRoute } from "next";
import { locales, styles, themes } from "../lib/core";
import { moviePath, sampleDate, sampleMovie, samplePoster, sampleSeconds, videoCopy } from "../lib/marketing/video-copy";
import { landingArt, landingIntents, landingPath } from "../lib/marketing/landings";
import { legalPages } from "../lib/marketing/legal";
import { languageAlternates, publicUrl } from "../lib/marketing/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const articleEntries = landingIntents.map((intent) => ({
    path: (locale: (typeof locales)[number]) => landingPath(locale, intent),
    images: [publicUrl(landingArt[intent].image), ...(intent === "dog" ? [publicUrl("/art/real-pet.webp")] : [])],
  }));
  const legalEntries = legalPages.map((page) => ({ path: (locale: (typeof locales)[number]) => `/${locale}/legal/${page}` }));
  const homeImages = [...themes, ...styles, "real-pet", "comic-pet", "hero-book", "milo-coast"]
    .map((id) => publicUrl(`/art/${id}.webp`));
  const sections = [
    { path: (locale: (typeof locales)[number]) => `/${locale}`, images: [...homeImages, publicUrl(samplePoster)] },
    { path: moviePath, images: [publicUrl(samplePoster)] },
    ...articleEntries, ...legalEntries,
  ];

  return sections.flatMap(({ path, ...details }) => locales.map((locale) => ({
    url: publicUrl(path(locale)),
    alternates: { languages: languageAlternates(path) },
    ...(path === moviePath && { videos: [{
      title: videoCopy[locale].sample, description: videoCopy[locale].sampleSummary,
      thumbnail_loc: publicUrl(samplePoster), content_loc: publicUrl(sampleMovie(locale)),
      duration: sampleSeconds, publication_date: sampleDate,
    }] }),
    ...details,
  })));
}
