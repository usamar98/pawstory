import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";
import { pageWidth, plans, type ProjectInput, storedThemes } from "../core";
import { db, putPrivate, readPrivate, signPrivate } from "../server/db";
import { storedProjectSchema } from "../server/input";
import { readProject } from "../server/regional-locale";
import { coverLayout, normalizeArtwork, panelLayout, renderArtwork, renderPdf, renderShare } from "./compose";
import { type ArtQuality, GenerationError, imageEstimateCents, llmEstimateCents, openAiUsageCents } from "./config";
import { imageProvider, referenceLinkSeconds } from "./images";
import { type Character, type GenerationState, previewReferenceSchema, stateSchema } from "./schemas";
import { illustrationPrompt, type LlmUsage, writePreview, writeStory } from "./story";

export { GenerationError } from "./config";

export type GenerationJob = {
  id: string;
  kind: "preview" | "comic";
  project_id: string;
  order_item_id: string | null;
  stage: string;
  state: unknown;
  progress: number;
  failures: number;
  deadline_at: string;
  created_at?: string;
  run_token: string;
  budget_cents: number;
  estimated_cents: number;
};

export type JobAdvance = {
  stage: string;
  state: GenerationState;
  progress: number;
  delaySeconds?: number;
  estimatedCents?: number;
  preview?: { title: string; intro: string; cover_path: string; character: unknown };
  comic?: {
    title: string;
    cover_path: string;
    pdf_path: string;
    pages: { number: number; path: string; text: string; dialogue: string }[];
    share_square_path: string;
    share_story_path: string;
  };
};

const illustrationConcurrency = 4;
const pageRenderBatch = 3;
const coverKey = "cover";
const jpeg = "image/jpeg";
const panelKey = (page: number) => `page-${page}`;

const itemSchema = z.object({
  theme: z.enum(storedThemes),
  pages: z.number().int().min(1).max(plans.premium.pages),
  quality: z.enum(["premium", "standard"]),
  order_id: z.string().uuid(),
  dedication: z.string().max(240).nullable(),
});

type SourcePhoto = { pet_index: number; position: number; object_path: string };
type IllustrationTask = { key: string; scene: string; cover: boolean };

function previewCheckpoint(state: GenerationState) {
  if (state.illustrations.cover?.artPath) return { stage: "composing", progress: 85 };
  if (state.illustrations.cover?.receipt) return { stage: "illustrations", progress: 53 };
  if (state.preview) return { stage: "illustrations", progress: 30 };
  return { stage: "character", progress: 6 };
}

class Progress {
  state: GenerationState;
  private spend: number;

  constructor(readonly job: GenerationJob) {
    this.state = stateSchema.parse(job.state ?? {});
    this.spend = job.estimated_cents + (this.state.spendOverageCents ?? 0);
  }

  async save(state: GenerationState, cost = 0, reconcile = false) {
    const spend = Math.max(0, this.spend + cost);
    if (cost > 0 && spend > this.job.budget_cents && !reconcile) throw new GenerationError("generation_budget_exhausted", false);
    // Provider-reported cost can differ from the reservation. Retain the overage
    // while keeping the database reservation ledger bounded and prevent new calls.
    const charged = Math.min(spend, this.job.budget_cents);
    const facts = { ...state, spendOverageCents: spend - charged || undefined };
    const now = new Date().toISOString();
    const { data, error } = await db().from("generation_jobs")
      .update({ state: facts, estimated_cents: charged, updated_at: now,
        ...(this.job.kind === "preview" && previewCheckpoint(facts)),
      })
      .eq("id", this.job.id).eq("run_token", this.job.run_token).eq("status", "running")
      .gt("deadline_at", now).gt("lease_expires_at", now).select("id").maybeSingle();
    if (error) throw new GenerationError("generation_state_unavailable", true);
    if (!data) throw new GenerationError("generation_lease_expired", true);
    this.state = facts;
    this.spend = spend;
  }

  next(stage: string, progress: number, delaySeconds = 0): JobAdvance {
    return { stage, progress, state: this.state, delaySeconds };
  }

