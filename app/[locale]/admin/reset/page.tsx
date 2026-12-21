import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FounderRecovery } from "@/components/admin/founder-recovery";
import { isLocale } from "@/lib/core";
import { maxAdminPasswordInputLength, minAdminPasswordLength } from "@/lib/server/admin-password";

export const metadata: Metadata = {
  title: "Reset founder password",
  referrer: "no-referrer",
  robots: { index: false, follow: false, noarchive: true },
};

export default async function ResetPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <main className="admin-shell admin-login" lang="en">
    <FounderRecovery locale={locale} minimum={minAdminPasswordLength} maximum={maxAdminPasswordInputLength} />
  </main>;
}
