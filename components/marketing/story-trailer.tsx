"use client";

import Image from "next/image";
import { Heart, Play, X } from "lucide-react";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Locale } from "@/lib/core";
import { sampleMovie, samplePoster } from "@/lib/marketing/video-copy";

export function StoryTrailer({ locale, watch, title, close }: {
  locale: Locale; watch: string; title: string; close: string;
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
    <button type="button" aria-haspopup="dialog" aria-label={watch + " · 1:00"} className="reel-film" onClick={play}>
      <span className="reel-frame">
        <Image src={samplePoster} alt="" fill sizes="(max-width: 650px) 48vw, (max-width: 1000px) 26vw, (max-width: 1750px) 18vw, 312px" preload />
        <span className="reel-watch"><Play fill="currentColor" size={16} aria-hidden="true"/>{watch}</span>
      </span>
      <span className="reel-snap" aria-hidden="true">
        <Image src="/art/real-pet.webp" alt="" width={760} height={950} loading="eager" sizes="124px" />
        <span>Milo <Heart size={13} strokeWidth={2.4}/></span>
      </span>
    </button>
    <dialog ref={dialog} className="reel-dialog" aria-label={title}
      onClose={() => { player.current?.pause(); setOpened(false); }}
      onClick={event => { if (event.target === dialog.current) dialog.current?.close(); }}>
      <div>
        <button type="button" aria-label={close} onClick={() => dialog.current?.close()}><X size={22} /></button>
        {opened && <video src={sampleMovie(locale)} ref={player} controls playsInline preload="none" aria-label={title} aria-describedby="sample-description"
          poster={samplePoster} width={720} height={1280} />}
      </div>
    </dialog>
  </>;
}
