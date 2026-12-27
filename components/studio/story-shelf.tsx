"use client";

import Image from "next/image";
import { ArrowRight, Pause, Play, RotateCcw, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cinema } from "@/lib/cinema-copy";
import type { Locale } from "@/lib/core";
import { guide } from "@/lib/guide-copy";
import { phrase } from "@/lib/messages";
import { filmTitle, type FilmConcept } from "@/lib/occasion-films";
import type { PetSpecies } from "@/lib/pet-look";
import { storyCaptions } from "@/lib/story-captions";

// Each edit already has a music bed. Share the much smaller spoken track
// between the dog and cat edits, with the picture as the playback clock.
function addVoice(video: HTMLVideoElement, url: string, resume: () => void) {
  const controller = new AbortController();
  const { signal } = controller;
  let context: AudioContext | undefined;
  let voice: AudioBuffer | undefined;
  let source: AudioBufferSourceNode | undefined;
  let started = 0;
  let playing = false;
  let waiting = true;
  let held = false;
  function stop() {
    source?.stop();
    source = undefined;
  }
  function sync() {
    if (!context || !voice || !playing || video.paused || video.muted || video.seeking || video.ended) return stop();
    if (source && Math.abs(context.currentTime - started - video.currentTime) < .16) return;
    stop();
    if (video.currentTime >= voice.duration) return;
    source = context.createBufferSource();
    source.buffer = voice;
    source.connect(context.destination);
    started = context.currentTime - video.currentTime;
    source.start(0, video.currentTime);
  }
  const halt = () => { playing = false; stop(); };
  video.addEventListener("playing", () => {
    // The video may reach its first frame before the narration downloads.
    // Hold that frame so a slow connection doesn't skip the opening line.
    if (waiting && !video.muted) {
      held = true;
      video.pause();
      return;
    }
    playing = true;
    sync();
  }, { signal });
  for (const event of ["pause", "waiting", "seeking", "ended", "error"]) video.addEventListener(event, halt, { signal });
  for (const event of ["volumechange", "timeupdate", "seeked"]) video.addEventListener(event, sync, { signal });
  document.addEventListener("visibilitychange", () => { if (document.hidden) video.pause(); }, { signal });

  // Unlock audio during the original tap. If loading fails, keep the score
  // and captions available. Never start a recording from a closed preview.
  video.dataset.voice = "loading";
  function ready(buffer?: AudioBuffer) {
    if (signal.aborted || !waiting) return;
    clearTimeout(timer);
    waiting = false;
    voice = buffer;
    video.dataset.voice = buffer ? "ready" : "fallback";
    if (held && !document.hidden && !video.error) resume();
    else sync();
  }
  const timer = window.setTimeout(() => ready(), 4000);
  async function load() {
    try {
      context = new AudioContext();
      const [, response] = await Promise.all([context.resume(), fetch(url, { signal })]);
      if (!response.ok) throw new Error("Missing preview narration");
      ready(await context.decodeAudioData(await response.arrayBuffer()));
    } catch {
      ready();
    }
  }
  void load();
  return () => {
    clearTimeout(timer);
    controller.abort();
    stop();
    void context?.close();
  };
}

type ShelfProps = {
  locale: Locale;
  species: PetSpecies;
  films: readonly FilmConcept[];
  select: (film: FilmConcept) => void;
};

const clock = (time: number) => "0:" + String(Math.floor(time)).padStart(2, "0");

export function StoryShelf({ locale, species, films, select }: ShelfProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const dispose = useRef<(() => void) | null>(null);
  const [film, choose] = useState<FilmConcept>();
  const [time, setTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const path = "/teasers/" + species + "/";
  const title = film && filmTitle(locale, film);
  const captions = film && storyCaptions(locale, film.id);

  useEffect(() => () => dispose.current?.(), []);

  function play(video: HTMLVideoElement) {
    void video.play().catch((err: DOMException) => {
      if (err.name !== "AbortError" && err.name !== "NotAllowedError") setFailed(true);
    });
  }
  function preview(item: FilmConcept) {
    const video = player.current!;
    dispose.current?.();
    choose(item);
    setTime(0);
    setFailed(false);
    if (!dialog.current!.open) dialog.current!.showModal();
    video.poster = path + item.id + ".webp";
    video.src = path + item.id + ".mp4";
    const removeVoice = addVoice(video, "/teasers/voice/" + locale + "/" + item.id + ".m4a", () => play(video));
    dispose.current = () => {
      removeVoice();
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
        return <article key={item.id}>
          <button type="button" className="cinema-preview" aria-haspopup="dialog"
            aria-label={cinema(locale, "play") + " · " + name + " · 0:30"} onClick={() => preview(item)}>
            <Image src={path + item.id + ".webp"} unoptimized alt="" width={432} height={576}/>
            <span className="cinema-category">{guide(locale, item.occasion)}</span>
            <span className="cinema-play"><Play/></span>
            <span className="cinema-runtime">0:30</span>
          </button>
          <h3>{name}</h3>
          <div className="cinema-rec">{i < 3 && <small><Sparkles size={12} aria-hidden="true"/>{phrase(locale, "recommended")}</small>}</div>
          <button className="cinema-create" type="button" data-film={item.id} onClick={() => select(item)}>
            {cinema(locale, "create")}<ArrowRight size={15}/>
          </button>
        </article>;
      })}
    </div>
    <dialog className="story-screen" ref={dialog} aria-label={title} onClose={event => { if (!event.currentTarget.open) close(); }}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="story-player">
        <div className="story-player-header">
          <strong>{title}</strong>
          <button type="button" onClick={() => dialog.current?.close()} aria-label={cinema(locale, "closePreview")}><X size={21}/></button>
        </div>
        <div className="story-picture">
          <video ref={player} muted={muted} playsInline preload="none" aria-label={title} disablePictureInPicture
            onTimeUpdate={e => setTime(e.currentTarget.currentTime)}
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
            onError={() => { setFailed(true); setPlaying(false); }}/>
          <button className="story-overlay" type="button" onClick={toggle} tabIndex={-1}
            aria-label={cinema(locale, playing ? "pause" : "play")}>
            {!playing && <span className="cinema-play">{time >= 30 || failed ? <RotateCcw/> : <Play/>}</span>}
          </button>
          {failed
            ? <span className="story-caption" role="alert">{phrase(locale, "network")}</span>
            : <span className="story-caption">{captions?.[Math.min(4, Math.floor(time / 6))]}</span>}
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
