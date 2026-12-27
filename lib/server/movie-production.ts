import "server-only";
import sharp from "sharp";
import { z } from "zod";
import { isLocale } from "@/lib/core";
import { orderTerms } from "./order-offer";
import { edition } from "./regional-locale";
import { GenerationError } from "@/lib/generation/config";
import { privateFalAsset, readFalResult, submitFal } from "@/lib/generation/fal";
import { lockedScript, motionFilm, submitEdit } from "@/lib/generation/motion";
import { liveLook } from "@/lib/generation/cinematic";
import { imageProvider } from "@/lib/generation/images";
import type { QueueReceipt } from "@/lib/generation/schemas";
import { artStyle, chapters, writeMovie, type BookScript } from "@/lib/generation/story";
import { submitShot } from "@/lib/generation/video";
import type { MovieChoice, Screenplay } from "@/lib/movie";
import { appearanceDirection } from "@/lib/pet-look";
import { findFilm } from "@/lib/occasion-films";
import { photoPackSize } from "@/lib/movie-extras";
import type { VideoPlan } from "@/lib/video";
import { db, readPrivate } from "./db";
import { RequestError } from "./security";

export type Animation = { still: QueueReceipt | string; action: string };
export type Shot = Animation | QueueReceipt | string;
export type Production = { photos?: (QueueReceipt | string)[]; shots: Shot[]; screenplay?: Screenplay; extraScripts?: Screenplay[]; speech?: (QueueReceipt | string)[] };

export async function comicSource(orderId: string) {
  const { data, error } = await db().from("orders").select("project_id,locale,status,order_items(id,title,pages)")
    .eq("id", orderId).maybeSingle();
  if (error) throw error;
  if (!data || data.status !== "completed" || !isLocale(data.locale) || data.order_items.length !== 1)
    throw new RequestError("unavailable", 503);
  const item = data.order_items[0];
  const pages = await db().from("generated_pages").select("number,text,dialogue")
    .eq("order_item_id", item.id).order("number");
  if (pages.error) throw pages.error;
  if (!item.title || pages.data.length !== item.pages) throw new RequestError("unavailable", 503);
  const locale = data.locale === "es" ? edition(data.locale, await orderTerms(orderId)) : data.locale;
  const book: BookScript = { title: item.title, locale, pages: pages.data };
  return { book, prefix: data.project_id + "/comics/" + item.id + "/page-" };
}

export function voiceInput(script: Screenplay, index: number) {
  return {
    text: script.lines[index], voice: script.voice === "deep" ? "Daniel" : "Rachel",
    language_code: script.locale.split("-")[0], enable_safety_checker: true,
    previous_text: script.lines[index - 1], next_text: script.lines[index + 1],
  };
}

export async function checkSpeech(receipt: QueueReceipt) {
  const result = await readFalResult(receipt);
  if (result.state === "failed") throw new GenerationError("speech_failed", false);
  if (result.state !== "complete") return;
  return privateFalAsset(z.object({ audio: z.object({ url: z.url() }) }).parse(result.output).audio.url).href;
}

// Wait for every submission to settle. A network timeout is not proof that
// a provider rejected a paid request, so never automatically resend the batch.
export async function submitBatch<T>(jobs: Promise<T>[]): Promise<T[]> {
  const results = await Promise.allSettled(jobs);
  const rejected = results.filter(job => job.status === "rejected");
  if (rejected.some(job => !(job.reason instanceof GenerationError) || job.reason.submissionUncertain))
    throw new GenerationError("image_submission_unconfirmed", false, true);
  if (rejected.length) throw rejected[0].reason;
  return results.map(job => (job as PromiseFulfilledResult<T>).value);
}

