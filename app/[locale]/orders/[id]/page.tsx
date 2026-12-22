import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Order } from "@/components/studio/order";
import { isLocale } from "@/lib/core";
import { phrase } from "@/lib/messages";
import { privateServicesReady } from "@/lib/server/config";
import { getOwnedOrder } from "@/lib/server/orders";

type Props = { params: Promise<{ locale: string; id: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { title: phrase(locale, "orderTitle"), robots: { index: false, follow: false } };
}

export default async function OrderPage({ params }: Props) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  let order: Awaited<ReturnType<typeof getOwnedOrder>> = null;
  let unavailable = false;
  if (privateServicesReady()) {
    try { order = await getOwnedOrder(id); } catch { unavailable = true; }
  }
  if (order) return <Order locale={locale} id={order.id} initialOffer={order.offer} initialStatus={order.status} adminTest={order.is_admin_test}/>;
  return <main className="studio-page"><div className="studio-shell narrow">
    <div className="studio-heading"><h1>{phrase(locale, "orderTitle")}</h1><p>{phrase(locale, unavailable ? "unavailable" : "notFound")}</p></div>
    <Link className="site-button" href={`/${locale}/recover`}>{phrase(locale, "recovery")}</Link>
  </div></main>;
}
