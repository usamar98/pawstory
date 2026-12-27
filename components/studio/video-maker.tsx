"use client";

import { phrase } from "@/lib/messages";
import { brandName } from "@/lib/brand";
import type { Locale } from "@/lib/core";
import { movieLabels, type VideoTier } from "@/lib/marketing/movie-plans";
import { premieres } from "@/lib/live-films";
import { useVideoCapacity } from "./video-capacity";
import Image from "next/image";
import { Check, Download, Film, ImagePlus, LoaderCircle, LockKeyhole, Music2, X } from "lucide-react";
import { movieWord } from "@/lib/movie-copy";
import { newProfile, sharedMovie, validProfile, type MovieChoice } from "@/lib/movie";
import { MoviePoster } from "./story-controls";
import { VideoControls } from "./video-controls";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { MusicPicker, musicReady, type Soundtrack } from "./music-picker";
import { compressPhoto, photoTypes } from "@/lib/client/photos";
import { VideoError, type VideoProblem } from "@/lib/client/pet-video";
import { ExtraDownloads } from "./movie-downloads";
import { runMovie, type MovieStage } from "@/lib/client/run-movie";
import type { VideoDraft } from "@/lib/client/video-draft";
import type { EditorText } from "@/lib/marketing/video-editor";
import {
  filmSpec, includedDurations, motionText, sceneCount,
  type MovieSource, type FilmChoice, type VideoMotion, type VideoRatio,
} from "@/lib/video";

type Photo = { file: File; url: string };

