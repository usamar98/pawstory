"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CakeSlice, Cat, Check, Clapperboard, Dog, Heart, House, Leaf, PawPrint, Play, Sparkles, Users } from "lucide-react";
import { movieLabels, moviePrice, movieTiers, type MovieTier } from "@/lib/marketing/movie-plans";
import { addOnPrice, formatUSD, bookForPets, formatPrice, fulfillmentTier, offers, petLimits, styles, traits, type BookOffer, type Locale, type Offer, type PetInput, type Style } from "@/lib/core";
import { guide, type GuideLabel } from "@/lib/guide-copy";
import { comicFeatures, offerName, phrase, styleName, traitName, type PhraseKey } from "@/lib/messages";
import { adventures, giftStories, isGiftStory, newProfile, occasions, recipients, suggestedStory, validStory, type Adventure, type GiftDetails } from "@/lib/movie";
import { adventureName, synopsis } from "@/lib/movie-copy";
import { sampleMovie, samplePoster, videoCopy } from "@/lib/marketing/video-copy";
import { editorText } from "@/lib/marketing/video-editor";
import { conceptArt, IdeaField } from "./story-controls";
import { PhotoPoster } from "./photo-poster";
import { VideoStarter, type VideoStore } from "./bundle-video";
import { VideoMaker } from "./video-maker";

type Pet = Omit<PetInput, "photoCount">;
type Lead = { file: File; url: string };
type Question = { key: "recipient" | "occasion" | "story" | "photo" | "species" | "name" | "personality" | "memory" | "message" | "free" | "choices" | "videoOrder"; index?: number };
const icons = { myself: PawPrint, partner: Heart, family: House, friend: Users, celebration: CakeSlice, memorial: Leaf, adoption: House, everyday: Sparkles };
const clean = (s: string) => s.replace(/[\p{Cc}<>]+/gu, " ");

type Props = {
  locale: Locale; initial: Offer; admin?: string; store: VideoStore; enabled: boolean;
  movie?: { initial: MovieTier; plans?: { id: string; tier: string }[] };
  busy: boolean; pets: Pet[]; update: (i: number, changes: Partial<Pet>) => void; leads: (Lead | undefined)[];
  permission: boolean; upload: ReactNode; error: ReactNode; classic: () => void;
  adventure?: Adventure; choose: (choice: Adventure) => void; idea: string; prompt: (idea: string) => void;
  style: Style; changeStyle: (style: Style) => void;
  submit: (offer: BookOffer, gift: GiftDetails) => void;
};

