import type { MovieChoice, Screenplay } from "./movie";
import { moviePlans, movieTiers, type VideoTier } from "./marketing/movie-plans";

export const videoMotions = [
  "tilt", "dance", "wave", "run", "spin", "jump", "boop", "wag", "relax", "stretch", "zoomies", "custom",
] as const;
export const motionLimit = 180;
export function motionText(value: string) {
  const text = value.normalize("NFC").replace(/\s+/gu, " ").trim();
  if (text.length < 3 || text.length > motionLimit || !/\p{L}/u.test(text)
    || /[\p{Cc}\p{Cf}<>]|https?:\/\/|www\./iu.test(text)) return "";
  return text;
}
export const videoRatios = ["auto", "9:16", "1:1", "16:9"] as const;
export type VideoMotion = (typeof videoMotions)[number];
export type VideoRatio = (typeof videoRatios)[number];
export const legacyDurations = ["5", "10", "15", "20", "25", "30", "60", "120", "180"] as const;
export const videoDurations = movieTiers.map(tier => moviePlans[tier].duration);
export const supportedFilms = videoDurations;
export function includedDurations(tier: VideoTier, legacy = false): FilmChoice["duration"][] {
  if (legacy) return tier === "basic" ? ["30"] : ["60", "120"];
  return [moviePlans[tier === "ultimate" ? "premium" : tier].duration];
}
export function filmSpec(duration: VideoDuration, story = false) {
  if (!supportedFilms.some(value => value === duration)) throw new Error("Unsupported film length");
  // Legacy 30-second motion clips keep their six 720p segments. Mini uses three narrated HD shots.
  const hd = story || duration !== "30";
  const seconds = hd ? story ? 10 : 20 : 5;
  return { seconds, count: Number(duration) / seconds, resolution: hd ? "1080p" : "720p", cents: hd ? seconds * 6 : 10 } as const;
}
export type FilmStatus = {
  extraScripts?: Screenplay[]; photoCount?: number;
  id: string; duration: VideoDuration; ratio: VideoRatio; motion: VideoMotion; music: VideoMusic;
  screenplay?: Screenplay; ready: number[]; startedAt: number;
};
export function availableRatios(tier: VideoTier, legacy = false) {
  return videoRatios.filter(ratio => (legacy && tier === "basic") || ratio !== "1:1");
}
export const videoScores = ["playful", "gentle", "disco", "lofi", "adventure", "lullaby"] as const;
export const videoMusic = [...videoScores, "silent", "upload"] as const;
export type VideoDuration = (typeof legacyDurations)[number];
export type VideoMusic = (typeof videoMusic)[number];
export type FilmChoice = {
  extras?: import("./movie-extras").MovieExtras;
  id: string; duration: (typeof supportedFilms)[number]; ratio: VideoRatio; motion: VideoMotion;
  story?: MovieChoice; customMotion?: string; pet: number; music: VideoMusic; permission: true;
};
export type BundleProgress = "included" | "scheduled" | "rendering" | "ready" | "expired" | "qualityHold" | "retry";
export const sceneSeconds = 5;
export const sceneCount = (duration: VideoDuration) => Number(duration) / sceneSeconds;
export type MovieSource = { orderId: string; adminTest?: never } | { adminTest: string; orderId?: never };
export type VideoCapacity = {
  remaining: number;
  reserved: number;
  blocked?: "paused" | "unavailable" | "planDisabled" | "sessionLimit" | "networkLimit";
  // Cost and provider balance are only returned for an authenticated admin.
  sceneCents?: number;
  falCents?: number | null;
};
export type VideoPlan = {
  extras?: import("./movie-extras").MovieExtras;
  id: string; motion: VideoMotion; customMotion?: string; ratio: VideoRatio; duration: VideoDuration; index: number;
  orderId?: string; adminTest?: string; groupSize?: number; story?: MovieChoice;
};
export function needsAnchor(plan: VideoPlan) {
  return (plan.index + 1) % 6 === 0 && plan.index + 1 < sceneCount(plan.duration);
}