export function VideoMaker({ locale, text: t, sample, orderId, adminTest, tier, started, adminOrder, legacy, groupSize, book, bookReady, guided }: {
  guided?: import("./bundle-video").GuidedVideo;
  locale: Locale; text: EditorText; sample: ReactNode; tier: VideoTier; started: boolean; adminOrder?: boolean; legacy?: boolean; groupSize?: number; book?: boolean; bookReady?: boolean;
} & MovieSource) {
  const [restoring, setRestoring] = useState(true);
  const [used, setUsed] = useState(started);
  const [deleted, setDeleted] = useState(false);
  const [replacement] = useState(guided?.review?.replacement);
  const [photo, setPhoto] = useState<Photo | undefined>(replacement === undefined ? guided?.photo : undefined);
  const [story, setStory] = useState<MovieChoice | undefined>(() => legacy || started ? undefined :
    { ...sharedMovie(), ...(guided?.review && { voice:guided.review.voice, subtitles:guided.review.subtitles }),
      profile: book ? undefined : guided?.profile ?? newProfile(locale) });
  const useBook = !!story && !!book;
  const [motion, setMotion] = useState<VideoMotion>("tilt");
  const [ratio, setRatio] = useState<VideoRatio>(guided?.review?.ratio ?? "auto");
  const [duration, setDuration] = useState<FilmChoice["duration"]>(includedDurations(tier, legacy)[0]);
  const [customMotion, setCustomMotion] = useState("");
  const [sound, setSound] = useState<Soundtrack>(guided?.review?.sound ?? { music: guided?.profile.gift?.occasion === "memorial" ? "gentle" : "playful" });
  const [editing, setEditing] = useState(false);
  const custom = motion === "custom" ? motionText(customMotion) : undefined;
  const ready = (!useBook || bookReady) && (!story?.profile || validProfile(story.profile)) && (motion !== "custom" || !!custom) && musicReady(sound);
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
  const saveReview = guided?.saveReview;
  const lock = guided?.lock;
  const finish = guided?.finish;
  useEffect(() => {
    if (saveReview && story && !locked) saveReview({
      email:"", sound, voice:story.voice, subtitles:story.subtitles,
      ratio:ratio === "1:1" ? "auto" : ratio,
      replacement:!photo ? null : photo.file === guided?.photo.file ? undefined : photo.file,
    });
  }, [saveReview, story, sound, locked, photo, guided?.photo.file, ratio]);
  useEffect(() => {
    lock?.(!!stage);
    return () => lock?.(false);
  }, [lock, stage]);
  const done = draft?.plan.index ?? 0;
  const spec = draft && !draft.batch ? { count: sceneCount(draft.plan.duration), seconds: 5, resolution: "720p" }
    : filmSpec(draft?.plan.duration ?? duration, draft ? !!(draft.plan.story || draft.screenplay) : !!story);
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
    mode: story && ((story.profile && duration === "30" && premieres.some(f => f.id === story.profile?.concept) ? "reference" : story.profile ? "solo" : "book") + (story.voice === "off" ? "" : "-voice")),
    draft: draft?.plan.id, needed: total - done,
  });

  useEffect(() => () => { if (photo && photo !== guided?.photo) URL.revokeObjectURL(photo.url); }, [photo, guided?.photo]);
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
      if (movie || action.kind === "discard") await finish?.();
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
  }, [orderId, adminTest, finish]);

  useEffect(() => {
    let mounted = true;
    queueMicrotask(() => {
      if (!mounted) return;
      if (replacement) setPhoto({ file:replacement, url:URL.createObjectURL(replacement) });
      void run({ kind: "restore", started });
    });
    return () => {
      mounted = false;
      task.current?.abort();
      task.current = null;
    };
  }, [run, started, replacement]);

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
      const file = await compressPhoto(inputs[0], !legacy || duration !== "30");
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
    if (task.current || !permission || (!photo && !groupSize && !useBook) || locked || !ready || blocked) return;
    const plan = { id: crypto.randomUUID(), extras: guided?.extras, duration, motion, story, ratio, index: 0, customMotion: custom };
    void run({ kind: "new", photo: useBook ? undefined : photo?.file, others: guided?.others, plan, ...sound });
  }

  const reset = draft && <button type="button" className="movie-link"
    onClick={() => {
      if (window.confirm(adminTest ? t.adminConfirmDelete : t.confirmDelete)) void run({ kind: "discard", id: draft.plan.id });
    }}>{t.reset}</button>;
  const resume = draft && <>{panel}<button type="button" className="site-button movie-submit" disabled={!!blocked}
    onClick={() => void run({ kind: "resume", id: draft.plan.id })}>
    {draft.ticket ? t.resume : partial ? t.continue : t.retryExport}
  </button></>;
  if (problem === "qualityHold") return <div className="movie-controls" role="alert">
    <p>{t.qualityHold}</p>
    <a className="underline" href={`/${locale}/legal/contact`}>{phrase(locale,"contact")}</a>
  </div>;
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
          <Download size={18} aria-hidden="true" />{t.download} · {tier !== "short" && done * spec.seconds + " s · "}MP4
        </a>
        {draft && !partial && (draft.photoCount || draft.extraScripts?.length) ? <ExtraDownloads draft={draft} locale={locale}/> : null}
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
          {useBook ? !bookReady && <p className="movie-hint" role="status">{movieWord(locale, "waiting")}</p> : groupSize ? <p className="movie-hint">{book || legacy ? phrase(locale, "groupVideo") : movieLabels[locale].cast[2]}</p> : <div className="movie-upload" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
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
          </div>}
          <VideoControls locale={locale} story={story} standalone={!book} lockStory={!!groupSize && !book && !legacy}
            setStory={next => { setMotion("tilt"); setCustomMotion(""); setStory(next); }}
            {...{ t, tier, legacy, motion, setMotion, customMotion, setCustomMotion, ratio, setRatio, duration, setDuration }} />
          {panel}
          <MusicPicker t={t} value={sound} change={setSound} duration={Number(duration)} />
          {(adminTest || adminOrder || total > 1) && <p className="movie-hint">{adminTest || adminOrder ? t.adminHold : total + " " + t.scenes + " · " + t.notice}</p>}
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
        </div> : <button className="site-button movie-submit" type="submit" disabled={locked || (!photo && !groupSize && !useBook) || !permission || !ready || !!blocked}>
          <Film size={18} aria-hidden="true" />{t.create} · {spec.resolution}
        </button>}
        <p className="movie-private"><LockKeyhole size={15} aria-hidden="true" />{adminTest || adminOrder ? t.adminPrivacy : t.privacy}</p>
      </>}
    </div>
    <div className="movie-view">
      {result ? <video className="movie-screen" src={result} controls playsInline aria-label={t.yourMovie} />
        : photo && story?.profile && !draft ? <MoviePoster profile={story.profile} photo={photo.url} />
        : photo || (groupSize && (book || legacy)) || useBook ? <>
          <div className="movie-screen movie-frame" data-ratio={ratio}>
            <Image src={(!useBook && photo?.url) || `/api/orders/${orderId}/video?art`} width={720} height={900} alt={t.preview} unoptimized />
          </div>
          <span>{t.preview}</span>
        </> : generating || draft ? <Film size={50} aria-hidden="true" /> : sample}
    </div>
  </form>;
}
