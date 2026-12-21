"use client";

import { ArrowLeft, ArrowRight, Download } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { BookSpread } from "@/components/book";
import { brandName } from "@/lib/brand";
import type { ComicPage, ReaderLabels } from "@/lib/reader";

const spreadQuery = "(min-width: 800px)";
function subscribeToWidth(notify: () => void) {
  const query = window.matchMedia(spreadQuery);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

type ReaderProps = { labels: ReaderLabels; title: string; pages: ComicPage[]; source: string | string[] };

export function ComicReader({ labels, title, pages, source }: ReaderProps) {
  const reader = useRef<HTMLElement>(null);
  const wide = useSyncExternalStore(subscribeToWidth, () => window.matchMedia(spreadQuery).matches, () => false);
  const [{ position, direction }, setCursor] = useState({ position: 0, direction: 0 });
  const touch = useRef<{ x: number; y: number } | null>(null);
  const step = wide ? 2 : 1;
  const start = position - position % step;
  const visible = pages.slice(start, start + step);
  const [first, second] = visible;

  function turn(delta: -1 | 1) {
    const next = start + delta * step;
    if (next >= 0 && next < pages.length) setCursor({ position: next, direction: delta });
  }

  const onArrow = useEffectEvent((event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    // An order can contain several readers. The standalone file has just one.
    if (typeof source === "string" && !reader.current?.contains(document.activeElement)) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      turn(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  useEffect(() => {
    const navigate = (event: KeyboardEvent) => onArrow(event);
    window.addEventListener("keydown", navigate);
    return () => window.removeEventListener("keydown", navigate);
  }, []);
  if (!first) return null;

  const image = (number: number, save = false) => typeof source === "string"
    ? `${source}&page=${number}${save ? "&download=1" : ""}` : source[number];
  const pageArt = (page: ComicPage) => (
    // eslint-disable-next-line @next/next/no-img-element -- Same original JPEG in the private viewer and the standalone file.
    <img src={image(page.number)} width={900} height={1200}
      alt={`${labels.page} ${page.number} · ${title}`} draggable={false} />
  );

  return <figure className="studio-reader mt-7" aria-label={labels.reader} ref={reader} tabIndex={0}>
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
      <button type="button" className="site-button secondary" aria-label={labels.prevPage} disabled={start === 0} onClick={() => turn(-1)}><ArrowLeft size={18} aria-hidden="true"/></button>
      <span role="status">{labels.page} {visible.map((page) => page.number).join("–")} / {pages.length}</span>
      <button type="button" className="site-button secondary" aria-label={labels.nextPage} disabled={start + step >= pages.length} onClick={() => turn(1)}><ArrowRight size={18} aria-hidden="true"/></button>
    </div>
    <figcaption className="studio-reader-caption">
      <details>
        <summary>{labels.pageText}</summary>
        {visible.map((page) => <p key={page.number}><strong>{page.number}.</strong> {page.text} {page.dialogue && <q>{page.dialogue}</q>}</p>)}
      </details>
      {visible.map((page) => (
        <a key={page.number} className="site-button quiet" href={image(page.number, true)}
          download={typeof source === "string" ? undefined : `${brandName}-page-${page.number}.jpg`}>
          <Download size={16} aria-hidden="true"/>{labels.downloadPage}{second && ` · ${page.number}`}
        </a>
      ))}
    </figcaption>
  </figure>;
}
