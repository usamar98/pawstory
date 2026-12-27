"use client";

import { Volume2, VolumeX } from "lucide-react";
import { languageNames, languageTags, type Locale } from "@/lib/core";
import { useEffect, useRef, useState } from "react";

export function ClipPlayer({ src, poster, label, soundOn, soundOff, locale }: {
  locale: Locale;
  src: string; poster: string; label: string; soundOn: string; soundOff: string;
}) {
  const [muted, setMuted] = useState(true);
  const player = useRef<HTMLVideoElement>(null);
  const heardStory = useRef(false);
  useEffect(() => {
    const video = player.current;
    if (!video || !window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Load the example only when it's in view. Respect an explicit pause or blocked autoplay.
    let playOnEntry = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= .5) {
        if (playOnEntry) void video.play().catch(() => {});
        playOnEntry = false;
      } else if (!video.paused) {
        video.pause();
        playOnEntry = true;
      }
    }, { threshold: .5 });
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return <>
    <video ref={player} width={480} height={854} controls muted={muted} loop playsInline preload="none"
      onVolumeChange={({ currentTarget }) => {
        setMuted(currentTarget.muted);
        if (!currentTarget.muted) heardStory.current = true;
      }}
      poster={poster} src={src} aria-label={label} aria-describedby="sample-description">
      <track kind="captions" srcLang={languageTags[locale]} label={languageNames[locale]} src={"/cinema/pond-" + locale + ".vtt"} default/>
    </video>
    <button type="button" className="movie-sound" onClick={() => {
      const video = player.current;
      if (!video) return;
      // A muted preview can be halfway through when the visitor asks to hear the story.
      if (video.muted && !heardStory.current && video.currentTime > 0) video.currentTime = 0;
      video.muted = !video.muted;
      if (!video.muted && video.paused) void video.play().catch(() => {});
    }}>
      {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}{muted ? soundOn : soundOff}
    </button>
  </>;
}
