"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CakeSlice, Cat, Check, Clapperboard, Dog, Heart, House, Leaf, PawPrint, Sparkles, Users } from "lucide-react";
import { bookForPets, formatPrice, fulfillmentTier, bookOffers, petLimits, styles, traits, type BookOffer, type Locale, type PetInput, type Style } from "@/lib/core";
import { guide, type GuideLabel } from "@/lib/guide-copy";
import { comicFeatures, offerName, phrase, styleName, traitName, type PhraseKey } from "@/lib/messages";
import { storyChoices, giftStories, isGiftStory, newProfile, occasions, recipients, suggestedStory, validStory, type Adventure, type GiftDetails } from "@/lib/movie";
import { adventureName, synopsis } from "@/lib/movie-copy";
import { conceptArt, IdeaField } from "./story-controls";
import { PhotoPoster } from "./photo-poster";

type Pet = Omit<PetInput, "photoCount">;
type Lead = { file: File; url: string };
type Question = { key: "recipient" | "occasion" | "story" | "photo" | "species" | "name" | "personality" | "memory" | "message" | "free" | "choices"; index?: number };
const icons = { myself: PawPrint, partner: Heart, family: House, friend: Users, celebration: CakeSlice, memorial: Leaf, adoption: House, everyday: Sparkles, halloween: Sparkles, other: Heart };
const clean = (s: string) => s.replace(/[\p{Cc}<>]+/gu, " ");

type Props = {
  locale: Locale; initial: BookOffer; admin?: string; enabled: boolean;
  busy: boolean; pets: Pet[]; update: (i: number, changes: Partial<Pet>) => void; leads: (Lead | undefined)[];
  permission: boolean; upload: ReactNode; error: ReactNode; classic: () => void;
  adventure?: Adventure; choose: (choice: Adventure) => void; idea: string; prompt: (idea: string) => void;
  style: Style; changeStyle: (style: Style) => void;
  submit: (offer: BookOffer, gift: GiftDetails) => void;
};

export function GuidedStory({ locale, initial, admin, enabled, busy, pets, update, leads, permission, upload, error,
  classic, adventure, choose, idea, prompt, style, changeStyle, submit }: Props) {
  const g = (key: GuideLabel) => guide(locale, key);
  const t = (key: PhraseKey) => phrase(locale, key);
  const [position, setPosition] = useState(0);
  const [recipient, setRecipient] = useState<GiftDetails["recipient"]>();
  const [occasion, setOccasion] = useState<GiftDetails["occasion"]>();
  const [message, setMessage] = useState("");
  const [offer, select] = useState<BookOffer>();
  const [missing, setMissing] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const Heading = "h1";
  const product = bookForPets(offer ?? initial, pets.length);
  const questions: Question[] = [
    { key: "recipient" }, { key: "occasion" }, { key: "story" }, { key: "photo" },
    ...pets.flatMap((_, index) => (["species", "name", "personality"] as const).map(key => ({ key, index }))),
    { key: "memory" }, { key: "message" }, { key: "free" }, { key: "choices" },
  ];
  const { key, index = 0 } = questions[position] ?? questions[0];
  const pet = pets[index];
  const optional = key === "personality" || key === "memory" || key === "message";
  const total = questions.length;
  const canContinue = key === "recipient" ? !!recipient : key === "occasion" ? !!occasion :
    key === "story" ? validStory(adventure, idea) : key === "name" ? !!pet.name.trim() :
    key !== "choices" || enabled;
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
    if (key === "choices" && gift) return submit(product, gift);
    go(position + 1);
  }

  const title = g(key).replace("{pet}", () => pet.name);
  const action = busy ? t("busy") : key === "message" ? g("reveal") : key === "free" ? g("choose") :
    key === "choices" ? t("generate") :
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
        : <p className="story-help">{g("hook")}</p>)}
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
        <details className="story-drawer" open>
          <summary>{g("more")}</summary>
          <div className="studio-trait-grid">{storyChoices.filter(id => !isGiftStory(id)).map(id => <button key={id}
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
          {bookOffers.map(id => {
            const features = comicFeatures(locale, fulfillmentTier(id), id);
            const fits = petLimits[id] >= pets.length;
            return <label key={id}>
              <input type="radio" name="story-product" value={id} disabled={!fits} checked={id === product} onChange={() => select(id)} />
              <span><strong>{offerName(locale, id)}</strong>
                <small>{[features.pages, id !== "comic" && features.lengths, features.pets].filter(Boolean).join(" · ")}</small>
                {!fits && <small>{t("planPets")}</small>}
              </span>
              {admin ? <Check size={17}/> : <b>{formatPrice(locale, id)}</b>}
            </label>;
          })}
        </div>
        {<details className="story-drawer"><summary>{t("style")} · {styleName(locale, style)} ({t("optional")})</summary>
        <div className="studio-trait-grid">{styles.map(id => <button key={id} className="studio-chip" type="button"
          aria-pressed={style === id} onClick={() => changeStyle(id)}>{styleName(locale, id)}</button>)}</div></details>}
        <p className="story-help">{admin ? t("adminTestNote") : t("payOnce") + " · " + g("delivery")}</p>
        {!canContinue && <p className="studio-error" role="alert">{t("offerUnavailable")}</p>}
      </>}
      {error}
      <div className="studio-footer">
        {position > 0 && <button className="site-button quiet" type="button" disabled={busy} onClick={() => go(position - 1, false)}><ArrowLeft size={16}/>{t("back")}</button>}
        {key !== "recipient" && key !== "occasion" && key !== "species" &&
          <button type="submit" disabled={!canContinue || busy} className="site-button">{action}<ArrowRight size={16}/></button>}
      </div>
    </form>
    {position === 0 && <button type="button" className="story-classic" onClick={classic}><BookOpen size={15}/>{g("advanced")}</button>}
  </div>;
}
