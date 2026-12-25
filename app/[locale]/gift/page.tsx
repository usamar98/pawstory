import { notFound } from "next/navigation";
import { isLocale } from "@/lib/core";
import { guide } from "@/lib/guide-copy";
import { GiftReader } from "@/components/studio/gift-reader";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { title: guide(locale, "wrapped"), robots: { index: false, follow: false } };
}

export default async function GiftPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <GiftReader locale={locale}/>;
}