  async runLlm<T>(task: () => Promise<{ result: T; usage: LlmUsage }>, field: (result: T) => Partial<GenerationState>) {
    if (this.state.llmPending) throw new GenerationError("story_submission_unconfirmed", false, true);
    const reserve = llmEstimateCents(this.job.kind);
    await this.save({ ...this.state, llmPending: true }, reserve);
    let data: Awaited<ReturnType<typeof task>>;
    try {
      data = await task();
    } catch (error) {
      // Never automatically replay a potentially accepted request whose response was lost.
      if (error instanceof GenerationError && !error.submissionUncertain) {
        const rejected = ["story_provider_rejected", "generation_configuration"].includes(error.code);
        await this.save({ ...this.state, llmPending: false }, rejected ? -reserve : 0);
      }
      throw error;
    }
    const { usage, result } = data;
    const measured = usage.inputTokens || usage.outputTokens
      ? openAiUsageCents(usage.inputTokens, usage.outputTokens)
      : reserve;
    await this.save({ ...this.state, ...field(result), llmPending: false, llmUsage: usage }, measured - reserve, true);
  }
}

type StoredProject = z.infer<typeof storedProjectSchema>;
async function loadProject(id: string): Promise<StoredProject> {
  const { data, error } = await db().from("story_projects").select("input")
    .eq("id", id).is("deletion_requested_at", null).is("deleted_at", null).maybeSingle();
  if (error) throw new GenerationError("generation_state_unavailable", true);
  if (!data) throw new GenerationError("project_unavailable", false);
  return storedProjectSchema.parse(readProject(data.input));
}

async function loadReferences(id: string, project: ProjectInput, all: boolean) {
  const { data, error } = await db().from("pet_images").select("pet_index,position,object_path")
    .eq("project_id", id).order("pet_index").order("position");
  if (error) throw new GenerationError("generation_state_unavailable", true);
  const photos = (data ?? []) as SourcePhoto[];
  if (project.pets.some((pet, index) => photos.filter((image) => image.pet_index === index).length !== pet.photoCount)) {
    throw new GenerationError("pet_reference_missing", false);
  }
  return Promise.all(photos.filter((photo) => all || photo.position === 0).map(async (photo) => ({
    petIndex: photo.pet_index,
    url: await signPrivate(photo.object_path, referenceLinkSeconds),
  })));
}

async function loadPaidItem(job: GenerationJob) {
  const conn = db();
  const { data, error } = await conn.from("order_items").select("theme,pages,quality,dedication,order_id")
    .eq("id", job.order_item_id!).maybeSingle();
  if (error) throw new GenerationError("generation_state_unavailable", true);
  if (!data) throw new GenerationError("order_not_paid", false);
  const item = itemSchema.parse(data);
  const order = await conn.from("orders").select("id").eq("id", item.order_id)
    .eq("project_id", job.project_id).in("status", ["paid", "generating", "generation_failed"]).maybeSingle();
  if (order.error) throw new GenerationError("generation_state_unavailable", true);
  if (!order.data) throw new GenerationError("order_not_paid", false);
  return item;
}

async function loadAcceptedPreview(id: string) {
  const { data, error } = await db().from("previews").select("title,intro,character")
    .eq("project_id", id).eq("status", "completed").maybeSingle();
  if (error) throw new GenerationError("generation_state_unavailable", true);
  if (!data || typeof data.title !== "string" || typeof data.intro !== "string") {
    throw new GenerationError("pet_reference_missing", false);
  }
  return { title: data.title, intro: data.intro, ...previewReferenceSchema.parse(data.character) };
}

