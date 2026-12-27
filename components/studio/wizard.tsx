"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Camera, Check, CircleCheck, CloudUpload, LockKeyhole, PawPrint, Sparkles, Star, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { addOnPrice, bookForPets, bookOffers, bundleSavings, formatPrice, formatUSD, fulfillmentTier, isLocale, isId, petLimits, styles, themes, traits, type BookOffer, type Locale, type PetInput, type ProjectInput, type Style, type Theme, type Tier } from "@/lib/core";
import { comicFeatures, errorText, offerName, phrase, styleName, themeName, traitName, type PhraseKey } from "@/lib/messages";
import { deliverPixel } from "@/lib/client/meta-pixel";
import type { BrowserEvent } from "@/lib/marketing/meta-events";
import { browserAttribution, rememberAttribution, track } from "@/lib/client/analytics";
import { prepareComicPhoto, photoTypes } from "@/lib/client/photos";
import { selectComicPhotos, type PhotoQuality } from "@/lib/client/photo-selection";
import { MovieGuide } from "./movie-guide";
import { openProgress, progressScope, type ProgressSession } from "@/lib/client/movie-progress";
import { cinema } from "@/lib/cinema-copy";
import { maxCandidates as comicCandidates } from "@/lib/photo-limits";
import { BookIntro, BookSpread, Hardcover } from "@/components/book";
import { AdventureCover } from "@/components/adventure-cover";
import { BookPreview } from "@/components/book-preview";
import { PhotoDeletion } from "./photo-deletion";
import { movieLabels, type MovieTier } from "@/lib/marketing/movie-plans";
import { GuidedStory } from "./guided-story";
import { guide } from "@/lib/guide-copy";
import { storyChoices, baseTheme, isActiveAdventure, isGiftStory, validStory, type Adventure, type GiftDetails } from "@/lib/movie";
import { adventureName, movieWord } from "@/lib/movie-copy";
import { conceptArt, IdeaField } from "./story-controls";
import { BundleVideo, fitSetup, initialSetup, validSetup } from "./bundle-video";
import { clearSetup, readSetup, saveSetup } from "@/lib/client/video-draft";
import { editorText } from "@/lib/marketing/video-editor";
import { motionText, type FilmChoice } from "@/lib/video";
import { PaymentOptions } from "@/components/payment-options";
import type { PaymentMethod } from "@/lib/payment-methods";

type Photo = { file: File; url: string; quality: PhotoQuality; pinned?: boolean };
type PetDraft = Omit<PetInput, "photoCount"> & { photos: Photo[] };
type Preview = {
  status: string;
  progress?: number;
  title?: string;
  intro?: string;
  style?: Style;
  theme?: Theme;
  petCount: number;
  locale?: Locale;
  pets?: Pick<PetInput, "name" | "habits">[];
  cover?: string;
  adminTest?: boolean;
  adminOrderId?: string;
  removalRequested?: boolean;
  available: Record<Tier, boolean>;
  videoAvailable?: boolean;
};
const emptyPet = (): PetDraft => ({ name: "", species: "dog", traits: [], photos: [] });
const stepLabels = ["photos", "details", "theme", "style"] as const;
function PetExtras({ group, label, children }: { group: boolean; label: string; children: ReactNode }) {
  if (!group) return children;
  return <details className="studio-profile-extras">
    <summary>{label}</summary>
    <div>{children}</div>
  </details>;
}

const stepTitles = ["uploadTitle", "detailsTitle", "themeTitle", "styleTitle"] as const;
const stepDescriptions = ["uploadSubtitle", "detailsSubtitle", "themeSubtitle", "styleSubtitle"] as const;

