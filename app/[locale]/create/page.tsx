import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Wizard } from "@/components/studio/wizard";
import { isLocale } from "@/lib/core";
import { phrase } from "@/lib/messages";
import { previewEnabled } from "@/lib/server/config";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { title: phrase(locale, "create"), robots: { index: false, follow: false } };
}

export default async function CreatePage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <Wizard locale={locale} enabled={previewEnabled()} />;
}
