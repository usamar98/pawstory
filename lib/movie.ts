import { themes, type ActiveTheme, type Locale, type Style } from "./core";

export const giftStories = ["found-me", "golden-butterfly", "human-birthday", "favorite-person", "first-adventure", "talk", "my-eyes", "by-your-side"] as const;
export type GiftStory = (typeof giftStories)[number];
export const recipients = ["myself", "partner", "family", "friend"] as const;
export const occasions = ["celebration", "memorial", "adoption", "everyday", "halloween", "other"] as const;
export type GiftDetails = { recipient: (typeof recipients)[number]; occasion: (typeof occasions)[number]; message: string };
export const suggestedStory: Record<GiftDetails["occasion"], GiftStory> = {
  celebration: "human-birthday", memorial: "by-your-side", adoption: "found-me", everyday: "favorite-person",
  halloween: "first-adventure", other: "my-eyes",
};
export const giftArt: Record<GiftStory, string> = {
  "found-me": "the-day-i-found-you", "golden-butterfly": "watercolor", "human-birthday": "birthday",
  "favorite-person": "real-pet", "first-adventure": "milo-coast", talk: "secret-life",
  "my-eyes": "classic", "by-your-side": "milo-movie",
};
export function isGiftStory(key: string): key is GiftStory {
  return giftStories.some(id => id === key);
}
export const adventures = [...giftStories, ...themes, "royal", "world", "letter", "original"] as const;
// "royal" remains an internal theme for specific films and existing receipts.
export const storyChoices = adventures.filter(id => id !== "royal");
// Keep the original premise for paid orders that are still rendering or retrying.
export const storedAdventures = [...adventures, "heaven"] as const;
export type Adventure = (typeof storedAdventures)[number];
export function isActiveAdventure(key: string): key is (typeof adventures)[number] {
  return adventures.some(id => id === key);
}
export const promptMin = 5;
export const promptLimit = 240;
export const narrators = ["warm", "deep", "off"] as const;
export type MovieCompanion = { name: string; species: "dog" | "cat"; personality: string };
export type MovieProfile = {
  companions?: MovieCompanion[];
  locale: Locale; name: string; species: "dog" | "cat"; adventure: Adventure; style: Style | "realistic";
  gift?: GiftDetails;
  concept?: import("./occasion-films").ConceptId;
  look?: import("./pet-look").PetLook;
  gender?: "boy" | "girl"; birthDate?: string; breed?: string;
  personality: string; toy: string; memory: string; owner: string; idea: string;
};
export type MovieChoice = { voice: (typeof narrators)[number]; subtitles: boolean; profile?: MovieProfile };
export type Screenplay = Omit<MovieChoice, "profile"> & { title: string; lines: string[]; locale: Locale; continuous?: boolean; star?: string; framing?: "auto" | "9:16" | "16:9" | "1:1" };
export function newProfile(locale: Locale): MovieProfile {
  return { locale, name: "", species: "dog", adventure: "original", style: "realistic",
    personality: "", toy: "", memory: "", owner: "", idea: "" };
}
export const sharedMovie = (): MovieChoice => ({ voice: "warm", subtitles: true });
export function baseTheme(adventure: Adventure): ActiveTheme {
  switch (adventure) {
    case "found-me": case "heaven": case "favorite-person": case "by-your-side": return "the-day-i-found-you";
    case "human-birthday": return "birthday";
    case "first-adventure": return "pirate-treasure";
    case "golden-butterfly": case "talk": case "my-eyes": return "secret-life";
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
