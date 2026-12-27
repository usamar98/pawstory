import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { z } from "zod";
import { GenerationError } from "@/lib/generation/config";
import type { VideoTier } from "@/lib/marketing/movie-plans";
import { availableRatios, includedDurations, type FilmChoice } from "@/lib/video";
import { videoEnabled } from "./config";
import { orderTerms } from "./order-offer";
import { adminAddressAllowed } from "./admin";
import { db, readPrivate } from "./db";
import { beginFilm } from "./film";
import { storedFilmChoiceSchema } from "./input";
import { paidVideoTier, setupKey, testVideoTier } from "./paid-video";
import { keyedHash, RequestError } from "./security";

// The Stripe customer, a different tab or a repeated webhook cannot change the
// selected film. No prompt, photo, music file or credential is sent to Stripe.
const ledger = () => db().from("analytics_events");
const privateKey = (orderId: string) => Buffer.from(keyedHash("bundle-video", orderId), "hex");
const details = z.object({ video: storedFilmChoiceSchema, owner: z.string(), ip: z.string(), founder: z.string().optional() });
const founderProof = (orderId: string, email: string) => keyedHash("admin-bundle:" + orderId, email);
function seal(orderId: string, settings: z.infer<typeof details>) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", privateKey(orderId), nonce);
  const body = Buffer.concat([cipher.update(JSON.stringify(settings)), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), body]).toString("base64");
}
function unseal(orderId: string, value: string) {
  const data = Buffer.from(value, "base64");
  const decipher = createDecipheriv("aes-256-gcm", privateKey(orderId), data.subarray(0, 12));
  decipher.setAuthTag(data.subarray(12, 28));
  return details.parse(JSON.parse(Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString()));
}

export function validateBundleVideo(video: FilmChoice, tier: VideoTier, petCount: number, legacy = false) {
  if ((tier === "short" && !video.story?.profile) || video.pet >= petCount || (!legacy && video.pet !== 0) || !includedDurations(tier, legacy).includes(video.duration) ||
    !availableRatios(tier, legacy).includes(video.ratio)) throw new RequestError("invalid", 422);
  if (video.story && (!process.env.OPENAI_API_KEY?.trim() || (video.story.profile && !process.env.FAL_IMAGE_MODEL?.trim())))
    throw new RequestError("unavailable", 503);
  if (!videoEnabled()) throw new RequestError("unavailable", 503);
}

export async function bindBundleVideo(orderId: string, owner: string, ip: string, existing: boolean, video?: FilmChoice, adminEmail?: string) {
  const dedupe_key = setupKey(orderId);
  const fingerprint = keyedHash("bundle-choice:" + orderId, JSON.stringify(video ?? null));
  if (!existing) {
    const founder = adminEmail ? founderProof(orderId, adminEmail) : undefined;
    // Include explicit deferrals to serialize two open tabs with different choices.
    const { error } = await ledger().insert({
      event_name: video ? "video_scheduled" : "video_later", dedupe_key, order_id: orderId,
      properties: { fingerprint, ...(video && { sealed: seal(orderId, { owner, ip, video, founder }), next: 0 }) },
    });
    if (!error) return;
    if (error.code !== "23505") throw error;
  }
  const { data, error } = await ledger().select("properties").eq("dedupe_key", dedupe_key).maybeSingle();
  if (error) throw error;
  // Legacy Stripe sessions did not store video preferences.
  if (data ? data.properties.fingerprint !== fingerprint : video) throw new RequestError("checkoutActive", 409);
}

export async function videoReference(projectId: string, pet: number) {
  const { data, error } = await db().from("pet_images").select("object_path").eq("project_id", projectId)
    .eq("pet_index", pet).eq("position", 0).maybeSingle();
  if (error) throw error;
  if (!data || data.object_path !== projectId + "/photos/" + pet + "-0.jpg") throw new RequestError("photoInvalid", 422);
  return data.object_path as string;
}

// Standalone movies have no cover. Resolve only the paid project's own primary photos, in cast order.
export async function movieReferences(projectId: string, count: number) {
  return Promise.all(Array.from({ length: count }, async (_, index) =>
    Buffer.from(await readPrivate(await videoReference(projectId, index)))));
}

// The raw, approved preview art is a single uninterrupted scene with the full cast.
export const groupArtwork = (projectId: string) => projectId + "/previews/cover-art.jpg";

type Task = { id: number; order_id: string; properties: { sealed: string; next: number } };

