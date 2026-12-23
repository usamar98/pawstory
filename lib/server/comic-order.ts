import "server-only";
import { marketPricing, petLimits, plans, themes, type BookOffer, type Tier } from "@/lib/core";
import { imageEstimateCents } from "@/lib/generation/config";
import { checkFalCredits } from "./fal-balance";
import { adminComicAvailability, salesAvailability } from "./config";
import { comicReservationCents, packageLimitCents } from "./costs";
import { db, runtimeSettings } from "./db";
import { projectSchema } from "./input";
import { getOwnedPreview } from "./preview";
import { RequestError } from "./security";

export async function prepareComicOrder(
  mode: "purchase" | "admin-test",
  { projectId, tier, offer, dedication }: { projectId: string; tier: Tier; offer: BookOffer; dedication?: string },
  testVideoCents = 0,
) {
  const preview = await getOwnedPreview(projectId);
  if (preview?.status !== "completed" || !preview.canOrder) {
    throw new RequestError("notFound", 404);
  }
  const input = projectSchema.parse(preview.project.input);
  const eligible = mode === "admin-test" ? adminComicAvailability() : salesAvailability(input.locale);
  if (!eligible[tier]) throw new RequestError("unavailable", 503);
  const controls = await runtimeSettings();
  if (controls.paused || controls.disabledTiers.includes(tier)) throw new RequestError("unavailable", 503);

  const plan = plans[tier];
  if (input.pets.length > petLimits[offer]) throw new RequestError("planPets", 422);
  const budget = comicReservationCents(tier);
  if (budget * plan.stories > Math.min(packageLimitCents(tier), controls.dailyAi)) {
    throw new RequestError(mode === "admin-test" ? "adminBudget" : "unavailable", 503);
  }
  const selectedThemes = [input.theme, ...themes.filter((theme) => theme !== input.theme)].slice(0, plan.stories);
  const { data, error } = await db().from("story_templates").select("id").in("id", selectedThemes).eq("enabled", true);
  if (error) throw error;
  if (data.length !== selectedThemes.length) throw new RequestError("unavailable", 503);
  if (mode === "admin-test") await checkFalCredits(plan.stories * (plan.pages + 1) * imageEstimateCents(plan.quality) + testVideoCents);

  return {
    locale: input.locale, petCount: input.pets.length,
    market: marketPricing[input.locale],
    controls, ownerHash: preview.ownerHash,
    items: selectedThemes.map((theme) => ({
      offer, theme, pages: plan.pages, quality: plan.quality, estimated_cents: budget,
      dedication: plan.quality === "premium" ? dedication ?? null : null,
    })),
  };
}
