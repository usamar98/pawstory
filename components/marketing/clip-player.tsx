"use client";

import { useEffect, useRef } from "react";

export function ClipPlayer({ src, poster, label }: { src: string; poster: string; label: string }) {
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

  return <video ref={player} width={720} height={1280} controls muted loop playsInline preload="none"
    poster={poster} src={src} aria-label={label} aria-describedby="sample-description" />;
}
