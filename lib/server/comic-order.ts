import "server-only";
import { marketPricing, plans, themes, type Tier } from "@/lib/core";
import { adminComicAvailability, salesAvailability } from "./config";
import { comicReservationCents, packageLimitCents } from "./costs";
import { db, runtimeSettings } from "./db";
import { projectSchema } from "./input";
import { getOwnedPreview } from "./preview";
import { RequestError } from "./security";

export async function prepareComicOrder(
  mode: "purchase" | "admin-test",
  { projectId, tier, dedication }: { projectId: string; tier: Tier; dedication?: string },
) {
  const preview = await getOwnedPreview(projectId);
  if (preview?.status !== "completed" || preview.project.photos_deleted_at || preview.project.photos_deletion_requested_at) {
    throw new RequestError("notFound", 404);
  }
  const input = projectSchema.parse(preview.project.input);
  const eligible = mode === "admin-test" ? adminComicAvailability() : salesAvailability(input.locale);
  if (!eligible[tier]) throw new RequestError("unavailable", 503);
  const controls = await runtimeSettings();
  if (controls.paused || controls.disabledTiers.includes(tier)) throw new RequestError("unavailable", 503);

  const plan = plans[tier];
  if (input.pets.length > plan.maxPets) throw new RequestError("planPets", 422);
  const budget = comicReservationCents(tier);
  if (budget * plan.stories > Math.min(packageLimitCents(tier), controls.dailyAi)) {
    throw new RequestError(mode === "admin-test" ? "adminBudget" : "unavailable", 503);
  }
  const selectedThemes = plan.stories === 1 ? [input.theme] : [...themes];
  const { data, error } = await db().from("story_templates").select("id").in("id", selectedThemes).eq("enabled", true);
  if (error) throw error;
  if (data.length !== selectedThemes.length) throw new RequestError("unavailable", 503);

  return {
    locale: input.locale,
    market: marketPricing[input.locale],
    dailyAi: controls.dailyAi,
    items: selectedThemes.map((theme) => ({
      theme, pages: plan.pages, quality: plan.quality, estimated_cents: budget,
      dedication: plan.quality === "premium" ? dedication ?? null : null,
    })),
  };
}
