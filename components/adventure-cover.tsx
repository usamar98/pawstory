import Image from "next/image";
import { adventures } from "@/lib/adventures";
import type { ActiveTheme, Locale } from "@/lib/core";
import { Hardcover } from "./book";

export function AdventureCover({ locale, theme, compact = false }: {
  locale: Locale; theme: ActiveTheme; compact?: boolean;
}) {
  const story = adventures[locale][theme];
  return <span className={`ps-theme-image ps-theme-${theme}`} aria-hidden={compact || undefined}>
    <Hardcover>
      <Image src={`/art/${theme}.webp`} alt={compact ? "" : story.alt} fill
        sizes={compact ? "(max-width: 640px) 27vw, 168px" : "(max-width: 599px) 60vw, (max-width: 949px) 28vw, 240px"} />
      <span className="ps-book-title">{story.sample}</span>
    </Hardcover>
  </span>;
}
