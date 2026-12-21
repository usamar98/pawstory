import { createRoot } from "react-dom/client";
import { useEffect, useRef, useState } from "react";
import { BookOpen, PawPrint, X } from "lucide-react";
import { brandName } from "@/lib/brand";
import type { OfflineBook } from "@/lib/reader";
import { Hardcover } from "../book";
import { ComicReader } from "../studio/comic-reader";
import "./book.css";

function Book({ book }: { book: OfflineBook }) {
  const [open, setOpen] = useState(false);
  const cover = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const opened = useRef(false);
  const { images, story: { title, labels, pages, dedication } } = book;

  useEffect(() => {
    if (open) opened.current = true;
    if (opened.current) (open ? close : cover).current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    function navigate(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
      if (event.key === "Escape") setOpen(false);
      if (event.key === "ArrowRight") setOpen(true);
    }
    window.addEventListener("keydown", navigate);
    return () => window.removeEventListener("keydown", navigate);
  }, [open]);

  return <main className={open ? "reading" : "closed"}>
    <header>
      <span className="site-wordmark">
        <span className="site-wordmark-icon"><PawPrint size={19} aria-hidden="true" /></span>{brandName}
      </span>
      {open && <>
        <h1>{title}</h1>
        <button ref={close} type="button" className="site-button secondary" onClick={() => setOpen(false)}>
          <X size={17} aria-hidden="true"/>{labels.closeBook}
        </button>
      </>}
    </header>
    {open
      ? <ComicReader title={title} labels={labels} pages={pages} source={images} />
      : <section>
          <button ref={cover} type="button" className="book-trigger" onClick={() => setOpen(true)}>
            <Hardcover>
              {/* eslint-disable-next-line @next/next/no-img-element -- Offline image embedded in this file. */}
              <img src={images[0]} alt={title} draggable={false} />
            </Hardcover>
            <span className="book-action"><BookOpen size={18} aria-hidden="true"/>{labels.reader}</span>
          </button>
          {dedication && <p className="dedication">{dedication}</p>}
        </section>}
  </main>;
}

const data = document.getElementById("book-data")!;
const book = JSON.parse(data.textContent!) as OfflineBook;
data.remove();
document.title = book.story.title + " · " + brandName;
createRoot(document.getElementById("root")!).render(<Book book={book} />);
