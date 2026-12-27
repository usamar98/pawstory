"use client";

import { MovieSummary } from "./movie-basket";
import type { MovieExtras } from "@/lib/movie-extras";
import { cinema } from "@/lib/cinema-copy";
import type { MovieReview } from "@/lib/client/movie-progress";
import { narrators } from "@/lib/movie";
import { deliverPixel } from "@/lib/client/meta-pixel";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Film, ImagePlus, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { bookAddOnPrice, bundleSavings, formatPrice, formatUSD, isId, type Locale, type Tier } from "@/lib/core";
import { browserAttribution, track } from "@/lib/client/analytics";
import { errorText, offerName } from "@/lib/messages";
import type { PaymentMethod } from "@/lib/payment-methods";
import { PaymentOptions } from "@/components/payment-options";
import { phrase, type PhraseKey } from "@/lib/messages";
import { editorText } from "@/lib/marketing/video-editor";
import { availableRatios, filmSpec, includedDurations, motionText } from "@/lib/video";
import { compressPhoto, photoTypes } from "@/lib/client/photos";
import { readSetup, saveSetup, type VideoSetup } from "@/lib/client/video-draft";
import { MusicPicker, musicReady } from "./music-picker";
import { movieLabels, moviePlanName, moviePrice, moviePlans, movieTierForDuration, type MovieTier, type VideoTier } from "@/lib/marketing/movie-plans";
import { guide } from "@/lib/guide-copy";
import { isActiveAdventure, newProfile, sharedMovie, validProfile, type MovieProfile } from "@/lib/movie";
import { movieTitle, movieWord } from "@/lib/movie-copy";
import { MoviePoster } from "./story-controls";
import { VideoControls } from "./video-controls";

export const initialSetup = (): VideoSetup => ({
  story: sharedMovie(), duration: "60", motion: "tilt", customMotion: "", pet: 0, ratio: "auto", sound: { music: "playful" },
});

export function fitSetup(setup: VideoSetup, tier: VideoTier): VideoSetup {
  const durations = includedDurations(tier);
  return {
    ...setup, pet: 0,
    duration: durations.includes(setup.duration) ? setup.duration : durations[0],
    ratio: availableRatios(tier).includes(setup.ratio) ? setup.ratio : "auto",
  };
}

export function validSetup(setup: VideoSetup) {
  return (!setup.story?.profile || validProfile(setup.story.profile)) && musicReady(setup.sound) && (setup.motion !== "custom" || !!motionText(setup.customMotion));
}

type SetupProps = { locale: Locale; value: VideoSetup; change: (value: VideoSetup) => void };
function Controls({ locale, value, change, tier, species, bundleOnly }: SetupProps & { bundleOnly?: boolean; tier?: VideoTier; species?: "dog" | "cat" }) {
  const t = editorText(locale);
  return <VideoControls t={t} tier={tier} bundleOnly={bundleOnly} {...value} locale={locale} standalone={!tier} editProfile={!tier} species={species}
    setStory={story => change({ ...value, story, motion: "tilt", customMotion: "" })}
    setMotion={motion => change({ ...value, motion })}
    setCustomMotion={customMotion => change({ ...value, customMotion })}
    setDuration={duration => change(fitSetup({ ...value, duration }, tier ?? movieTierForDuration(duration)))}
    setRatio={ratio => change({ ...value, ratio })} />;
}

export type VideoStore = { seller: string[]; methods: PaymentMethod[]; available: boolean };
export type GuidedVideo = {
  review?: MovieReview; saveReview: (review: MovieReview) => void; lock: (busy: boolean) => void; finish: () => Promise<void>;
  extras?: MovieExtras; tier?: MovieTier; others?: File[]; profile: MovieProfile; photo: { file: File; url: string }; back: () => void };
