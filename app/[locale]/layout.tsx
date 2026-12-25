import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "../globals.css";
import { brandName, isLocale, languageTags, locales, siteUrl } from "@/lib/core";
import { phrase } from "@/lib/messages";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { browserPixelId, metaSettings } from "@/lib/server/meta";
import { MetaPixelFallback, MetaPixelHead } from "@/components/meta-pixel";
import { Preferences } from "@/components/preferences";

export const metadata: Metadata = {
  applicationName: brandName,
  ...(process.env.VERCEL_ENV === "preview" && { robots: { index: false, follow: false } }),
  metadataBase: new URL(siteUrl),
  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon", sizes: "16x16 32x32 48x48" },
      { url: "/icon.png", type: "image/png", sizes: "96x96" },
      { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
    ],
    apple: { url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" },
  },
  title: { default: brandName, template: `%s | ${brandName}` },
};

export const dynamicParams = false;

export function generateStaticParams() { return locales.map((locale) => ({ locale })); }

export default async function LocaleLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const pixelId = browserPixelId();
  return (
    <html lang={languageTags[locale]}>
      <head>{pixelId && <MetaPixelHead id={pixelId} />}</head>
      <body>
        {pixelId && <MetaPixelFallback locale={locale} />}
        <a className="site-skip" href="#page-content">{phrase(locale, "skip")}</a>
        <SiteHeader locale={locale} />
        <div id="page-content" tabIndex={-1}>{children}</div>
        <SiteFooter locale={locale} />
        <Preferences locale={locale} pixelId={pixelId} marketingEnabled={Boolean(pixelId || metaSettings())} />
      </body>
    </html>
  );
}
