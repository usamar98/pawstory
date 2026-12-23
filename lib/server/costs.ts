import "server-only";
import { plans, type Tier } from "@/lib/core";
import { imageEstimateCents, llmEstimateCents } from "@/lib/generation/config";
import { integerSetting } from "./config";

export function previewReservationCents() {
  const illustration = imageEstimateCents("preview");
  const outline = llmEstimateCents("preview");
  return illustration * 2 + outline * 2;
}

export function comicReservationCents(tier: Tier) {
  const illustration = imageEstimateCents(plans[tier].quality);
  const outline = llmEstimateCents("comic");
  return (plans[tier].pages + 3) * illustration + outline * 2;
}

export function packageLimitCents(tier: Tier) {
  return integerSetting(`MAX_${tier.toUpperCase()}_GENERATION_CENTS`, { basic: 200, premium: 350, ultimate: 660 }[tier], 0, 50_000);
}
