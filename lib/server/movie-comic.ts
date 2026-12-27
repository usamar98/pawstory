import "server-only";
import { plans, marketPricing, type Locale } from "../core";
import { baseTheme, type MovieProfile } from "../movie";
import { movieTitle } from "../movie-copy";
import { findFilm } from "../occasion-films";
import { appearanceDirection } from "../pet-look";
import { imageEstimateCents } from "../generation/config";
import type { FilmChoice } from "../video";
import { bookBudgetRpc } from "./ai-budget";
import { comicProductionReady, videoCents } from "./config";
import { comicReservationCents, packageLimitCents } from "./costs";
import { db, putPrivate, type runtimeSettings } from "./db";
import { checkFalCredits } from "./fal-balance";
import { projectSchema } from "./input";
import { storeProject } from "./regional-locale";
import { RequestError } from "./security";
import { filmUnits } from "./video-budget";

type Controls = Awaited<ReturnType<typeof runtimeSettings>>;

// The poster already supplied the customer's reference. Keep the main movie's
// story and the selected pet together, independent of the extra films.
export async function prepareMovieComic(profile: MovieProfile, controls: Controls) {
  const theme = baseTheme(profile.adventure);
  const budget = comicReservationCents("basic");
  if (!comicProductionReady() || budget > Math.min(packageLimitCents("basic"), controls.dailyAi)) {
    throw new RequestError("unavailable", 503);
  }
  const { data, error } = await db().from("story_templates").select("id").eq("id", theme).eq("enabled", true).maybeSingle();
  if (error) throw error;
  if (!data) throw new RequestError("unavailable", 503);
  const project = projectSchema.parse({
    theme, locale:profile.locale, adventure:profile.adventure, idea:profile.idea, gift:profile.gift, style:"classic",
    pets:[{ name:profile.name, species:profile.species, photoCount:1, traits:[], habits:profile.personality,
      gender:profile.gender, breed:profile.breed?.slice(0,55), memory:profile.memory, owner:profile.owner, toy:profile.toy }],
  });
  const movieComic = {
    title:movieTitle(profile).slice(0,100), premise:findFilm(profile.concept)?.premise,
    appearance:appearanceDirection(profile.species,profile.look),
  };
  return {
    input:storeProject({ ...project, product:"video", movieComic }),
    item:{ theme, pages:plans.basic.pages, quality:plans.basic.quality, estimated_cents:budget, dedication:null },
  };
}

type Comic = Awaited<ReturnType<typeof prepareMovieComic>>;

// The existing admin admission transaction requires a private poster and
// reserves the book budget under its normal lock. No Stripe order is created.
export async function createMovieComicTest(comic: Comic, video: FilmChoice, photo: Buffer, owner: string,
  email: string, locale: Locale, controls: Controls) {
  const videoEstimate = filmUnits(video) * videoCents;
  await checkFalCredits((comic.item.pages + 1) * imageEstimateCents(comic.item.quality) + videoEstimate);
  const { coverLayout, renderArtwork } = await import("../generation/compose");
  const title = comic.input.movieComic.title;
  const path = video.id + "/previews/movie-poster.jpg";
  await putPrivate(path, await renderArtwork(coverLayout(title, "", locale, true), photo, 600), "image/jpeg");
  const { error } = await db().from("previews").upsert({
    project_id:video.id, status:"completed", title, cover_path:path,
    completed_at:new Date().toISOString(), character:{ source:"movie-poster" },
  }, { onConflict:"project_id", ignoreDuplicates:true });
  if (error) throw error;
  const test = await bookBudgetRpc<{ result:string; order_id?:string }>("create_admin_test_comic", {
    p_project_id:video.id, p_session_hash:owner, p_admin_email:email, p_tier:"basic",
    p_catalog_cents:marketPricing[locale].comic, p_currency:marketPricing[locale].currency,
    p_items:[{ ...comic.item, offer:"comic" }],
  }, controls, videoEstimate);
  if (test.result === "budget") throw new RequestError("adminBudget", 429);
  if (test.result === "conflict") throw new RequestError("checkoutActive", 409);
  if (!test.order_id) throw new RequestError("unavailable", 503);
  return test.order_id;
}
