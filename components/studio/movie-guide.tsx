"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, CakeSlice, Cat, Check, Clapperboard, Dog, Heart, House, Leaf, Moon, Pause, PawPrint, Play, RefreshCw, Search, Sparkles, Users } from "lucide-react";
import { formatUSD, traits, usdPrices, type Locale, type PetInput } from "@/lib/core";
import { guide, type GuideLabel } from "@/lib/guide-copy";
import { cinema, type CinemaLabel } from "@/lib/cinema-copy";
import { phrase, traitName, type PhraseKey } from "@/lib/messages";
import { adventures, newProfile, occasions, recipients, validStory, type Adventure, type GiftDetails, type MovieProfile } from "@/lib/movie";
import { filmTitle, findFilm, occasionFilms, type ConceptId, type FilmConcept } from "@/lib/occasion-films";
import { type MovieExtras } from "@/lib/movie-extras";
import { adventureName, movieTitle } from "@/lib/movie-copy";
import { editorText } from "@/lib/marketing/video-editor";
import { conceptArt, IdeaField } from "./story-controls";
import { PhotoPoster } from "./photo-poster";
import { VideoStarter, type VideoStore } from "./bundle-video";
import { VideoMaker } from "./video-maker";
import { ExtraPicker } from "./movie-basket";

const steps = ["recipient", "occasion", "story", "photo", "species", "about", "breed", "personality", "onSet", "extras", "summary"] as const;
const icons = { myself: PawPrint, partner: Heart, family: House, friend: Users, celebration: CakeSlice, memorial: Leaf, adoption: House, everyday: Sparkles, halloween: Moon, other: Clapperboard };
const breeds = {
  dog: ["Akita", "Australian Shepherd", "Beagle", "Bernese Mountain Dog", "Bichon Frisé", "Border Collie", "Boston Terrier", "Boxer", "Bulldog", "Cane Corso", "Cavalier King Charles Spaniel", "Chihuahua", "Chow Chow", "Cocker Spaniel", "Corgi", "Dachshund", "Dalmatian", "Doberman", "French Bulldog", "German Shepherd", "Golden Retriever", "Goldendoodle", "Great Dane", "Greyhound", "Havanese", "Husky", "Jack Russell Terrier", "Labrador Retriever", "Maltese", "Pomeranian", "Poodle", "Pug", "Rottweiler", "Samoyed", "Schnauzer", "Shiba Inu", "Shih Tzu", "Staffordshire Bull Terrier", "Yorkshire Terrier"],
  cat: ["Abyssinian", "American Shorthair", "Bengal", "Birman", "Bombay", "British Shorthair", "Chartreux", "Devon Rex", "Egyptian Mau", "European Shorthair", "Maine Coon", "Manx", "Munchkin", "Norwegian Forest", "Persian", "Ragdoll", "Russian Blue", "Savannah", "Scottish Fold", "Siamese", "Siberian", "Sphynx", "Turkish Angora"],
};
const localBreeds = {
  en: ["",""], de: ["Deutscher Schäferhund|Dackel|Französische Bulldogge|Pudel|Mops|Berner Sennenhund","Europäisch Kurzhaar|Britisch Kurzhaar|Perserkatze|Siamkatze"],
  fr: ["Berger allemand|Berger australien|Caniche|Bouledogue français|Teckel|Carlin","Européen|Persan|Siamois|Bleu russe"],
  "pt-br": ["Pastor alemão|Pastor australiano|Buldogue francês|Dálmata|Dogue alemão","Persa|Siamês|Pelo curto brasileiro|Azul russo"],
  es: ["Pastor alemán|Pastor australiano|Bulldog francés|Dálmata|Gran danés|Salchicha|Caniche","Siamés|Persa|Azul ruso|Común europeo"],
};
const clean = (value: string) => value.replace(/[<>\r\n]/g, " ");
type Pet = Omit<PetInput, "photoCount">;
type Props = {
  locale: Locale; admin?: string; store: VideoStore; busy: boolean; pet: Pet;
  update: (changes: Partial<Pet>) => void; lead?: { file: File; url: string };
  permission: boolean; upload: ReactNode; error: ReactNode;
  adventure?: Adventure; choose: (choice: Adventure) => void; idea: string; prompt: (idea: string) => void;
};

