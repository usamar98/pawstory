"use client";

import Image from "next/image";
import { Check, Dog, Download, EyeClosed, Film, ImagePlus, LoaderCircle, LockKeyhole, PawPrint, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { compressPhoto, photoTypes } from "@/lib/client/photos";
import {
  pendingVideo, receiveVideo, rememberVideo, startVideo, VideoError, type VideoProblem, type VideoProgress,
} from "@/lib/client/pet-video";
import type { EditorText } from "@/lib/marketing/video-editor";
import { videoMotions, videoRatios, type VideoMotion, type VideoRatio } from "@/lib/video";

const icons = { tilt: Dog, run: PawPrint, relax: EyeClosed };
type Stage = "preparing" | "submitting" | VideoProgress;
type Photo = { file: File; url: string };

export function VideoMaker({ text: t, sample }: { text: EditorText; sample: ReactNode }) {
  const [photo, setPhoto] = useState<Photo>();
  const [motion, setMotion] = useState<VideoMotion>("tilt");
  const [ratio, setRatio] = useState<VideoRatio>("auto");
  const [permission, setPermission] = useState(false);
  const [stage, setStage] = useState<Stage>();
  const [problem, setProblem] = useState<VideoProblem>();
  const [result, setResult] = useState<string>();
  const picker = useRef<HTMLInputElement>(null);
  const download = useRef<HTMLAnchorElement>(null);
  const task = useRef<AbortController | null>(null);
  const activeTicket = useRef<string | null>(null);
  const locked = !!stage || !!result || problem === "interrupted";

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);
  useEffect(() => {
    if (!result) return;
    download.current?.focus();
    return () => URL.revokeObjectURL(result);
  }, [result]);

  async function follow(ticket: string, signal: AbortSignal) {
    activeTicket.current = ticket;
    setProblem(undefined);
    setStage("queued");
    try {
      const clip = await receiveVideo(ticket, signal, setStage);
      signal.throwIfAborted();
      setResult(URL.createObjectURL(clip));
    } catch (error) {
      if (signal.aborted) return;
      const reason = error instanceof VideoError ? error.reason : "interrupted";
      if (reason !== "interrupted") {
        rememberVideo();
        activeTicket.current = null;
      }
      setProblem(reason);
    } finally {
      if (!signal.aborted) {
        task.current = null;
        setStage(undefined);
      }
    }
  }

  useEffect(() => {
    // Restore a pending or recently finished job on refresh, without sending another photo.
    const ticket = pendingVideo();
    if (ticket) {
      const controller = new AbortController();
      task.current = controller;
      queueMicrotask(() => {
        if (!controller.signal.aborted) void follow(ticket, controller.signal);
      });
    }
    return () => {
      task.current?.abort();
      task.current = null;
    };
  }, []);

  function clearPhoto() {
    setPhoto(undefined);
    setPermission(false);
    setProblem(undefined);
  }

  function reset() {
    rememberVideo();
    activeTicket.current = null;
    setResult(undefined);
    clearPhoto();
    setMotion("tilt");
    setRatio("auto");
  }

  async function choose(inputs: File[]) {
    if (!inputs.length || task.current || locked) return;
    clearPhoto();
    if (inputs.length !== 1) return setProblem("badPhoto");
    const controller = new AbortController();
    task.current = controller;
    setStage("preparing");
    try {
      const file = await compressPhoto(inputs[0]);
      if (!controller.signal.aborted) setPhoto({ file, url: URL.createObjectURL(file) });
    } catch {
      if (!controller.signal.aborted) setProblem("badPhoto");
    } finally {
      task.current = null;
      if (!controller.signal.aborted) setStage(undefined);
    }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (task.current || !permission || !photo || locked) return;
    setProblem(undefined);
    setStage("submitting");
    const controller = new AbortController();
    task.current = controller;
    try {
      const ticket = await startVideo(photo.file, motion, ratio, controller.signal);
      controller.signal.throwIfAborted();
      rememberVideo(ticket);
      await follow(ticket, controller.signal);
    } catch (error) {
      if (controller.signal.aborted) return;
      task.current = null;
      setStage(undefined);
      setProblem(error instanceof VideoError ? error.reason : "unconfirmed");
    }
  }

  function reconnect() {
    if (task.current || !activeTicket.current) return;
    const controller = new AbortController();
    task.current = controller;
    void follow(activeTicket.current, controller.signal);
  }

  const generating = stage === "preparing" ? undefined : stage;
  return <form className="movie-maker" onSubmit={create}>
    <div className="movie-controls">
      {result ? <div className="movie-result">
        <Check size={32} aria-hidden="true" />
        <h2 className="ps-display">{t.ready}</h2>
        <p>{t.save}</p>
        <a className="site-button" ref={download} href={result} download="PawStory.mp4">
          <Download size={18} aria-hidden="true" />{t.download} · MP4
        </a>
        <button type="button" className="movie-link" onClick={reset}>{t.reset}</button>
      </div> : <>
        {!generating && problem !== "interrupted" && <fieldset disabled={locked}>
          <legend className="sr-only">{t.create}</legend>
          <div className="movie-upload" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
            event.preventDefault();
            void choose(Array.from(event.dataTransfer.files));
          }}>
            <input ref={picker} hidden type="file" accept={photoTypes.join(",")} aria-label={t.add}
              onChange={(event) => {
                const files = Array.from(event.currentTarget.files ?? []);
                event.currentTarget.value = "";
                void choose(files);
              }} />
            <button className="movie-pick" type="button" onClick={() => picker.current?.click()}>
              {photo ? <Image src={photo.url} width={48} height={48} unoptimized alt="" /> : <ImagePlus aria-hidden="true" size={26} />}
              {stage === "preparing" ? t.preparing : photo ? t.replace : t.add}
              <small>JPG, PNG, WebP · 25 MB</small>
            </button>
            {photo && <button type="button" className="movie-delete" aria-label={t.remove} onClick={clearPhoto}><X size={18} /></button>}
          </div>
          <fieldset className="movie-looks">
            <legend>{t.motion}</legend>
            {videoMotions.map((action) => {
              const Icon = icons[action];
              return <label key={action}>
                <input type="radio" name="motion" value={action} checked={motion === action} onChange={() => setMotion(action)} />
                <Icon size={22} aria-hidden="true" />{t[action]}
              </label>;
            })}
          </fieldset>
          <label className="movie-format">{t.format}
            <select value={ratio} onChange={(event) => setRatio(event.target.value as VideoRatio)}>
              {videoRatios.map((format) => <option key={format} value={format}>{t[format]}{format !== "auto" && " · " + format}</option>)}
            </select>
          </label>
          <label className="movie-permission">
            <input type="checkbox" checked={permission} required onChange={(event) => setPermission(event.target.checked)} />
            {t.permission}
          </label>
        </fieldset>}
        {problem && <p role="alert" className="studio-error">{t[problem]}</p>}
        {generating ? <div className="movie-progress" role="status">
          <LoaderCircle size={30} aria-hidden="true" /><strong>{t[generating]}</strong>
          <p>{t.wait}</p>
        </div> : problem === "interrupted" ? <button type="button" className="site-button movie-submit" onClick={reconnect}>
          {t.resume}
        </button> : <button className="site-button movie-submit" type="submit" disabled={locked || !photo || !permission}>
          <Film size={18} aria-hidden="true" />{t.create} · 720p
        </button>}
        <p className="movie-private"><LockKeyhole size={15} aria-hidden="true" />{t.privacy}</p>
      </>}
    </div>
    <div className="movie-view">
      {result ? <video className="movie-screen" src={result} controls autoPlay muted loop playsInline aria-label={t.yourMovie} />
        : photo ? <>
          <div className="movie-screen movie-frame" data-ratio={ratio}>
            <Image src={photo.url} width={720} height={900} alt={t.preview} unoptimized />
          </div>
          <span>{t.preview}</span>
        </> : generating || problem === "interrupted" ? <Film size={50} aria-hidden="true" /> : sample}
    </div>
  </form>;
}
