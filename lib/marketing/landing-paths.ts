import { bookOffers, type Offer, locales, styles, themes, tiers, type Tier, type Locale } from "../core";

import { movieTiers } from "./movie-plans";
import { giftStories } from "../movie";

// Only slugs travel with the language picker and the redirect handler.
export const landingIntents = ["cat", "dog", "memorial", "superhero"] as const;
export type LandingIntent = (typeof landingIntents)[number];

const slugs: Record<Locale, Record<LandingIntent, string>> = {
  en: {
    cat: "personalized-cat-comic",
    dog: "personalized-dog-comic",
    memorial: "pet-memorial-book",
    superhero: "pet-superhero",
  },
  de: {
    cat: "personalisierter-katzen-comic",
    dog: "personalisierter-hunde-comic",
    memorial: "erinnerungsbuch-haustier",
    superhero: "haustier-superheld-comic",
  },
  fr: {
    cat: "bd-personnalisee-chat",
    dog: "bd-personnalisee-chien",
    memorial: "livre-souvenir-animal",
    superhero: "bd-animal-super-heros",
  },
  "pt-br": {
    cat: "presente-para-quem-ama-gatos",
    dog: "quadrinhos-personalizados-pet",
    memorial: "livro-de-memorias-do-pet",
    superhero: "quadrinho-pet-super-heroi",
  },
  es: {
    cat: "comic-personalizado-mascota",
    dog: "regalo-personalizado-perros",
    memorial: "libro-recuerdos-mascota",
    superhero: "comic-superheroe-mascota",
  },
  "es-es": {
    cat: "comic-personalizado-gato",
    dog: "regalo-personalizado-perro",
    memorial: "libro-de-recuerdos-mascota",
    superhero: "comic-mascota-superheroe",
  },
};

export const legalPages = ["privacy", "terms", "refunds", "cookies", "contact"] as const;

export function landingPath(locale: Locale, intent: LandingIntent) {
  return `/${locale}/${slugs[locale][intent]}`;
}

export function findIntent(locale: Locale, slug: string) {
  return landingIntents.find((intent) => slugs[locale][intent] === slug);
}

export function comicIntent(locale: Locale, path: string) {
  const slug = path.split("/")[2];
  const intent = path === `/${locale}/${slug}` ? findIntent(locale, slug) : undefined;
  return intent === "memorial" ? undefined : intent;
}

export function comicPath(locale: Locale, intent?: LandingIntent, tier?: Tier) {
  const params = new URLSearchParams();
  if (intent === "cat") params.set("theme", "secret-life");
  if (intent === "superhero") params.set("theme", "superhero");
  if (intent === "cat" || intent === "dog") params.set("species", intent);
  if (tier) params.set("tier", tier);
  return `/${locale}/create` + (params.size ? "?" + params : "");
}

export function offerPath(locale: Locale, offer: Offer, intent?: LandingIntent) {
  if (offer === "video") return `/${locale}/pet-video-maker?offer=video`;
  const base = comicPath(locale, intent);
  return base + (base.includes("?") ? "&" : "?") + "offer=" + offer;
}

export function landingParams(locale?: Locale) {
  const variants = locale ? [locale] : locales;
  return variants.flatMap((variant) => landingIntents.map((intent) => ({ locale: variant, slug: slugs[variant][intent] })));
}

// Keep the same topic, section or valid public preset. Never pass through arbitrary
// query strings, preview identifiers or account recovery fragments.
export function languagePath(locale: Locale, target: Locale, location: Pick<URL, "pathname" | "search" | "hash">) {
  const [, , slug, detail, ...rest] = location.pathname.split("/");
  const home = "/" + target;
  if (!slug) {
    const sections = ["#examples", "#themes", "#pricing", "#how-it-works", "#video", "#styles", "#faq"];
    return home + (sections.includes(location.hash) ? location.hash : "");
  }
  if (rest.length) return home;
  if (detail) {
    if (slug === "legal" && legalPages.some(page => page === detail)) return home + "/legal/" + detail;
    if ((slug === "orders" || slug === "share") && /^[\w-]+$/.test(detail)) return home + "/" + slug + "/" + detail;
    return home;
  }
  const intent = findIntent(locale, slug);
  if (intent) return landingPath(target, intent);
  if (slug === "pet-video-maker") {
    const original = new URLSearchParams(location.search);
    const presets = new URLSearchParams();
    for (const [key, choices] of Object.entries({ offer: ["video"], tier: movieTiers, story: giftStories, theme: themes })) {
      const selected = choices.find(value => value === original.get(key));
      if (selected) presets.set(key, selected);
    }
    return home + "/pet-video-maker" + (presets.size ? "?" + presets : "");
  }
  if (slug === "recover") return home + "/" + slug;
  if (slug !== "create") return home;
  const original = new URLSearchParams(location.search);
  const presets = new URLSearchParams();
  for (const [key, choices] of Object.entries({ theme: themes, style: styles, tier: tiers, offer: bookOffers, species: ["dog", "cat"] })) {
    const selected = choices.find(value => value === original.get(key));
    if (selected) presets.set(key, selected);
  }
  return home + "/create" + (presets.size ? "?" + presets : "");
}