function Teaser({ locale, film, recommended, select }: { locale: Locale; film: FilmConcept; recommended: boolean; select: () => void }) {
  const media = useRef<HTMLVideoElement>(null);
  const [playing, play] = useState(false);
  const [failed, fail] = useState(false);
  const title = filmTitle(locale, film);
  function toggle() {
    const video = media.current;
    if (!video) return;
    if (!video.paused) return video.pause();
    video.closest(".cinema-grid")?.querySelectorAll("video").forEach(item => { if (item !== video) item.pause(); });
    void video.play().catch(() => fail(true));
  }
  return <article>
    <button type="button" className="cinema-preview" aria-label={cinema(locale, playing ? "pause" : "play") + " · " + title} onClick={toggle}>
      <video ref={media} muted playsInline preload="none" aria-hidden="true" src={"/teasers/" + film.id + ".mp4"}
        poster={"/teasers/" + film.id + ".webp"} onPlay={() => play(true)} onPause={() => play(false)}/>
      {recommended && <small>{phrase(locale, "recommended")}</small>}
      <span>{playing ? <Pause/> : <Play/>}</span>
    </button>
    {failed && <small role="alert">{phrase(locale, "network")}</small>}
    <h3>{title}</h3>
    <button className="cinema-create" type="button" data-film={film.id} onClick={select}>
      {cinema(locale, "create")}<ArrowRight size={15}/>
    </button>
  </article>;
}

