"use client";

import { brandName } from "@/lib/brand";
import Image from "next/image";
import { Check, Dog, Download, EyeClosed, Film, ImagePlus, LoaderCircle, LockKeyhole, Music2, Pause, PawPrint, Play, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { compressPhoto, photoTypes } from "@/lib/client/photos";
import { VideoError, type VideoProblem } from "@/lib/client/pet-video";
import { runMovie, type MovieStage } from "@/lib/client/run-movie";
import type { VideoDraft } from "@/lib/client/video-draft";
import type { EditorText } from "@/lib/marketing/video-editor";
import {
  sceneCount, sceneSeconds, videoDurations, videoMotions, videoMusic, videoRatios,
  type VideoDuration, type VideoMotion, type VideoMusic, type VideoRatio,
} from "@/lib/video";

const icons = { tilt: Dog, run: PawPrint, relax: EyeClosed };
type Photo = { file: File; url: string };

function Soundtrack({ music, t }: { music: VideoMusic; t: EditorText }) {
  const player = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  if (music === "silent") return null;
  return <>
    <audio ref={player} src={"/music/" + music + "-short.m4a"} preload="none"
      onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
    <button className="movie-listen" type="button" aria-label={playing ? t.stop : t.listen}
      onClick={() => {
        const audio = player.current;
        if (!audio) return;
        if (playing) audio.pause();
        else void audio.play().catch(() => setPlaying(false));
      }}>
      {playing ? <Pause size={16} /> : <Play size={16} />}{playing ? t.stop : t.listen}
    </button>
  </>;
}

export function VideoMaker({ text: t, sample }: { text: EditorText; sample: ReactNode }) {
  const [photo, setPhoto] = useState<Photo>();
  const [motion, setMotion] = useState<VideoMotion>("tilt");
  const [ratio, setRatio] = useState<VideoRatio>("auto");
  const [duration, setDuration] = useState<VideoDuration>("30");
  const [music, setMusic] = useState<VideoMusic>("playful");
  const [permission, setPermission] = useState(false);
  const [stage, setStage] = useState<MovieStage>();
  const [draft, setDraft] = useState<VideoDraft>();
  const [problem, setProblem] = useState<VideoProblem>();
  const [result, setResult] = useState<string>();
  const [pausing, setPausing] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const download = useRef<HTMLAnchorElement>(null);
  const task = useRef<AbortController | null>(null);
  const pause = useRef(false);
  const locked = !!stage || !!result || !!draft || problem === "busy";
  const done = draft?.plan.index ?? 0;
  const total = sceneCount(draft?.plan.duration ?? duration);
  const partial = done < total;

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);
  useEffect(() => {
    if (!result) return;
    download.current?.focus();
    return () => URL.revokeObjectURL(result);
  }, [result]);

  async function run(action: Parameters<typeof runMovie>[0]) {
    if (task.current) return;
    const controller = new AbortController();
    task.current = controller;
    const { signal } = controller;
    setProblem(undefined);
    setResult(undefined);
    setPausing(false);
    pause.current = false;
    if (action.kind === "new") setStage("submitting");
    try {
      const movie = await runMovie(action, {
        signal, paused: () => pause.current, progress: setStage,
        update: (value) => { if (!signal.aborted) setDraft(value); },
      });
      if (signal.aborted) return;
      if (movie) setResult(URL.createObjectURL(movie));
      if (action.kind === "discard") {
        setPhoto(undefined);
        setPermission(false);
      }
    } catch (error) {
      if (!signal.aborted) setProblem(error instanceof VideoError ? error.reason : "unconfirmed");
    } finally {
      if (!signal.aborted) {
        task.current = null;
        setStage(undefined);
      }
    }
  }

  useEffect(() => {
    let mounted = true;
    queueMicrotask(() => { if (mounted) void run({ kind: "restore" }); });
    return () => {
      mounted = false;
      task.current?.abort();
      task.current = null;
    };
  }, []);

  function clearPhoto() {
    setPhoto(undefined);
    setPermission(false);
    setProblem(undefined);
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

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (task.current || !permission || !photo || locked) return;
    const plan = { id: crypto.randomUUID(), duration, motion, ratio, index: 0 };
    void run({ kind: "new", photo: photo.file, plan, music });
  }

  const reset = draft && <button type="button" className="movie-link"
    onClick={() => void run({ kind: "discard", id: draft.plan.id })}>{t.reset}</button>;
  const resume = draft && <button type="button" className="site-button movie-submit"
    onClick={() => void run({ kind: "resume", id: draft.plan.id })}>
    {draft.ticket ? t.resume : partial ? t.continue : t.retryExport}
  </button>;
  const generating = stage === "preparing" ? undefined : stage;
  return <form className="movie-maker" onSubmit={create}>
    <div className="movie-controls">
      {result ? <div className="movie-result">
        <Check size={32} aria-hidden="true" />
        <h2 className="ps-display">{partial ? t.partial : t.ready}</h2>
        <p>{t.save}</p>
        <a className="site-button" ref={download} href={result} download={`${brandName}.mp4`}>
          <Download size={18} aria-hidden="true" />{t.download} · {done * sceneSeconds} s · MP4
        </a>
        {partial && resume}
        {reset}
      </div> : <>
        {!generating && !draft && <fieldset disabled={locked}>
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
          <div className="movie-options">
            <label className="movie-format">{t.format}
              <select value={ratio} onChange={(event) => setRatio(event.target.value as VideoRatio)}>
                {videoRatios.map((format) => <option key={format} value={format}>{t[format]}{format !== "auto" && " · " + format}</option>)}
              </select>
            </label>
            <label className="movie-format">{t.duration}
              <select value={duration} onChange={(event) => setDuration(event.target.value as VideoDuration)}>
                {videoDurations.map((length) => <option key={length} value={length}>{t[length]}</option>)}
              </select>
            </label>
          </div>
          <div className="movie-music">
            <label className="movie-format"><Music2 aria-hidden="true" size={16} />{t.music}
              <select value={music} onChange={(event) => setMusic(event.target.value as VideoMusic)}>
                {videoMusic.map((style) => <option key={style} value={style}>{t[style]}</option>)}
              </select>
            </label>
            <Soundtrack music={music} key={music} t={t} />
          </div>
          {total > 1 && <p className="movie-hint">{total} {t.scenes} · {t.notice}</p>}
          <label className="movie-permission">
            <input type="checkbox" checked={permission} required onChange={(event) => setPermission(event.target.checked)} />
            {t.permission}
          </label>
        </fieldset>}
        {problem && <p role="alert" className="studio-error">{t[problem]}</p>}
        {generating || draft ? <div className="movie-progress">
          <div role="status">
            {generating && <LoaderCircle size={30} aria-hidden="true" />}
            <strong>{generating ? t[generating] : partial ? t.paused : t.ready}</strong>
            <progress value={done} max={total} aria-label={t.scenes} />
            <span>{done} / {total} {t.scenes} · {t[draft?.plan.duration ?? duration]}</span>
            <p>{generating ? t.wait : t.saved}</p>
          </div>
          {generating ? total > 1 && done + 1 < total && <button className="movie-link" type="button" disabled={pausing}
            onClick={() => { pause.current = true; setPausing(true); }}>{pausing ? t.pausing : t.pause}</button> : <>
            {resume}
            {draft && partial && done > 0 && <button className="movie-link" type="button"
              onClick={() => void run({ kind: "partial", id: draft.plan.id })}>{t.partial} · {done * sceneSeconds} s</button>}
            {reset}
          </>}
        </div> : <button className="site-button movie-submit" type="submit" disabled={locked || !photo || !permission}>
          <Film size={18} aria-hidden="true" />{t.create} · 720p
        </button>}
        <p className="movie-private"><LockKeyhole size={15} aria-hidden="true" />{t.privacy}</p>
      </>}
    </div>
    <div className="movie-view">
      {result ? <video className="movie-screen" src={result} controls playsInline aria-label={t.yourMovie} />
        : photo ? <>
          <div className="movie-screen movie-frame" data-ratio={ratio}>
            <Image src={photo.url} width={720} height={900} alt={t.preview} unoptimized />
          </div>
          <span>{t.preview}</span>
        </> : generating || draft ? <Film size={50} aria-hidden="true" /> : sample}
    </div>
  </form>;
}
