"use client";

import Image from "next/image";
import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, CakeSlice, Check, Clapperboard, HardDrive, Heart, House, Info, Leaf, Moon, PawPrint, RefreshCw, RotateCcw, Sparkles, Users } from "lucide-react";
import { formatUSD, traits, usdPrices, type Locale, type PetInput } from "@/lib/core";
import { guide, type GuideLabel } from "@/lib/guide-copy";
import { cinema, type CinemaLabel } from "@/lib/cinema-copy";
import { phrase, traitName, type PhraseKey } from "@/lib/messages";
import { storyChoices, newProfile, occasions, recipients, validStory, isActiveAdventure, type Adventure, type GiftDetails, type MovieProfile } from "@/lib/movie";
import { featuredFilms, filmTitle, findFilm, fitsPet, archivedFilms, type ConceptId } from "@/lib/occasion-films";
import { type MovieExtras } from "@/lib/movie-extras";
import { adventureName, movieTitle, movieWord } from "@/lib/movie-copy";
import { editorText } from "@/lib/marketing/video-editor";
import { IdeaField } from "./story-controls";
import { PhotoPoster } from "./photo-poster";
import { VideoStarter, type VideoStore } from "./bundle-video";
import { VideoMaker } from "./video-maker";
import { StoryTrailer } from "@/components/marketing/story-trailer";
import { videoCopy } from "@/lib/marketing/video-copy";
import { StoryShelf } from "./story-shelf";
import type { PetLook } from "@/lib/pet-look";
import { BreedPicker } from "./breed-picker";
import { LookPicker } from "./pet-look";
import { ExtraPicker } from "./movie-basket";
import { movieSteps as steps, type MovieProgress, type MovieReview, type ProgressSession } from "@/lib/client/movie-progress";

const icons = { myself: PawPrint, partner: Heart, family: House, friend: Users, celebration: CakeSlice, memorial: Leaf, adoption: House, everyday: Sparkles, halloween: Moon, other: Clapperboard };
const clean = (value: string) => value.replace(/[<>\r\n]/g, " ");
type Pet = Omit<PetInput, "photoCount">;
type Props = {
  locale: Locale; admin?: string; store: VideoStore; busy: boolean;
  session: ProgressSession; restart: () => void; pet: Pet & { photos: MovieProgress["pet"]["photos"] };
  update: (changes: Partial<Pet>) => void; lead?: { file: File; url: string };
  permission: boolean; upload: ReactNode; error: ReactNode;
  adventure?: Adventure; choose: (choice: Adventure | undefined) => void; idea: string; prompt: (idea: string) => void;
};

// Keep the photo and answers in MovieGuide and Wizard if a single question
// fails. A full-page GET from the framework's reload form drops ?offer=video.
class MovieQuestion extends Component<{
  locale: Locale; children: ReactNode; back: ReactNode; onContinue?: () => void;
}, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    const { locale, children, back, onContinue } = this.props;
    if (this.state.failed) return <div className="cinema-actions">
      <p className="story-help" role="alert">{cinema(locale, "stepError")}</p>
      <button type="button" className="cinema-next" onClick={() => this.setState({ failed: false })}>
        <RefreshCw size={16} aria-hidden="true"/>{cinema(locale, "retryStep")}
      </button>
      {back}
    </div>;
    return <form onSubmit={event => { event.preventDefault(); onContinue?.(); }}>{children}</form>;
  }
}

