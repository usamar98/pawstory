"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function ClipPlayer({ src, poster, label, soundOn, soundOff }: {
  src: string; poster: string; label: string; soundOn: string; soundOff: string;
}) {
  const [muted, setMuted] = useState(true);
  const player = useRef<HTMLVideoElement>(null);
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
    <video ref={player} width={720} height={1280} controls muted={muted} loop playsInline preload="none"
      onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
      poster={poster} src={src} aria-label={label} aria-describedby="sample-description" />
    <button type="button" className="movie-sound" onClick={() => {
      const video = player.current;
      if (!video) return;
      video.muted = !video.muted;
      if (!video.muted && video.paused) void video.play().catch(() => {});
    }}>
      {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}{muted ? soundOn : soundOff}
    </button>
  </>;
}
