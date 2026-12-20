"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, Download, Film as FilmIcon, ImagePlus, LockKeyhole, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { compressPhoto, photoTypes } from "@/lib/client/photos";
import { dimensions, drawFrame, formats, looks, photoLimit, scores, secondsFor, type Film } from "@/lib/client/film";
import type { EditorText } from "@/lib/marketing/video-editor";

type Result = { url: string; extension: string };
const emptyFilm: Film = { name: "", caption: "", format: "portrait", photos: [], look: "album", music: "playful" };
const samplePhotos = ["/art/milo-run.webp", "/art/real-pet.webp", "/art/milo-coast.webp"];

function Still({ film, label }: { film: Film; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let active = true;
    const draw = () => {
      if (active) drawFrame(canvas, film, film.caption.trim() ? secondsFor(film.photos.length) - 1 : .5);
    };
    draw();
    document.fonts.ready.then(draw);
    return () => { active = false; };
  }, [film]);
  return <canvas ref={ref} {...dimensions(film.format)} role="img" aria-label={label} />;
}

export function VideoMaker({ text: t, sample }: { text: EditorText; sample: ReactNode }) {
  const [film, setFilm] = useState<Film>(emptyFilm);
  const [result, setResult] = useState<Result>();
  const [notice, setNotice] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [progress, setProgress] = useState<number>();
  const [demo, setDemo] = useState(false);
  const files = useRef<HTMLInputElement>(null);
  const download = useRef<HTMLAnchorElement>(null);
  const task = useRef<AbortController | null>(null);
  const photos = film.photos;
  const busy = preparing || progress !== undefined;

  useEffect(() => () => task.current?.abort(), []);
  useEffect(() => {
    if (!result) return;
    download.current?.focus();
    return () => URL.revokeObjectURL(result.url);
  }, [result]);

  function update(changes: Partial<Film>) {
    setResult(undefined);
    setNotice("");
    setFilm((current) => ({ ...current, ...changes }));
  }

  async function addPhotos(inputs: File[] | string[]) {
    if (!inputs.length || task.current) return;
    const isDemo = typeof inputs[0] === "string";
    const existing = demo || isDemo ? [] : photos;
    if (existing.length + inputs.length > photoLimit) return setNotice(t.limit);
    const controller = new AbortController();
    task.current = controller;
    setPreparing(true);
    setNotice("");
    try {
      const added = [];
      for (const input of inputs) {
        const image = new window.Image();
        if (typeof input === "string") {
          image.src = input;
        } else {
          const compressed = await compressPhoto(input);
          image.src = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = reject;
            reader.readAsDataURL(compressed);
          });
        }
        await image.decode();
        controller.signal.throwIfAborted();
        added.push(image);
      }
      update({ photos: [...existing, ...added], ...(isDemo ? { name: "Milo" } : demo ? { name: "" } : {}) });
      setDemo(isDemo);
    } catch {
      if (!controller.signal.aborted) setNotice(t.badPhoto);
    } finally {
      task.current = null;
      if (!controller.signal.aborted) setPreparing(false);
    }
  }

  function move(index: number, offset: number) {
    const ordered = [...photos];
    const [photo] = ordered.splice(index, 1);
    ordered.splice(index + offset, 0, photo);
    update({ photos: ordered });
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (task.current || !film.name.trim() || !photos.length || result) return;
    const controller = new AbortController();
    task.current = controller;
    setNotice("");
    setProgress(0);
    try {
      const { exportFilm } = await import("@/lib/client/export-film");
      const { blob, extension } = await exportFilm(film, controller.signal, setProgress);
      if (!controller.signal.aborted) setResult({ url: URL.createObjectURL(blob), extension });
    } catch (error) {
      if (!controller.signal.aborted) setNotice(error instanceof Error && error.message === "unsupported" ? t.unsupported : t.failed);
    } finally {
      task.current = null;
      setProgress(undefined);
    }
  }

  return <form className="movie-maker" onSubmit={create}>
    <div className="movie-controls">
      <fieldset disabled={busy}>
        <legend className="sr-only">{t.create}</legend>
        <div className="movie-upload" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
          event.preventDefault();
          if (!busy) void addPhotos(Array.from(event.dataTransfer.files));
        }}>
          <input ref={files} hidden type="file" accept={photoTypes.join(",")} multiple aria-label={t.add}
            onChange={(event) => {
              const selected = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = "";
              void addPhotos(selected);
            }} />
          <button className="movie-pick" type="button" onClick={() => files.current?.click()}>
            <ImagePlus aria-hidden="true" size={24} />{preparing ? t.preparing : t.add}
            <small>{t.count} · JPG, PNG, WebP</small>
          </button>
          {!photos.length && <button type="button" className="movie-link" onClick={() => addPhotos(samplePhotos)}>{t.demo}</button>}
        </div>
        {photos.length > 0 && <ol className="movie-order">
          {photos.map((photo, i) => <li key={i}>
            <Image src={photo.src} width={88} height={64} unoptimized alt={`${t.preview} ${i + 1}`} />
            <button type="button" className="movie-delete" aria-label={`${t.remove} ${i + 1}`} onClick={() => {
              if (demo && photos.length === 1) { setDemo(false); update({ photos: [], name: "" }); }
              else update({ photos: photos.filter((_, j) => j !== i) });
            }}><X size={15} /></button>
            {photos.length > 1 && <div>
              <button type="button" disabled={!i} aria-label={`${t.back} ${i + 1}`} onClick={() => move(i, -1)}><ArrowLeft size={16} /></button>
              <button type="button" disabled={i === photos.length - 1} aria-label={`${t.next} ${i + 1}`} onClick={() => move(i, 1)}><ArrowRight size={16} /></button>
            </div>}
          </li>)}
        </ol>}
        <div className="movie-pair">
          <label>{t.name}<input type="text" maxLength={24} required placeholder="Milo" value={film.name} onChange={(e) => update({ name: e.target.value })} /></label>
          <label>{t.caption}<input type="text" maxLength={54} placeholder={t.hint} value={film.caption} onChange={(e) => update({ caption: e.target.value })} /></label>
        </div>
        <fieldset className="movie-looks">
          <legend>{t.style}</legend>
          {looks.map((look) => <label key={look}>
            <input type="radio" name="look" checked={film.look === look} onChange={() => update({ look })} />
            <span className={`swatch-${look}`} aria-hidden="true" />{t[look]}
          </label>)}
        </fieldset>
        <div className="movie-pair">
          <label>{t.music}<select value={film.music} onChange={(e) => update({ music: e.target.value as Film["music"] })}>
            {scores.map((score) => <option key={score} value={score}>{t[score]}</option>)}
          </select></label>
          <label>{t.format}<select value={film.format} onChange={(e) => update({ format: e.target.value as Film["format"] })}>
            {formats.map((format) => <option key={format} value={format}>{t[format]} · {format === "portrait" ? "9:16" : "1:1"}</option>)}
          </select></label>
        </div>
      </fieldset>
      {notice && <p role="alert" className="studio-error">{notice}</p>}
      {progress !== undefined ? <div className="movie-progress" role="status">
        <span>{t.exporting} · {progress}%</span>
        <button type="button" className="movie-link" onClick={() => task.current?.abort()}>{t.cancel}</button>
        <progress max={100} value={progress} aria-label={t.exporting} />
      </div> : !result && <button className="site-button movie-submit" type="submit" disabled={busy || !photos.length || !film.name.trim()}>
        <FilmIcon size={18} aria-hidden="true" />{t.create}{photos.length > 0 && ` · ${secondsFor(photos.length)}s`}
      </button>}
      <p className="movie-private"><LockKeyhole size={15} aria-hidden="true" />{t.privacy}</p>
    </div>
    <div className="movie-view">
      {photos.length ? <>
        <div className={`movie-screen is-${film.format}`}>
          {result ? <video src={result.url} controls playsInline aria-label={t.yourMovie} /> : <Still film={film} label={t.preview} />}
        </div>
        {result ? <div className="movie-result">
          <a className="site-button" ref={download} href={result.url} download={`PawStory-${film.name.trim().replace(/[^\p{L}\p{N} -]+/gu, "")}.${result.extension}`}>
            <Download size={18} aria-hidden="true" />{t.download} · {result.extension.toUpperCase()}
          </a>
          <button type="button" className="movie-link" onClick={() => { update(emptyFilm); setDemo(false); }}>{t.reset}</button>
        </div> : <span>{t.preview} · {secondsFor(photos.length)}s</span>}
      </> : sample}
    </div>
  </form>;
}
