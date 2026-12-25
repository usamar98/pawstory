"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, Download } from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";
import { BookSpread } from "@/components/book";
import type { Locale } from "@/lib/core";
import { phrase, type PhraseKey } from "@/lib/messages";

export type ComicPage = { number: number; text: string; dialogue: string };
const spreadQuery = "(min-width: 800px)";
function subscribeToWidth(notify: () => void) {
  const query = window.matchMedia(spreadQuery);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

type ReaderProps = { locale: Locale; title: string; pages: ComicPage[] } &
  ({ source: string; illustration?: never } | { source?: never; illustration: (page: number, alt: string) => React.ReactNode });

export function ComicReader({ locale, title, pages, source, illustration }: ReaderProps) {
  const t = (key: PhraseKey) => phrase(locale, key);
  const wide = useSyncExternalStore(subscribeToWidth, () => window.matchMedia(spreadQuery).matches, () => false);
  const [{ position, direction }, setCursor] = useState({ position: 0, direction: 0 });
  const touch = useRef<{ x: number; y: number } | null>(null);
  const step = wide ? 2 : 1;
  const start = position - position % step;
  const visible = pages.slice(start, start + step);
  const [first, second] = visible;
  if (!first) return null;

  function turn(delta: -1 | 1) {
    const next = start + delta * step;
    if (next >= 0 && next < pages.length) setCursor({ position: next, direction: delta });
  }

  const pageArt = (page: ComicPage) => illustration ? illustration(page.number, `${t("page")} ${page.number} · ${title}`) : (
    <Image unoptimized src={`${source}&page=${page.number}`} width={900} height={1200}
      alt={`${t("page")} ${page.number} · ${title}`} draggable={false} />
  );

  return <figure className="studio-reader mt-7" aria-label={t("reader")} tabIndex={0}
    onKeyDown={(event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft") turn(-1);
      if (event.key === "ArrowRight") turn(1);
    }}>
    <div className="studio-sheets" data-turn={direction} onTouchStart={({ touches }) => {
      touch.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
    }} onTouchEnd={({ changedTouches }) => {
      if (!touch.current) return;
      const dx = changedTouches[0].clientX - touch.current.x;
      const dy = changedTouches[0].clientY - touch.current.y;
      if (Math.abs(dx) > Math.max(55, Math.abs(dy) * 1.6)) turn(dx < 0 ? 1 : -1);
      touch.current = null;
    }}>
      <BookSpread key={start} left={pageArt(first)} right={second && pageArt(second)} />
    </div>
    <div className="studio-reader-controls">
      <button type="button" className="site-button secondary" aria-label={t("prevPage")} disabled={start === 0} onClick={() => turn(-1)}><ArrowLeft size={18} aria-hidden="true"/></button>
      <span role="status">{t("page")} {visible.map((page) => page.number).join("–")} / {pages.length}</span>
      <button type="button" className="site-button secondary" aria-label={t("nextPage")} disabled={start + step >= pages.length} onClick={() => turn(1)}><ArrowRight size={18} aria-hidden="true"/></button>
    </div>
    <figcaption className="studio-reader-caption">
      <details>
        <summary>{t("pageText")}</summary>
        {visible.map((page) => <p key={page.number}><strong>{page.number}.</strong> {page.text} {page.dialogue && <q>{page.dialogue}</q>}</p>)}
      </details>
      {source && visible.map((page) => (
        <a key={page.number} className="site-button quiet" href={`${source}&page=${page.number}&download=1`}>
          <Download size={16} aria-hidden="true"/>{t("downloadPage")}{second && ` · ${page.number}`}
        </a>
      ))}
    </figcaption>
  </figure>;
}
