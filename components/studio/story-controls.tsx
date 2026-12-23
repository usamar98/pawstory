"use client";

import Image from "next/image";
import { useRef } from "react";
import { Film, PawPrint } from "lucide-react";
import { styles, type Locale } from "@/lib/core";
import { phrase, styleName } from "@/lib/messages";
import { adventures, narrators, newProfile, sharedMovie, type Adventure, type MovieChoice, type MovieProfile } from "@/lib/movie";
import { adventureName, movieTitle, movieWord, synopsis } from "@/lib/movie-copy";

export function conceptArt(key: Adventure) {
  const image = key === "letter" ? "watercolor" : key === "world" ? "milo-coast" :
    key === "royal" ? "cinematic" : key === "original" ? "classic" : key;
  return "/art/" + image + ".webp";
}

const clean = (s: string) => s.replace(/[\p{Cc}<>]+/gu, " ");
export function IdeaField({ locale, value, change }: { locale: Locale; value: string; change: (s: string) => void }) {
  return <label className="story-field">{movieWord(locale, "idea")}
    <textarea name="story-idea" value={value} required minLength={5} maxLength={240} rows={3}
      onChange={event => change(clean(event.target.value))} />
  </label>;
}

function Profile({ profile, change, species }: { profile: MovieProfile; change: (next: MovieProfile) => void; species: boolean }) {
  const { locale, adventure } = profile;
  const field = (key: "name" | "personality" | "toy" | "memory" | "owner", title: string, max: number) =>
    <label className="story-field">{title}
      <input name={"story-" + key} autoComplete="off" required={key === "name"} maxLength={max} value={profile[key]}
        onChange={event => change({ ...profile, [key]: clean(event.target.value) })} />
    </label>;
  return <>
    {species && <label className="movie-format">{phrase(locale, "species")}
      <select value={profile.species} onChange={e => change({ ...profile, species: e.target.value === "cat" ? "cat" : "dog" })}>
        <option value="dog">{phrase(locale, "dog")}</option><option value="cat">{phrase(locale, "cat")}</option>
      </select>
    </label>}
    {field("name", phrase(locale, "name"), 35)}
    <details className="story-personal">
      <summary>{movieWord(locale, "personal")}</summary>
      {field("personality", phrase(locale, "habits"), 100)}
      {field("toy", movieWord(locale, "toy"), 60)}
      {field("memory", phrase(locale, "memory"), 200)}
      {field("owner", movieWord(locale, "owner"), 35)}
    </details>
    <fieldset className="story-grid">
      <legend>{movieWord(locale, "choose")}</legend>
      {adventures.map(item => <label key={item}>
        <input type="radio" name="movie-adventure" value={item} checked={adventure === item}
          onChange={() => change({ ...profile, adventure: item })} />
        <Image alt="" width={124} height={80} src={conceptArt(item)} />
        <span>{adventureName(locale, item)}</span>
      </label>)}
    </fieldset>
    {adventure === "original" ? <IdeaField locale={locale} value={profile.idea} change={idea => change({ ...profile, idea })} />
      : <p className="story-teaser" aria-live="polite">{synopsis(profile)}</p>}
    <label className="movie-format">{phrase(locale, "style")}
      <select name="movie-style" value={profile.style} onChange={e => change({ ...profile, style: e.target.value as MovieProfile["style"] })}>
        {styles.map(style => <option key={style} value={style}>{styleName(locale, style)}</option>)}
        <option value="realistic">{movieWord(locale, "real")}</option>
      </select>
    </label>
  </>;
}

export function StoryControls({ locale, value, change, standalone, species }: {
  locale: Locale; value?: MovieChoice; change: (value?: MovieChoice) => void; standalone?: boolean; species?: "dog" | "cat";
}) {
  const prior = useRef<MovieChoice | undefined>(undefined);
  return <>
    <div className="story-modes" role="group" aria-label={movieWord(locale, "format")}>
      <button type="button" aria-pressed={!!value} onClick={() => {
        if (value) return;
        const profile = newProfile(locale);
        change(prior.current ?? { ...sharedMovie(), profile: standalone ? { ...profile, species: species ?? profile.species } : undefined });
      }}><Film size={17} />{movieWord(locale, "story")}</button>
      <button type="button" aria-pressed={!value} onClick={() => {
        if (value) { prior.current = value; change(); }
      }}><PawPrint size={17} />{movieWord(locale, "classic")}</button>
    </div>
    {value && <div className="story-controls">
      {value.profile
        ? <Profile profile={value.profile} species={!species} change={profile => change({ ...value, profile })} />
        : <p className="story-teaser">{movieWord(locale, "shared")}</p>}
      <label className="movie-format">{movieWord(locale, "voice")}
        <select name="narrator" value={value.voice} onChange={e => change({ ...value, voice: e.target.value as MovieChoice["voice"] })}>
          {narrators.map(voice => <option key={voice} value={voice}>{movieWord(locale, voice)}</option>)}
        </select>
      </label>
      <label className="story-subtitles"><input type="checkbox" name="subtitles" checked={value.subtitles}
        onChange={e => change({ ...value, subtitles: e.target.checked })} />{movieWord(locale, "subtitles")}</label>
      <small>{movieWord(locale, "browser")}</small>
    </div>}
  </>;
}

export function MoviePoster({ profile, photo }: { profile: MovieProfile; photo: string }) {
  return <figure className="story-poster">
    <div><Image src={photo} width={600} height={760} unoptimized alt="" />
      <strong>{movieTitle(profile)}</strong>
    </div>
    <figcaption><b>{movieWord(profile.locale, "poster")}</b>{synopsis(profile)}</figcaption>
  </figure>;
}
