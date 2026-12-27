"use client";

import Image from "next/image";
import { Heart, Pause, Play, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { languageNames, languageTags, type Locale } from "@/lib/core";
import { sampleMovie, samplePoster } from "@/lib/marketing/video-copy";

export function StoryReel({ children, pause, resume }: { children: ReactNode; pause: string; resume: string }) {
  const reel = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [away, setAway] = useState(false);
  useEffect(() => {
    if (!reel.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting));
    observer.observe(reel.current);
    return () => observer.disconnect();
  }, []);

  const label = paused ? resume : pause;
  const Icon = paused ? Play : Pause;
  return <div className="front-reel" ref={reel} data-paused={paused || away}>
    <div className="reel-rail" onFocus={event => {
      if (event.target.matches(".reel-tile:focus-visible")) {
        event.target.scrollIntoView({ block: "nearest", inline: "center", behavior: "instant" });
      }
    }}>{children}</div>
    <button type="button" className="reel-motion" aria-label={label} title={label} onClick={() => setPaused(value => !value)}>
      <Icon aria-hidden="true" size={16} fill="currentColor" />
    </button>
  </div>;
}

export function StoryTrailer({ locale, watch, title, close, compact }: {
  locale: Locale; watch: string; title: string; close: string; compact?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const [opened, setOpened] = useState(false);

  function play() {
    // Mount during the click so mobile browsers allow playback with sound.
    flushSync(() => setOpened(true));
    if (!dialog.current || !player.current) return;
    // The page also has an inline sample. Only one player should be audible.
    document.querySelector<HTMLVideoElement>("#video video")?.pause();
    dialog.current.showModal();
    void player.current.play().catch(() => { /* Native player controls remain available. */ });
  }

  return <>
    {compact ? <button className="cinema-example" type="button" aria-haspopup="dialog" onClick={play}>
      <Image src={samplePoster} alt="" width={86} height={92} unoptimized/>
      <span><strong>{watch}</strong><small>{title}</small></span><Play aria-hidden="true" fill="currentColor"/>
    </button> : <button type="button" aria-haspopup="dialog" aria-label={watch + " · 0:20"} className="reel-film" onClick={play}>
      <span className="reel-frame">
        <Image src={samplePoster} alt="" fill sizes="(max-width: 650px) 48vw, (max-width: 1000px) 26vw, (max-width: 1750px) 18vw, 312px" preload />
        <span className="reel-watch"><Play fill="currentColor" size={16} aria-hidden="true"/>{watch}</span>
      </span>
      <span className="reel-snap" aria-hidden="true">
        <Image src="/art/real-pet.webp" alt="" width={760} height={950} loading="eager" sizes="124px" />
        <span>Milo <Heart size={13} strokeWidth={2.4}/></span>
      </span>
    </button>}
    <dialog ref={dialog} className="reel-dialog" aria-label={title}
      onClose={() => { player.current?.pause(); setOpened(false); }}
      onClick={event => { if (event.target === dialog.current) dialog.current?.close(); }}>
      <div>
        <button type="button" aria-label={close} onClick={() => dialog.current?.close()}><X size={22} /></button>
        {opened && <video src={sampleMovie} ref={player} controls playsInline preload="none" aria-label={title}
          poster={samplePoster} width={480} height={854}>
          <track kind="captions" srcLang={languageTags[locale]} label={languageNames[locale]} src={"/cinema/pond-" + locale + ".vtt"} default/>
        </video>}
      </div>
    </dialog>
  </>;
}
