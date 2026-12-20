import Link from "@/components/marketing/store-link";
import { Film, PawPrint } from "lucide-react";
import { brandName, type Locale } from "@/lib/core";
import { phrase } from "@/lib/messages";
import { moviePath, videoCopy } from "@/lib/marketing/video-copy";
import { ComicLink, PriceLink } from "./comic-link";
import { LanguagePicker } from "./language-picker";

function Wordmark({ locale }: { locale: Locale }) {
  return <Link href={`/${locale}`} className="site-wordmark">
    <span className="site-wordmark-icon" aria-hidden="true"><PawPrint strokeWidth={2.1} size={19} /></span>
    <span>{brandName}</span>
  </Link>;
}

export function CreatorLinks({ locale }: { locale: Locale }) {
  return <div className="site-creator-links">
    <Link className="site-button site-video-cta" href={moviePath(locale)}>
      <Film size={17} aria-hidden="true" />{videoCopy[locale].cta}
    </Link>
    <ComicLink locale={locale} label={phrase(locale, "makeComic")} />
  </div>;
}

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = (key: "examples" | "how" | "pricing") => phrase(locale, key);
  return <header className="site-header">
    <div className="site-shell site-header-inner">
      <Wordmark locale={locale} />
      <nav className="site-nav">
        <Link href={`/${locale}#examples`}>{t("examples")}</Link>
        <Link href={`/${locale}#how-it-works`}>{t("how")}</Link>
        <PriceLink locale={locale} label={t("pricing")} />
      </nav>
      <LanguagePicker locale={locale} />
      <CreatorLinks locale={locale} />
    </div>
  </header>;
}

export function SiteFooter({ locale }: { locale: Locale }) {
  return <footer className="site-footer">
    <div className="site-shell site-footer-inner">
      <div className="site-footer-brand"><Wordmark locale={locale} /><p>{phrase(locale, "footer")}</p></div>
      <nav className="site-footer-links">
        <Link href={moviePath(locale)}>{phrase(locale, "video")}</Link>
        {locale === "de" && process.env.MERCHANT_NAME?.trim() && process.env.MERCHANT_ADDRESS?.trim() &&
          <Link href="/de/legal/contact#impressum">Impressum</Link>}
        <Link href={`/${locale}/recover`}>{phrase(locale, "recovery")}</Link>
        {(["privacy", "terms", "refunds", "cookies", "contact"] as const).map((policy) =>
          <Link key={policy} href={`/${locale}/legal/${policy}`}>{phrase(locale, policy)}</Link>)}
      </nav>
    </div>
  </footer>;
}
