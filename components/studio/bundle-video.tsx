"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Film, ImagePlus, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Locale, Tier } from "@/lib/core";
import { phrase, type PhraseKey } from "@/lib/messages";
import { editorText } from "@/lib/marketing/video-editor";
import { availableRatios, filmSpec, includedDurations, motionText } from "@/lib/video";
import { compressPhoto, photoTypes } from "@/lib/client/photos";
import { saveSetup, type VideoSetup } from "@/lib/client/video-draft";
import { MusicPicker, musicReady } from "./music-picker";
import { VideoControls } from "./video-controls";

export const initialSetup = (): VideoSetup => ({
  duration: "30", motion: "tilt", customMotion: "", pet: 0, ratio: "auto", sound: { music: "playful" },
});

export function fitSetup(setup: VideoSetup, tier: Tier, pets = 1): VideoSetup {
  const durations = includedDurations(tier);
  return {
    ...setup, pet: Math.min(setup.pet, pets - 1),
    duration: durations.includes(setup.duration) ? setup.duration : durations[0],
    ratio: availableRatios(tier).includes(setup.ratio) ? setup.ratio : "auto",
  };
}

export function validSetup(setup: VideoSetup) {
  return musicReady(setup.sound) && (setup.motion !== "custom" || !!motionText(setup.customMotion));
}

type SetupProps = { locale: Locale; value: VideoSetup; change: (value: VideoSetup) => void };
function Controls({ locale, value, change, tier }: SetupProps & { tier?: Tier }) {
  const t = editorText(locale);
  return <VideoControls t={t} tier={tier} {...value}
    setMotion={motion => change({ ...value, motion })}
    setCustomMotion={customMotion => change({ ...value, customMotion })}
    setDuration={duration => change(fitSetup({ ...value, duration }, tier ?? (duration === "30" ? "basic" : "premium"), 2))}
    setRatio={ratio => change({ ...value, ratio })} />;
}

export function VideoStarter({ locale, sample, admin = false }: { locale: Locale; sample: ReactNode; admin?: boolean }) {
  const router = useRouter();
  const t = editorText(locale);
  const word = (key: PhraseKey) => phrase(locale, key);
  const [step, setStep] = useState(0);
  const [photo, setPhoto] = useState<{ file: File; url: string }>();
  const [setup, change] = useState(initialSetup);
  const [agreed, agree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const labels = [word("bundlePhotoStep"), word("bundleMotionStep"), word("bundleMusicStep")];
  const tier = setup.duration === "30" ? "basic" : "premium";
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  async function choose(file: File) {
    setBusy(true);
    setPhoto(undefined);
    agree(false);
    setProblem("");
    try {
      const compressed = await compressPhoto(file, true);
      setPhoto({ file: compressed, url: URL.createObjectURL(compressed) });
    } catch { setProblem(t.badPhoto); }
    finally { setBusy(false); }
  }

  function move(index: number) {
    setStep(index);
    setProblem("");
    requestAnimationFrame(() => heading.current?.focus());
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !photo || !agreed) return;
    if (step === 1 && setup.motion === "custom" && !motionText(setup.customMotion)) return setProblem(t.badMotion);
    if (step < 2) return move(step + 1);
    if (!validSetup(setup)) return setProblem(t.badMusic);
    setBusy(true);
    try {
      const key = crypto.randomUUID();
      await saveSetup(key, { photo: photo.file, setup, enabled: true });
      router.push(`/${locale}/create?tier=${tier}${admin ? "&test=bundle" : ""}#video=${key}`);
    } catch {
      setBusy(false);
      setProblem(t.storage);
    }
  }

  return <form className="movie-maker movie-starter" onSubmit={submit}>
    <div className="movie-controls">
      <ol className="bundle-steps">
        {labels.map((label, i) => <li key={label} aria-current={step === i ? "step" : undefined} data-past={step > i}>{i + 1} · {label}</li>)}
      </ol>
      <h2 className="ps-display" ref={heading} tabIndex={-1}>
        {step === 0 ? word(admin ? "adminBundle" : "bundleTitle") : step === 1 ? t.motion : word("bundleMusicTitle")}
      </h2>
      <fieldset disabled={busy}>
        {step === 0 && <>
          <p>{word(admin ? "adminBundleIntro" : "videoUnlock")}</p>
          <label className="movie-upload bundle-picker">
            <input type="file" className="sr-only" accept={photoTypes.join(",")} aria-label={t.add} onChange={event => {
              const file = event.target.files?.[0];
              if (file) void choose(file);
              event.target.value = "";
            }} />
            <span className="movie-pick">
              {photo ? <Image src={photo.url} alt="" width={48} height={48} unoptimized /> : <ImagePlus size={26} />}
              {busy ? t.preparing : photo ? t.replace : t.add}
              <small>JPG, PNG, WebP · 25 MB</small>
            </span>
          </label>
          <label className="movie-permission"><input type="checkbox" required checked={agreed} onChange={e => agree(e.target.checked)} />
            <span>{word("permissions")} <Link className="underline" href={`/${locale}/legal/privacy`}>{word("privacy")}</Link></span>
          </label>
        </>}
        {step === 1 && <Controls locale={locale} value={setup} change={change} />}
        {step === 2 && <>
          <p className="bundle-summary">{t[setup.motion]} · {t[setup.duration]} · {filmSpec(setup.duration).resolution} · {t[setup.ratio]}</p>
          <MusicPicker t={t} value={setup.sound} duration={Number(setup.duration)} change={sound => change({ ...setup, sound })} />
          <p>{word("bundlePhoto")}</p>
        </>}
      </fieldset>
      {problem && <p className="studio-error" role="alert">{problem}</p>}
      <div className="bundle-actions">
        {step > 0 && <button type="button" className="site-button quiet" disabled={busy} onClick={() => move(step - 1)}>
          <ArrowLeft size={16} />{word("back")}</button>}
        <button type="submit" className="site-button" disabled={busy || !photo || !agreed || (step === 2 && !validSetup(setup))}>
          {busy ? <LoaderCircle className="animate-spin" size={17}/> : step === 2 ? <BookOpen size={17}/> : null}
          {word(step === 2 ? "bundleContinue" : "next")}<ArrowRight size={16} />
        </button>
      </div>
      {admin ? <a className="bundle-recover" href="#admin">{t.adminChange}</a> :
        <Link className="bundle-recover" href={`/${locale}/recover`}>{word("videoRecover")}</Link>}
    </div>
    <div className="movie-view">
      {photo ? <><div className="movie-screen movie-frame" data-ratio={setup.ratio}>
        <Image src={photo.url} width={720} height={900} unoptimized alt={t.preview} />
      </div><span>{t.preview}</span></> : sample}
    </div>
  </form>;
}

