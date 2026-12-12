import type { MetadataRoute } from "next";
import { locales } from "../lib/core";
import { landingArt, landingIntents, landingPath } from "../lib/marketing/landings";
import { legalPages } from "../lib/marketing/legal";
import { languageAlternates, publicUrl } from "../lib/marketing/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const articleEntries = landingIntents.map((intent) => ({
    path: (locale: (typeof locales)[number]) => landingPath(locale, intent),
    images: [publicUrl(landingArt[intent].image)],
  }));
  const legalEntries = legalPages.map((page) => ({ path: (locale: (typeof locales)[number]) => `/${locale}/legal/${page}` }));
  const sections = [{ path: (locale: (typeof locales)[number]) => `/${locale}`, images: [publicUrl("/art/hero-book.webp")] }, ...articleEntries, ...legalEntries];

  return sections.flatMap(({ path, ...details }) => locales.map((locale) => ({
    url: publicUrl(path(locale)),
    alternates: { languages: languageAlternates(path) },
    ...details,
  })));
}