export function Wizard({ locale, enabled, seller, methods, videoAvailable, filmPage }: {
  videoAvailable: boolean; filmPage?: { plans?: { id: string; tier: MovieTier }[]; restart: () => void }; locale: Locale; enabled: boolean; seller: string[]; methods: PaymentMethod[] }) {
  const t = (key: PhraseKey) => phrase(locale, key);
  const router = useRouter();
  const [guided, setGuided] = useState(true);
  const [guidedReview, setGuidedReview] = useState(false);
  const [adminPlan, setAdminPlan] = useState<string>();
  const [checkingAccess, setCheckingAccess] = useState(!filmPage);
  const [setup, setSetup] = useState(initialSetup);
  // This preference only selects the UI. The private preview response and
  // the authenticated submit route independently decide whether it is a test.
  const [testMode, setTestMode] = useState<"checking" | "ready" | "signin" | "network">();
  const testRequested = !!testMode;
  const [withVideo, setWithVideo] = useState(false);
  const [videoConfirmed, setVideoConfirmed] = useState(false);
  const [handoff, setHandoff] = useState<string>();
  const [restoringVideo, setRestoringVideo] = useState(false);
  const [step, setStep] = useState(0);
  const [pets, setPets] = useState<PetDraft[]>([emptyPet()]);
  const [permission, setPermission] = useState(false);
  const [selectedAdventure, setAdventure] = useState<Adventure>();
  const [idea, setIdea] = useState("");
  const adventure = selectedAdventure ?? (idea.trim() ? "original" : undefined);
  const storyReady = validStory(adventure, idea);
  const [style, setStyle] = useState<Style>(filmPage ? "cinematic" : "classic");
  const [offer, setOffer] = useState<BookOffer>("comic");
  const [project, setProject] = useState<string>();
  const [preview, setPreview] = useState<Preview>();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [processing, setProcessing] = useState<number>();
  const [dragging, setDragging] = useState<number>();
  const [email, setEmail] = useState("");
  const [dedication, setDedication] = useState("");
  const [consent, setConsent] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const requestId = useRef<string | undefined>(undefined);
  const uploadLock = useRef(false);
  const lastStory = useRef<string>("");
  const mounted = useRef(true);
  const draftUrls = useRef(new Set<string>());
  const trackedPricing = useRef(false);
  const [coverState, setCoverState] = useState<"loading" | "ready" | "error">("loading");
  const photoCount = pets.reduce((sum, pet) => sum + pet.photos.length, 0);
  const movieMode = !!filmPage;
  const movieAdmin = filmPage?.plans?.find(plan => plan.tier === "short")?.id;
  const [progress, setProgress] = useState<ProgressSession>();
  const maxCandidates = movieMode ? 2 : comicCandidates;
  const picks = useMemo(() => {
    const ranked = selectComicPhotos(pets.map(pet => pet.photos));
    return movieMode ? ranked.map(group => group.slice(0, 1)) : ranked;
  }, [pets, movieMode]);
  const capacity = (index: number) => maxCandidates - photoCount - pets.filter((pet, i) => i !== index && !pet.photos.length).length;
  const adminTest = preview?.adminTest === true;
  const draftOffer = bookForPets(offer, pets.length);
  const nextOffer = bookForPets(offer, pets.length + 1);
  const canChoose = (option: BookOffer) => Boolean(preview?.available[fulfillmentTier(option)]
    && preview.petCount <= petLimits[option] && (option === "comic" || preview.videoAvailable !== false));
  const selectedOffer = canChoose(offer) ? offer : bookOffers.find(canChoose) ?? draftOffer;
  const selectedTier = fulfillmentTier(selectedOffer);
  const hasVideo = selectedOffer !== "comic";
  const startVideo = hasVideo && withVideo;
  function chooseOffer(choice: BookOffer) {
    setOffer(choice);
    selectVideo(choice !== "comic");
    setConsent(false);
    const url = new URL(location.href);
    url.searchParams.set("offer", choice);
    url.searchParams.delete("tier");
    history.replaceState(history.state, "", url);
  }
  const settings = fitSetup(setup, selectedTier);
  const choices = editorText(locale);

  function selectVideo(value: boolean) {
    setWithVideo(value);
    setVideoConfirmed(false);
  }

  useEffect(() => {
    mounted.current = true;
    const urls = draftUrls.current;
    return () => { mounted.current = false; urls.forEach(url => URL.revokeObjectURL(url)); urls.clear(); };
  }, []);

  useEffect(() => {
    if (!movieMode) return;
    let active = true;
    let session: ProgressSession | undefined;
    void openProgress(progressScope(locale, movieAdmin)).then(result => {
      if (!active) { result.storage?.close(); return; }
      session = result;
      const draft = result.storage?.saved;
      if (draft) {
        const photos = draft.pet.photos.map(photo => {
          const url = URL.createObjectURL(photo.file);
          draftUrls.current.add(url);
          return { ...photo, url };
        });
        setPets([{ ...draft.pet, photos }]);
        setPermission(draft.permission);
        setAdventure(draft.adventure);
        setIdea(draft.idea);
      } else {
        const initial = new URLSearchParams(location.search);
        const species = initial.get("species");
        const story = initial.get("story");
        if (species === "cat" || species === "dog") setPets([{ ...emptyPet(), species }]);
        if (story && isGiftStory(story)) setAdventure(story);
        const theme = themes.find(value => value === initial.get("theme"));
        if (theme) setAdventure(theme);
      }
      setProgress(result);
    });
    return () => { active = false; session?.storage?.close(); };
  }, [locale, movieAdmin, movieMode]);

  useEffect(() => {
    const initial = new URLSearchParams(location.search);
    if (filmPage) {
      // Explicit presets apply to a new draft only, never over restored answers.
      return;
    }
    const testing = initial.get("test") === "bundle";
    if (!testing) {
      rememberAttribution(`/${locale}/create`);
      track("creation_started", locale);
    }
    const controller = new AbortController();
    const frame = requestAnimationFrame(async () => {
      if (testing || (!initial.has("preview") && !location.hash.includes("video="))) {
        if (testing) setTestMode("checking");
        try {
          const response = await fetch("/api/admin/video", { cache: "no-store",
            signal: AbortSignal.any?.([controller.signal, AbortSignal.timeout(10_000)]) ?? controller.signal });
          if (!response.ok) throw new Error();
          const { tests } = await response.json();
          if (controller.signal.aborted) return;
          if (testing && !tests?.length) { setTestMode("signin"); return; }
          setAdminPlan(tests?.find((plan: { tier: string }) => plan.tier === "basic")?.id);
        } catch {
          if (controller.signal.aborted) return;
          if (testing) { setTestMode("network"); return; }
        } finally {
          if (!controller.signal.aborted) setCheckingAccess(false);
        }
        if (testing) {
          setTestMode("ready");
          setWithVideo(true);
        }
      }
      setCheckingAccess(false);
      setGuidedReview(initial.get("guided") === "1");
      if (initial.get("offer") === "video" && !initial.has("preview")) {
        router.replace("/" + locale + "/pet-video-maker?offer=video");
        return;
      }
      setGuided(initial.get("editor") !== "classic" && !location.hash.includes("video="));
      const story = initial.get("story");
      if (story && isGiftStory(story)) setAdventure(story);
      const initialTheme = themes.find((choice) => choice === initial.get("theme"));
      const initialStyle = styles.find((choice) => choice === initial.get("style"));
      const selected = bookOffers.find(choice => choice === initial.get("offer"))
        ?? (initial.get("tier") === "premium" ? "premium" : testing || location.hash.includes("video=") ? "bundle" : "comic");
      const initialProject = initial.get("preview");
      const species = initial.get("species");
      if (species === "cat" || species === "dog") setPets(current => current.map((pet, i) => i === 0 ? { ...pet, species } : pet));
      if (initialTheme) setAdventure(initialTheme);
      if (initialStyle) setStyle(initialStyle);
      setOffer(selected);
      setWithVideo(selected !== "comic");
      const videoId = new URLSearchParams(location.hash.slice(1)).get("video");
      const saved = isId(initialProject) ? initialProject.toLowerCase() : undefined;
      if (saved) setProject(saved);
      const key = saved ?? (isId(videoId) ? videoId : undefined);
      if (!key) return;
      setRestoringVideo(true);
      void readSetup(key).then(async data => {
        if (!mounted.current || !data) return;
        if (!saved && data.photo) {
          const prepared = await prepareComicPhoto(data.photo);
          if (!mounted.current) return;
          const url = URL.createObjectURL(prepared.file);
          draftUrls.current.add(url);
          const profile = data.setup.story?.profile;
          if (profile) {
            setAdventure(isActiveAdventure(profile.adventure) ? profile.adventure : undefined);
            setIdea(profile.idea);
            setStyle(profile.style === "realistic" ? "cinematic" : profile.style);
          }
          setPets([{ ...emptyPet(), species: data.species ?? "dog", ...(profile && {
            name: profile.name, habits: profile.personality, toy: profile.toy, memory: profile.memory,
            owner: profile.owner,
          }), photos: [{ ...prepared, url, pinned: true }] }]);
          setPermission(true);
          setHandoff(key);
          setStep(1);
        }
        const { story } = data.setup;
        setSetup({ ...data.setup, story: story && { voice: story.voice, subtitles: story.subtitles } });
        setWithVideo(selected !== "comic" && data.enabled);
      }).catch(() => { if (!saved && mounted.current) setError("photoInvalid"); })
        .finally(() => { if (mounted.current) setRestoringVideo(false); });
    });
    return () => { cancelAnimationFrame(frame); controller.abort(); };
  }, [locale, filmPage, router]);

  useEffect(() => {
    const goBack = (event: PopStateEvent) => {
      if (location.pathname !== `/${locale}/create`) return;
      const saved = new URLSearchParams(location.search).get("preview");
      const target = event.state?.comicStep;
      const lastValid = !permission || pets.some(pet => !pet.photos.length) ? 0 :
        pets.some(pet => !pet.name.trim()) ? 1 : storyReady ? 3 : 2;
      setStep(Number.isInteger(target) && target >= 0 ? Math.min(target, lastValid) : 0);
      setProject(isId(saved) ? saved : undefined);
      setPreview(undefined);
      setCoverState("loading");
      trackedPricing.current = false;
      setError("");
    };
    window.addEventListener("popstate", goBack);
    return () => window.removeEventListener("popstate", goBack);
  }, [locale, permission, pets, storyReady]);

  useEffect(() => {
    if (!project || preview?.status === "completed" || preview?.status === "failed") return;
    const controller = new AbortController();
    let timer: number | undefined;
    async function load() {
      try {
        const response = await fetch(`/api/preview/${project}`, { cache: "no-store", signal: controller.signal });
        const result = await response.json() as Preview & { error?: string };
        if (controller.signal.aborted) return;
        if (response.status === 404) { setError("notFound"); return; }
        if (!response.ok) throw new Error(result.error || "unavailable");
        if (result.locale && isLocale(result.locale) && result.locale !== locale) {
          location.replace(`/${result.locale}/create?preview=${project}`);
          return;
        }
        setPreview(result);
        setError("");
        if (result.status === "completed") {
          return;
        }
        if (result.status === "failed") return;
        timer = window.setTimeout(load, document.hidden ? 7500 : 1500);
      } catch {
        if (controller.signal.aborted) return;
        setError("network");
        timer = window.setTimeout(load, 10_000);
      }
    }
    void load();
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [locale, project, preview?.status]);

  useEffect(() => {
    if (coverState !== "ready" || !project || !preview?.cover || preview.adminTest || trackedPricing.current) return;
    trackedPricing.current = true;
    track("pricing_viewed", locale, preview.theme ? { theme: preview.theme } : {});
    track("cover_ready", locale, {}, project);
  }, [coverState, locale, preview, project]);

  function updatePet(index: number, update: Partial<PetDraft>) {
    setPets((current) => current.map((pet, position) => position === index ? { ...pet, ...update } : pet));
    requestId.current = undefined;
  }

  function releasePhoto(photo: Photo) {
    URL.revokeObjectURL(photo.url);
    draftUrls.current.delete(photo.url);
    setError("");
  }

  function setPrimary(index: number, primary?: Photo) {
    updatePet(index, { photos: pets[index].photos.map(photo => ({ ...photo, pinned: photo === primary })) });
  }

  // The native picker works before React loads on a slow connection. Read
  // pending files when the input attaches as well as on later change events.
  function readPicker(index: number, input: HTMLInputElement | null) {
    if (!input?.files?.length) return;
    void addPhotos(index, input.files);
    input.value = "";
  }

  async function addPhotos(index: number, collection: FileList | null) {
    if (uploadLock.current || !collection?.length) return;
    setError("");
    const max = capacity(index);
    if (collection.length > max) { setError("photoLimit"); return; }
    uploadLock.current = true;
    setProcessing(index);
    try {
      const newPhotos: Photo[] = [];
      for (const file of Array.from(collection)) {
        try {
          const prepared = await prepareComicPhoto(file);
          if (!mounted.current) return;
          newPhotos.push({ ...prepared, url: "" });
        } catch (error) {
          setError(error instanceof Error && ["heicHelp", "photoLarge"].includes(error.message) ? error.message : "photoInvalid");
        }
      }
      if (!newPhotos.length) return;
      for (const photo of newPhotos) {
        photo.url = URL.createObjectURL(photo.file);
        draftUrls.current.add(photo.url);
      }
      updatePet(index, { photos: [...pets[index].photos, ...newPhotos] });
    } catch { setError("photoInvalid"); }
    finally { uploadLock.current = false; setProcessing(undefined); }
  }

  function addPet() {
    if (pets.length >= petLimits.premium || capacity(-1) < 1 || processing !== undefined) return;
    setPets([...pets, emptyPet()]);
    setPermission(false);
    selectVideo(true);
    requestId.current = undefined;
    if (step !== 0) move(0);
  }

  function move(to: number) {
    setError("");
    if (to > step) history.pushState({ comicStep: to }, "", location.href);
    else history.replaceState({ comicStep: to }, "", location.href);
    setStep(to);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function newPreview() {
    setPreview(undefined);
    setProject(undefined);
    setError("");
    setConsent(false);
    setSetup(initialSetup());
    setAdventure(undefined);
    setIdea("");
    setHandoff(undefined);
    setOffer(testRequested ? "bundle" : "comic");
    selectVideo(testRequested);
    setEmail("");
    setDedication("");
    requestId.current = undefined;
    trackedPricing.current = false;
    setCoverState("loading");
    history.replaceState(null, "", `/${locale}/create${testRequested ? "?test=bundle" : ""}`);
    move(0);
  }

  function chooseAdventure(choice?: Adventure) {
    setAdventure(choice);
    setError("");
    requestId.current = undefined;
    if (!testRequested && choice && choice !== "original") track("theme_selected", locale, { theme: baseTheme(choice) });
  }

  async function continueWizard(event: FormEvent) {
    event.preventDefault();
    if (processing !== undefined || submitting) return;
    if (step === 0 && pets.some((pet) => !pet.photos.length)) { setError("photoMissing"); return; }
    if (step === 1 && pets.some((pet) => !pet.name.trim())) { setError("invalid"); return; }
    if (step >= 2 && !storyReady) { setError("chooseStory"); return; }
    if (step < 3) { move(step + 1); return; }
    await createPreview(draftOffer);
  }

  async function createPreview(choice: BookOffer, gift?: GiftDetails) {
    if (!enabled || !adventure || !storyReady || !permission || submitting || processing !== undefined) return;
    const movieSetup = gift && gift.occasion === "memorial" ? { ...setup, sound: { music: "gentle" as const } } : setup;
    if (gift) {
      setOffer(choice);
      setGuidedReview(true);
      selectVideo(choice !== "comic");
      setSetup(movieSetup);
    }
    setError("");
    setSubmitting(true);
    try {
      const selectedPets = pets.map((pet, index) => ({ ...pet, photos: picks[index] }));
      const input: ProjectInput = {
        locale, theme: baseTheme(adventure), style, adventure, gift, idea: idea.trim() || undefined,
        pets: selectedPets.map(({ photos, ...pet }) => ({ ...pet, photoCount: photos.length })),
      };
      const form = new FormData();
      const identity = JSON.stringify(input);
      if (lastStory.current !== identity) requestId.current = undefined;
      lastStory.current = identity;
      requestId.current ??= crypto.randomUUID();
      form.append("id", requestId.current);
      form.append("project", identity);
      form.append("permission", permission ? "yes" : "no");
      form.append("attribution", JSON.stringify(browserAttribution()));
      selectedPets.forEach((pet, index) => pet.photos.forEach((photo, position) => form.append(`photo-${index}-${position}`, photo.file)));
      const response = await fetch("/api/preview", { method: "POST", body: form, signal: AbortSignal.timeout?.(90_000),
        headers: testRequested || adminPlan ? { "x-pawstory-admin-preview": "1" } : undefined });
      const output = await response.json() as { projectId?: string; error?: string; events?: BrowserEvent[] };
      if (!response.ok || !output.projectId) {
        if (response.status === 409) requestId.current = undefined;
        setError(output.error || "unavailable");
        return;
      }
      if (!testRequested && !adminPlan) {
        track("photo_uploaded", locale);
        void deliverPixel(output.events);
      }
      if (choice !== "comic" && (gift || withVideo)) {
        await saveSetup(output.projectId, { setup: movieSetup, enabled: true }).catch(() => undefined);
        if (handoff) void clearSetup(handoff).catch(() => undefined);
      }
      const url = `/${locale}/create?preview=${output.projectId}&offer=${choice}${testRequested || adminPlan ? "&test=bundle" : ""}${gift ? "&guided=1" : ""}`;
      if (filmPage) { router.push(url); return; }
      setProject(output.projectId);
      history.replaceState(null, "", url);
      requestAnimationFrame(() => heading.current?.focus());
    } catch { setError("network"); }
    finally { setSubmitting(false); }
  }

  async function submitOrder(event: FormEvent) {
    event.preventDefault();
    if (!project || submitting || !canChoose(selectedOffer) || (!adminTest && (!consent || coverState !== "ready"))) return;
    if (testRequested && !adminTest) return;
    if (startVideo && (!videoConfirmed || !validSetup(settings))) return;
    setError("");
    setSubmitting(true);
    try {
      let video: FilmChoice | undefined;
      let prepared: Blob | undefined;
      if (startVideo) {
        const { sound, customMotion, ...options } = settings;
        video = { ...options, id: project, music: sound.music, permission: true,
          ...(options.motion === "custom" && { customMotion: motionText(customMotion) }) };
        if (sound.music === "upload" && sound.upload) {
          try {
            const { prepareMusic } = await import("@/lib/client/custom-music");
            prepared = await prepareMusic(sound.upload, Number(settings.duration), new AbortController().signal);
          } catch { setError("badMusic"); return; }
        }
      }
      const order = { projectId: project, offer: selectedOffer, tier: selectedTier, dedication: selectedTier === "basic" ? "" : dedication, video };
      const response = await fetch(adminTest ? "/api/admin/comics" : "/api/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout?.(55_000),
        body: JSON.stringify(adminTest ? order : { ...order, email, consent }),
      });
      const result = await response.json() as { url?: string; error?: string; events?: BrowserEvent[] };
      if (!response.ok || !result.url) { setError(result.error || "unavailable"); return; }
      // An attempt rejected by an existing checkout must not discard or
      // replace the local soundtrack associated with the original order.
      if (video) {
        try { await saveSetup(project, { setup: settings, enabled: true, prepared }); }
        catch { if (prepared) { setError("storage"); return; } }
      } else {
        await clearSetup(project).catch(() => undefined);
      }
      if (!adminTest && result.url.startsWith("https://")) {
        track("checkout_started", locale, { tier: selectedTier, offer: selectedOffer });
        await deliverPixel(result.events);
      }
      location.assign(result.url);
    } catch { setError("network"); }
    finally { setSubmitting(false); }
  }

  const feedback = error && <p role="alert" className="studio-error">{movieMode && error === "photoLimit" ? cinema(locale, "pick") : error === "badMusic" || error === "storage" ? choices[error] : errorText(locale, error)}</p>;
  if ((movieMode && !progress) || (checkingAccess && !testMode)) return <div className="studio-page" role="status"><div className="studio-shell">{t("busy")}</div></div>;
  if (restoringVideo || testMode === "checking") return <main className="studio-page"><div className="studio-shell" role="status">{t("busy")}</div></main>;
  if (testRequested && (testMode === "signin" || testMode === "network" || error === "adminRequired" ||
    error === "notFound" || (preview?.status === "completed" && !adminTest))) {
    return <main className="studio-page"><div className="studio-shell narrow">
      <p className="studio-error" role="alert">{testMode === "network" ? t("network") : choices.adminRequired}</p>
      <a className="site-button" href={`/${locale}/admin`}>{t("adminDashboard")}</a>
    </div></main>;
  }
  if (project && preview?.status !== "completed") {
    const progress = preview?.progress ?? 0;
    const label = t(progress >= 85 ? "coverLayout" : progress >= 30 ? "previewWait" : progress ? "coverPhotos" : "coverQueued");
    const failed = preview?.status === "failed" || error === "notFound";
    return <main className="studio-page"><div className="studio-shell narrow">
      <div className="studio-heading">
        <h1 ref={heading} tabIndex={-1}>{failed ? t("uploadTitle") : t("previewWait")}</h1>
        {!failed && <p>{t("previewWaitNote")}</p>}
      </div>
      {!failed && <div className="studio-card" aria-live="polite"><p>{label}</p>
        <progress className="studio-progress" aria-label={label} value={progress || undefined} max={100} /></div>}
      {preview?.status === "failed" && <p className="studio-error" role="alert">{t("previewFailed")}</p>}
      {feedback}
      {failed && <button type="button" className="site-button" onClick={newPreview}>{t("startOver")}</button>}
      {preview && <PhotoDeletion key={project} locale={locale} endpoint={`/api/preview/${project}`} preview requested={preview.removalRequested}/>}
    </div></main>;
  }

  if (preview?.status === "completed") return <main className="studio-page"><div className="studio-shell">
    <section className="studio-cover-grid">
      {preview.cover && <div className="studio-book">
        <BookPreview title={preview.title ?? t("coverIntro")} label={t("openPreview")} closeLabel={t("closeBook")}
          cover={<Hardcover><Image onLoad={() => setCoverState("ready")} onError={() => setCoverState("error")} src={preview.cover} unoptimized width={900} height={1200} alt={preview.title ?? t("coverIntro")} /></Hardcover>}>
          <BookSpread
            left={<Image src={preview.cover} unoptimized width={900} height={1200} alt={preview.title ?? t("coverIntro")} />}
            right={<BookIntro title={preview.title ?? t("coverIntro")}>
              <p>{preview.intro}</p>
              {preview.style && <small>{styleName(locale, preview.style)}</small>}
            </BookIntro>}
          />
        </BookPreview>
      </div>}
      <div className="studio-heading">
        <h1 ref={heading} tabIndex={-1}>{preview.title}</h1>
        <p>{t("coverIntro")}</p>
        {coverState === "error" && <p role="alert" className="studio-error">{t("loadingCoverError")}</p>}
        {preview.intro && <div className="studio-excerpt">
          <strong>{t("storyExcerpt")}</strong><p>{preview.intro}</p>
          {!!preview.pets?.length && <>
            <small>{t("checkDetails")}</small>
            {preview.pets.map((pet, index) => <p key={index}><b>{pet.name}</b>{pet.habits && " · " + pet.habits}</p>)}
          </>}
        </div>}
        {preview.style && <p className="studio-note" style={{ marginTop: "12px" }}>{styleName(locale, preview.style)}</p>}
      </div>
    </section>
    {adminTest && preview.adminOrderId ? (
      <Link className="site-button" href={`/${locale}/orders/${preview.adminOrderId}`}>{t("openTestComic")} <ArrowRight size={16} aria-hidden="true"/></Link>
    ) : <form onSubmit={submitOrder}>
      <OfferReview compact={guidedReview && canChoose(offer)} title={[offerName(locale, selectedOffer),
        !adminTest && formatPrice(locale, selectedOffer), guide(locale, "extras")].filter(Boolean).join(" · ")}>
      <fieldset className="studio-options studio-offers studio-offer-options">
        <legend className="sr-only">{t(adminTest ? "adminComic" : "pricing")}</legend>
        {bookOffers.map(option => {
          const production = fulfillmentTier(option);
          const selectable = canChoose(option);
          const features = comicFeatures(locale, production, option);
          const details = [
            ...(option === "comic" ? [] : [`${features.video} · ${features.lengths}`]),
            features.reader, features.covers, ...features.extras,
          ];
          return <label className="studio-option plan" key={option}>
            <input type="radio" name="package" value={option} checked={selectedOffer === option} disabled={!selectable}
              onChange={() => chooseOffer(option)} />
            <span className="studio-plan-name">
              <strong>{offerName(locale, option)}</strong>
              {!adminTest && selectable && option === "bundle" && <span>{t("recommended")}</span>}
            </span>
            {!adminTest && <span className="studio-price">{formatPrice(locale, option)} <small>{t("payOnce")}</small></span>}
            <span className="studio-plan-spec">{features.pages} · {features.pets}</span>
            {selectable ? details.map(feature => (
              <span className="studio-plan-feature" key={feature}><Check size={15} aria-hidden="true" />{feature}</span>
            )) : <span className="studio-option-note">{t(preview.available[production] && preview.petCount > petLimits[option] ? "planPets" : "offerUnavailable")}</span>}
            {!adminTest && option === "bundle" && <strong className="offer-saving">{t("saveBoth").replace("{price}", formatUSD(locale, bundleSavings))}</strong>}
          </label>;
        })}
      </fieldset>
      </OfferReview>
      {canChoose(selectedOffer) && (hasVideo ? <>
        <p className="studio-note">{adminTest ? choices.adminNote : t("deliverySteps")}</p>
        <BundleVideo locale={locale} admin={adminTest} tier={selectedTier} project={project!} value={settings} enabled={startVideo}
          pets={preview.pets?.map(pet => pet.name) ?? [t("details")]} toggle={selectVideo}
          change={value => { setSetup(value); setVideoConfirmed(false); }} confirmed={videoConfirmed} confirm={setVideoConfirmed} />
      </> : !guidedReview && canChoose("bundle") && <button className="site-button secondary" type="button" onClick={() => chooseOffer("bundle")}>
        {adminTest ? t("adminBundle") : t("addFilm").replace("{price}", formatUSD(locale, addOnPrice))}
      </button>)}
      {canChoose(selectedOffer) ? <section className="studio-card">
        <div className="studio-fields">
          {adminTest ? <p className="studio-note">{t("adminTestNote")}</p> :
            <label className="studio-field"><span>{t("email")}</span><input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value.trimStart())} /><small className="studio-note">{t("checkoutLink")}</small></label>}
          {selectedTier !== "basic" && <div>
            <label className="studio-field"><span>{t("dedication")} <small>({t("optional")})</small></span>
              <input maxLength={200} value={dedication} onChange={(event) => setDedication(event.target.value)} />
            </label>
            {dedication.trim() && <blockquote className="studio-dedication">{dedication.trim()}</blockquote>}
          </div>}
        </div>
        <div className="studio-seller">
          <h2>{t("bundleReview")}</h2>
          <strong>{offerName(locale, selectedOffer)}{!adminTest && <> · {formatPrice(locale, selectedOffer)} · {t("payOnce")}</>}</strong>
          <p>{t("bundleBook")} · {comicFeatures(locale, selectedTier).pages}</p>
          {hasVideo && <p>{t("bundleVideo")} · {startVideo
            ? [t(adminTest ? "adminNow" : "bundleSummary"), choices[settings.duration], settings.story ? movieWord(locale, settings.story.voice) : choices[settings.motion], choices[settings.sound.music]].join(" · ")
            : t("bundleLater")}</p>}
          {!adminTest && <>
            <p>{t("digitalFormat")}</p>
            <p>{guide(locale, "delivery")}</p>
            <Link className="underline" href={`/${locale}/legal/contact#impressum`}>{t("sellerInfo")}</Link>
            {seller.map((line, index) => <span key={index}>{line}</span>)}
          </>}
        </div>
        {!adminTest && <>
          <label className="studio-checkbox"><input required type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span>{t("payConsent")}</span></label>
          <p className="studio-note">{t("taxNote")} <Link className="underline" href={`/${locale}/legal/terms`}>{t("terms")}</Link> · <Link className="underline" href={`/${locale}/legal/refunds`}>{t("refunds")}</Link></p>
          <PaymentOptions locale={locale} methods={methods} />
        </>}
        {feedback}
        <button type="submit" className="site-button" disabled={submitting || (!adminTest && coverState !== "ready") || (startVideo && !validSetup(settings))}>
          {!adminTest && <LockKeyhole size={16} aria-hidden="true"/>}
          {t(submitting ? "busy" : adminTest ? startVideo ? "adminBoth" : "generateTestComic" : "goCheckout")}
          {adminTest && <ArrowRight size={16} aria-hidden="true"/>}
        </button>
      </section> : <p className="studio-error">{t(adminTest ? "adminUnavailable" : "offerUnavailable")}</p>}
    </form>}
    <div className="studio-actions"><button className="site-button quiet" type="button" onClick={newPreview}>{t("startOver")}</button></div>
    <PhotoDeletion key={project} locale={locale} endpoint={`/api/preview/${project}`} preview requested={preview.removalRequested} onRequested={() =>
      setPreview({ ...preview, removalRequested: true, available: { basic: false, premium: false, ultimate: false } })}/>
  </div></main>;

  const upload = <>
        {!guided && !testRequested && <p className="studio-upload-price">{offerName(locale, draftOffer)} · {formatPrice(locale, draftOffer)} · {t("digitalFormat")}</p>}
        {pets.map((pet, index) => <section key={index} className="studio-card">
          {pets.length > 1 && <div className="studio-card-head"><h2>{t("petNumber").replace("{n}", String(index + 1))}</h2><button type="button" className="site-button quiet" disabled={processing !== undefined} onClick={() => {
            pet.photos.forEach(releasePhoto); setPets((current) => current.filter((_, i) => i !== index)); requestId.current = undefined;
          }}>{t("remove")}</button></div>}
          {capacity(index) > 0 && <><div className="studio-drop" data-compact={pet.photos.length > 0} data-dragging={dragging === index}
            onDragOver={(event) => { event.preventDefault(); setDragging(index); }}
            onDragLeave={() => setDragging(undefined)}
            onDrop={(event) => { event.preventDefault(); setDragging(undefined); void addPhotos(index, event.dataTransfer.files); }}>
            <span className="studio-drop-icon"><CloudUpload aria-hidden="true" size={24}/></span>
            <label className="site-button secondary">
              {processing === index ? t("analyzingPhotos") : pet.photos.length ? t("morePhotos") : t("addPhoto")}
              <input type="file" accept={photoTypes.join(",")} multiple className="sr-only" aria-label={t("addPhoto")} disabled={processing !== undefined}
                ref={input => readPicker(index, input)} onChange={event => readPicker(index, event.currentTarget)} />
            </label>
            <span className="studio-note">{t("photoFormats")} · {photoCount}/{maxCandidates}</span>
          </div>
          <label className="studio-camera"><Camera size={16} aria-hidden="true"/>{t("camera")}
            <input type="file" className="sr-only" aria-label={t("camera")} accept="image/*" capture="environment" disabled={processing !== undefined}
              ref={input => readPicker(index, input)} onChange={event => readPicker(index, event.currentTarget)} />
          </label></>}
          {pet.photos.length > 0 && <>
            <div className="studio-picks">
              <strong role="status"><Sparkles size={17} aria-hidden="true"/>{t("smartPicks")
                .replace("{picked}", String(picks[index].length)).replace("{total}", String(pet.photos.length))}</strong>
              {pet.photos.some(photo => photo.pinned) && <button type="button" disabled={processing !== undefined}
                onClick={() => setPrimary(index)}>{t("resetPicks")}</button>}
            </div>
            <p className="studio-note">{movieMode ? movieLabels[locale].photoNote : t("picksNote")}</p>
            <div className="studio-photo-grid">
              {pet.photos.map((photo, position) => {
                const selected = picks[index].includes(photo);
                const primary = picks[index][0] === photo;
                const label = primary ? t("mainPhoto") : selected ? t("pickedPhoto") : t("unusedPhoto");
                return <div key={photo.url} className="studio-photo" data-selected={selected}>
                  <button type="button" className="studio-photo-choice" aria-pressed={primary} disabled={processing !== undefined}
                    aria-label={`${t("makePrimary").replace("{number}", String(position + 1))} · ${label}`}
                    onClick={() => setPrimary(index, photo)}>
                    <Image unoptimized width={200} height={200} src={photo.url} alt={`${t("photos")} ${position + 1}`}/>
                    {selected && <span className="studio-photo-label" aria-hidden="true">{primary
                      ? <><Star size={14} fill="currentColor"/>{t("mainPhoto")}</>
                      : <Check size={16} strokeWidth={3}/>}</span>}
                  </button>
                  <button type="button" className="studio-photo-remove" disabled={processing !== undefined} aria-label={`${t("remove")} ${position + 1}`} onClick={() => {
                    releasePhoto(photo); updatePet(index, { photos: pet.photos.filter((item) => item !== photo) });
                  }}><X size={17} aria-hidden="true"/></button>
                </div>;
              })}
            </div>
          </>}
        </section>)}
        {!movieMode && pets.length < petLimits.premium && <div className="studio-actions">
          <button type="button" className="site-button secondary" disabled={processing !== undefined || capacity(-1) < 1} onClick={addPet}>
            <PawPrint size={17} aria-hidden="true"/>{t("addPet")}
          </button>
          <span className="studio-note">{capacity(-1) < 1 ? t("makeRoom") :
            [offerName(locale, nextOffer), comicFeatures(locale, fulfillmentTier(nextOffer), nextOffer).pets,
              !(testRequested || adminPlan) && formatPrice(locale, nextOffer)].filter(Boolean).join(" · ")}</span>
        </div>}
        <label className="studio-checkbox"><input required type="checkbox" checked={permission} onChange={(event) => setPermission(event.target.checked)} /><span>{guided ? guide(locale, "rights") : t("permissions")} <Link className="underline" href={`/${locale}/legal/privacy`}>{t("privacy")}</Link></span></label>
      </>;
  if (filmPage && progress) return <div className="studio-page guide-frame"><div className="studio-shell">
    <MovieGuide locale={locale} admin={movieAdmin} session={progress} restart={filmPage.restart}
      store={{ seller, methods, available: videoAvailable }} pet={pets[0]} update={p => updatePet(0,p)}
      lead={picks[0]?.[0]} permission={permission} adventure={adventure} choose={chooseAdventure}
      idea={idea} prompt={value => { setIdea(value); setError(""); }}
      busy={processing !== undefined} upload={upload} error={feedback}/>
  </div></div>;
  if (guided) {
    return <main className="studio-page guide-frame"><div className="studio-shell">
      <GuidedStory locale={locale} initial={offer} admin={adminPlan}
        enabled={enabled}
        pets={pets} update={updatePet} leads={picks.map(pick => pick[0])} permission={permission}
        adventure={adventure} choose={chooseAdventure} idea={idea} prompt={value => { setIdea(value); setError(""); }}
        busy={processing !== undefined || submitting} upload={upload} error={feedback}
        style={style} changeStyle={setStyle}
        classic={() => setGuided(false)}
        submit={(choice, gift) => void createPreview(choice, gift)} />
    </div></main>;
  }
  return <main className="studio-page"><div className="studio-shell">
    {(handoff || testRequested) && <p className="bundle-summary">{handoff
      ? t(testRequested ? "adminBundleSaved" : "bundleSaved") : t(offer === "comic" ? "testBook" : "adminBundle") + " · " + t("adminTestNote")}</p>}
    <ol className="studio-steps">
      {stepLabels.map((label, index) => <li key={label}>
        {index < step ? <button type="button" onClick={() => move(index)}>{t(label)} <CircleCheck size={14} aria-hidden="true"/></button>
          : <span className="studio-step-label" aria-current={index === step ? "step" : undefined}>{t(label)}</span>}
      </li>)}
    </ol>
    <div className="studio-heading"><h1 ref={heading} tabIndex={-1}>{t(step === 1 && pets.length > 1 ? "castTitle" : stepTitles[step])}</h1><p>{t(step === 1 && pets.length > 1 ? "castSubtitle" : stepDescriptions[step])}</p></div>
    <form onSubmit={continueWizard}>
      {step === 0 && upload}
      {step === 1 && handoff && pets.length === 1 && <div className="studio-actions">
        <button type="button" className="site-button secondary" onClick={addPet}>
          <PawPrint size={17} aria-hidden="true" />{t("addPet")}
        </button>
        <span className="studio-note">{offerName(locale, draftOffer)} · {comicFeatures(locale, fulfillmentTier(draftOffer), draftOffer).pets}</span>
      </div>}
      {step === 1 && pets.map((pet, index) => <section className="studio-card" key={index}>
        {pets.length > 1 && <h2 className="studio-pet-heading">
          {picks[index]?.[0] && <Image unoptimized src={picks[index][0].url} alt="" width={56} height={56} />}
          {t("petNumber").replace("{n}", String(index + 1))}
        </h2>}
        <div className="studio-fields">
          <label className="studio-field"><span>{t("name")}</span><input name="pet-name" value={pet.name} required maxLength={35} onChange={(event) => updatePet(index, { name: event.target.value })} /></label>
          <label className="studio-field"><span>{t("species")}</span><select value={pet.species} onChange={(event) => updatePet(index, { species: event.target.value as PetInput["species"] })}><option value="dog">{t("dog")}</option><option value="cat">{t("cat")}</option></select></label>
          <PetExtras group={pets.length > 1} label={t("profileExtras")}>
            {(["breed","gender","age","activity","food","toy","owner","habits","memory"] as const).map((field) => <label key={field} className={`studio-field${field === "habits" || field === "memory" ? " wide" : ""}`}>
              <span>{field === "toy" || field === "owner" ? movieWord(locale, field) : t(field)} <small>({t("optional")})</small></span>
              {field === "habits" || field === "memory" ? <textarea rows={2} maxLength={field === "habits" ? 240 : 300} value={pet[field] ?? ""} onChange={(event) => updatePet(index, { [field]: event.target.value })}/>
                : <input maxLength={{ breed: 55, gender: 40, age: 30, activity: 100, food: 70, toy: 60, owner: 35 }[field]} value={pet[field] ?? ""} onChange={(event) => updatePet(index, { [field]: event.target.value })}/>}
            </label>)}
            <fieldset className="studio-traits">
              <legend>{t("personality")}</legend><small className="studio-note">{t("traitHelp")}</small>
              <div className="studio-trait-grid">{traits.map((trait) => {
                const selected = pet.traits.includes(trait);
                return <button type="button" className="studio-chip" key={trait} aria-pressed={selected} disabled={!selected && pet.traits.length === 5} onClick={() =>
                  updatePet(index, { traits: selected ? pet.traits.filter((item) => item !== trait) : [...pet.traits, trait] })}>{traitName(locale, trait)}</button>;
              })}</div>
            </fieldset>
          </PetExtras>
        </div>
      </section>)}
      {step === 2 && <IdeaField locale={locale} value={idea} adventure={adventure}
        change={value => { setIdea(value); setError(""); requestId.current = undefined; }}
        onPromptOnly={() => chooseAdventure("original")} onInvalid={() => setError("chooseStory")} />}
      {(step === 2 || step === 3) && <fieldset className="studio-options">
        <legend className="sr-only">{t(stepLabels[step])}</legend>
        {step === 2 ? storyChoices.map((choice) => {
          const theme = baseTheme(choice);
          const label = choice === theme ? themeName(locale, theme) : adventureName(locale, choice);
          return <ArtOption key={choice} choice={choice} label={label} note={t("example")} name="adventure"
            selected={adventure === choice} onSelect={() => chooseAdventure(choice)}>
            {choice === theme ? <AdventureCover theme={theme} locale={locale} compact /> :
              <span className="ps-theme-image" aria-hidden="true"><Hardcover>
                <Image src={conceptArt(choice)} alt="" fill sizes="(max-width: 640px) 27vw, 168px" />
                <span className="ps-book-title">{label}</span>
              </Hardcover></span>}
          </ArtOption>;
        }) : styles.map((choice) => <ArtOption key={choice} choice={choice} label={styleName(locale, choice)} note={t("example")} name="art-style" selected={style === choice} onSelect={() => {
          setStyle(choice); requestId.current = undefined;
        }} />)}
      </fieldset>}
      {step === 3 && !enabled && <p className="studio-error">{t("unavailable")}</p>}
      {feedback}
      <div className="studio-footer">
        {step > 0 && <button className="site-button quiet" type="button" disabled={submitting} onClick={() => move(step - 1)}><ArrowLeft size={16} aria-hidden="true"/>{t("back")}</button>}
        <button className="site-button" type="submit" disabled={submitting || processing !== undefined || (step === 3 && !enabled)}>
          {submitting ? t("busy") : step === 3 ? t("generate") : t("next")} <ArrowRight size={16} aria-hidden="true"/>
        </button>
      </div>
    </form>
    <p className="studio-disclosure"><LockKeyhole size={15} aria-hidden="true"/>{t("photoPrivate")}</p>
  </div></main>;
}

function OfferReview({ title, compact, children }: { title: string; compact: boolean; children: ReactNode }) {
  if (!compact) return children;
  return <details className="story-drawer"><summary>{title}</summary>{children}</details>;
}

function ArtOption({ choice, label, note, name, selected, onSelect, children }: {
  choice: string; label: string; note: string; name: string; selected: boolean; onSelect: () => void;
  children?: React.ReactNode;
}) {
  return <label className="studio-option art">
    <input type="radio" name={name} value={choice} checked={selected} onChange={onSelect}/>
    {children ?? <span className="studio-option-art"><Image src={`/art/${choice}.webp`} alt="" fill sizes="(max-width: 600px) 46vw, 320px"/></span>}
    <span className="studio-option-label">{label}<span className="studio-option-note">{note}</span></span>
  </label>;
}
