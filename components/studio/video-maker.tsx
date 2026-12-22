"use client";

import { brandName } from "@/lib/brand";
import type { Locale, Tier } from "@/lib/core";
import { useVideoCapacity } from "./video-capacity";
import Image from "next/image";
import { ArrowUpFromLine, Check, Dog, Download, EyeClosed, Film, Hand, Heart, ImagePlus, LoaderCircle, LockKeyhole, Music2, Music4, PawPrint, PencilLine, RotateCw, Sunrise, Waves, X, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { MusicPicker, musicReady, type Soundtrack } from "./music-picker";
import { compressPhoto, photoTypes } from "@/lib/client/photos";
import { VideoError, type VideoProblem } from "@/lib/client/pet-video";
import { runMovie, type MovieStage } from "@/lib/client/run-movie";
import type { VideoDraft } from "@/lib/client/video-draft";
import type { EditorText } from "@/lib/marketing/video-editor";
import {
  availableRatios, filmSpec, includedDurations, motionLimit, motionText, sceneCount, videoMotions,
  type MovieSource, type VideoDuration, type VideoMotion, type VideoRatio,
} from "@/lib/video";

const icons = {
  tilt: Dog, dance: Music4, wave: Hand, run: PawPrint, spin: RotateCw, jump: ArrowUpFromLine,
  boop: Heart, wag: Waves, relax: EyeClosed, stretch: Sunrise, zoomies: Zap, custom: PencilLine,
};
const tips = {
  tilt: "portraitHint", dance: "bodyHint", wave: "pawHint", run: "bodyHint", spin: "bodyHint", jump: "bodyHint",
  boop: "portraitHint", wag: "tailHint", relax: "portraitHint", stretch: "bodyHint", zoomies: "bodyHint",
} as const;
type Photo = { file: File; url: string };

export function VideoMaker({ locale, text: t, sample, orderId, adminTest, tier, started }: {
  locale: Locale; text: EditorText; sample: ReactNode; tier: Tier; started: boolean;
} & MovieSource) {
  const [restoring, setRestoring] = useState(true);
  const [used, setUsed] = useState(started);
  const [deleted, setDeleted] = useState(false);
  const [photo, setPhoto] = useState<Photo>();
  const [motion, setMotion] = useState<VideoMotion>("tilt");
  const [ratio, setRatio] = useState<VideoRatio>("auto");
  const [duration, setDuration] = useState<VideoDuration>(includedDurations(tier)[0]);
  const [customMotion, setCustomMotion] = useState("");
  const [sound, setSound] = useState<Soundtrack>({ music: "playful" });
  const [editing, setEditing] = useState(false);
  const custom = motion === "custom" ? motionText(customMotion) : undefined;
  const ready = (motion !== "custom" || !!custom) && musicReady(sound);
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
  const locked = restoring || used || !!stage || !!result || !!draft || problem === "busy";
  const done = draft?.plan.index ?? 0;
  const spec = draft && !draft.batch ? { count: sceneCount(draft.plan.duration), seconds: 5, resolution: "720p" }
    : filmSpec(draft?.plan.duration ?? duration);
  const total = spec.count;
  const displayDuration = draft?.plan.duration ?? duration;
  const lengthLabel = displayDuration === "30" || displayDuration === "60" || displayDuration === "120"
    ? t[displayDuration] : displayDuration + " s";
  const rendered = Math.max(done, draft?.rendered ?? 0);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!stage || !draft?.startedAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [stage, draft?.startedAt]);
  const elapsed = draft?.startedAt && now > draft.startedAt ? (now - draft.startedAt) / 1000 : 0;
  const estimate = rendered && rendered < total && elapsed ? Math.ceil(elapsed / rendered * (total - rendered)) : 0;
  const partial = done < total;
  const generating = stage === "preparing" ? undefined : stage;
  const { blocked, panel } = useVideoCapacity({
    locale, text: t, ...(adminTest === undefined ? { orderId } : { adminTest }),
    active: !generating && !restoring && !editing && partial && !draft?.batch && !draft?.ticket && (!used || !!draft),
    draft: draft?.plan.id, needed: total - done,
  });

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);
  useEffect(() => {
    if (!result) return;
    download.current?.focus();
    return () => URL.revokeObjectURL(result);
  }, [result]);

  const run = useCallback(async (action: Parameters<typeof runMovie>[0]) => {
    if (task.current) return;
    const controller = new AbortController();
    task.current = controller;
    const { signal } = controller;
    setProblem(undefined);
    if (action.kind !== "remix") setResult(undefined);
    setPausing(false);
    pause.current = false;
    if (action.kind === "new") setStage("submitting");
    if (action.kind === "remix") setStage("assembling");
    try {
      const movie = await runMovie(action, {
        source: adminTest === undefined ? { orderId } : { adminTest },
        signal, paused: () => pause.current, progress: setStage,
        update: (value) => {
          if (signal.aborted) return;
          setDraft(value);
          setUsed(Boolean(value) || (action.kind === "discard" && !adminTest));
        },
      });
      if (signal.aborted) return;
      if (movie) {
        setEditing(false);
        setResult(URL.createObjectURL(movie));
      }
      if (action.kind === "discard") {
        setDeleted(true);
        setEditing(false);
        setCustomMotion("");
        setMotion("tilt");
        setSound({ music: "playful" });
        setPhoto(undefined);
        setPermission(false);
      }
    } catch (error) {
      if (!signal.aborted) setProblem(error instanceof VideoError ? error.reason : "unconfirmed");
    } finally {
      if (!signal.aborted) {
        task.current = null;
        setRestoring(false);
        setStage(undefined);
      }
    }
  }, [orderId, adminTest]);

  useEffect(() => {
    let mounted = true;
    queueMicrotask(() => { if (mounted) void run({ kind: "restore", started }); });
    return () => {
      mounted = false;
      task.current?.abort();
      task.current = null;
    };
  }, [run, started]);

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
      const file = await compressPhoto(inputs[0], tier !== "basic");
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
    if (task.current || !permission || !photo || locked || !ready || blocked) return;
    const plan = { id: crypto.randomUUID(), duration, motion, ratio, index: 0, customMotion: custom };
    void run({ kind: "new", photo: photo.file, plan, ...sound });
  }

  const reset = draft && <button type="button" className="movie-link"
    onClick={() => {
      if (window.confirm(adminTest ? t.adminConfirmDelete : t.confirmDelete)) void run({ kind: "discard", id: draft.plan.id });
    }}>{t.reset}</button>;
  const resume = draft && <>{panel}<button type="button" className="site-button movie-submit" disabled={!!blocked}
    onClick={() => void run({ kind: "resume", id: draft.plan.id })}>
    {draft.ticket ? t.resume : partial ? t.continue : t.retryExport}
  </button></>;
  if (!draft && (used || restoring)) return <div className="movie-maker">
    <div className="movie-controls" role="status">
      {problem ? t[problem] : restoring ? t.receiving : deleted ? t.deleted : t.videoUsed}
    </div>
    <div className="movie-view">{sample}</div>
  </div>;
  return <form className="movie-maker" onSubmit={create}>
    <div className="movie-controls">
      {result ? <div className="movie-result">
        <Check size={32} aria-hidden="true" />
        <h2 className="ps-display">{partial ? t.partial : t.ready}</h2>
        <p>{t.save}</p>
        <a className="site-button" ref={download} href={result} download={`${brandName}.mp4`}>
          <Download size={18} aria-hidden="true" />{t.download} · {done * spec.seconds} s · MP4
        </a>
        {draft && (editing ? <fieldset className="movie-remix" disabled={!!stage}>
          <legend>{t.changeMusic}</legend>
          <p>{t.remixHelp}</p>
          <MusicPicker t={t} value={sound} change={setSound} duration={Number(draft.plan.duration)} />
          {problem && <p role="alert" className="studio-error">{t[problem]}</p>}
          <button className="site-button movie-submit" type="button" disabled={!musicReady(sound)}
            onClick={() => void run({ kind: "remix", id: draft.plan.id, ...sound })}>
            {stage ? t[stage] : t.applyMusic}
          </button>
          <button type="button" className="movie-link" onClick={() => { setEditing(false); setProblem(undefined); }}>{t.cancelMusic}</button>
        </fieldset> : <button type="button" className="movie-link" onClick={() => {
          setSound(current => current.music === draft.music ? current : { music: draft.music });
          setEditing(true);
        }}><Music2 size={16} aria-hidden="true" />{t.changeMusic}</button>)}
        {!editing && partial && resume}
        {!editing && reset}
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
          <div className="movie-actions">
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
            {motion === "custom" ? <div className="movie-custom">
              <label htmlFor="pet-movement">{t.motionLabel}</label>
              <textarea id="pet-movement" required rows={3} value={customMotion} maxLength={motionLimit}
                aria-invalid={!!customMotion && !custom} aria-describedby="motion-help"
                placeholder={t.motionExample} onChange={event => setCustomMotion(event.target.value)} />
              <div>
                {!customMotion && <button type="button" className="movie-link" onClick={() => setCustomMotion(t.motionExample)}>{t.useExample}</button>}
                <span>{customMotion.length} / {motionLimit}</span>
              </div>
              <p id="motion-help">{customMotion && !custom ? t.badMotion : t.motionTip}</p>
            </div> : <p className="movie-tip" aria-live="polite">{t[tips[motion]]}</p>}
          </div>
          <div className="movie-options">
            <label className="movie-format">{t.format}
              <select value={ratio} onChange={(event) => setRatio(event.target.value as VideoRatio)}>
                {availableRatios(tier).map((format) => <option key={format} value={format}>{t[format]}{format !== "auto" && " · " + format}</option>)}
              </select>
            </label>
            <label className="movie-format">{t.duration}
              <select disabled={tier === "basic"} value={duration} onChange={(event) => setDuration(event.target.value as VideoDuration)}>
                {includedDurations(tier).map((length) => <option key={length} value={length}>{t[length]} · {spec.resolution}</option>)}
              </select>
            </label>
          </div>
          {panel}
          <MusicPicker t={t} value={sound} change={setSound} duration={Number(duration)} />
          {(adminTest || total > 1) && <p className="movie-hint">{adminTest ? t.adminHold : total + " " + t.scenes + " · " + t.notice}</p>}
          <label className="movie-permission">
            <input type="checkbox" checked={permission} required onChange={(event) => setPermission(event.target.checked)} />
            {t.permission}
          </label>
        </fieldset>}
        {problem && problem !== blocked && <p role="alert" className="studio-error">{t[problem]}</p>}
        {generating || draft ? <div className="movie-progress">
          <div role="status">
            {generating && <LoaderCircle size={30} aria-hidden="true" />}
            <strong>{generating ? t[generating] : partial ? t.paused : t.ready}</strong>
            <progress value={rendered} max={total} aria-label={t.scenes} />
            <span>{rendered} / {total} {t.scenes} · {lengthLabel} · {spec.resolution}</span>
            {!!estimate && generating && <small>{t.eta} ≈ {Math.floor(estimate / 60)}:{String(estimate % 60).padStart(2, "0")}</small>}
            <p>{generating ? t.wait : t.saved}</p>
          </div>
          {generating ? stage !== "mixing" && !!draft && total > 1 && done + 1 < total && <button className="movie-link" type="button" disabled={pausing}
            onClick={() => { pause.current = true; setPausing(true); }}>{pausing ? t.pausing : t.pause}</button> : <>
            {resume}
            {draft && partial && done > 0 && <button className="movie-link" type="button"
              onClick={() => void run({ kind: "partial", id: draft.plan.id })}>{t.partial} · {done * spec.seconds} s</button>}
            {reset}
          </>}
        </div> : <button className="site-button movie-submit" type="submit" disabled={locked || !photo || !permission || !ready || !!blocked}>
          <Film size={18} aria-hidden="true" />{t.create} · {spec.resolution}
        </button>}
        <p className="movie-private"><LockKeyhole size={15} aria-hidden="true" />{adminTest ? t.adminPrivacy : t.privacy}</p>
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
