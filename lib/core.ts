export const locales = ["en", "de", "fr", "pt-br", "es", "es-es"] as const;
export type Locale = (typeof locales)[number];
export const languageTags: Record<Locale, string> = {
  en: "en", de: "de-DE", fr: "fr-FR", "pt-br": "pt-BR", es: "es-MX", "es-es": "es-ES",
};
export const languageNames: Record<Locale, string> = {
  en: "English", de: "Deutsch", fr: "Français", "pt-br": "Português (Brasil)", es: "Español (México)", "es-es": "Español (España)",
};
// The two Spanish editions share artwork, spoken samples and the original database language.
export function baseLocale(locale: Locale) {
  return locale === "es-es" ? "es" : locale;
}

export function regionalCopy<T>(languages: Record<ReturnType<typeof baseLocale>, T>, forSpain: (spanish: T) => T): Record<Locale, T> {
  return { ...languages, "es-es": forSpain(languages.es) };
}

// Spain can override individual messages. Identical text stays in the shared Spanish slot.
export type Translations = readonly [en: string, de: string, fr: string, ptBR: string, esMX: string, esES?: string];
export function translated(locale: Locale, values: Translations) {
  return values[locales.indexOf(locale)] ?? values[4];
}
export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
export function isId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
}
export function preferredLocale(language: string): Locale | undefined {
  const tag = language.trim().toLowerCase().replaceAll("_", "-");
  if (/^es-(?:latn-)?es(?:-|$)/.test(tag)) return "es-es";
  const prefix = tag.split("-")[0];
  if (prefix === "pt") return "pt-br";
  return isLocale(prefix) ? prefix : undefined;
}

export { brandName, siteUrl } from "./brand";

export const themes = ["superhero", "secret-life", "birthday", "space-explorer", "pirate-treasure", "the-day-i-found-you"] as const;
export type ActiveTheme = (typeof themes)[number];
// Existing orders and queued jobs can still reference a retired adventure.
export const storedThemes = [...themes, "christmas"] as const;
export type Theme = (typeof storedThemes)[number];
export const styles = ["classic", "cinematic", "watercolor"] as const;
export type Style = (typeof styles)[number];
export const traits = ["brave", "lazy", "playful", "mischievous", "curious", "loyal", "adventurous", "dramatic", "sleepy", "foodie"] as const;

export type PetInput = {
  name: string;
  species: "cat" | "dog";
  owner?: string;
  toy?: string;
  breed?: string;
  gender?: string;
  age?: string;
  traits: string[];
  activity?: string;
  food?: string;
  habits?: string;
  memory?: string;
  photoCount: number;
};

export type ProjectInput = {
  gift?: import("./movie").GiftDetails;
  adventure?: import("./movie").Adventure;
  idea?: string;
  locale: Locale;
  theme: Theme;
  style: Style;
  pets: PetInput[];
  dedication?: string;
};

export const tiers = ["basic", "premium", "ultimate"] as const;
export const pageWidth = { standard: 960, premium: 1536 } as const;
export type Tier = (typeof tiers)[number];
export const plans = {
  basic: { pages: 18, stories: 1, maxPets: 1, quality: "standard" },
  premium: { pages: 24, stories: 1, maxPets: 5, quality: "premium" },
  ultimate: { pages: 12, stories: 3, maxPets: 2, quality: "premium" },
} as const;

// Offers describe what was sold. Tiers describe the existing production
// settings and remain readable for historical orders in every currency.
export const offers = ["comic", "video", "bundle", "premium"] as const;
export const bookOffers = ["comic", "bundle", "premium"] as const;
export type Offer = (typeof offers)[number];
export type BookOffer = (typeof bookOffers)[number];
export const petLimits = { comic: plans.basic.maxPets, video: 1, bundle: 2, premium: plans.premium.maxPets } as const;
export function bookForPets(offer: BookOffer, count: number): BookOffer {
  if (count <= petLimits[offer]) return offer;
  return count <= petLimits.bundle ? "bundle" : "premium";
}
export const usdPrices = { comic: 1999, video: 4900, bundle: 2999, premium: 3999 } as const;
// Existing comic bundles still include the earlier one-minute edition.
const bundledVideoValue = 2900;
export const bundleSavings = usdPrices.comic + bundledVideoValue - usdPrices.bundle;
export const bookAddOnPrice = usdPrices.bundle - bundledVideoValue;
export const addOnPrice = usdPrices.bundle - usdPrices.comic;
export function fulfillmentTier(offer: Offer) {
  return offer === "premium" ? "premium" : "basic";
}
const catalog = { ...usdPrices, currency: "usd", basic: usdPrices.comic, ultimate: 5999 } as const;
export const marketPricing = { en: catalog, de: catalog, fr: catalog, "pt-br": catalog, es: catalog, "es-es": catalog };

export function formatUSD(locale: Locale, cents: number) {
  return new Intl.NumberFormat(locale === "en" ? "en-US" : languageTags[locale], {
    style: "currency", currency: "USD", currencyDisplay: locale === "en" ? "symbol" : "code",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export function formatPrice(locale: Locale, offer: Offer | Tier) {
  return formatUSD(locale, marketPricing[locale][offer]);
}

export function isTierListed(tier: Tier) {
  return tier !== "ultimate";
}