export function GuidedStory({ locale, initial, admin: bookAdmin, movie, store, enabled, busy, pets, update, leads, permission, upload, error,
  classic, adventure, choose, idea, prompt, style, changeStyle, submit }: Props) {
  const g = (key: GuideLabel) => guide(locale, key);
  const t = (key: PhraseKey) => phrase(locale, key);
  const [position, setPosition] = useState(0);
  const [recipient, setRecipient] = useState<GiftDetails["recipient"]>();
  const [occasion, setOccasion] = useState<GiftDetails["occasion"]>();
  const [message, setMessage] = useState("");
  const [offer, select] = useState<Offer>();
  const [selection, setSelection] = useState<MovieTier>();
  const tier: MovieTier = pets.length > 1 ? "premium" : selection ?? movie?.initial ?? "basic";
  const admin = movie ? movie.plans?.find(plan => plan.tier === tier)?.id : bookAdmin;
  const labels = movieLabels[locale];
  const [missing, setMissing] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const Heading = initial === "video" ? "h2" : "h1";
  const chosen = offer ?? initial;
  const product = movie || (chosen === "video" && pets.length === 1) ? "video" : bookForPets(chosen === "video" ? "bundle" : chosen, pets.length);
  const questions: Question[] = [
    { key: "recipient" }, { key: "occasion" }, { key: "story" }, { key: "photo" },
    ...pets.flatMap((_, index) => (["species", "name", "personality"] as const).map(key => ({ key, index }))),
    { key: "memory" }, { key: "message" }, { key: "free" }, { key: "choices" }, { key: "videoOrder" },
  ];
  const { key, index = 0 } = questions[position] ?? questions[0];
  const pet = pets[index];
  const optional = key === "personality" || key === "memory" || key === "message";
  const total = questions.length - 1;
  const canContinue = key === "recipient" ? !!recipient : key === "occasion" ? !!occasion :
    key === "story" ? validStory(adventure, idea) : key === "name" ? !!pet.name.trim() :
    key === "choices" ? product === "video" ? !!admin || (!movie?.plans && store.available) : enabled : true;
  const gift = recipient && occasion && { recipient, occasion, message: message.trim() };
  const lead = leads[index];

  function go(next: number, push = true) {
    if (busy) return;
    setMissing(false);
    if (push) history.pushState({ storyQuestion: next }, "", location.href);
    else history.replaceState({ storyQuestion: next }, "", location.href);
    setPosition(next);
    requestAnimationFrame(() => heading.current?.focus());
  }
  useEffect(() => {
    const path = location.pathname;
    const back = (event: PopStateEvent) => {
      if (location.pathname !== path || busy) return;
      const target = event.state?.storyQuestion;
      // Never jump past an unanswered step after editing the cast.
      setPosition(Number.isInteger(target) && target >= 0 ? Math.min(target, position) : 0);
      setMissing(false);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [busy, position]);

  function next(event: FormEvent) {
    event.preventDefault();
    if (busy || !canContinue) return;
    if (key === "photo" && (!permission || leads.some(item => !item))) { setMissing(true); return; }
    if (key === "choices" && gift && product !== "video") return submit(product, gift);
    go(position + 1);
  }

  if (key === "videoOrder" && lead && adventure && gift) {
    const profile = { ...newProfile(locale), name: pet.name.trim(), species: pet.species, style, adventure, idea, gift,
      personality: [pet.habits, ...pet.traits.map(trait => traitName(locale, trait))].filter(Boolean).join(", ").slice(0, 100),
      ...(pets.length > 1 && { companions: pets.slice(1).map(other => ({
        name: other.name.trim(), species: other.species,
        personality: [other.habits, ...other.traits.map(trait => traitName(locale, trait))].filter(Boolean).join(", ").slice(0, 100),
      })) }),
      memory: pet.memory ?? "", owner: pet.owner ?? "", toy: pet.toy ?? "" };
    const draft = { tier, photo: lead, others: leads.slice(1).map(other => other!.file), profile, back: () => go(position - 1, false) };
    return <div className="story-review">
      <h2 ref={heading} tabIndex={-1}>{t("videoOrder")}</h2>
      {admin ? <>
        <button className="site-button quiet" type="button" onClick={draft.back}><ArrowLeft size={16}/>{t("back")}</button>
        <p>{t("adminTestNote")}</p>
        <VideoMaker locale={locale} text={editorText(locale)} adminTest={admin} tier={tier} started={false} sample={null} guided={draft} />
      </> : <VideoStarter locale={locale} store={store} sample={null} guided={draft} />}
    </div>;
  }

  const title = key === "videoOrder" ? t(key) : movie && key === "choices" ? labels.choose : g(key).replace("{pet}", () => pet.name);
  const more = adventure && !isGiftStory(adventure);
  const action = busy ? t("busy") : key === "message" ? g("reveal") : key === "free" ? movie ? labels.label : g("choose") :
    key === "choices" ? product === "video" ? t("bundleReview") : t("generate") :
      optional && (key === "memory" ? !pet.memory : !pet.habits && !pet.traits.length) ? g("skip") : t("next");
  return <div className="story-guide" data-question={key}>
    <div className="story-progress">
      <span><Clapperboard size={16}/>{admin ? t("adminTestNote") : g("free")}</span>
      <span>{position + 1} / {total}</span>
      <progress aria-label={title} value={position + 1} max={total} />
    </div>
    <form key={position} onSubmit={next}>
      {["species", "name", "personality"].includes(key) && lead && <div className="story-subject">
        <Image src={lead.url} alt="" unoptimized width={86} height={86}/>
        {pets.length > 1 && <small>{t("petNumber").replace("{n}", String(index + 1))}</small>}
      </div>}
      <Heading tabIndex={-1} ref={heading} className="story-question">{title}</Heading>
      {optional && <p className="story-help">{t("optional")}{key === "message" && " · " + g("privateNote")}</p>}
      {key === "recipient" && (adventure && adventure !== "original"
        ? <p className="story-picked">
            <Image src={conceptArt(adventure)} alt="" width={44} height={44} />
            {adventureName(locale, adventure)}
          </p>
        : <p className="story-help">{movie ? labels.movie + " · " + g("free") : g("hook")}</p>)}
      {(key === "recipient" || key === "occasion") && <div className="story-answers">
        {(key === "recipient" ? recipients : occasions).map(value => {
          const Icon = icons[value];
          return <button key={value} type="button" aria-pressed={value === (key === "recipient" ? recipient : occasion)} onClick={() => {
            if (value === "myself" || value === "partner" || value === "family" || value === "friend") setRecipient(value);
            else setOccasion(value);
            go(position + 1);
          }}><Icon size={25}/>{g(value)}<ArrowRight size={17}/></button>;
        })}
      </div>}
      {key === "story" && <>
        <div className="story-shelf">
          {giftStories.map(id => <label key={id}>
            <input type="radio" name="gift-story" value={id} checked={adventure === id} onChange={() => choose(id)}/>
            <Image data-cover={id} src={conceptArt(id)} alt="" width={320} height={210} sizes="(max-width:650px) 43vw, 214px"/>
            {occasion && suggestedStory[occasion] === id && <small>{t("recommended")}</small>}
            <strong>{adventureName(locale, id)}</strong>
            <span>{synopsis({ ...newProfile(locale), adventure: id })}</span>
          </label>)}
        </div>
        <details className="story-drawer">
          <summary><Play size={15}/> {t("example")} · {videoCopy[locale].sample}</summary>
          <div className="story-trailers">
            <video controls playsInline preload="none" poster={samplePoster} src={sampleMovie(locale)} aria-label={videoCopy[locale].sample} />
            <video controls playsInline preload="none" muted poster="/art/milo-run.webp" src="/video/milo-30.mp4" aria-label="Milo · 30 s"/>
          </div>
        </details>
        <details className="story-drawer" open={!!more || !!idea}>
          <summary>{g("more")}</summary>
          <div className="studio-trait-grid">{adventures.filter(id => !isGiftStory(id)).map(id => <button key={id}
            className="studio-chip" type="button" aria-pressed={adventure === id} onClick={() => choose(id)}>{adventureName(locale, id)}</button>)}</div>
          <IdeaField locale={locale} adventure={adventure} value={idea} change={prompt} onPromptOnly={() => choose("original")}/>
        </details>
      </>}
      {key === "photo" && <>{upload}{missing && leads.some(item => !item) && <p className="studio-error" role="alert">{t("photoMissing")}</p>}</>}
      {key === "species" && <div className="story-answers">
        {(["dog", "cat"] as const).map(id => <button type="button" key={id} aria-pressed={pet.species === id} onClick={() => {
          update(index, { species: id }); go(position + 1);
        }}>{id === "dog" ? <Dog/> : <Cat/>}{t(id)}<ArrowRight size={17}/></button>)}
      </div>}
      {key === "name" && <label className="studio-field">
        <input aria-label={t("name")} autoComplete="off" name="pet-name" maxLength={35} required value={pet.name} placeholder={t("name")} onChange={e => update(index, { name: clean(e.target.value) })}/>
      </label>}
      {key === "personality" && <>
        <div className="studio-trait-grid">{traits.map(trait => {
          const selected = pet.traits.includes(trait);
          return <button type="button" className="studio-chip" key={trait} aria-pressed={selected} disabled={!selected && pet.traits.length >= 5}
            onClick={() => update(index, { traits: selected ? pet.traits.filter(t => t !== trait) : [...pet.traits, trait] })}>{traitName(locale, trait)}</button>;
        })}</div>
        <label className="studio-field"><input name="habits" aria-label={t("habits")} maxLength={100} placeholder={t("habits")} value={pet.habits ?? ""} onChange={e => update(index, { habits: clean(e.target.value) })} /></label>
      </>}
      {(key === "memory" || key === "message") && <label className="studio-field">
        <textarea name={key} maxLength={200} rows={4} aria-label={title} placeholder={key === "memory" ? g("memoryExample") : undefined}
          value={key === "memory" ? pet.memory ?? "" : message} onChange={e => key === "memory" ? update(0, { memory: clean(e.target.value) }) : setMessage(clean(e.target.value))}/>
      </label>}
      {key === "free" && adventure && <PhotoPoster locale={locale} story={adventure} cast={pets.map((p, i) => ({ name: p.name, src: leads[i]!.url }))}/>}
      {key === "choices" && <>
        <div className="story-answers story-products">
          {movie ? movieTiers.map((id, i) => {
            const fits = id === "premium" || pets.length === 1;
            return <label key={id}>
              <input type="radio" name="movie-tier" value={id} disabled={!fits} checked={tier === id} onChange={() => setSelection(id)} />
              <span><strong>{labels.plans[i]}</strong>
                <small>{t(i ? "fullVideoLengths" : "basicVideoLengths")} · {labels.cast[i]}</small>
              </span>
              {movie.plans ? <Check size={17}/> : <b>{moviePrice(locale, id)}</b>}
            </label>;
          }) : offers.map(id => {
            const features = comicFeatures(locale, fulfillmentTier(id), id);
            const fits = petLimits[id] >= pets.length;
            return <label key={id}>
              <input type="radio" name="story-product" value={id} disabled={!fits} checked={id === product} onChange={() => select(id)} />
              <span><strong>{offerName(locale, id)}</strong>
                <small>{[id !== "video" && features.pages, id !== "comic" && features.lengths, features.pets].filter(Boolean).join(" · ")}</small>
                {!fits && <small>{t("planPets")}</small>}
              </span>
              {admin ? <Check size={17}/> : <b>{formatPrice(locale, id)}</b>}
            </label>;
          })}
        </div>
        {!movie && <details className="story-drawer"><summary>{t("style")} · {styleName(locale, style)} ({t("optional")})</summary>
        <div className="studio-trait-grid">{styles.map(id => <button key={id} className="studio-chip" type="button"
          aria-pressed={style === id} onClick={() => changeStyle(id)}>{styleName(locale, id)}</button>)}</div></details>}
        <p className="story-help">{admin ? t("adminTestNote") : t("payOnce") + " · " + (movie ? labels.del : g("delivery"))}</p>
        {!canContinue && <p className="studio-error" role="alert">{t("offerUnavailable")}</p>}
      </>}
      {error}
      <div className="studio-footer">
        {position > 0 && <button className="site-button quiet" type="button" disabled={busy} onClick={() => go(position - 1, false)}><ArrowLeft size={16}/>{t("back")}</button>}
        {key !== "recipient" && key !== "occasion" && key !== "species" &&
          <button type="submit" disabled={!canContinue || busy} className="site-button">{action}<ArrowRight size={16}/></button>}
      </div>
      {key === "choices" && movie && !movie.plans && enabled && store.available && gift && tier === "basic" &&
        <button type="button" disabled={busy} className="story-classic" onClick={() => submit("bundle", gift)}>
          <BookOpen size={15}/>{t("addBook").replace("{price}", formatUSD(locale, addOnPrice))} · {formatPrice(locale, "bundle")}
        </button>}
    </form>
    {position === 0 && <button type="button" className="story-classic" onClick={classic}>{movie ? <><Clapperboard size={15}/>{labels.advanced}</> : <><BookOpen size={15}/>{g("advanced")}</>}</button>}
  </div>;
}
