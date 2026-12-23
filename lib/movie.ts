import { themes, type ActiveTheme, type Locale, type Style } from "./core";

export const adventures = [...themes, "royal", "world", "letter", "original"] as const;
export type Adventure = (typeof adventures)[number];
export const promptMin = 5;
export const promptLimit = 240;
export const narrators = ["warm", "deep", "off"] as const;
export type MovieProfile = {
  locale: Locale; name: string; species: "dog" | "cat"; adventure: Adventure; style: Style | "realistic";
  personality: string; toy: string; memory: string; owner: string; idea: string;
};
export type MovieChoice = { voice: (typeof narrators)[number]; subtitles: boolean; profile?: MovieProfile };
export type Screenplay = Omit<MovieChoice, "profile"> & { title: string; lines: string[]; locale: Locale };
export function newProfile(locale: Locale): MovieProfile {
  return { locale, name: "", species: "dog", adventure: "original", style: "cinematic",
    personality: "", toy: "", memory: "", owner: "", idea: "" };
}
export const sharedMovie = (): MovieChoice => ({ voice: "warm", subtitles: true });
export function baseTheme(adventure: Adventure): ActiveTheme {
  switch (adventure) {
    case "royal": case "original": return "secret-life";
    case "world": return "pirate-treasure";
    case "letter": return "the-day-i-found-you";
    default: return adventure;
  }
}
// "original" means the user supplies the plot. Only the database needs a base theme.
export function hasPreset(adventure?: Adventure) {
  return !!adventure && adventure !== "original";
}
export function validStory(adventure?: Adventure, idea = "") {
  return idea.length <= promptLimit && (hasPreset(adventure) || idea.trim().length >= promptMin);
}
export function validProfile(profile: MovieProfile) {
  return !!profile.name.trim() && validStory(profile.adventure, profile.idea);
}
export function storyCost(count: number, narrated: boolean, illustrations: boolean, imageCents: number, scriptCents: number) {
  // Max 125 characters of speech per scene. Round each provider charge up.
  return scriptCents + count * ((narrated ? 2 : 0) + (illustrations ? imageCents : 0));
}
