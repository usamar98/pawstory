import type { Metadata } from "next";
import { brandName, languageTags, locales, type Locale } from "../core";
import { publicUrl } from "../brand";

export { publicUrl };
export const publisherId = publicUrl("/#organization");

const socialLocales: Record<Locale, string> = { en: "en_US", de: "de_DE", fr: "fr_FR", "pt-br": "pt_BR", es: "es_MX", "es-es": "es_ES" };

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
  const socialImage = {
    url: publicUrl(image), alt: brandName + " · " + imageAlt,
    type: "image/jpeg", width: 1200, height: 630,
  };

  return {
    title: { absolute: fullTitle },
    description,
    ...(process.env.VERCEL_ENV !== "preview" && { robots: { "max-image-preview": "large" as const } }),
    alternates: { canonical, languages: languageAlternates(pathForLocale) },
    openGraph: {
      type: "website",
      title: fullTitle,
      description,
      siteName: brandName,
      url: canonical,
      locale: socialLocales[locale],
      alternateLocale: locales.filter((variant) => variant !== locale).map((variant) => socialLocales[variant]),
      images: [socialImage],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [socialImage] },
  };
}

export function organizationSchema() {
  const legalName = process.env.MERCHANT_NAME?.trim();
  const email = process.env.SUPPORT_EMAIL?.trim();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": publisherId,
    name: brandName,
    url: publicUrl("/"),
    logo: publicUrl("/art/publisher.png"),
    ...(legalName && { legalName }),
    ...(email && { email }),
  };
}

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite", "@id": publicUrl("/#website"),
    name: brandName, url: publicUrl("/"),
    publisher: { "@id": publisherId },
    inLanguage: locales.map((locale) => languageTags[locale]),
  };
}

export function pageSchema({ locale, path, title, description, image, contact, app }: {
  locale: Locale;
  path: string;
  title: string;
  description: string;
  image?: string;
  contact?: boolean;
  app?: boolean;
}) {
  const url = publicUrl(path);
  return {
    "@context": "https://schema.org",
    "@type": contact ? "ContactPage" : "WebPage",
    "@id": url + "#webpage",
    url, name: title, description,
    inLanguage: languageTags[locale],
    isPartOf: { "@id": publicUrl("/#website") },
    publisher: { "@id": publisherId, "@type": "Organization", name: brandName },
    ...(image && { primaryImageOfPage: { "@type": "ImageObject", contentUrl: publicUrl(image) } }),
    ...(path !== "/" + locale && { breadcrumb: { "@id": url + "#breadcrumb" } }),
    ...(app && { mainEntity: { "@id": url + "#app" }, video: { "@id": url + "#milo" } }),
  };
}

export function breadcrumbSchema(locale: Locale, name: string, path: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList", "@id": publicUrl(path) + "#breadcrumb",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: brandName, item: publicUrl(`/${locale}`) },
      { "@type": "ListItem", position: 2, name, item: publicUrl(path) },
    ],
  };
}
