import "server-only";
import sharp from "sharp";
import { z } from "zod";
import { isLocale } from "@/lib/core";
import { orderTerms } from "./order-offer";
import { edition } from "./regional-locale";
import { GenerationError } from "@/lib/generation/config";
import { privateFalAsset, readFalResult, submitFal } from "@/lib/generation/fal";
import { imageProvider } from "@/lib/generation/images";
import type { QueueReceipt } from "@/lib/generation/schemas";
import { artStyle, chapters, writeMovie, type BookScript } from "@/lib/generation/story";
import { submitShot } from "@/lib/generation/video";
import type { MovieChoice, Screenplay } from "@/lib/movie";
import type { VideoPlan } from "@/lib/video";
import { db, readPrivate } from "./db";
import { RequestError } from "./security";

export type Animation = { still: QueueReceipt | string; action: string };
export type Shot = Animation | QueueReceipt | string;
export type Production = { shots: Shot[]; screenplay?: Screenplay; speech?: (QueueReceipt | string)[] };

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
  const { title, locale, shots } = await writeMovie(count, source);
  const screenplay = { voice, subtitles, title, locale, lines: shots.map(shot => shot.line) };
  const frames = comic ? chapters(comic.book, count) : [];
  const art = comic && await Promise.all(frames.map(async ({ frame }) =>
    Buffer.from(await readPrivate(comic.prefix + frame + "-art.jpg"))));
  const referenceUrls = profile ? [photo, ...others].map(bytes => "data:image/jpeg;base64," + bytes.toString("base64")) : [];
  const identity = others.length
    ? "Show exactly " + referenceUrls.length + " pets together in every shot, one per reference photo in cast order. Match their species, markings, relative sizes and fur. Never merge or duplicate them."
    : "Keep exactly the same pet from the photo, fur, markings, size and eye color.";
  const dimensions = profile && plan.ratio === "auto" ? await sharp(photo).metadata() : undefined;
  const portrait = dimensions ? dimensions.height > dimensions.width : plan.ratio === "9:16";
  const visuals = shots.map(async ({ scene, action }, index) => {
    if (art) return submitShot(art[index], { ...plan, index }, action);
    const style = profile!.style === "realistic" ? "Photorealistic film still, natural cinematic lighting." : artStyle(profile!.style);
    const still = await imageProvider.submit({
      prompt: [style, identity, "One continuous scene. No humans' faces, typography, logos, borders or panels.", scene].join(" "),
      quality: "standard", referenceUrls, aspectRatio: portrait ? "9:16" : "16:9",
      sceneKey: plan.id + "/movie/" + index,
    });
    return { still, action };
  });
  const speech = voice === "off" ? [] : indices.map(i =>
    submitFal("fal-ai/elevenlabs/tts/multilingual-v2", voiceInput(screenplay, i), true, true));
  const results = await submitBatch<QueueReceipt | Animation>([...visuals, ...speech]);
  return { screenplay, shots: results.slice(0, count), speech: results.slice(count) as QueueReceipt[] };
}