async function collectArtwork(progress: Progress, tasks: IllustrationTask[], quality: ArtQuality, prefix: string, pollUntil = 0) {
  const active = tasks.filter(({ key }) => {
    const image = progress.state.illustrations[key];
    return image?.receipt && !image.artPath;
  });
  if (!active.length) return;
  let previewBytes: Buffer | undefined;
  const settled = await Promise.allSettled(active.map(async ({ key }) => {
    const image = progress.state.illustrations[key];
    let output = await imageProvider.retrieve(image.receipt!);
    // The receipt is already durable. Only poll the existing request, never
    // spend again on a timeout. Hard bound keeps room for storage and commit.
    for (let i = 0; output.status === "waiting" && Date.now() < pollUntil && i < 26; i++) {
      await sleep(1200);
      output = await imageProvider.retrieve(image.receipt!);
    }
    if (output.status === "waiting") return image;
    if (output.status === "failed") {
      if (output.canRetry && image.tried < 2) return { ...image, receipt: undefined };
      throw new GenerationError("image_generation_failed", false);
    }
    const artPath = `${prefix}/${key}-art.jpg`;
    const bytes = await normalizeArtwork(output.bytes, quality);
    await putPrivate(artPath, bytes, jpeg);
    if (quality === "preview") previewBytes = bytes;
    return { ...image, artPath, providerUsage: output.usage };
  }));
  const illustrations = { ...progress.state.illustrations };
  let firstError: unknown;
  let costAdjustment = 0;
  for (const [index, result] of settled.entries()) {
    if (result.status === "fulfilled") {
      const image = result.value;
      illustrations[active[index].key] = image;
      if (image.artPath && image.providerUsage && image.reservedCents) {
        costAdjustment += Math.ceil(image.providerUsage.cost * 100) - image.reservedCents;
      }
    } else firstError ??= result.reason;
  }
  await progress.save({ ...progress.state, illustrations }, costAdjustment, true);
  if (firstError) throw firstError;
  return previewBytes;
}

async function queueArtwork({ progress, tasks, quality, project, characters, anchor, sameTheme, references }: {
  references?: Awaited<ReturnType<typeof loadReferences>>;
  progress: Progress;
  tasks: IllustrationTask[];
  quality: ArtQuality;
  project: ProjectInput;
  characters: Character[];
  anchor?: string;
  sameTheme: boolean;
}) {
  const current = progress.state.illustrations;
  if (tasks.some(({ key }) => current[key]?.submissionPending)) {
    throw new GenerationError("image_submission_unconfirmed", false, true);
  }
  const outstanding = tasks.filter(({ key }) => current[key]?.receipt && !current[key]?.artPath).length;
  const selected = tasks.filter(({ key }) => !current[key]?.receipt && !current[key]?.artPath)
    .slice(0, Math.max(0, illustrationConcurrency - outstanding));
  if (!selected.length) return;
  if (selected.some(({ key }) => (current[key]?.tried ?? 0) >= 2)) {
    throw new GenerationError("image_generation_failed", false);
  }
  const refs = references ?? await loadReferences(progress.job.project_id, project, quality === "preview");
  const urls = refs.map(({ url }) => url);
  if (anchor) urls.push(await signPrivate(anchor, referenceLinkSeconds));
  const illustrations = { ...current };
  const unitCost = imageEstimateCents(quality);
  for (const { key } of selected) {
    const image = illustrations[key];
    illustrations[key] = { ...image, submissionPending: true, reservedCents: unitCost, tried: (image?.tried ?? 0) + 1 };
  }
  await progress.save({ ...progress.state, illustrations }, selected.length * unitCost);
  const referenceIndexes = refs.map(({ petIndex }) => petIndex);
  const settled = await Promise.allSettled(selected.map(({ key, scene, cover }) => imageProvider.submit({
    prompt: illustrationPrompt({ project, characters, referenceIndexes, scene, cover, hasAnchor: !!anchor, sameTheme }),
    referenceUrls: urls,
    quality,
    simplePreview: quality === "preview" && project.pets.length === 1 && !project.idea?.trim(),
    aspectRatio: cover ? "3:4" : "4:3",
    sceneKey: `${progress.job.id}/${key}`,
  })));
  const updated = { ...progress.state.illustrations };
  let firstError: unknown;
  let confirmedRejections = 0;
  for (const [index, result] of settled.entries()) {
    const key = selected[index].key;
    const image = updated[key];
    if (result.status === "fulfilled") {
      const receipt = result.value;
      updated[key] = { ...image, receipt, requestIds: [...(image.requestIds ?? []), receipt.request_id], submissionPending: false };
    } else {
      const failure = result.reason;
      if (failure instanceof GenerationError && !failure.submissionUncertain) {
        confirmedRejections += 1;
        updated[key] = { ...image, submissionPending: false };
      }
      firstError ??= failure;
    }
  }
  await progress.save({ ...progress.state, illustrations: updated }, -confirmedRejections * unitCost);
  if (firstError) throw firstError;
}

