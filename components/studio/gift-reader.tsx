"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Download, Film, Gift } from "lucide-react";
import type { Locale } from "@/lib/core";
import type { GiftContents, GiftFilm } from "@/lib/gift";
import { guide } from "@/lib/guide-copy";
import { phrase } from "@/lib/messages";
import { filmSpec, videoScores } from "@/lib/video";
import { movieWord } from "@/lib/movie-copy";
import { editorText } from "@/lib/marketing/video-editor";
import { ComicReader } from "./comic-reader";
import { giftDate } from "./send-gift";

async function resource(token: string, kind: "open" | "page" | "pdf" | "scene" | "voice", signal: AbortSignal, index = 0, page?: number) {
  const response = await fetch("/api/gift", { method: "POST", cache: "no-store", referrerPolicy: "no-referrer", signal,
    headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, kind, index, page }) });
  if (!response.ok) throw Error("gift");
  return response;
}

async function movie(token: string, film: GiftFilm, signal: AbortSignal, progress: (percent: number) => void) {
  const { count, seconds } = filmSpec(film.duration, !!film.screenplay);
  let music: Blob | null = null;
  if (videoScores.some(name => name === film.music)) {
    const score = await fetch("/music/" + film.music + ".m4a", { signal });
    if (!score.ok) throw Error("music");
    music = await score.blob();
  }
  let last: { index: number; data: Blob } | undefined;
  const read = async (index: number) => {
    if (last?.index === index) return last.data;
    const data = await (await resource(token, "scene", signal, index)).blob();
    last = { index, data };
    progress(Math.round(index / count * 100));
    return data;
  };
  if (film.screenplay) {
    const { assembleStory } = await import("@/lib/client/assemble-story");
    return assembleStory(film.screenplay, count, read, async i => (await resource(token, "voice", signal, i)).blob(), music, signal);
  }
  const { assembleVideo } = await import("@/lib/client/assemble-video");
  return assembleVideo(count, read, music, signal, seconds);
}

function Leaf({ token, index, page, alt, locale }: { token: string; index: number; page: number; alt: string; locale: Locale }) {
  const [src, setSrc] = useState("");
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let url = "";
    resource(token, "page", controller.signal, index, page).then(res => res.blob()).then(photo => {
      if (!controller.signal.aborted) { url = URL.createObjectURL(photo); setSrc(url); }
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [token, index, page]);
  return src ? <Image unoptimized src={src} width={900} height={1200} alt={alt} draggable={false}/> :
    <span role="status">{error ? guide(locale, "revoked") : phrase(locale, "busy")}</span>;
}

function GiftDownload({ locale, token, film, index }: { locale: Locale; token: string; film?: GiftFilm; index?: number }) {
  const [file, setFile] = useState("");
  const [progress, setProgress] = useState<number>();
  const [error, setError] = useState(false);
  const task = useRef<AbortController | null>(null);
  useEffect(() => () => { task.current?.abort(); if (file) URL.revokeObjectURL(file); }, [file]);
  const download = film ? editorText(locale).download : phrase(locale, "downloadBookPdf");

  async function prepare() {
    if (task.current) return;
    setError(false);
    setProgress(0);
    const controller = task.current = new AbortController();
    try {
      let blob: Blob;
      if (film) blob = await movie(token, film, controller.signal, setProgress);
      else {
        const response = await resource(token, "pdf", controller.signal, index);
        blob = await response.blob();
        if (blob.size !== Number(response.headers.get("X-Book-Bytes"))) throw Error("pdf");
      }
      if (!controller.signal.aborted) setFile(URL.createObjectURL(blob));
    } catch { if (!controller.signal.aborted) setError(true); }
    finally {
      task.current = null;
      if (!controller.signal.aborted) setProgress(undefined);
    }
  }
  return <div className="story-download">
    {film && <>
      <p>{guide(locale, "expires").replace("{date}", giftDate(locale, film.expires))}</p>
      {!file && <p>{movieWord(locale, "browser")}</p>}
      {file && <video controls playsInline src={file}/>}
    </>}
    {file ? <a className="site-button" href={file} download={film ? "MyPawStory.mp4" : "MyPawStory.pdf"}><Download size={16}/>{download}</a> :
      <button type="button" className="site-button" onClick={() => void prepare()} disabled={progress !== undefined}>
        {film ? <Film size={16}/> : <Download size={16}/>}
        {progress !== undefined ? phrase(locale, "busy") + (progress ? " " + progress + "%" : "") : film ? guide(locale, "build") : download}
      </button>}
    {error && <p role="alert" className="studio-error">{film ? editorText(locale).exportFailed : phrase(locale, "bookError")}</p>}
  </div>;
}

export function GiftReader({ locale }: { locale: Locale }) {
  const [opened, setOpened] = useState<{ token: string; content: GiftContents }>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const task = useRef<AbortController | null>(null);
  useEffect(() => {
    const reset = () => {
      task.current?.abort();
      task.current = null;
      setOpened(undefined); setBusy(false); setFailed(false);
    };
    window.addEventListener("hashchange", reset);
    return () => { task.current?.abort(); window.removeEventListener("hashchange", reset); };
  }, []);

  async function unwrap() {
    if (task.current) return;
    const controller = task.current = new AbortController();
    setBusy(true);
    setFailed(false);
    try {
      const token = location.hash.slice(1);
      if (!/^[\w-]{43}$/.test(token)) throw Error("gift");
      const response = await resource(token, "open", controller.signal);
      const content = await response.json() as GiftContents;
      if (!controller.signal.aborted) setOpened({ token, content });
    } catch { if (!controller.signal.aborted) setFailed(true); }
    finally { if (!controller.signal.aborted) { task.current = null; setBusy(false); } }
  }
  return <main className="studio-page"><div className="studio-shell">
    <section className="gift-letter">
      <Gift size={36}/>
      <h1>{guide(locale, "wrapped")}</h1>
      {opened ? opened.content.message && <blockquote>{opened.content.message}</blockquote> :
        <button className="site-button" type="button" disabled={busy} onClick={() => void unwrap()}>
          {busy ? phrase(locale, "busy") : guide(locale, "open")}
        </button>}
      {failed && <p role="alert">{guide(locale, "revoked")}</p>}
    </section>
    {opened && <div lang={opened.content.locale} aria-live="polite">
      {opened.content.film && <section className="studio-card">
        <h2>{opened.content.film.screenplay?.title ?? phrase(locale, "video")}</h2>
        <GiftDownload token={opened.token} locale={locale} film={opened.content.film}/>
      </section>}
      {opened.content.books.map((book, i) => <article key={i} className="studio-card">
        <h2>{book.title}</h2>
        <ComicReader locale={locale} title={book.title} pages={book.pages} illustration={(page, alt) =>
          <Leaf key={page} token={opened.token} locale={locale} index={i} page={page} alt={alt}/>}/>
        <GiftDownload locale={locale} token={opened.token} index={i}/>
      </article>)}
    </div>}
  </div></main>;
}
