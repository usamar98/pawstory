export const videoMotions = ["tilt", "run", "relax"] as const;
export const videoRatios = ["auto", "9:16", "1:1", "16:9"] as const;
export type VideoMotion = (typeof videoMotions)[number];
export type VideoRatio = (typeof videoRatios)[number];