async function launch(task: Task) {
  const { order_id: orderId, id, properties } = task;
  const locked = await ledger().update({ event_name: "video_starting", properties: { ...properties, next: Date.now() + 180000 } })
    .eq("id", id).eq("event_name", "video_scheduled").eq("properties->>next", String(properties.next))
    .select("id").maybeSingle();
  if (locked.error) throw locked.error;
  if (!locked.data) return;

  let retry = 0;
  try {
    const { data: order, error } = await db().from("orders")
      .select("id,project_id,status,paid_at,tier,is_admin_test,email").eq("id", orderId).maybeSingle();
    if (error) throw error;
    let settings: z.infer<typeof details>;
    try { settings = unseal(orderId, properties.sealed); }
    catch { throw new RequestError("invalid", 422); }
    const { owner, ip, video, founder } = settings;
    const adminOrder = founder !== undefined;
    const terms = await orderTerms(orderId);
    const bound = order && { ...order, ...terms };
    const tier = adminOrder ? testVideoTier(bound) : paidVideoTier(bound);
    if (!order || !tier || video.id !== order.project_id) throw new RequestError("orderRequired", 403);
    if (adminOrder && (!adminAddressAllowed(order.email) || founder !== founderProof(orderId, order.email))) throw new RequestError("adminRequired", 403);
    const { data: project, error: projectError } = await db().from("story_projects")
      .select("session_hash,input,deleted_at,deletion_requested_at,photos_deleted_at,photos_deletion_requested_at,photos_cleanup_started_at")
      .eq("id", order.project_id).maybeSingle();
    if (projectError) throw projectError;
    if (!project || owner !== project.session_hash || project.deleted_at || project.deletion_requested_at ||
      project.photos_deleted_at || project.photos_deletion_requested_at || project.photos_cleanup_started_at) {
      throw new RequestError("photoInvalid", 422);
    }
    const count = project.input.pets.length;
    validateBundleVideo(video, tier, count, terms.legacy);
    if (!terms.legacy && terms.petCount !== count) throw new RequestError("invalid", 422);
    if (video.story && (!!video.story.profile !== (terms.offer === "video") || terms.legacy)) throw new RequestError("invalid", 422);
    const adaptation = video.story && !video.story.profile;
    if (adaptation && order.status !== "completed") throw new RequestError("unavailable", 503);
    const groupSize = !terms.legacy && count > 1 ? count : undefined;
    const standaloneGroup = terms.offer === "video" && !!groupSize;
    if (standaloneGroup && (tier !== "premium" || (video.story?.profile?.companions?.length ?? 0) !== count - 1))
      throw new RequestError("invalid", 422);
    const [photo, ...others] = standaloneGroup ? await movieReferences(order.project_id, count)
      : [adaptation ? Buffer.alloc(0) : Buffer.from(await readPrivate(groupSize ? groupArtwork(order.project_id) : await videoReference(order.project_id, video.pet)))];
    const { id: filmId, motion, duration, ratio, customMotion, music } = video;
    await beginFilm(owner, ip, { id: filmId, orderId, motion, duration, ratio, customMotion, story: video.story, extras: terms.extras, groupSize, index: 0 },
      tier, photo, music, adminOrder, others, true);
  } catch (error) {
    // Only retry admission. Once a job may have reached fal the fulfillment
    // claim remains authoritative. A confirmed rejection permits manual retry.
    if (error instanceof RequestError) {
      if (["budgetBusy", "paused", "unavailable"].includes(error.code)) retry = Date.now() + 60_000;
      if (["sessionLimit", "networkLimit", "capacity"].includes(error.code)) {
        const tomorrow = new Date();
        retry = tomorrow.setUTCHours(24, 0, 0, 0);
      }
    } else if (!(error instanceof GenerationError)) {
      // A database or storage interruption before admission can safely be
      // retried. The unique order claim prevents duplicate submissions.
      retry = Date.now() + 120_000;
    }
  }
  // The empty marker lets the order page distinguish a released automatic
  // attempt from a deliberate deferral. Only a scene claim consumes the video.
  const finished = await ledger().update(retry
    ? { event_name: "video_scheduled", properties: { ...properties, next: retry } }
    : { event_name: "video_requested", properties: {} }
  ).eq("id", id).eq("event_name", "video_starting");
  if (finished.error) throw finished.error;
}

// Separate batches keep founder tests out of the three customer slots.
async function startBatch(admin: boolean) {
  const query = ledger().select("id,order_id,properties,orders!inner(id)")
    .eq("event_name", "video_scheduled").eq("orders.is_admin_test", admin)
    .in("orders.status", ["paid", "generating", "completed", "generation_failed"])
    .lte("properties->>next", String(Date.now())).order("properties->>next").order("created_at");
  const { data, error } = await (admin ? query.is("orders.paid_at", null) : query.not("orders.paid_at", "is", null))
    .limit(admin ? 1 : 3);
  if (error) throw error;
  await Promise.all((data as Task[]).map(launch));
}

// Paid orders require webhook reconciliation. Zero-price tests require a
// sealed instruction from the founder who created the test order.
export async function startBundleFilms() {
  const stale = await ledger().update({ event_name: "video_scheduled" })
    .eq("event_name", "video_starting").lt("properties->>next", String(Date.now()));
  if (stale.error) throw stale.error;
  const expired = await ledger().delete().in("event_name", ["video_scheduled", "video_later", "video_requested"])
    .lt("created_at", new Date(Date.now() - 7 * 86400_000).toISOString());
  if (expired.error) throw expired.error;
  if (!videoEnabled()) return;
  await Promise.all([startBatch(false), startBatch(true)]);
}
