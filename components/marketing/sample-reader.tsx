"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BookSpread } from "../book";

const singlePageQuery = "(max-width: 719px)";
function subscribe(notify: () => void) {
  const media = window.matchMedia(singlePageQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

type Props = {
  pages: { src: string; alt: string }[];
  labels: { title: string; expand: string; close: string; previous: string; next: string; page: string };
};

export function SampleReader({ pages, labels }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState({ page: 0, direction: 0 });
  const narrow = useSyncExternalStore(subscribe, () => window.matchMedia(singlePageQuery).matches, () => false);

  useEffect(() => {
    // Mount the focusable close button before the browser moves focus into the dialog.
    if (open) dialog.current?.showModal();
  }, [open]);

  function reader(expanded: boolean) {
    // The small preview always shows a complete spread. Zooming on a phone
    // gives each page the full screen width without losing the reading position.
    const step = expanded && narrow ? 1 : 2;
    const start = cursor.page - cursor.page % step;
    const end = Math.min(start + step, pages.length);
    const turn = (direction: -1 | 1) => {
      const page = start + direction * step;
      if (page >= 0 && page < pages.length) setCursor({ page, direction });
    };
    // The pages already contain typeset text. Reuse the same WebP in both sizes.
    const leaf = (i: number) => <Image unoptimized src={pages[i].src} alt={pages[i].alt}
      draggable={false} width={900} height={1200} />;

    return <div className="milo-reader" role="group" aria-label={labels.title} onKeyDown={event => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        turn(event.key === "ArrowLeft" ? -1 : 1);
      }
    }} onTouchStart={({ touches }) => {
      touch.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
    }} onTouchEnd={({ changedTouches }) => {
      if (!touch.current) return;
      const dx = changedTouches[0].clientX - touch.current.x;
      const dy = changedTouches[0].clientY - touch.current.y;
      if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.6)) turn(dx < 0 ? 1 : -1);
      touch.current = null;
    }}>
      {expanded && <button type="button" className="book-close" aria-label={labels.close} onClick={() => dialog.current?.close()}>
        <X size={22} aria-hidden="true" />
      </button>}
      <div className="studio-sheets" data-turn={cursor.direction}>
        <BookSpread key={start} left={leaf(start)} right={end > start + 1 ? leaf(start + 1) : undefined} />
      </div>
      <div className="milo-controls">
        <button type="button" aria-label={labels.previous} aria-disabled={start === 0} onClick={() => turn(-1)}>
          <ChevronLeft aria-hidden="true" size={21} />
        </button>
        <span role="status" aria-atomic="true">
          <span className="ps-sr-only">{labels.page} </span>{start + 1}{step > 1 && `–${end}`} / {pages.length}
        </span>
        <button type="button" aria-label={labels.next} aria-disabled={end === pages.length} onClick={() => turn(1)}>
          <ChevronRight aria-hidden="true" size={21} />
        </button>
        {!expanded && <button type="button" className="milo-expand" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <Maximize2 aria-hidden="true" size={16} /> {labels.expand}
        </button>}
      </div>
    </div>;
  }

  return <>
    {reader(false)}
    <dialog className="book-dialog milo-dialog" ref={dialog} aria-label={labels.title}
      onClose={() => setOpen(false)} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      {open && reader(true)}
    </dialog>
  </>;
}
