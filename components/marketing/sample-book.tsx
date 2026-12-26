import Image from "next/image";
import Link from "@/components/marketing/store-link";
import { comicPath } from "@/lib/marketing/landing-paths";
import { Heart } from "lucide-react";
import { brandName, type Locale } from "@/lib/core";
import { homeCopy } from "@/lib/marketing/home-copy";
import { phrase } from "@/lib/messages";
import { BookIntro, BookSpread, Hardcover } from "../book";
import { BookPreview } from "../book-preview";

export function SampleBook({ locale, linkOnly = false }: { locale: Locale; linkOnly?: boolean }) {
  const copy = homeCopy[locale];
  const title = locale === "es" || locale === "es-es" ? "¡Súper Milo!" : "Super Milo!";
  const cover = (
    <span className="ps-hero-scene">
      <span className="ps-hero-volume">
        <Hardcover>
          <Image src="/art/superhero.webp" alt={copy.bookAlt} fill preload sizes="(max-width: 700px) 61vw, (max-width: 819px) 390px, (max-width: 1350px) 32vw, 418px" />
          <span className="ps-cover-logo">{brandName}</span>
          <svg className="ps-cover-title" viewBox="0 0 380 90" aria-label={title} role="img">
            <g transform="translate(12,2) skewX(-9)">
              <text x="183" y="69" textAnchor="middle" textLength="344" lengthAdjust="spacingAndGlyphs">{title.toUpperCase()}</text>
              <text x="183" y="62" textAnchor="middle" textLength="344" lengthAdjust="spacingAndGlyphs">{title.toUpperCase()}</text>
            </g>
          </svg>
        </Hardcover>
      </span>
      <span className="ps-keepsake">
        <Image src="/art/real-pet.webp" alt={copy.transform.before} width={760} height={950} sizes="(max-width: 819px) 30vw, 192px" loading="eager" />
        <span>Milo <Heart aria-hidden="true" /></span>
      </span>
      <svg className="ps-ink-arrow" viewBox="0 0 152 118" fill="none" aria-hidden="true">
        <path d="M13 110C-1 67 32 28 69 41C101 53 74 78 62 51C51 26 95 1 138 15M118 4Q129 13 142 16L123 32" />
      </svg>
      <svg className="ps-ink-rays" viewBox="0 0 65 70" fill="none" aria-hidden="true">
        <path d="M9 30 17 5M22 38 51 15M30 51 60 49" />
      </svg>
    </span>
  );

  return <div className={linkOnly ? "ps-sample-link" : "ps-hero-art"}>
    <BookPreview cover={linkOnly ? null : cover} title={title} label={phrase(locale, "readSample")} closeLabel={phrase(locale, "closeBook")}>
      <BookSpread
        left={<Image src="/art/comic-pet.webp" alt={copy.transform.after} width={760} height={950} sizes="(max-width: 640px) 80vw, 446px" />}
        right={<BookIntro title={title}>{copy.sampleStory.map((line) => <p key={line}>{line}</p>)}</BookIntro>}
      />
      <Link href={comicPath(locale, "superhero")} className="site-button book-create">{phrase(locale, "sampleCTA")}</Link>
    </BookPreview>
  </div>;
}
