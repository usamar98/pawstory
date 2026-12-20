import Link from "next/link";
import { ArrowUpRight, PawPrint } from "lucide-react";
import { brandName, type Locale } from "@/lib/core";
import { phrase } from "@/lib/messages";
import { moviePath } from "@/lib/marketing/video-copy";
import { LanguagePicker } from "./language-picker";

function Wordmark({ locale }: { locale: Locale }) {
  return <Link href={`/${locale}`} className="site-wordmark">
    <span className="site-wordmark-icon" aria-hidden="true"><PawPrint strokeWidth={2.1} size={19} /></span>
    <span>{brandName}</span>
  </Link>;
}

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = (key: "examples" | "how" | "pricing" | "create") => phrase(locale, key);
  return <header className="site-header">
    <div className="site-shell site-header-inner">
      <Wordmark locale={locale} />
      <nav className="site-nav">
        <Link href={`/${locale}#examples`}>{t("examples")}</Link>
        <Link href={moviePath(locale)}>{phrase(locale, "video")}</Link>
        <Link href={`/${locale}#how-it-works`}>{t("how")}</Link>
        <Link href={`/${locale}#pricing`}>{t("pricing")}</Link>
      </nav>
      <div className="site-header-actions">
        <LanguagePicker locale={locale} />
        <Link className="site-button site-header-cta" href={`/${locale}/create`}>
          {t("create")}<ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </div>
  </header>;
}

export function SiteFooter({ locale }: { locale: Locale }) {
  return <footer className="site-footer">
    <div className="site-shell site-footer-inner">
      <div className="site-footer-brand"><Wordmark locale={locale} /><p>{phrase(locale, "footer")}</p></div>
      <nav className="site-footer-links">
        <Link href={moviePath(locale)}>{phrase(locale, "video")}</Link>
        <Link href={`/${locale}/recover`}>{phrase(locale, "recovery")}</Link>
        {(["privacy", "terms", "refunds", "cookies", "contact"] as const).map((policy) =>
          <Link key={policy} href={`/${locale}/legal/${policy}`}>{phrase(locale, policy)}</Link>)}
      </nav>
    </div>
  </footer>;
}
