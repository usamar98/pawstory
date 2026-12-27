import type { ActiveTheme } from "./core";
import type { GiftStory } from "./movie";
import type { ArchivedFilm } from "./illustrated-films";

export const cinemaArt = {
  "found-me": "pup-door", "golden-butterfly": "pup-moon-lights", "human-birthday": "kit-yarn",
  "favorite-person": "pup-bouquet", "first-adventure": "kit-goal", talk: "kit-valentine",
  "my-eyes": "kit-glow", "by-your-side": "pup-blanket",
  superhero: "pup-kite", "secret-life": "kit-disguise", birthday: "pup-sky-mail",
  "space-explorer": "kit-comet", "pirate-treasure": "pup-chest", "the-day-i-found-you": "pup-pond",
} as const satisfies Record<GiftStory | ActiveTheme, ArchivedFilm["id"]>;

export function cinemaPoster(id: keyof typeof cinemaArt) {
  return "/cinema/" + cinemaArt[id] + ".webp";
}