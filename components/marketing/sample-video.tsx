import type { Locale } from "@/lib/core";
import { sampleMovie, samplePoster, videoCopy } from "@/lib/marketing/video-copy";
import { ClipPlayer } from "./clip-player";

export function SampleVideo({ locale, compact = false }: { locale: Locale; compact?: boolean }) {
  const copy = videoCopy[locale];
  return <figure className="movie-example">
    <ClipPlayer locale={locale} key={locale} label={copy.sample} soundOn={copy.soundOn} soundOff={copy.soundOff} poster={samplePoster} src={sampleMovie} />
    <figcaption>{compact ? copy.shortCaption : copy.sample}<span className="sr-only" id="sample-description">{copy.transcript}</span></figcaption>
  </figure>;
}
