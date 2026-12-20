export const videoMotions = ["tilt", "run", "relax"] as const;
export const videoRatios = ["auto", "9:16", "1:1", "16:9"] as const;
export type VideoMotion = (typeof videoMotions)[number];
export type VideoRatio = (typeof videoRatios)[number];
export const videoDurations = ["5", "30", "60", "120", "180"] as const;
export const videoMusic = ["playful", "gentle", "silent"] as const;
export type VideoDuration = (typeof videoDurations)[number];
export type VideoMusic = (typeof videoMusic)[number];
export const sceneSeconds = 5;
export const sceneCount = (duration: VideoDuration) => Number(duration) / sceneSeconds;
export type VideoPlan = { id: string; motion: VideoMotion; ratio: VideoRatio; duration: VideoDuration; index: number };
export function needsAnchor(plan: VideoPlan) {
  return (plan.index + 1) % 6 === 0 && plan.index + 1 < sceneCount(plan.duration);
}
