import type { Metadata } from "next";
import Link from "@/components/marketing/store-link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronRight } from "lucide-react";
import { browserPixelId, metaSettings } from "@/lib/server/meta";
import { brandName, isLocale } from "../../../../lib/core";
import { phrase } from "../../../../lib/messages";
import { CookiePreferences } from "../../../../components/marketing/cookie-preferences";
import { StructuredData } from "../../../../components/marketing/structured-data";
import { homeCopy } from "../../../../lib/marketing/home-copy";
import { legalCopy, legalPages, metaNotice, type LegalPage } from "../../../../lib/marketing/legal";
import { breadcrumbSchema, marketingMetadata, pageSchema } from "../../../../lib/marketing/seo";

const providers = [
  ["Vercel", "https://vercel.com/legal/privacy-notice"],
  ["Supabase", "https://supabase.com/privacy"],
  ["OpenAI", "https://developers.openai.com/api/docs/guides/your-data"],
  ["fal", "https://fal.ai/docs/documentation/model-apis/media-expiration"],
  ["Stripe", "https://stripe.com/privacy"],
  ["Resend", "https://resend.com/legal/privacy-policy"],
] as const;

type PageProps = { params: Promise<{ locale: string; policy: string }> };

export const dynamicParams = false;

export function generateStaticParams({ params }: { params: { locale: string } }) {
  return isLocale(params.locale) ? legalPages.map((policy) => ({ locale: params.locale, policy })) : [];
}

async function getDocument(params: PageProps["params"]) {
  const { locale, policy } = await params;
  if (!isLocale(locale) || !(legalPages as readonly string[]).includes(policy)) notFound();
  const page = policy as LegalPage;
  return { locale, page, copy: legalCopy[locale], document: legalCopy[locale][page] };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, page, document } = await getDocument(params);
  return marketingMetadata({
    locale,
    title: document.title,
    description: document.intro,
    pathForLocale: (variant) => `/${variant}/legal/${page}`,
    image: "/art/social-legal.jpg",
    imageAlt: homeCopy[locale].bookAlt,
  });
}

export default async function LegalDocumentPage({ params }: PageProps) {
  const { locale, page, copy, document } = await getDocument(params);
  const merchant = process.env.MERCHANT_NAME?.trim();
  const address = process.env.MERCHANT_ADDRESS?.trim();
  const support = process.env.SUPPORT_EMAIL?.trim();
  const details = process.env.MERCHANT_DETAILS?.trim();
  const contactHeading = merchant || address ? copy.merchant : phrase(locale, "contact");

  return (
    <main id="main-content" className="ps-home ps-legal">
      <StructuredData value={pageSchema({
        locale, path: `/${locale}/legal/${page}`, title: document.title, description: document.intro, contact: page === "contact",
      })} />
      <StructuredData value={breadcrumbSchema(locale, document.title, `/${locale}/legal/${page}`)} />
      <div className="ps-shell ps-legal-shell">
        <div className="ps-breadcrumb"><Link href={`/${locale}`}>{brandName}</Link><ChevronRight size={17} aria-hidden="true" /><span aria-current="page">{document.title}</span></div>
        <article>
          <h1 className="ps-display">{document.title}</h1>
          <p className="ps-legal-intro">{document.intro}</p>
          {page === "cookies" && <CookiePreferences label={copy.preferences} />}
          {page === "contact" && <Link className="ps-button ps-button-outline" href={`/${locale}/recover`}>{copy.order}<ArrowRight size={19} aria-hidden="true" /></Link>}
          {document.sections.map(([title, body]) => <section key={title}><h2>{title}</h2><p>{body}</p></section>)}
          {(page === "privacy" || page === "cookies") && (browserPixelId() || metaSettings()) && (
            <section><h2>Meta</h2><p>{metaNotice[locale]}</p><a className="underline" href="https://www.facebook.com/privacy/policy/">Meta · {phrase(locale, "privacy")}</a></section>
          )}
          {page === "privacy" && <section><h2>{copy.processors}</h2><ul className="ps-providers">{providers.map(([name, url]) => <li key={name}><a href={url}>{name}</a></li>)}</ul></section>}
          <section id="impressum">
            <h2>{locale === "de" && merchant && address ? "Impressum" : contactHeading}</h2>
            {(merchant || address || support) && <address>{merchant && <strong>{merchant}</strong>}{address && <span>{address}</span>}{details && <span>{details}</span>}{support && <a href={`mailto:${support}`}>{support}</a>}</address>}
            {!support && <p>{copy.soon}</p>}
          </section>
        </article>
        <nav className="ps-legal-nav" aria-label={contactHeading}>
          {legalPages.filter((target) => target !== page).map((target) => <Link key={target} href={`/${locale}/legal/${target}`}>{copy[target].title}</Link>)}
        </nav>
      </div>
    </main>
  );
}
