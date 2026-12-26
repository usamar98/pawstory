import { baseLocale, type Locale } from "../core";

// Supabase's locale columns and the preview reservation RPC only accept the
// original language codes. Keep the regional edition in existing JSON fields.
export function regionalFields(locale: Locale) {
  return locale === "es-es" ? { regionalLocale: locale } as const : {};
}

export function edition(locale: Locale, metadata?: { regionalLocale?: unknown } | null) {
  return locale === "es" && metadata?.regionalLocale === "es-es" ? "es-es" : locale;
}

export function storeProject<T extends { locale: Locale }>({ locale, ...input }: T) {
  return { ...input, locale: baseLocale(locale), ...regionalFields(locale) };
}

export function readProject<T extends { locale: Locale; regionalLocale?: unknown }>({ locale, regionalLocale, ...input }: T) {
  return { ...input, locale: edition(locale, { regionalLocale }) };
}