async function advancePreview(progress: Progress, project: ProjectInput) {
  const prefix = `${progress.job.project_id}/previews`;
  const started = Date.now();
  let refs: Awaited<ReturnType<typeof loadReferences>> | undefined;
  if (!progress.state.preview) {
    const references = await loadReferences(progress.job.project_id, project, true);
    refs = references;
    await progress.runLlm(() => writePreview(project, references), (preview) => ({ preview }));
  }
  const draft = progress.state.preview!;
  const cover = { key: coverKey, scene: draft.coverScene, cover: true };
  // Reuse all the same signed, high-detail references. A saved receipt or
  // artwork makes queueArtwork a no-op after a retry or lease handoff.
  await queueArtwork({ progress, tasks: [cover], quality: "preview", project, characters: draft.characters, sameTheme: true, references: refs });
  const pollUntil = Math.min(started + 40_000, Date.now() + 31_000, Date.parse(progress.job.deadline_at) - 15_000);
  const fresh = await collectArtwork(progress, [cover], "preview", prefix, pollUntil);
  const artPath = progress.state.illustrations[coverKey]?.artPath;
  if (!artPath) return progress.next("illustrations", 53, 0);
  const coverPath = `${prefix}/cover.jpg`;
  const bytes = await renderArtwork(coverLayout(draft.title, "", project.locale, true), fresh ?? await readPrivate(artPath), 900);
  await putPrivate(coverPath, bytes, jpeg);
  return {
    ...progress.next("completed", 100),
    preview: { title: draft.title, intro: draft.intro, cover_path: coverPath, character: { characters: draft.characters, art_path: artPath } },
  };
}

// The selected movie has a photo poster, not a previously illustrated cover.
// Adapt only its own primary screenplay. Never wait indefinitely if film
// capacity is delayed or a separate movie attempt needs a manual retry.
async function movieReference(job: GenerationJob, orderId: string, project: StoredProject) {
  const { data, error } = await db().from("analytics_events").select("screenplay:properties->screenplay")
    .eq("order_id", orderId).eq("dedupe_key", "video_scene:" + orderId + ":0").maybeSingle();
  if (error) throw new GenerationError("generation_state_unavailable", true);
  const lines = z.object({ lines:z.array(z.string().min(1).max(125)).length(3) }).safeParse(data?.screenplay);
  if (!lines.success && job.created_at && Date.now() - Date.parse(job.created_at) < 3 * 60_000) return;
  return { ...project.movieComic!, lines:lines.data?.lines, references:await loadReferences(job.project_id, project, false) };
}

