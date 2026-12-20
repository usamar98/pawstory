export const locales = ["en", "de", "fr", "pt-br", "es"] as const;
export type Locale = (typeof locales)[number];
export const languageTags: Record<Locale, string> = {
  en: "en", de: "de-DE", fr: "fr-FR", "pt-br": "pt-BR", es: "es-MX",
};
export const languageNames: Record<Locale, string> = {
  en: "English", de: "Deutsch", fr: "Français", "pt-br": "Português (Brasil)", es: "Español (México)",
};
export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
export function isId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
}
export function preferredLocale(language: string): Locale | undefined {
  const prefix = language.trim().toLowerCase().split("-")[0];
  if (prefix === "pt") return "pt-br";
  return isLocale(prefix) ? prefix : undefined;
}

export const brandName = process.env.NEXT_PUBLIC_BRAND_NAME?.trim() || "PawStory";
export const siteUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://pawstory.example").replace(/\/+$/, "");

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
  locale: Locale;
  theme: Theme;
  style: Style;
  pets: PetInput[];
  dedication?: string;
};

export const tiers = ["basic", "premium", "ultimate"] as const;
export type Tier = (typeof tiers)[number];
export const plans = {
  basic: { pages: 6, stories: 1, maxPets: 1, quality: "standard" },
  premium: { pages: 12, stories: 1, maxPets: 2, quality: "premium" },
  ultimate: { pages: 12, stories: 3, maxPets: 2, quality: "premium" },
} as const;

export const marketPricing = {
  en: { currency: "usd", basic: 1999, premium: 3999, ultimate: 5999 },
  de: { currency: "eur", basic: 1999, premium: 3999, ultimate: 5999 },
  fr: { currency: "eur", basic: 1999, premium: 3999, ultimate: 5999 },
  "pt-br": { currency: "brl", basic: 5900, premium: 11900, ultimate: 17900 },
  es: { currency: "mxn", basic: 24900, premium: 49900, ultimate: 74900 },
} as const;

export function formatPrice(locale: Locale, tier: Tier) {
  const market = marketPricing[locale];
  const amount = market[tier];
  const language = locale === "en" ? "en-US" : languageTags[locale];
  return new Intl.NumberFormat(language, {
    style: "currency",
    currency: market.currency.toUpperCase(),
    currencyDisplay: market.currency === "mxn" ? "code" : "symbol",
    minimumFractionDigits: amount % 100 === 0 ? 0 : 2,
  }).format(amount / 100);
}

export function isTierListed(tier: Tier) {
  return plans[tier].stories <= themes.length && (tier !== "ultimate" || process.env.NEXT_PUBLIC_ENABLE_ULTIMATE === "true");
}
