import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Recovery } from "@/components/studio/recovery";
import { isLocale } from "@/lib/core";
import { phrase } from "@/lib/messages";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { title: phrase(locale, "recovery"), robots: { index: false, follow: false } };
}
export default async function RecoveryPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <Recovery locale={locale}/>;
}