async function advanceComic(progress: Progress, project: StoredProject) {
  const job = progress.job;
  const prefix = `${job.project_id}/comics/${job.order_item_id}`;
  const item = await loadPaidItem(job);
  const quality = item.quality;
  const story = progress.state.story;
  if (!story) {
    const preview = project.movieComic ? await movieReference(job, item.order_id, project) : await loadAcceptedPreview(job.project_id);
    if (!preview) return progress.next("story", 8, 20);
    const dedication = quality === "premium" ? item.dedication ?? project.dedication ?? "" : "";
    await progress.runLlm(() => writeStory(project, preview, item.theme, item.pages, dedication), (story) => ({ story }));
    return progress.next("illustrations", 15);
  }
  const coverTask: IllustrationTask = { key: coverKey, scene: story.coverScene, cover: true };
  const cover = progress.state.illustrations[coverKey];
  if (!cover?.artPath) {
    await collectArtwork(progress, [coverTask], quality, prefix);
    if (progress.state.illustrations[coverKey]?.artPath) return progress.next("illustrations", 19);
    const preview = project.movieComic ? undefined : await loadAcceptedPreview(job.project_id);
    await queueArtwork({ progress, tasks: [coverTask], quality, project, characters: story.characters, anchor: preview?.art_path, sameTheme: item.theme === project.theme });
    return progress.next("illustrations", 17, 12);
  }
  const panelTasks = story.pages.map(({ scene }, index) => ({ key: panelKey(index + 1), scene, cover: false }));
  if (job.stage === "illustrations") {
    await collectArtwork(progress, panelTasks, quality, prefix);
    const complete = panelTasks.filter(({ key }) => progress.state.illustrations[key]?.artPath).length;
    if (complete === panelTasks.length) return progress.next("composing", 75);
    await queueArtwork({ progress, tasks: panelTasks, quality, project, characters: story.characters, anchor: cover.artPath, sameTheme: true });
    return progress.next("illustrations", 20 + Math.floor(53 * complete / panelTasks.length), 12);
  }
  const allTasks = [coverTask, ...panelTasks];
  if (job.stage === "composing") {
    const outstanding = allTasks.filter(({ key }) => !progress.state.illustrations[key]?.pagePath);
    const batch = outstanding.slice(0, pageRenderBatch);
    const updates = await Promise.allSettled(batch.map(async ({ key, cover }) => {
      const image = progress.state.illustrations[key];
      if (!image?.artPath) throw new GenerationError("comic_art_incomplete", false);
      const pageNumber = cover ? 0 : Number(key.replace("page-", ""));
      const layout = cover ? coverLayout(story.title, story.subtitle, project.locale) : panelLayout(story.pages[pageNumber - 1], project.locale, pageNumber);
      const artwork = await readPrivate(image.artPath);
      const composed = await renderArtwork(layout, artwork, pageWidth[quality]);
      const pagePath = `${prefix}/${key}.jpg`;
      await putPrivate(pagePath, composed, jpeg);
      return { ...image, pagePath };
    }));
    const illustrations = { ...progress.state.illustrations };
    let firstError: unknown;
    for (const [index, result] of updates.entries()) {
      if (result.status === "fulfilled") illustrations[batch[index].key] = result.value;
      else firstError ??= result.reason;
    }
    await progress.save({ ...progress.state, illustrations });
    if (firstError) throw firstError;
    if (outstanding.length > batch.length) return progress.next("composing", 75 + Math.floor(15 * (allTasks.length - outstanding.length + batch.length) / allTasks.length));
    return progress.next("pdf", 91);
  }
  if (job.stage !== "pdf") throw new GenerationError("comic_stage_invalid", false);
  const files = progress.state.exports ?? {};
  if (!files.pdf) {
    const pdfPath = `${prefix}/comic.pdf`;
    const pdf = await renderPdf(story, project.locale, quality, (page) => {
      const path = progress.state.illustrations[page ? panelKey(page) : coverKey]?.artPath;
      if (!path) throw new GenerationError("comic_art_incomplete", false);
      return readPrivate(path);
    });
    await putPrivate(pdfPath, pdf, "application/pdf");
    await progress.save({ ...progress.state, exports: { ...files, pdf: pdfPath } });
    return progress.next("pdf", 96);
  }
  const art = await readPrivate(cover.artPath);
  const square = `${prefix}/share-square.jpg`;
  const storyShare = `${prefix}/share-story.jpg`;
  await Promise.all([
    renderShare(story.title, art, false).then((bytes) => putPrivate(square, bytes, jpeg)),
    renderShare(story.title, art, true).then((bytes) => putPrivate(storyShare, bytes, jpeg)),
  ]);
  const coverPath = progress.state.illustrations[coverKey]?.pagePath;
  if (!coverPath) throw new GenerationError("comic_art_incomplete", false);
  return {
    ...progress.next("completed", 100),
    comic: {
      title: story.title,
      cover_path: coverPath,
      pdf_path: files.pdf,
      pages: story.pages.map(({ text, dialogue }, index) => {
        const number = index + 1;
        const path = progress.state.illustrations[panelKey(number)]?.pagePath;
        if (!path) throw new GenerationError("comic_art_incomplete", false);
        return { number, path, text, dialogue };
      }),
      share_square_path: square,
      share_story_path: storyShare,
    },
  };
}

export async function advanceJob(job: GenerationJob, interactive = false): Promise<JobAdvance> {
  if (Date.parse(job.deadline_at) <= Date.now()) throw new GenerationError("generation_timed_out", false);
  try {
    const progress = new Progress(job);
    if (job.stage === "pending" && !(interactive && job.kind === "preview")) return progress.next(job.kind === "preview" ? "character" : "story", 6);
    const project = await loadProject(job.project_id);
    if (job.kind === "preview") return await advancePreview(progress, project);
    return await advanceComic(progress, project);
  } catch (error) {
    if (error instanceof z.ZodError) throw new GenerationError("generation_data_invalid", false);
    throw error;
  }
}
