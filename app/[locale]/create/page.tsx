import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Wizard } from "@/components/studio/wizard";
import { isLocale } from "@/lib/core";
import { phrase } from "@/lib/messages";
import { previewEnabled, offerAvailability, setting } from "@/lib/server/config";
import { storefrontMethods } from "@/lib/server/checkout-payments";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { title: phrase(locale, "create"), robots: { index: false, follow: false } };
}

export default async function CreatePage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const seller = [setting("MERCHANT_NAME"), setting("MERCHANT_ADDRESS"), setting("MERCHANT_DETAILS"), setting("SUPPORT_EMAIL")].filter(Boolean);
  const available = offerAvailability(locale);
  const methods = Object.values(available).some(Boolean) ? await storefrontMethods(locale) : [];
  return <Wizard videoAvailable={available.video} locale={locale} enabled={previewEnabled()} seller={seller} methods={methods} />;
}
