"use client";

import { BookOpen, X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

type PreviewProps = {
  cover: ReactNode;
  label: string;
  closeLabel: string;
  title: string;
  children: ReactNode;
};

export function BookPreview({ cover, label, closeLabel, title, children }: PreviewProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  function showBook() {
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
    setOpen(true);
  }

  return <>
    <button type="button" className="book-trigger" aria-haspopup="dialog" aria-label={`${label} · ${title}`} onClick={showBook}>
      {cover}
      <span className="book-action"><BookOpen size={17} aria-hidden="true" />{label}</span>
    </button>
    <dialog ref={dialog} className="book-dialog" aria-label={title} onClose={() => setOpen(false)}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <button type="button" className="book-close" aria-label={closeLabel} onClick={() => dialog.current?.close()}>
        <X size={22} aria-hidden="true" />
      </button>
      {open && <div className="book-sample">{children}</div>}
    </dialog>
  </>;
}