export function BundleVideo({ locale, value, change, tier, enabled, toggle, project, pets, confirmed, confirm, admin }: SetupProps & {
  admin: boolean;
  tier: Tier; enabled: boolean; toggle: (value: boolean) => void; project: string;
  pets: string[]; confirmed: boolean; confirm: (value: boolean) => void;
}) {
  const t = editorText(locale);
  const word = (key: PhraseKey) => phrase(locale, key);
  return <section className="studio-card bundle-editor">
    <h2><Film size={22} />{word("bundleVideo")}</h2>
    <div className="bundle-mode">
      {[true, false].map(mode => <label key={String(mode)}>
        <input type="radio" name="video-when" checked={mode === enabled} onChange={() => toggle(mode)} />
        {word(mode ? admin ? "adminNow" : "bundleNow" : "bundleLater")}
      </label>)}
    </div>
    {!enabled ? <p className="studio-note">{word(admin ? "adminDeferred" : "bundleDeferred")}</p> :
      <div className="bundle-grid">
        <div>
          <div className="bundle-pets">
            {pets.map((name, pet) => <label key={pet}>
              <input name="video-pet" type="radio" className="sr-only" checked={pet === value.pet}
                onChange={() => change({ ...value, pet })} />
              <Image src={`/api/preview/${project}?videoPhoto=${pet}`} alt="" width={300} height={300} unoptimized />
              <span>{name}</span>
            </label>)}
          </div>
          <p className="studio-note">{word("bundlePhoto")}</p>
        </div>
        <div className="movie-controls">
          <Controls locale={locale} value={value} tier={tier} change={change} />
          <MusicPicker t={t} value={value.sound} duration={Number(value.duration)} change={sound => change({ ...value, sound })} />
          <label className="studio-checkbox">
            <input type="checkbox" required checked={confirmed} onChange={event => confirm(event.target.checked)} />
            <span>{t.permission} {word(admin ? "adminConfirm" : "bundleConfirm")}</span>
          </label>
        </div>
      </div>}
  </section>;
}
