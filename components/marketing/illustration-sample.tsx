import Image from "next/image";
import Link from "@/components/marketing/store-link";
import type { ActiveTheme, Locale } from "@/lib/core";
import { phrase } from "@/lib/messages";
import { comicPath } from "@/lib/marketing/landing-paths";
import { Hardcover, BookSpread } from "../book";
import { BookPreview } from "../book-preview";

type Page = { src: string; alt: string };
type Sample = { title: string; pages: [Page, Page] };
// Only register a verified, consecutive pair from the same localized cat comic.
const catSamples: Partial<Record<Locale, Partial<Record<ActiveTheme, Sample>>>> = {};

export function IllustrationSample({ locale, theme, image, alt }: {
  locale: Locale; theme: ActiveTheme; image: string; alt: string;
}) {
  const sample = catSamples[locale]?.[theme];
  const cover = <span className="ps-illustration">
    <Hardcover><Image src={image} alt={alt} width={760} height={950} preload sizes="(max-width: 759px) 178px, 360px" /></Hardcover>
  </span>;
  if (!sample) return <figure>{cover}<figcaption>{phrase(locale, "illustrationExample")}</figcaption></figure>;
  const leaf = (page: Page) => <Image src={page.src} alt={page.alt} width={900} height={1200} />;
  return <BookPreview cover={cover} title={sample.title} label={phrase(locale, "readSample")} closeLabel={phrase(locale, "closeBook")}>
    <BookSpread left={leaf(sample.pages[0])} right={leaf(sample.pages[1])} />
    <Link className="site-button book-create" href={comicPath(locale, "cat")}>{phrase(locale, "freePreview")}</Link>
  </BookPreview>;
}