export async function produce(plan: VideoPlan, count: number, photo: Buffer, others: Buffer[] = []): Promise<Production> {
  const indices = Array.from({ length: count }, (_, i) => i);
  if (!plan.story) return { shots: await submitBatch(indices.map(index => submitShot(photo, { ...plan, index }))) };
  const { voice, subtitles, profile }: MovieChoice = plan.story;
  // Only authenticated order handlers can request an adaptation. Do not accept
  // page paths, chapter text or book IDs from a browser.
  const comic = !profile && plan.orderId ? await comicSource(plan.orderId) : undefined;
  const source = comic?.book ?? profile; // No independent story choice for a bundle.
  if (!source) throw new RequestError("invalid", 422);
  // Write each purchased film independently. Keep one reservation, claim and
  // private delivery link, and wait for every script before submitting media.
  const extras = (plan.extras?.films ?? []).map(id => {
    const film = findFilm(id);
    if (!film || !profile) throw new RequestError("invalid", 422);
    return { ...profile, concept: id, adventure: film.adventure, idea: "",
      gift: profile.gift && { ...profile.gift, occasion: film.occasion } };
  });
  const selected = motionFilm(profile,plan.duration);
  const stories = await Promise.all([source, ...extras].map((entry,index) =>
    selected && profile && !index ? lockedScript(selected,profile) : writeMovie(count, entry)));
  const scripts = stories.map(({ title, locale, shots, continuity },index) => ({
    ...(selected && !index && { star:profile!.name, framing:plan.ratio }),
    voice, subtitles, title, locale, ...(continuity && { continuous: true }), lines: shots.map(shot => shot.line),
  }));
  const shots = stories.flatMap(story => story.shots);
  const frames = comic ? chapters(comic.book, count) : [];
  const art = comic && await Promise.all(frames.map(async ({ frame }) =>
    Buffer.from(await readPrivate(comic.prefix + frame + "-art.jpg"))));
  const referenceUrls = profile ? [photo, ...others].map(bytes => "data:image/jpeg;base64," + bytes.toString("base64")) : [];
  const identity = others.length
    ? "Show exactly " + referenceUrls.length + " pets together in every shot, one per reference photo in cast order. Match their species, markings, relative sizes and fur. Never merge or duplicate them."
    : `Keep exactly the same pet from the photo, fur, markings, size and eye color. ${profile ? appearanceDirection(profile.species, profile.look) : ""}`;
  const dimensions = profile && plan.ratio === "auto" ? await sharp(photo).metadata() : undefined;
  const portrait = dimensions ? dimensions.height > dimensions.width : plan.ratio === "9:16";
  const visuals = shots.map(async ({ scene, action }, index) => {
    if (selected && index < count) return submitEdit(selected.id, index, photo, undefined, profile?.look);
    if (art) return submitShot(art[index], { ...plan, index }, action);
    const filmIndex = Math.floor(index / count);
    const { continuity, shots: sequence } = stories[filmIndex];
    const destination = sequence[(index % count) + 1]?.scene;
    const style = profile!.style === "realistic" ? liveLook : artStyle(profile!.style);
    const still = await imageProvider.submit({
      prompt: [style, identity, "One continuous scene. No humans' faces, typography, logos, borders or panels.",
        continuity, scene].filter(Boolean).join(" "),
      quality: "standard", referenceUrls, aspectRatio: portrait ? "9:16" : "16:9",
      // Share a seed within a take when supported, never across purchased films.
      sceneKey: plan.id + "/movie/" + (continuity ? "take/" + filmIndex : index),
    });
    // The motion model sees the same target description as the image editor.
    // Look up the next pose inside this screenplay, never in the flattened batch.
    const movement = continuity ? [continuity, action, destination && "Arrive at this pose: " + destination]
      .filter(Boolean).join(" ") : action;
    return { still, action: movement };
  });
  const speech = voice === "off" ? [] : scripts.flatMap(script => indices.map(i =>
    submitFal("fal-ai/elevenlabs/tts/multilingual-v2", voiceInput(script, i), true, true)));
  const backstage = [
    "Settling into a tiny canvas director chair near a camera on a tripod.",
    "Peeking curiously through the opening of a miniature film slate.",
    "A candid close-up, nose almost touching the camera lens.",
    "Looking up at a fluffy overhead boom microphone with a curious head tilt.",
    "An exuberant leap through soft golden light on a film set.",
    "Curled up on a director's folded jacket beside a vintage film reel after the shoot.",
  ];
  if (backstage.length !== photoPackSize) throw new Error("Photo pack size mismatch");
  const photos = plan.extras?.photos ? backstage.map((description, index) => imageProvider.submit({
    prompt: [identity, "Behind-the-scenes pet photography, soft natural light on a movie set. No people, text, logos or borders.", description].join(" "),
    quality: "standard", aspectRatio: "9:16", referenceUrls, sceneKey: plan.id + "/backstage/" + index,
  })) : [];
  const results = await submitBatch<QueueReceipt | Animation>([...visuals, ...speech, ...photos]);
  const audioEnd = shots.length + speech.length;
  return {
    screenplay: scripts[0], shots: results.slice(0, shots.length),
    speech: results.slice(shots.length, audioEnd) as QueueReceipt[],
    ...(scripts.length > 1 && { extraScripts: scripts.slice(1) }),
    ...(photos.length && { photos: results.slice(audioEnd) as QueueReceipt[] }),
  };
}