export function MovieGuide({ locale, admin, store, session, restart, busy, pet, update, lead, permission, upload, error, adventure, choose, idea, prompt }: Props) {
  const saved = session.storage?.saved;
  const [position, setPosition] = useState(saved ? steps.indexOf(saved.step) : 0);
  const [recipient, setRecipient] = useState<GiftDetails["recipient"] | undefined>(saved?.recipient);
  const [occasion, setOccasion] = useState<GiftDetails["occasion"] | undefined>(saved?.occasion);
  const [concept, setConcept] = useState<ConceptId | undefined>(saved?.concept);
  const [gender, setGender] = useState<MovieProfile["gender"]>(saved?.gender);
  const [birthDate, setBirthDate] = useState(saved?.birthDate ?? "");
  const [breed, setBreed] = useState(saved?.breed ?? "");
  const [look, setLook] = useState<PetLook>(saved?.look ?? {});
  const [message, setMessage] = useState(saved?.message ?? "");
  const [customScene, setCustomScene] = useState(saved?.customScene ?? false);
  const [changing, changePhoto] = useState(saved?.changing ?? false);
  const [extras, setExtras] = useState<MovieExtras>(saved?.extras ?? { photos: false, films: [] });
  const [review, setReview] = useState<MovieReview | undefined>(saved?.review);
  const [touched, setTouched] = useState(!!saved);
  const [locked, setLocked] = useState(false);
  const [finished, setFinished] = useState(false);
  const [written, setWritten] = useState<MovieProgress | null>();
  const [clearing, setClearing] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const key = steps[position];
  const snapshot = useMemo<MovieProgress>(() => ({
    step:key, customScene, changing, recipient, occasion, concept, idea, permission, gender, birthDate,
    adventure:adventure && isActiveAdventure(adventure) ? adventure : undefined,
    breed, look, message, extras, review,
    pet: { species:pet.species, name:pet.name, traits:pet.traits, habits:pet.habits, memory:pet.memory,
      photos:pet.photos.map(({ file, quality, pinned }) => ({ file, quality, pinned })) },
  }), [key, customScene, changing, recipient, occasion, adventure, concept, idea, permission, gender, birthDate, breed,
    look, message, extras, review, pet]);
  useEffect(() => {
    if (!session.storage || !touched || finished || clearing) return;
    let active = true;
    void session.storage.write(snapshot).then(
      () => { if (active) setWritten(snapshot); },
      () => { if (active) setWritten(null); }
    );
    return () => { active = false; };
  }, [session, touched, snapshot, finished, clearing]);
  const finish = useCallback(async () => {
    setFinished(true);
    await session.storage?.remove().catch(() => setWritten(null));
  }, [session]);
  const name = pet.name.trim();
  const t = (id: PhraseKey) => phrase(locale, id);
  const g = (id: GuideLabel) => guide(locale, id).replace("{pet}", () => name);
  const c = (id: CinemaLabel) => cinema(locale, id, name);
  const writing = key === "story" && customScene;
  const title = writing ? c("action") : key === "about" ? c(pet.species === "dog" ? "dogAbout" : "catAbout")
    : key === "breed" || key === "look" || key === "onSet" || key === "extras" || key === "summary" ? c(key) : g(key);
  const progressLabel = admin
    ? key === "onSet" ? c("adminPreview") : t("adminTestNote")
    : key === "extras" || key === "summary" ? t("payOnce") : g("free");
  const status = !session.storage || written === null ? "saveFailed" : written === snapshot ? "savedHere" : "saving";
  async function startOver() {
    if (busy || locked || clearing || !window.confirm(c("confirmReset"))) return;
    setClearing(true);
    try {
      await session.storage?.remove();
      restart();
    } catch {
      setClearing(false);
      setWritten(null);
    }
  }
  const selected = findFilm(concept);
  const storyCover = archivedFilms.find(f => f.id === concept);
  const coverPath = storyCover ? "/cinema/" + storyCover.id : "/teasers/" + pet.species + "/" + (concept ?? "star");
  const gift = recipient && occasion && { recipient, occasion, message: message.trim() };
  const profile: MovieProfile = { ...newProfile(locale), style: "realistic", look: Object.values(look).some(Boolean) ? look : undefined, adventure: adventure ?? "original", idea, name, gift, gender,
    concept, birthDate: birthDate || undefined, breed: breed.trim() || undefined, species: pet.species,
    personality: [pet.habits, ...pet.traits.map(trait => traitName(locale, trait))].filter(Boolean).join(", ").slice(0,100),
    memory: pet.memory ?? "" };
  const ready = !busy && (key === "story" ? validStory(adventure, idea) : key === "photo" ? !!lead && permission : key === "about" ? !!name : true);
  const today = new Date().toISOString().slice(0,10);
  const autoNext = key === "species" || key === "recipient" || key === "occasion";
  const current = position + 1;
  const count = steps.length;
  // Keep browser navigation and the on-screen Back button on the same history.
  // A stale forward entry must never skip an answer removed by the customer.
  const lastAllowed = !lead || !permission ? steps.indexOf("photo") : !occasion ? steps.indexOf("occasion")
    : !validStory(adventure, idea) ? steps.indexOf("story") : !recipient ? steps.indexOf("recipient")
    : !name ? steps.indexOf("about") : count - 1;
  function go(step: number, editPhoto = false) {
    if (busy || step < 0 || step >= count) return;
    if (editPhoto) setReview(prev => prev && { ...prev, replacement:undefined });
    history.pushState({ movieQuestion: step, movieDraft:session.id, movieBack:true, editPhoto }, "");
    setTouched(true);
    changePhoto(editPhoto);
    setPosition(step);
  }
  // These are step markers only. Providing a URL here can cancel an in-flight language change.
  useEffect(() => {
    const entry = history.state;
    if (entry?.movieDraft !== session.id || entry.movieQuestion !== position) {
      history.replaceState({ movieQuestion:position, movieDraft:session.id, editPhoto:changing }, "");
    }
  }, [session.id, position, changing]);
  function previous() {
    if (history.length > 1 && history.state?.movieDraft === session.id && history.state.movieBack) {
      history.back();
      return;
    }
    // A reopened tab has no prior wizard entries. Never send Back to an unrelated site.
    const step = changing && lead && permission ? steps.indexOf("onSet") : Math.max(0,position - 1);
    history.replaceState({ movieQuestion:step, movieDraft:session.id }, "");
    changePhoto(false);
    setPosition(step);
  }
  useEffect(() => {
    const navigate = (event: PopStateEvent) => {
      const n = event.state?.movieQuestion;
      if (event.state?.movieDraft !== session.id || !Number.isInteger(n) || n < 0) return;
      changePhoto(n === steps.indexOf("photo") && !!event.state.editPhoto && lastAllowed >= steps.indexOf("onSet"));
      setPosition(Math.min(n, lastAllowed));
    };
    window.addEventListener("popstate", navigate);
    return () => window.removeEventListener("popstate", navigate);
  }, [lastAllowed, session.id]);
  const initial = useRef(!saved);
  useEffect(() => {
    if (initial.current) { initial.current = false; return; }
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [position]);
  function select(choice: Adventure, id?: ConceptId) {
    choose(choice);
    setConcept(id);
    setExtras(prev => ({ ...prev, films: prev.films.filter(f => f !== id) }));
  }
  function writeScene() {
    select("original");
    setCustomScene(true);
    if (key === "occasion") {
      if (occasion !== "other") setReview(undefined);
      setOccasion("other");
      go(position + 1);
    } else {
      top.current?.focus({ preventScroll: true });
      top.current?.scrollIntoView({ block: "start" });
    }
  }
  const next = () => {
    if (!ready) return;
    if (changing && key === "photo") previous();
    else go(position + 1);
  };
  const draft = lead && { tier: "short" as const, photo: lead, profile, extras, review,
    back: previous, saveReview:setReview, lock:setLocked, finish };
  const back = <button className="cinema-back" type="button" disabled={busy || locked} onClick={previous}>
    <ArrowLeft size={16}/>{t("back")}</button>;

  return <div className="story-guide cinema" data-question={key} ref={top} tabIndex={-1}>
    <div className="story-progress">
      <span key={progressLabel}><Clapperboard size={16} aria-hidden="true"/>{progressLabel}</span>
      <strong role="status" aria-live="polite" aria-atomic="true">
        {c("step")} <b key={key} translate="no">{current + " / " + count}</b>
      </strong>
      <progress aria-label={title} value={current} max={count}/>
    </div>
    {touched && !finished && <div className="cinema-save" data-save={status}>
      <span key={status}><HardDrive size={15} aria-hidden="true"/>{c(status)}</span>
      <button type="button" disabled={busy || locked || clearing} onClick={startOver}>
        <RotateCcw size={14} aria-hidden="true"/>{c("startOver")}
      </button>
    </div>}
    <h2 key={"heading-"+key} className="story-question">{title}</h2>
    {key === "summary" && draft ? admin && !extras.comic ? <>
      {back}<VideoMaker locale={locale} text={editorText(locale)} adminTest={admin} tier="short" started={false} sample={null} guided={draft} />
    </> : <VideoStarter locale={locale} admin={!!admin} store={store} sample={null} guided={draft}/> :
    <MovieQuestion key={key} locale={locale} back={position > 0 && back} onContinue={autoNext ? undefined : next}>
      {key === "species" && <p className="cinema-look"><Clapperboard size={16}/>{movieWord(locale, "real")}</p>}
      {key === "species" && <div className="cinema-stars">
        {(["dog","cat"] as const).map(id => <button key={id} type="button" data-species={id} onClick={() => {
          if (pet.species !== id) {
            if (selected && !fitsPet(selected, id)) select("original");
            setBreed("");
            setLook({});
            update({ species: id });
          }
          go(position + 1);
        }}>
          <Image src={id === "dog" ? "/cinema/pup-pond.webp" : "/cinema/kit-rose.webp"} width={480} height={600} alt="" unoptimized priority/>
          <span>{t(id)}<ArrowRight size={19} aria-hidden="true"/></span>
        </button>)}
      </div>}
      {(key === "photo" || key === "recipient") && adventure && adventure !== "original" && <p className="story-picked">
        <Image unoptimized src={coverPath + ".webp"} alt="" width={44} height={44}/>{selected ? filmTitle(locale, selected) : adventureName(locale, adventure)}
      </p>}
      {(key === "recipient" || key === "occasion") && <div className="story-answers">
        {(key === "recipient" ? recipients : occasions).map(id => {
          const Icon = icons[id];
          return <button type="button" key={id} data-answer={id} aria-pressed={id === (key === "recipient" ? recipient : occasion)}
            onClick={() => {
              if (id === "myself" || id === "partner" || id === "family" || id === "friend") setRecipient(id);
              else {
                setCustomScene(false);
                if (adventure === "original" || (occasion && id !== occasion && concept)) {
                  // A previous prompt or a different occasion must not silently choose a story.
                  choose(undefined);
                  setConcept(undefined);
                }
                if (occasion !== id) setReview(undefined);
                setOccasion(id);
              }
              go(position + 1);
            }}><Icon/>{g(id)}<ArrowRight size={17}/></button>;
        })}
      </div>}
      {key === "occasion" && <button className="cinema-own" type="button" data-own-idea onClick={writeScene}>
        <Sparkles size={18}/>{c("own")}<ArrowRight size={17}/>
      </button>}
      {key === "story" && occasion && <StoryTrailer compact locale={locale} title={videoCopy[locale].sample}
        watch={movieWord(locale,"real")} close={c("closePreview")}/>}
      {key === "story" && occasion && writing && <>
        <p className="story-help">{c("tip")}</p>
        <IdeaField locale={locale} adventure="original" value={idea} change={prompt} onPromptOnly={() => select("original")}/>
      </>}
      {key === "story" && occasion && !writing && <>
        <p className="story-help">{c("watch")}</p>
        <button className="cinema-own" type="button" data-own-idea onClick={writeScene}>
          <Sparkles size={18}/>{c("own")}<ArrowRight size={17}/>
        </button>
        <StoryShelf locale={locale} species={pet.species} films={featuredFilms(pet.species, occasion)}
          select={film => { select(film.adventure, film.id); go(position + 1); }}/>
        <p className="cinema-info">{c("previewInfo")}</p>
        <details className="story-drawer" open>
          <summary>{g("more")}</summary>
          <div className="studio-trait-grid">{storyChoices.map(id => <button key={id}
            className="studio-chip" type="button" data-adventure={id} aria-pressed={!selected && adventure === id} onClick={() => select(id)}>{adventureName(locale, id)}</button>)}</div>
          <IdeaField locale={locale} adventure={adventure} value={idea} change={prompt} onPromptOnly={() => select("original")}/>
        </details>
      </>}
      {key === "photo" && <><p className="story-help">{c("pick")}</p>{upload}</>}
      {key === "about" && <>
        <label className="studio-field">{g("name")}<input name="pet-name" maxLength={35} required autoComplete="off" value={pet.name}
          placeholder={t("name")} onChange={e => update({ name: clean(e.target.value) })}/></label>
        <div className="story-answers">{(["boy","girl"] as const).map(id => <button key={id} type="button"
          data-gender={id} aria-pressed={gender === id} onClick={() => setGender(gender === id ? undefined : id)}>
          <PawPrint/>{c(id)}{gender === id && <Check/>}</button>)}</div>
        <label className="studio-field">{c("born")} · {t("optional")}
          <input type="date" name="birthday" min="1900-01-01" max={today} value={birthDate} onChange={e => setBirthDate(e.target.value)}/>
        </label>
      </>}
      {key === "breed" && <BreedPicker locale={locale} species={pet.species} value={breed} change={setBreed}/>}
      {key === "look" && <LookPicker species={pet.species} locale={locale} name={name} value={look} change={setLook}/>}
      {key === "personality" && <>
        <p className="story-help">{t("optional")}</p>
        <div className="studio-trait-grid">{traits.map(trait => {
          const picked = pet.traits.includes(trait);
          return <button type="button" className="studio-chip" key={trait} aria-pressed={picked} disabled={!picked && pet.traits.length >= 5}
            onClick={() => update({ traits: picked ? pet.traits.filter(item => item !== trait) : [...pet.traits,trait] })}>{traitName(locale, trait)}</button>;
        })}</div>
        <label className="studio-field">{t("habits")}<input name="habits" maxLength={100} value={pet.habits ?? ""} onChange={e => update({ habits: clean(e.target.value) })}/></label>
        <label className="studio-field">{g("memory")}<textarea rows={2} name="memory" maxLength={200} value={pet.memory ?? ""} onChange={e => update({ memory: clean(e.target.value) })}/></label>
        <label className="studio-field">{g("message")}<textarea rows={2} name="message" maxLength={200} value={message} onChange={e => setMessage(clean(e.target.value))}/>
          <small>{g("privateNote")}</small>
        </label>
      </>}
      {key === "onSet" && lead && <article className="cinema-poster">
        <div className="cinema-print">
          <span>{c("preview")}</span>
          <Image unoptimized width={600} height={750} src={lead.url} alt={name} />
          <button type="button" onClick={() => go(steps.indexOf("photo"), true)}><RefreshCw size={13}/>{c("change")}</button>
        </div>
        <div className="cinema-copy">
          <h3>{movieTitle(profile)}</h3>
          {idea.trim() && <p className="cinema-idea">{idea.trim()}</p>}
          <div className="cinema-poster-price">
            <span>{t("payOnce")}</span>
            <strong>{formatUSD(locale, usdPrices.video)}</strong>
          </div>
          {admin && <p className="cinema-admin-note"><Info size={17} aria-hidden="true"/>{c("adminPriceNote")}</p>}
          <ul>
            {[c("starring"), movieWord(locale, "real"), t("videoExtras"), c("gift"), c("downloadFormat")].map(benefit =>
              <li key={benefit}><Check size={17} aria-hidden="true"/>{benefit}</li>)}
          </ul>
        </div>
        <PhotoPoster cast={[{ name, src: lead.url }]} locale={locale} story={profile.adventure} customTitle={movieTitle(profile)} downloadOnly/>
      </article>}
      {key === "extras" && lead && <ExtraPicker locale={locale} profile={profile} photo={lead.url} value={extras} change={setExtras} admin={!!admin}/>}
      {error}
      <div className="cinema-actions">
        {!autoNext && <button className="cinema-next" disabled={!ready} type="submit">
          {busy ? t("busy") : key === "personality" ? g("reveal") : t("next")}<ArrowRight size={18}/></button>}
        {position > 0 && back}
      </div>
    </MovieQuestion>}
  </div>;
}
