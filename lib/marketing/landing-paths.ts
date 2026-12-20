import { locales, styles, themes, tiers, type Locale } from "../core";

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
};

export const legalPages = ["privacy", "terms", "refunds", "cookies", "contact"] as const;

export function landingPath(locale: Locale, intent: LandingIntent) {
  return `/${locale}/${slugs[locale][intent]}`;
}

export function findIntent(locale: Locale, slug: string) {
  return landingIntents.find((intent) => slugs[locale][intent] === slug);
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
  if (slug === "pet-video-maker" || slug === "recover") return home + "/" + slug;
  if (slug !== "create") return home;
  const original = new URLSearchParams(location.search);
  const presets = new URLSearchParams();
  for (const [key, choices] of Object.entries({ theme: themes, style: styles, tier: tiers })) {
    const selected = choices.find(value => value === original.get(key));
    if (selected) presets.set(key, selected);
  }
  return home + "/create" + (presets.size ? "?" + presets : "");
}