export function VideoStarter({ locale, sample, admin = false, store, guided, initial = "basic" }: { initial?: MovieTier; guided?: GuidedVideo; locale: Locale; sample: ReactNode; admin?: boolean; store?: VideoStore }) {
  const router = useRouter();
  const t = editorText(locale);
  const word = (key: PhraseKey) => phrase(locale, key);
  const [step, setStep] = useState(guided ? 3 : 0);
  const [photo, setPhoto] = useState<GuidedVideo["photo"] | undefined>(guided?.photo);
  const [others, setOthers] = useState<File[]>(guided?.others ?? []);
  const [setup, change] = useState<VideoSetup>(() => ({ ...initialSetup(), extras: guided?.extras, duration: moviePlans[guided?.tier ?? initial].duration, ...(guided?.profile.gift?.occasion === "memorial" && { sound: { music: "gentle" } }),
    ...(guided?.review && { sound: guided.review.sound }),
    story: { ...sharedMovie(), ...(guided?.review && { voice:guided.review.voice, subtitles:guided.review.subtitles }),
      profile: guided?.profile ?? newProfile(locale) } }));
  const [book, setBook] = useState(false);
  const [species, setSpecies] = useState<"cat" | "dog">(guided?.profile.species ?? "dog");
  const [email, setEmail] = useState(guided?.review?.email ?? "");
  const [confirmed, setConfirmed] = useState(false);
  const [consent, setConsent] = useState(false);
  const requestId = useRef<string | null>(null);
  const adminComic = !!(admin && guided?.extras?.comic);
  const solo = adminComic || (!admin && !book);
  const [agreed, agree] = useState(!!guided);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const labels = [word("bundlePhotoStep"), setup.story ? word("theme") : word("bundleMotionStep"), word("bundleMusicStep")];
  const saveReview = guided?.saveReview;
  useEffect(() => {
    if (saveReview && setup.story) saveReview({ email, sound:setup.sound, voice:setup.story.voice, subtitles:setup.story.subtitles });
  }, [email, setup.sound, setup.story, saveReview]);
  const profile = setup.story?.profile;
  const description = profile ? movieTitle(profile) + " · " + movieWord(locale, setup.story!.voice) : t[setup.motion];
  const tier = movieTierForDuration(setup.duration);
  useEffect(() => {
    if (admin || guided) return;
    const key = new URLSearchParams(location.hash.slice(1)).get("resume");
    if (!isId(key)) return;
    let active = true;
    void readSetup(key).then(draft => {
      if (!active || !draft?.photo || !(["60", "120"].includes(draft.setup.duration) || (draft.setup.duration === "30" && draft.setup.story?.profile))) return;
      // An unpaid draft can outlive its story. Ask for a new choice before checkout.
      const saved = draft.setup.story?.profile;
      const retired = saved && !isActiveAdventure(saved.adventure);
      requestId.current = retired ? null : key;
      setPhoto({ file: draft.photo, url: URL.createObjectURL(draft.photo) });
      setOthers(draft.others ?? []);
      setSpecies(draft.species ?? "dog");
      change(draft.setup);
      agree(true);
      setStep(retired ? 1 : 3);
    }).catch(() => { if (active) setProblem(t.storage); });
    return () => { active = false; };
  }, [admin, guided, t.storage]);
  useEffect(() => () => { if (photo && !guided) URL.revokeObjectURL(photo.url); }, [photo, guided]);

  async function choose(file: File) {
    setBusy(true);
    requestId.current = null;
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

  async function checkout(file: File) {
    const id = requestId.current ??= crypto.randomUUID();
    const { sound, customMotion, ...options } = setup;
    const video = { ...options, id, permission: true, music: sound.music,
      ...(options.motion === "custom" && { customMotion: motionText(customMotion) }) };
    let prepared: Blob | undefined;
    if (sound.music === "upload" && sound.upload) {
      try {
        const { prepareMusic } = await import("@/lib/client/custom-music");
        prepared = await prepareMusic(sound.upload, Number(setup.duration), new AbortController().signal);
      } catch { setProblem(t.badMusic); return; }
    }
    const form = new FormData();
    form.append("order", JSON.stringify({ offer: "video", tier, ...(!adminComic && { email, consent }), video, locale, species }));
    form.append("photo", file);
    for (const other of others) form.append("photo", other);
    if (!adminComic) form.append("attribution", JSON.stringify(browserAttribution()));
    try { await saveSetup(id, { setup, photo: file, others, species, enabled: true, prepared }); }
    catch { setProblem(t.storage); return; }
    try {
      const response = await fetch(adminComic ? "/api/admin/comics" : "/api/checkout", { method: "POST", body: form, signal: AbortSignal.timeout(55000) });
      const result = await response.json();
      if (!response.ok || !result.url) {
        if (response.status === 409) requestId.current = null;
        setProblem(errorText(locale, result.error || "unavailable"));
        return;
      }
      if (!adminComic && result.url.startsWith("https://")) {
        track("checkout_started", locale, { offer: "video", tier });
        await deliverPixel(result.events);
      }
      // The existing checkout draft now owns cancellation and payment recovery.
      await guided?.finish();
      window.location.assign(result.url);
    } catch { setProblem(word("network")); }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !photo || !agreed) return;
    if (step === 1 && profile && (!isActiveAdventure(profile.adventure) || !validProfile(profile))) return setProblem(word("invalid"));
    if (step === 1 && setup.motion === "custom" && !motionText(setup.customMotion)) return setProblem(t.badMotion);
    if (step < 2) return move(step + 1);
    if (!validSetup(setup)) return setProblem(t.badMusic);
    if (solo) {
      if (step === 2) return move(3);
      if (!confirmed || (!adminComic && (!consent || !store?.available))) return;
      setBusy(true);
      setProblem("");
      guided?.lock(true);
      try { await checkout(photo.file); } finally { setBusy(false); guided?.lock(false); }
      return;
    }
    setBusy(true);
    try {
      const key = crypto.randomUUID();
      await saveSetup(key, { photo: photo.file, setup, species, enabled: true });
      router.push(`/${locale}/create?offer=${tier === "premium" ? "premium" : "bundle"}${admin ? "&test=bundle" : ""}#video=${key}`);
    } catch {
      setBusy(false);
      setProblem(t.storage);
    }
  }

  if (!admin) labels.push(word("bundleReview"));
  const summary = step === 3 && tier === "short" && profile && photo;
  return <form className={"movie-maker movie-starter" + (summary ? " cinema-checkout" : "")} onSubmit={submit}>
    <div className="movie-controls">
      {!guided && !summary && <ol className="bundle-steps">
        {labels.map((label, i) => <li key={label} aria-current={step === i ? "step" : undefined} data-past={step > i}>{i + 1} · {label}</li>)}
      </ol>}
      <h2 className={guided && summary ? "sr-only" : "ps-display"} ref={heading} tabIndex={-1}>
        {summary ? cinema(locale, "summary") : step === 0 ? word(admin ? "adminBundle" : "videoOrder") : step === 1 ? setup.story ? movieWord(locale, "story") : t.motion : word(step === 2 ? "bundleMusicTitle" : "bundleReview")}
      </h2>
      <fieldset disabled={busy}>
        {step === 0 && <>
          <p>{admin ? word("adminBundleIntro") : movieLabels[locale].note}</p>
          <label className="studio-field">{word("species")}
            <select value={species} onChange={e => {
              const next = e.target.value === "cat" ? "cat" : "dog";
              setSpecies(next);
              if (profile && setup.story) change({ ...setup, story: { ...setup.story, profile: { ...profile, species: next } } });
            }}>
              <option value="dog">{word("dog")}</option><option value="cat">{word("cat")}</option>
            </select>
          </label>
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
            <span>{t.permission} <Link className="underline" href={`/${locale}/legal/privacy`}>{word("privacy")}</Link></span>
          </label>
        </>}
        {step === 1 && <>
          <Controls locale={locale} bundleOnly={admin} tier={others.length ? "premium" : undefined} species={species} value={setup} change={next => {
            const story = next.story;
            if (next.duration === "30") setBook(false);
            setProblem("");
            change(story?.profile ? { ...next, story: { ...story, profile: { ...story.profile, species } } } : next);
          }} />
          {!admin && <p className="bundle-summary">{moviePlanName(locale, tier)} · {moviePrice(locale, tier)}</p>}
        </>}
        {step === 2 && <>
          <p className="bundle-summary">{description} · {t[setup.duration]} · {filmSpec(setup.duration, !!setup.story).resolution} · {t[setup.ratio]}</p>
          <MusicPicker t={t} value={setup.sound} duration={Number(setup.duration)} change={sound => change({ ...setup, sound })} />
          {!solo && profile && <p className="studio-note">{movieWord(locale, "saved")}</p>}
          {admin ? <p>{word("bundlePhoto")}</p> : !others.length && tier !== "short" &&
            <fieldset className="video-choices">
              <legend>{word("offerChoice")}</legend>
              <label><input type="radio" name="product" value="video" checked={!book} onChange={() => setBook(false)} />
                <span>{moviePlanName(locale, tier)} · {moviePrice(locale, tier)}</span></label>
              {tier === "premium" ? <label><input type="radio" name="product" value="premium" checked={book} onChange={() => setBook(true)} />
                <span>{offerName(locale, "premium")} · {formatPrice(locale, "premium")}<small>{word("bundlePhoto")}</small></span>
              </label> : <label><input type="radio" name="product" value="bundle" checked={book} onChange={() => setBook(true)} />
                <span>{word("addBook").replace("{price}", formatUSD(locale, bookAddOnPrice))}
                  <small>{formatPrice(locale, "bundle")} · {word("saveBoth").replace("{price}", formatUSD(locale, bundleSavings))}</small></span></label>}
            </fieldset>}
        </>}
        {step === 3 && solo && <>
          {summary && photo && profile ? <MovieSummary admin={adminComic} locale={locale} profile={profile} photo={photo.url} value={setup.extras ?? { photos: false, films: [] }}/> : <div className="bundle-summary">
            <strong>{moviePlanName(locale, tier)} · {moviePrice(locale, tier)} · {word("payOnce")}</strong>
            <p>{word(moviePlans[tier].length)} · MP4 · {description} · {t[setup.sound.music]}</p>
          </div>}
          {(guided || summary) && <>
            <details className="story-drawer">
              <summary>{guide(locale, "customize")} · {word("optional")}</summary>
              {setup.story && <>
                <label className="studio-field">{movieWord(locale,"voice")}
                  <select value={setup.story.voice} onChange={event => {
                    requestId.current = null; setConfirmed(false);
                    change({ ...setup, story: { ...setup.story!, voice: event.target.value as typeof narrators[number] } });
                  }}>{narrators.map(id => <option value={id} key={id}>{movieWord(locale,id)}</option>)}</select>
                </label>
                <label className="movie-permission"><input type="checkbox" checked={setup.story.subtitles}
                  onChange={event => { requestId.current = null; setConfirmed(false); change({ ...setup, story: { ...setup.story!, subtitles: event.target.checked } }); }}/>
                  {movieWord(locale,"subtitles")}</label>
              </>}
              <MusicPicker t={t} value={setup.sound} duration={Number(setup.duration)} change={sound => {
                requestId.current = null;
                setConfirmed(false);
                change({ ...setup, sound });
              }} />
            </details>
            <p className="studio-note">{movieLabels[locale].del}</p>
          </>}
          {adminComic ? <label className="movie-permission">
            <input type="checkbox" required checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/>
            <span>{word("adminConfirm")}</span>
          </label> : <>
          <label className="studio-field">{word("email")}
            <input type="email" required autoComplete="email" maxLength={254} value={email}
              onChange={e => setEmail(e.target.value.trimStart())} />
            <small>{word("checkoutLink")}</small>
          </label>
          <label className="movie-permission"><input type="checkbox" required checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />
            <span>{word("bundleConfirm")}</span></label>
          <label className="movie-permission"><input type="checkbox" required checked={consent} onChange={e => setConsent(e.target.checked)} />
            <span>{word(setup.extras?.comic ? "payConsent" : "videoConsent")}</span></label>
          <p className="studio-note">{word("taxNote")} <Link href={`/${locale}/legal/terms`}>{word("terms")}</Link> · <Link href={`/${locale}/legal/refunds`}>{word("refunds")}</Link></p>
          <p className="studio-note"><Link href={`/${locale}/legal/contact#impressum`}>{word("sellerInfo")}</Link> · {store?.seller.join(" · ")}</p>
          {store?.available ? <PaymentOptions locale={locale} methods={store.methods} /> : <p className="studio-error">{word("offerUnavailable")}</p>}
          </>}
        </>}
      </fieldset>
      {problem && <p className="studio-error" role="alert">{problem}</p>}
      <div className="bundle-actions">
        {step > 0 && (guided || !others.length || step > 1) && <button type="button" className="site-button quiet" disabled={busy} onClick={() => { requestId.current = null; setConfirmed(false); setConsent(false); if (guided) guided.back(); else if (summary) router.push("/" + locale + "/pet-video-maker?offer=video"); else move(step - 1); }}>
          <ArrowLeft size={16} />{word("back")}</button>}
        <button type="submit" className="site-button" disabled={busy || !photo || !agreed || (step >= 2 && !validSetup(setup)) || (step === 3 && !adminComic && !store?.available)}>
          {busy ? <LoaderCircle className="animate-spin" size={17}/> : step === 2 && !solo ? <BookOpen size={17}/> : null}
          {word(adminComic ? "adminBoth" : step === 3 ? "goCheckout" : step === 2 ? solo ? "continueVideo" : "bundleContinue" : "next")}<ArrowRight size={16} />
        </button>
      </div>
      {admin ? <a className="bundle-recover" href="#admin">{t.adminChange}</a> :
        <Link className="bundle-recover" href={`/${locale}/recover`}>{word("videoRecover")}</Link>}
    </div>
    {!summary && <div className="movie-view">
      {photo && profile && isActiveAdventure(profile.adventure) && step > 0 ? <MoviePoster profile={profile} photo={photo.url} /> : photo ? <><div className="movie-screen movie-frame" data-ratio={setup.ratio}>
        <Image src={photo.url} width={720} height={900} unoptimized alt={t.preview} />
      </div><span>{t.preview}</span></> : sample}
    </div>}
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
    {!value.story && pets.length > 1 && <p className="studio-note">{word("groupVideo")}</p>}
    {!enabled ? <p className="studio-note">{word(admin ? "adminDeferred" : "bundleDeferred")}</p> :
      <div className="bundle-grid">
        <div>
          <div className="bundle-pets">
            <figure>
              <Image src={`/api/preview/${project}?${value.story || pets.length > 1 ? "cover" : "videoPhoto=0"}`} alt="" width={300} height={300} unoptimized />
              <figcaption>{pets.join(" · ")}</figcaption>
            </figure>
          </div>
          {!value.story && pets.length === 1 && <p className="studio-note">{word("bundlePhoto")}</p>}
        </div>
        <div className="movie-controls">
          <details className="story-drawer" open={!value.story || !validSetup(value)}>
            <summary>{guide(locale, "customize")} · {word("optional")}</summary>
            <Controls locale={locale} value={value} tier={tier} change={change} />
          <MusicPicker t={t} value={value.sound} duration={Number(value.duration)} change={sound => change({ ...value, sound })} />
          </details>
          <label className="studio-checkbox">
            <input type="checkbox" required checked={confirmed} onChange={event => confirm(event.target.checked)} />
            <span>{t.permission} {word(admin ? "adminConfirm" : "bundleConfirm")}</span>
          </label>
        </div>
      </div>}
  </section>;
}
