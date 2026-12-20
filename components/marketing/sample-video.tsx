import type { Locale } from "@/lib/core";
import { sampleMovie, samplePoster, videoCopy } from "@/lib/marketing/video-copy";

export function SampleVideo({ locale }: { locale: Locale }) {
  const copy = videoCopy[locale];
  return <figure className="movie-example">
    <video width={720} height={1280} controls playsInline preload="none" poster={samplePoster} src={sampleMovie}
      aria-label={copy.sample} aria-describedby="sample-description" />
    <figcaption>{copy.sample}<span className="sr-only" id="sample-description">{copy.transcript}</span></figcaption>
  </figure>;
}
