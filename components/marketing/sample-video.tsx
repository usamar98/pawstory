import type { Locale } from "@/lib/core";
import { sampleMovie, samplePoster, videoCopy } from "@/lib/marketing/video-copy";
import { ClipPlayer } from "./clip-player";

export function SampleVideo({ locale }: { locale: Locale }) {
  const copy = videoCopy[locale];
  return <figure className="movie-example">
    <ClipPlayer label={copy.sample} poster={samplePoster} src={sampleMovie} />
    <figcaption>{copy.sample}<span className="sr-only" id="sample-description">{copy.transcript}</span></figcaption>
  </figure>;
}
