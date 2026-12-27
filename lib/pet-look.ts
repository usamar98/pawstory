export const petSizes = ["tiny", "small", "medium", "large"] as const;
export const petBuilds = ["slim", "average", "stocky"] as const;
export const petTails = {
  dog: ["long", "short", "curled", "none"],
  cat: ["long", "short", "fluffy", "none"],
} as const;
export const curls = ["tight", "loose"] as const;
export type PetSpecies = keyof typeof petTails;
export type PetLook = {
  size?: typeof petSizes[number];
  build?: typeof petBuilds[number];
  tail?: typeof petTails[PetSpecies][number];
  curl?: typeof curls[number];
};

export function validLook(species: PetSpecies, look?: PetLook) {
  return !look || ((!look.tail || petTails[species].some(t => t === look.tail)) &&
    (!look.curl || look.tail === "curled"));
}

// Prompts use fixed phrases. All four choices are optional, and a photo stays authoritative.
export function appearanceDirection(species: PetSpecies, look?: PetLook) {
  if (!look) return "";
  const tail = look.tail === "none" ? "no visible tail" : look.tail === "curled" && look.curl
    ? (look.curl === "tight" ? "tightly curled tail" : "loosely curled tail")
    : look.tail && look.tail + " tail";
  const features = [look.size && look.size + " for a " + species, look.build && look.build + " build", tail].filter(Boolean);
  if (!features.length) return "";
  return "Keep the " + species + " consistent across scenes (" + features.join(", ") +
    "). Use these details for proportions or obscured features. Preserve the pet’s identity and any traits visible in the reference photo.";
}