export function MovieGuide({ locale, admin, store, busy, pet, update, lead, permission, upload, error, adventure, choose, idea, prompt }: Props) {
  const [position, setPosition] = useState(0);
  const [recipient, setRecipient] = useState<GiftDetails["recipient"]>();
  const [occasion, setOccasion] = useState<GiftDetails["occasion"]>();
  const [concept, setConcept] = useState<ConceptId>();
  const [gender, setGender] = useState<MovieProfile["gender"]>();
  const [birthDate, setBirthDate] = useState("");
  const [breed, setBreed] = useState("");
  const [message, setMessage] = useState("");
  const [changing, changePhoto] = useState(false);
  const [extras, setExtras] = useState<MovieExtras>({ photos: false, films: [] });
  const top = useRef<HTMLDivElement>(null);
  const key = steps[position];
  const name = pet.name.trim();
  const t = (id: PhraseKey) => phrase(locale, id);
  const g = (id: GuideLabel) => guide(locale, id).replace("{pet}", () => name);
  const c = (id: CinemaLabel) => cinema(locale, id, name);
  const title = key === "about" || key === "breed" || key === "onSet" || key === "extras" || key === "summary" ? c(key) : g(key);
  const selected = findFilm(concept);
  const gift = recipient && occasion && { recipient, occasion, message: message.trim() };
  const profile: MovieProfile = { ...newProfile(locale), adventure: adventure ?? "original", idea, name, gift, gender,
    concept, birthDate: birthDate || undefined, breed: breed.trim() || undefined, species: pet.species,
    personality: [pet.habits, ...pet.traits.map(trait => traitName(locale, trait))].filter(Boolean).join(", ").slice(0,100),
    memory: pet.memory ?? "" };
  const ready = !busy && (key === "story" ? validStory(adventure, idea) : key === "photo" ? !!lead && permission : key === "species" ? !!name : true);
  const today = new Date().toISOString().slice(0,10);
  const breedOptions = [...localBreeds[locale === "es-es" ? "es" : locale][pet.species === "dog" ? 0 : 1].split("|").filter(Boolean), ...breeds[pet.species]];
  function go(step: number, push = true) {
    if (busy) return;
    if (push) history.pushState({ movieQuestion: step }, "", location.href);
    else history.replaceState({ movieQuestion: step }, "", location.href);
    setPosition(step);
  }
  useEffect(() => {
    const back = (event: PopStateEvent) => {
      const n = event.state?.movieQuestion;
      changePhoto(false);
      setPosition(prev => Number.isInteger(n) && n >= 0 ? Math.min(prev,n) : 0);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  useEffect(() => {
    if (!position && !history.state?.movieQuestion) return;
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start" });
  }, [position]);
  function select(choice: Adventure, id?: ConceptId) {
    choose(choice);
    setConcept(id);
    setExtras(prev => ({ ...prev, films: prev.films.filter(f => f !== id) }));
  }
  const next = () => {
    if (!ready) return;
    go(changing && key === "photo" ? steps.indexOf("onSet") : position + 1);
    changePhoto(false);
  };
  const draft = lead && { tier: "short" as const, photo: lead, profile, extras, back: () => go(position - 1, false) };
  const back = <button className="cinema-back" type="button" disabled={busy} onClick={() => { changePhoto(false); go(position - 1, false); }}>
    <ArrowLeft size={16}/>{t("back")}</button>;

  return <div className="story-guide cinema" data-question={key} ref={top} tabIndex={-1}>
    <div className="story-progress">
      <span><Clapperboard size={16}/>{admin ? t("adminTestNote") : position > 8 ? t("payOnce") : g("free")}</span>
      <span aria-live="polite">{position + 1} / {steps.length}</span>
      <progress aria-label={title} value={position + 1} max={steps.length}/>
    </div>
    <h2 className="story-question">{title}</h2>
    {key === "summary" && draft ? admin ? <>
      {back}<VideoMaker locale={locale} text={editorText(locale)} adminTest={admin} tier="short" started={false} sample={null} guided={draft} />
    </> : <VideoStarter locale={locale} store={store} sample={null} guided={draft}/> :
    <form key={key} onSubmit={e => { e.preventDefault(); if (key !== "recipient" && key !== "occasion") next(); }}>
      {key === "recipient" && adventure && adventure !== "original" && <p className="story-picked">
        <Image src={conceptArt(adventure)} alt="" width={44} height={44}/>{adventureName(locale, adventure)}
      </p>}
      {(key === "recipient" || key === "occasion") && <div className="story-answers">
        {(key === "recipient" ? recipients : occasions).map(id => {
          const Icon = icons[id];
          return <button type="button" key={id} data-answer={id} aria-pressed={id === (key === "recipient" ? recipient : occasion)}
            onClick={() => {
              if (id === "myself" || id === "partner" || id === "family" || id === "friend") setRecipient(id);
              else {
                if (occasion && id !== occasion && concept) { select("original"); setExtras({ photos: false, films: [] }); }
                setOccasion(id);
              }
              go(position + 1);
            }}><Icon/>{g(id)}<ArrowRight size={17}/></button>;
        })}
      </div>}
      {key === "story" && occasion && <>
        <p className="story-help">{c("watch")}</p>
        <div className="cinema-grid">
          {occasionFilms(occasion).map((film,i) => <Teaser key={film.id} locale={locale} film={film} recommended={i < 3}
            select={() => { select(film.adventure, film.id); go(position + 1); }}/>)}
        </div>
        <details className="story-drawer" open>
          <summary>{g("more")}</summary>
          <div className="studio-trait-grid">{adventures.map(id => <button key={id}
            className="studio-chip" type="button" data-adventure={id} aria-pressed={!selected && adventure === id} onClick={() => select(id)}>{adventureName(locale, id)}</button>)}</div>
          <IdeaField locale={locale} adventure={adventure} value={idea} change={prompt} onPromptOnly={() => select("original")}/>
        </details>
      </>}
      {key === "photo" && <><p className="story-help">{c("pick")}</p>{upload}</>}
      {key === "species" && <>
        <div className="story-answers">{(["dog","cat"] as const).map(id => <button type="button" key={id} aria-pressed={pet.species === id}
          onClick={() => { if (pet.species !== id) setBreed(""); update({ species: id }); }}>{id === "dog" ? <Dog/> : <Cat/>}{t(id)}</button>)}</div>
        <label className="studio-field">{g("name")}<input name="pet-name" maxLength={35} required autoComplete="off" value={pet.name}
          placeholder={t("name")} onChange={e => update({ name: clean(e.target.value) })}/></label>
      </>}
      {key === "about" && <>
        <div className="story-answers">{(["boy","girl"] as const).map(id => <button key={id} type="button"
          data-gender={id} aria-pressed={gender === id} onClick={() => setGender(gender === id ? undefined : id)}>
          <PawPrint/>{c(id)}{gender === id && <Check/>}</button>)}</div>
        <label className="studio-field">{c("born")} · {t("optional")}
          <input type="date" name="birthday" min="1900-01-01" max={today} value={birthDate} onChange={e => setBirthDate(e.target.value)}/>
        </label>
      </>}
      {key === "breed" && <>
        <label className="studio-field"><span><Search size={16}/> {c("search")}</span>
          <input type="search" name="breed" autoComplete="off" maxLength={60} list="pet-breeds" value={breed} onChange={e => setBreed(clean(e.target.value))}/>
          <datalist id="pet-breeds">{breedOptions.map(option => <option key={option} value={option}/>)}</datalist>
        </label>
        <div className="story-answers">{(["mixed","none"] as const).map(id => <button type="button" data-breed={id} key={id} aria-pressed={breed === c(id)}
          onClick={() => setBreed(c(id))}><PawPrint/>{c(id)}{breed === c(id) && <Check/>}</button>)}</div>
      </>}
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
          <button type="button" onClick={() => { changePhoto(true); go(steps.indexOf("photo")); }}><RefreshCw size={13}/>{c("change")}</button>
        </div>
        <div className="cinema-copy">
          <div><h3>{movieTitle(profile)}</h3><strong>{admin ? t("adminTestNote") : formatUSD(locale,usdPrices.video)}</strong></div>
          {!admin && <small>{t("payOnce")}</small>}
          {[c("starring"),t("videoExtras"),c("gift"),"1080p · MP4"].map(benefit => <p key={benefit}><Check size={17}/>{benefit}</p>)}
        </div>
        <PhotoPoster cast={[{ name, src: lead.url }]} locale={locale} story={profile.adventure} customTitle={movieTitle(profile)} downloadOnly/>
      </article>}
      {key === "extras" && lead && <ExtraPicker locale={locale} profile={profile} photo={lead.url} value={extras} change={setExtras} admin={!!admin}/>}
      {error}
      <div className="cinema-actions">
        {key !== "recipient" && key !== "occasion" && <button className="cinema-next" disabled={!ready} type="submit">
          {busy ? t("busy") : key === "personality" ? g("reveal") : t("next")}<ArrowRight size={18}/></button>}
        {position > 0 && back}
      </div>
    </form>}
  </div>;
}
