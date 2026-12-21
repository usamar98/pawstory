import type { Tier } from "./core";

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
export const videoDurations = ["5", "10", "15", "20", "25", "30", "60", "120", "180"] as const;
export function includedDurations(tier: Tier) {
  return videoDurations.filter(length => tier !== "basic" || Number(length) <= 60);
}
export const videoScores = ["playful", "gentle", "disco", "lofi", "adventure", "lullaby"] as const;
export const videoMusic = [...videoScores, "silent", "upload"] as const;
export type VideoDuration = (typeof videoDurations)[number];
export type VideoMusic = (typeof videoMusic)[number];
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
  id: string; motion: VideoMotion; customMotion?: string; ratio: VideoRatio; duration: VideoDuration; index: number;
  orderId?: string; adminTest?: string;
};
export function needsAnchor(plan: VideoPlan) {
  return (plan.index + 1) % 6 === 0 && plan.index + 1 < sceneCount(plan.duration);
}
