import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Hardcover } from "@/components/book";
import { brandName, isLocale, siteUrl } from "@/lib/core";
import { phrase } from "@/lib/messages";
import { privateServicesReady } from "@/lib/server/config";
import { getSharedCover } from "@/lib/server/orders";

type Props = { params: Promise<{ locale: string; slug: string }> };
export const dynamic = "force-dynamic";

async function shared(slug: string) {
  return privateServicesReady() ? getSharedCover(slug) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const comic = await shared(slug);
  const title = comic?.title ?? brandName;
  return {
    title, robots: { index: false, follow: false },
    ...(comic ? { openGraph: { title, description: phrase(locale, "shareCta"), images: [`${siteUrl}/api/share/${slug}?social=1`] } } : {}),
  };
}

export default async function SharePage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const comic = await shared(slug);
  if (!comic) return <main className="studio-page"><div className="studio-shell narrow">
    <div className="studio-heading"><h1>{phrase(locale, "notFound")}</h1></div>
    <Link className="site-button" href={`/${locale}`}>{phrase(locale, "home")}</Link>
  </div></main>;
  return <main className="studio-page"><div className="studio-shell studio-cover-grid">
    <div className="studio-book">
      <Hardcover><Image unoptimized src={`/api/share/${slug}`} alt={comic.title ?? brandName} width={900} height={1200} preload/></Hardcover>
    </div>
    <div className="studio-heading">
      <h1>{comic.title ?? brandName}</h1>
      <p>{phrase(locale, "footer")}</p>
      <div className="studio-actions">
        <Link className="site-button" href={`/${locale}/create?theme=${comic.theme}&ref=${slug}`}>
          {phrase(locale, "shareCta")}<ArrowUpRight size={16} aria-hidden="true"/>
        </Link>
      </div>
    </div>
  </div></main>;
}
