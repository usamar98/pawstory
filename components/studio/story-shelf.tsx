"use client";

import Image from "next/image";
import { ArrowRight, Pause, Play, RotateCcw, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { addVoice } from "@/lib/client/preview-voice";
import { cinema } from "@/lib/cinema-copy";
import type { Locale } from "@/lib/core";
import { phrase } from "@/lib/messages";
import { filmTitle, type Premiere } from "@/lib/occasion-films";
import type { PetSpecies } from "@/lib/pet-look";
import { captionAt, storyCaptions } from "@/lib/story-captions";

type ShelfProps = {
  locale: Locale;
  species: PetSpecies;
  films: readonly Premiere[];
  select: (film: Premiere) => void;
};

const clock = (time: number) => "0:" + String(Math.floor(time)).padStart(2, "0");

export function StoryShelf({ locale, species, films, select }: ShelfProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const dispose = useRef<(() => void) | null>(null);
  const [film, choose] = useState<Premiere>();
  const [time, setTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const path = "/teasers/" + species + "/";
  const title = film && filmTitle(locale, film);
  const captions = useMemo(() => film && storyCaptions(locale, film.id), [locale, film]);

  useEffect(() => {
    const pauseOnHide = () => { if (document.hidden) player.current?.pause(); };
    document.addEventListener("visibilitychange", pauseOnHide);
    return () => {
      document.removeEventListener("visibilitychange", pauseOnHide);
      dispose.current?.();
    };
  }, []);

  function play(video: HTMLVideoElement) {
    const url = video.src;
    void video.play().catch((err: DOMException) => {
      if (video.src === url && err.name !== "AbortError" && err.name !== "NotAllowedError") setFailed(true);
    });
  }
  function preview(item: Premiere) {
    const video = player.current!;
    dispose.current?.();
    choose(item);
    setTime(0);
    setFailed(false);
    if (!dialog.current!.open) dialog.current!.showModal();
    video.poster = path + item.id + ".webp";
    video.src = path + item.id + ".mp4";

    const stopVoice = addVoice(video, "/teasers/voice/" + locale + "/" + item.id + ".m4a", () => play(video));
    dispose.current = () => {
      stopVoice();
      video.pause();
      video.removeAttribute("src");
      video.removeAttribute("poster");
      video.load();
    };
    play(video);
  }
  function toggle() {
    const video = player.current!;
    if (!video.paused) return video.pause();
    if (failed && film) return preview(film);
    play(video);
  }
  function close() {
    dispose.current?.();
    dispose.current = null;
    choose(undefined);
    setPlaying(false);
  }

  return <>
    <div className="cinema-grid">
      {films.map((item, i) => {
        const name = filmTitle(locale, item);
        return <article key={item.id} className={i === 0 ? "cinema-feature" : undefined}>
          <button type="button" className="cinema-preview" aria-haspopup="dialog" aria-label={cinema(locale, "play") + " · " + name}
            onClick={() => preview(item)}>
            <Image src={path + item.id + ".webp"} unoptimized alt="" width={item.width} height={item.height}/>
            <span className="preview-duration" aria-hidden="true"><Play fill="currentColor" size={14}/>0:30</span>
            {i === 0 && <span className="cinema-category"><Sparkles size={13} aria-hidden="true"/>{phrase(locale, "recommended")}</span>}
          </button>
          <h3>{name}</h3>
          <button className="cinema-create" type="button" data-film={item.id} onClick={() => select(item)}>
            {cinema(locale, "create")}<ArrowRight size={15}/>
          </button>
        </article>;
      })}
    </div>
    <dialog className="story-screen" ref={dialog} data-frame={film && film.width + "x" + film.height} aria-label={title} onClose={event => { if (!event.currentTarget.open) close(); }}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="story-player">
        <div className="story-player-header">
          <strong>{title}</strong>
          <button type="button" onClick={() => dialog.current?.close()} aria-label={cinema(locale, "closePreview")}><X size={21}/></button>
        </div>
        <div className="story-picture">
          <video ref={player} muted={muted} playsInline preload="none" aria-label={title} disablePictureInPicture
            onTimeUpdate={e => setTime(e.currentTarget.currentTime)}
            onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
            onError={e => { if (e.currentTarget.error) { setFailed(true); setPlaying(false); } }}/>
          <button className="story-overlay" type="button" onClick={toggle} tabIndex={-1}
            aria-label={cinema(locale, playing ? "pause" : "play")}>
            {!playing && <span className="cinema-play">{time >= 30 || failed ? <RotateCcw/> : <Play/>}</span>}
          </button>
        </div>
        <div className="story-caption" role={failed ? "alert" : undefined}>
          {failed ? phrase(locale, "network") : captions && captionAt(captions, time)}
        </div>
        <div className="story-transport">
          <button type="button" onClick={toggle} aria-label={cinema(locale, playing ? "pause" : time >= 30 ? "replay" : "play")}>
            {playing ? <Pause/> : time >= 30 ? <RotateCcw/> : <Play/>}
          </button>
          <input type="range" min={0} max={30} step={.1} value={time} aria-label={cinema(locale, "seek")}
            aria-valuetext={clock(time)} onChange={event => {
              const position = event.target.valueAsNumber;
              player.current!.currentTime = position;
              setTime(position);
            }}/>
          <span>{clock(time)} / 0:30</span>
          <button type="button" aria-label={cinema(locale, muted ? "unmute" : "mute")} onClick={() => setMuted(!muted)}>
            {muted ? <VolumeX/> : <Volume2/>}
          </button>
        </div>
        {film && <button type="button" className="cinema-create" onClick={() => {
          dialog.current?.close();
          select(film);
        }}>{cinema(locale, "create")}<ArrowRight size={17}/></button>}
      </div>
    </dialog>
  </>;
}
