import Image from "next/image";
import { useState } from "react";
import { Check, Play } from "lucide-react";
import { SampleReader } from "@/components/marketing/sample-reader";
import { miloComic, miloPage } from "@/lib/marketing/milo";
import { formatUSD, usdPrices, type Locale } from "@/lib/core";
import { cinema, type CinemaLabel } from "@/lib/cinema-copy";
import { guide } from "@/lib/guide-copy";
import { phrase } from "@/lib/messages";
import { movieTitle } from "@/lib/movie-copy";
import { occasions, type MovieProfile } from "@/lib/movie";
import { additionalFilmCents, maxExtraFilms, movieComicCents, movieTotal, photoPackCents, type MovieExtras } from "@/lib/movie-extras";
import { filmTitle, findFilm, occasionFilms, type ConceptId } from "@/lib/occasion-films";

type Basket = { locale: Locale; profile: MovieProfile; photo: string; value: MovieExtras };
function Fan({ images, prints = false }: { images: string[]; prints?: boolean }) {
  return <div className={"cinema-fan" + (prints ? " prints" : "")} aria-hidden="true">
    {images.map((src, i) => <span key={i} style={{ transform: "rotate(" + (prints ? (i % 2 ? 6 : -6) : (i - (images.length - 1) / 2) * 10) + "deg)" }}>
      <Image src={src} alt="" unoptimized width={140} height={190}/>
      {!prints && <Play size={22} fill="currentColor"/>}
    </span>)}
  </div>;
}
export function ExtraPicker({ locale, profile, photo, value, change, admin }: Basket & { change: (value: MovieExtras) => void; admin: boolean }) {
  const image = (id: string) => "/teasers/"+profile.species+"/"+id+".webp";
  const sample = miloComic[locale];
  const [open, toggle] = useState(!!value.films.length);
  const [category, choose] = useState(profile.gift?.occasion ?? "everyday");
  const c = (id: CinemaLabel) => cinema(locale, id, profile.name);
  function select(id: ConceptId) {
    const next = value.films.includes(id) ? value.films.filter(item => item !== id) : [...value.films, id];
    if (next.length <= maxExtraFilms) change({ ...value, films: next });
  }
  return <div className="cinema-basket">
    <p className="story-help">{phrase(locale,"optional")}</p>
    <label className="cinema-option" data-active={value.photos}>
      <Fan prints images={[image("hat"),image("flower"),photo,image("star"),image("sun"),image("leaf")]}/>
      <span className="cinema-line">
        <input name="photo-pack" type="checkbox" checked={value.photos} onChange={e => change({ ...value, photos: e.target.checked })}/>
        <strong>{c("pack")}</strong>{!admin && <b>{formatUSD(locale,photoPackCents)}</b>}
      </span>
      <span className="cinema-hint">{c("packInfo")}</span>
    </label>
    <section className="cinema-option" data-active={!!value.comic}>
      <div className="cinema-comic">
        <p>{sample.intro}</p>
        <SampleReader pages={sample.pages.map(([caption, line], index) => ({
          src: miloPage(locale, index + 1), alt: caption + " " + line,
        }))} labels={{
          title: sample.title, expand: sample.expand, close: phrase(locale, "closeBook"),
          previous: phrase(locale, "prevPage"), next: phrase(locale, "nextPage"), page: phrase(locale, "page"),
        }}/>
      </div>
      <label>
        <span className="cinema-line">
          <input name="comic-book" type="checkbox" checked={!!value.comic} onChange={e => change({ ...value, comic:e.target.checked })}/>
          <strong>{c("comicBook")}</strong>{!admin && <b>{formatUSD(locale,movieComicCents)}</b>}
        </span>
        <span className="cinema-hint">{c("comicInfo")}</span>
      </label>
    </section>
    <section className="cinema-option" data-active={!!value.films.length}>
      <button type="button" aria-expanded={open} onClick={() => toggle(!open)}>
        <Fan images={[image("rocket"),photo,image("duck")]}/>
        <span className="cinema-line"><span className="cinema-count">{value.films.length || "+"}</span><strong>{c("moreFilms")}</strong>
          {!admin && <b>{formatUSD(locale,additionalFilmCents)} {c("each")}</b>}</span>
        <span className="cinema-hint">{c("chooseExtra")}</span>
      </button>
      {open && <div className="cinema-extra-list">
        <label className="studio-field">{guide(locale,"occasion")}
          <select value={category} onChange={event => choose(event.target.value as typeof category)}>
            {occasions.map(id => <option key={id} value={id}>{guide(locale,id)}</option>)}
          </select>
        </label>
        {occasionFilms(category).filter(f => f.id !== profile.concept).map(f => <label key={f.id}>
          <Image unoptimized width={58} height={46} alt="" src={image(f.id)}/>{filmTitle(locale,f)}
          <input type="checkbox" name="extra-film" value={f.id} checked={value.films.includes(f.id)}
            disabled={value.films.length >= maxExtraFilms && !value.films.includes(f.id)} onChange={() => select(f.id)}/>
        </label>)}
      </div>}
      {!!value.films.length && <div className="cinema-chosen">{value.films.map(id => <button type="button" key={id} onClick={() => select(id)}>
        {filmTitle(locale,findFilm(id)!)} ×</button>)}</div>}
    </section>
    {!admin && <p className="cinema-total" aria-live="polite">{c("total")}<b>{formatUSD(locale,movieTotal(value))}</b></p>}
  </div>;
}

export function MovieSummary({ locale, profile, photo, value, admin }: Basket & { admin?: boolean }) {
  const c = (id: CinemaLabel) => cinema(locale, id, profile.name);
  const images = value.films.map(id => "/teasers/" + profile.species + "/" + id + ".webp");
  return <section className="cinema-summary">
    <Fan images={[...images.slice(0,1), photo, ...images.slice(1)]}/>
    <h3>{c("starring")}</h3>
    <p><Check size={16}/>{admin ? phrase(locale,"adminOrderNote") : c("private")}</p>
    <dl>
      <div><dt>{movieTitle(profile)}</dt><dd>{admin ? c("included") : formatUSD(locale,usdPrices.video)}</dd></div>
      <div><dt>{c("gift")}</dt><dd>{c("included")}</dd></div>
      {value.photos && <div><dt>{c("pack")}</dt><dd>{admin ? c("included") : formatUSD(locale,photoPackCents)}</dd></div>}
      {value.comic && <div><dt>{c("comicBook")}</dt><dd>{admin ? c("included") : formatUSD(locale,movieComicCents)}</dd></div>}
      {value.films.map(id => <div key={id}><dt>{filmTitle(locale,findFilm(id)!)}</dt><dd>{admin ? c("included") : formatUSD(locale,additionalFilmCents)}</dd></div>)}
    </dl>
    {!admin && <p className="cinema-total">{c("total")}<b>{formatUSD(locale,movieTotal(value))}</b></p>}
  </section>;
}
