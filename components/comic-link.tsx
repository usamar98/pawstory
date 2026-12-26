"use client";

import Link from "@/components/marketing/store-link";
import { BookOpen } from "lucide-react";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/core";
import { comicIntent, comicPath } from "@/lib/marketing/landing-paths";

type Props = { locale: Locale; label: string };

export function ComicLink({ locale, label }: Props) {
  const path = usePathname();
  if (path === "/" + locale || path === "/" + locale + "/pet-video-maker") return null;
  const intent = comicIntent(locale, path);
  return <Link className="site-button" href={comicPath(locale, intent)}>
    <BookOpen size={17} aria-hidden="true" />{label}
  </Link>;
}

export function PriceLink({ locale, label }: Props) {
  const pathname = usePathname();
  return <Link href={comicIntent(locale, pathname) ? "#pricing" : `/${locale}#pricing`}>{label}</Link>;
}
