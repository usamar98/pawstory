import type { Metadata } from "next";
import { brandName, languageTags, locales, siteUrl, type Locale } from "../core";

const socialLocales: Record<Locale, string> = { en: "en_US", de: "de_DE", fr: "fr_FR", "pt-br": "pt_BR", es: "es_MX" };

export function publicUrl(path: string) {
  return new URL(path, siteUrl).href;
}

export function languageAlternates(pathForLocale: (locale: Locale) => string): Record<string, string> {
  return {
    ...Object.fromEntries(locales.map((locale) => [languageTags[locale], publicUrl(pathForLocale(locale))])),
    "x-default": publicUrl(pathForLocale("en")),
  };
}

export function marketingMetadata({ locale, title, description, pathForLocale, image, imageAlt }: {
  locale: Locale;
  title: string;
  description: string;
  pathForLocale: (locale: Locale) => string;
  image: string;
  imageAlt: string;
}): Metadata {
  const fullTitle = `${title} | ${brandName}`;
  const canonical = publicUrl(pathForLocale(locale));
  const socialImage = publicUrl(image);

  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical, languages: languageAlternates(pathForLocale) },
    openGraph: {
      type: "website",
      title: fullTitle,
      description,
      siteName: brandName,
      url: canonical,
      locale: socialLocales[locale],
      alternateLocale: locales.filter((variant) => variant !== locale).map((variant) => socialLocales[variant]),
      images: [{ url: socialImage, alt: imageAlt }],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [{ url: socialImage, alt: imageAlt }] },
  };
}

export function organizationSchema() {
  const legalName = process.env.MERCHANT_NAME?.trim();
  const email = process.env.SUPPORT_EMAIL?.trim();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": publicUrl("/#organization"),
    name: brandName,
    url: publicUrl("/en"),
    ...(legalName && { legalName }),
    ...(email && { email }),
  };
}

export function breadcrumbSchema(locale: Locale, name: string, path: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: brandName, item: publicUrl(`/${locale}`) },
      { "@type": "ListItem", position: 2, name, item: publicUrl(path) },
    ],
  };
}
