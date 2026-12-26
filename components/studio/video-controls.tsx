"use client";

import { ArrowUpFromLine, Dog, EyeClosed, Hand, Heart, Music4, PawPrint, PencilLine, RotateCw, Sunrise, Waves, Zap } from "lucide-react";
import { StoryControls } from "./story-controls";
import type { MovieChoice } from "@/lib/movie";
import type { VideoTier } from "@/lib/marketing/movie-plans";
import type { Locale } from "@/lib/core";
import type { EditorText } from "@/lib/marketing/video-editor";
import {
  availableRatios, filmSpec, includedDurations, motionLimit, motionText, videoDurations, videoMotions,
  type VideoMotion, type VideoRatio, type FilmChoice,
} from "@/lib/video";

const icons = {
  tilt: Dog, dance: Music4, wave: Hand, run: PawPrint, spin: RotateCw, jump: ArrowUpFromLine,
  boop: Heart, wag: Waves, relax: EyeClosed, stretch: Sunrise, zoomies: Zap, custom: PencilLine,
};
const tips = {
  tilt: "portraitHint", dance: "bodyHint", wave: "pawHint", run: "bodyHint", spin: "bodyHint", jump: "bodyHint",
  boop: "portraitHint", wag: "tailHint", relax: "portraitHint", stretch: "bodyHint", zoomies: "bodyHint",
} as const;

type FilmLength = FilmChoice["duration"];
type Props = {
  locale: Locale; story?: MovieChoice; setStory: (story?: MovieChoice) => void;
  standalone?: boolean; bundleOnly?: boolean; lockStory?: boolean; editProfile?: boolean; species?: "dog" | "cat"; t: EditorText; tier?: VideoTier; legacy?: boolean;
  motion: VideoMotion; setMotion: (value: VideoMotion) => void;
  customMotion: string; setCustomMotion: (value: string) => void;
  ratio: VideoRatio; setRatio: (value: VideoRatio) => void;
  duration: FilmLength; setDuration: (value: FilmLength) => void;
};

export function VideoControls({ locale, story, setStory, standalone, bundleOnly, lockStory, editProfile, species, t, tier, legacy, motion, setMotion, customMotion, setCustomMotion,
  ratio, setRatio, duration, setDuration }: Props) {
  const custom = motion === "custom" && motionText(customMotion);
  return <>
    {!legacy && <StoryControls locale={locale} value={story} standalone={standalone} lockStory={lockStory || duration === "30"} editProfile={editProfile} species={species} change={setStory} />}
    {!story && <div className="movie-actions">
      <fieldset className="movie-looks">
        <legend>{t.motion}</legend>
        {videoMotions.map((action) => {
          const Icon = icons[action];
          return <label key={action}>
            <input type="radio" name="motion" value={action} checked={motion === action} onChange={() => setMotion(action)} />
            <Icon size={22} aria-hidden="true" />{t[action]}
          </label>;
        })}
      </fieldset>
      {motion === "custom" ? <div className="movie-custom">
        <label htmlFor="pet-movement">{t.motionLabel}</label>
        <textarea id="pet-movement" required rows={3} value={customMotion} maxLength={motionLimit}
          aria-invalid={!!customMotion && !custom} aria-describedby="motion-help"
          placeholder={t.motionExample} onChange={event => setCustomMotion(event.target.value)} />
        <div>
          {!customMotion && <button type="button" className="movie-link" onClick={() => setCustomMotion(t.motionExample)}>{t.useExample}</button>}
          <span>{customMotion.length} / {motionLimit}</span>
        </div>
        <p id="motion-help">{customMotion && !custom ? t.badMotion : t.motionTip}</p>
      </div> : <p className="movie-tip" aria-live="polite">{t[tips[motion]]}</p>}
    </div>}
    <div className="movie-options">
      <label className="movie-format">{t.format}
        <select value={ratio} onChange={(event) => setRatio(event.target.value as VideoRatio)}>
          {availableRatios(tier ?? "basic", legacy).map((format) => <option key={format} value={format}>{t[format]}{format !== "auto" && " · " + format}</option>)}
        </select>
      </label>
      <label className="movie-format">{t.duration}
        <select disabled={!!tier && includedDurations(tier, legacy).length === 1} value={duration} onChange={(event) => setDuration(event.target.value as FilmLength)}>
          {(tier ? includedDurations(tier, legacy) : videoDurations.filter(length => length !== "30" || (!bundleOnly && !!story))).map((length) => <option key={length} value={length}>{t[length]} · {filmSpec(length, !!story).resolution}</option>)}
        </select>
      </label>
    </div>
  </>;
}
