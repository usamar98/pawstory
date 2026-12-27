import "server-only";
import type { MovieProfile } from "@/lib/movie";
import type { VideoTier } from "@/lib/marketing/movie-plans";
import { GenerationError } from "@/lib/generation/config";
import { openFalMedia, readFalResult, privateFalAsset } from "@/lib/generation/fal";
import type { QueueReceipt } from "@/lib/generation/schemas";
import { checkShot, submitShot } from "@/lib/generation/video";
import { filmSpec, type FilmStatus, type MovieSource, type VideoMusic, type VideoPlan } from "@/lib/video";
import { checkSpeech, produce, submitBatch, type Production, type Shot } from "./movie-production";
import { inspectFilm, type Repair } from "@/lib/generation/film-review";
import { motionFilm, submitEdit, type MotionId } from "@/lib/generation/motion";
import { db, putPrivate, readPrivate, removePrivate } from "./db";
import { sendFilmEmail } from "./email";
import { claimScene, releaseScene } from "./paid-video";
import { keyedHash, RequestError } from "./security";
import { reserveFilm, reserveRevision } from "./video-budget";

// Only service-role code can read this ledger. Keep temporary private references,
// never the input photo, movement text, audio upload or a CDN access token.
type Review = { concept: MotionId; look?: MovieProfile["look"]; stored: boolean; retried: number[]; attempts: number; rechecked?: boolean };
const temporaryPhoto = (receipt:number) => "film-references/" + receipt + ".jpg";
async function discardPhoto(receipt:number) {
  await removePrivate([temporaryPhoto(receipt)]).catch(() => console.warn("Film reference cleanup pending"));
}

type Film = Omit<FilmStatus, "ready"> & Production & {
  review?: Review; inspecting?: boolean; repairing?: boolean; reason?: string;
  groupSize?: number; checked: number; animating?: boolean; adminOrder?: true };
type Row = { id: number; order_id: string | null; event_name: string; properties: Film };
const fields = "id,order_id,event_name,properties";
const ledger = () => db().from("analytics_events");
const lifetime = 24 * 3600_000;
const adminKey = (owner: string, test: string, id: string) =>
  "video_film:" + keyedHash("private-film", JSON.stringify([owner, test, id]));

async function claimTest(owner: string, test: string, id: string) {
  const { data, error } = await ledger().insert({
    event_name: "video_pending", dedupe_key: adminKey(owner, test, id),
  }).select("id").single();
  if (error?.code === "23505") throw new RequestError("sceneReplay", 429);
  if (error) throw error;
  return data!.id as number;
}

export async function beginFilm(owner: string, ip: string, plan: VideoPlan & MovieSource,
  tier: VideoTier, photo: Buffer, music: VideoMusic, adminOrder = false, others: Buffer[] = [], stored = false) {
  const { duration, id, motion, ratio } = plan;
  const { count } = filmSpec(duration, !!plan.story);
  const receipt = plan.orderId ? await claimScene(plan.orderId, 0) : await claimTest(owner, plan.adminTest!, id);
  try {
    await reserveFilm(owner, ip, plan, tier, adminOrder);
  } catch (error) {
    await releaseScene(receipt);
    throw error;
  }
  const startedAt = Date.now();
  const selected = motionFilm(plan.story?.profile, duration);
  let production: Production;
  try {
    if (selected && !stored) await putPrivate(temporaryPhoto(receipt),photo,"image/jpeg");
    production = await produce(plan, count, photo, others);
  } catch (error) {
    if (selected && !stored) await discardPhoto(receipt);
    if (!(error instanceof GenerationError && error.submissionUncertain)) await releaseScene(receipt);
    throw error;
  }
  const properties: Film = { id, duration, motion, ratio, music, startedAt, checked: startedAt, ...production,
    ...(selected && {review:{concept:selected.id, look:plan.story?.profile?.look, stored, attempts:0, retried:[]}}),
    ...(others.length && { groupSize: others.length + 1 }), ...(adminOrder && { adminOrder: true }) };
  const { data, error } = await ledger().update({ event_name: "video_rendering", properties })
    .eq("id", receipt).eq("event_name", "video_pending").select("id").maybeSingle();
  if (error || !data) throw new GenerationError("image_submission_unconfirmed", false, true);
  return { ticket: id, status: "queued" };
}

async function poll(shot: Shot, audio = false, edit = false): Promise<Shot> {
  if (typeof shot === "string") return shot;
  try {
    if ("still" in shot) {
      if (typeof shot.still === "string") return shot;
      const result = await readFalResult(shot.still);
      if (result.state === "failed") return "failed";
      if (result.state !== "complete") return shot;
      const { images } = result.output as { images: { url: string }[] };
      return { ...shot, still: privateFalAsset(images[0].url).href };
    }
    if (edit) {
      const result = await readFalResult(shot);
      if (result.state === "failed") return result.canRetry ? "reshoot" : "failed";
      if (result.state !== "complete") return shot;
      return privateFalAsset((result.output as {video:{url:string}}).video.url).href;
    }
    return await (audio ? checkSpeech(shot) : checkShot(shot)) ?? shot;
  } catch (error) {
    if (error instanceof GenerationError && error.retryable) return shot;
    return "failed";
  }
}

function finished(row: Row) {
  return row.order_id && !row.properties.adminOrder ? "video_ready" : "video_complete";
}

function canInspect(film: Film) {
  return film.review && !film.repairing && !film.animating && film.shots.length >= 3 &&
    [...film.shots, ...(film.speech ?? []), ...(film.photos ?? [])].every(piece => typeof piece === "string");
}

async function reference(row: Row) {
  const film = row.properties;
  if (!film.review?.stored) return Buffer.from(await readPrivate(temporaryPhoto(row.id)));
  const {data, error} = await db().from("story_projects")
    .select("deleted_at,deletion_requested_at,photos_deleted_at,photos_deletion_requested_at,photos_cleanup_started_at")
    .eq("id",film.id).maybeSingle();
  if (error) throw error;
  if (!data || data.deleted_at || data.deletion_requested_at || data.photos_deleted_at ||
      data.photos_deletion_requested_at || data.photos_cleanup_started_at) throw new RequestError("photoInvalid",422);
  return Buffer.from(await readPrivate(film.id + "/photos/0-0.jpg"));
}

async function saveReview(row: Row, lease: number, event_name: string, properties: Partial<Film>) {
  const { data, error } = await ledger().update({ event_name, properties })
    .eq("id",row.id).eq("event_name","video_rendering").eq("properties->>checked",String(lease))
    .select("id").maybeSingle();
  if (error) throw error;
  if (data && event_name !== "video_rendering" && !row.properties.review?.stored) await discardPhoto(row.id);
  return !!data;
}

// A held receipt still belongs to the original order. No ready URL or email,
// no new charge, and no unlimited retries if a browser keeps polling.
async function hold(row: Row, lease: number, reason: string): Promise<never> {
  await saveReview(row, lease, "video_review_failed", {id:row.properties.id, checked:Date.now(), reason});
  throw new RequestError("qualityHold",422);
}

async function reviewResult(row: Row, lease: number) {
  const film = row.properties;
  const review = film.review!;
  const admin = !row.order_id || !!film.adminOrder;
  const attempt = review.attempts + 1;
  let photo: Buffer;
  try { photo = await reference(row); }
  catch { return hold(row,lease,"reference_unavailable"); }
  let repairs: Repair[];
  // If a function stops during the vision request, count it against the
  // inspection retry cap when a later worker takes over the lease.
  try {
    if (film.inspecting) throw new Error("Inspection interrupted");
    if (!await saveReview(row,lease,"video_rendering",{...film,checked:lease,inspecting:true})) return film;
    repairs = await inspectFilm(review.concept, photo, film.shots.slice(0,3) as string[]);
  } catch {
    // A transient reviewer failure may repeat the inspection once, never a render.
    if (review.rechecked) return hold(row,lease,"inspection_unavailable");
    try { await reserveRevision(row.id,attempt,0,admin); }
    catch { return hold(row,lease,"inspection_capacity"); }
    const next = {...film, checked:Date.now(), review:{...review, rechecked:true, attempts:attempt}};
    delete next.inspecting;
    return await saveReview(row,lease,"video_rendering",next) ? next : film;
  }
  if (!repairs.length) {
    const approved = {...film, checked:Date.now()};
    delete approved.review;
    return await saveReview(row,lease,finished(row),approved) ? approved : film;
  }
  const repeat = repairs.find(item => review.retried.includes(item.index));
  if (repeat) return hold(row,lease,repeat.reason);
  try { await reserveRevision(row.id,attempt,repairs.length,admin); }
  catch { return hold(row,lease,"repair_capacity"); }
  // Checkpoint before any billable call. If the worker dies, a later lease
  // must not submit the same batch again, even when the receipt is missing.
  if (!await saveReview(row,lease,"video_rendering",{...film,checked:lease,repairing:true})) return film;
  const shots = [...film.shots];
  try {
    const edits = await submitBatch(repairs.map(({index,reason}) => submitEdit(review.concept,index,photo,reason,review.look)));
    repairs.forEach(({index},i) => { shots[index] = edits[i]; });
  } catch { return hold(row,lease,"repair_unconfirmed"); }
  const next = {...film, shots, checked:Date.now(), review:{...review,attempts:attempt,
    retried:[...review.retried,...repairs.map(item => item.index)]}};
  return await saveReview(row,lease,"video_rendering",next) ? next : film;
}

// The editor and cron share a lease. Persist a second, non-replayable
// checkpoint immediately before converting standalone artwork to video.
async function advance(row: Row) {
  const film = row.properties;
  const now = Date.now();
  if (row.event_name !== "video_rendering" || now - film.checked < 6000) return film;
  const lease = now + (film.review ? 145_000 : film.screenplay ? 60_000 : 20_000);
  const { data, error } = await ledger().update({ properties: { ...film, checked: lease } })
    .eq("id", row.id).eq("event_name", "video_rendering")
    .eq("properties->>checked", String(film.checked)).select("id").maybeSingle();
  if (error) throw error;
  if (!data) return film;
  if (film.repairing) return hold(row,lease,"repair_unconfirmed");
  if (canInspect(film)) return reviewResult(row,lease);
  let shots: Shot[] = [];
  let photos = film.photos;
  let speech: (QueueReceipt | string)[] = [];
  // An interrupted transition is never submitted twice, even after lease expiry.
  if (film.animating) {
    if (now - film.startedAt < 35 * 60_000) return film;
    shots = ["failed"];
  } else {
    [shots, speech, photos] = await Promise.all([
      Promise.all(film.shots.map((shot,i) => poll(shot,false,!!film.review && i < 3))),
      Promise.all((film.speech ?? []).map(clip => poll(clip, true))) as Promise<(QueueReceipt | string)[]>,
      film.photos && Promise.all(film.photos.map(async still => {
        if (typeof still === "string") return still;
        const result = await poll({ still, action: "" });
        return typeof result === "string" ? result : "still" in result ? result.still : still;
      })),
    ]);
  }
  const firstStill = film.review ? 3 : 0;
  const artwork = shots.slice(firstStill);
  if (artwork.length && !shots.includes("failed") && !photos?.includes("failed") && !speech.includes("failed") && artwork.every(s => typeof s !== "string" && "still" in s && typeof s.still === "string")) {
    const frames = await Promise.all(artwork.map(async shot => {
      if (typeof shot === "string" || !("still" in shot) || typeof shot.still !== "string") throw new Error("Invalid artwork");
      const stream = await openFalMedia(shot.still, "image");
      return { bytes: Buffer.from(await new Response(stream).arrayBuffer()), action: shot.action };
    }));
    const marked = await ledger().update({ properties: { ...film, checked: lease, animating: true } })
      .eq("id", row.id).eq("event_name", "video_rendering")
      .eq("properties->>checked", String(lease)).select("id").maybeSingle();
    if (marked.error) throw marked.error;
    if (!marked.data) return film;
    try {
      // Adjacent shots share the exact same private JPEG. Each extra film
      // starts a separate take, and the last shot remains free to resolve.
      const count = filmSpec(film.duration, true).count;
      const scripts = [film.screenplay, ...(film.extraScripts ?? [])];
      shots = [...shots.slice(0,firstStill), ...await submitBatch(frames.map(({ bytes, action }, offset) => {
        const index = offset + firstStill;
        const continuous = scripts[Math.floor(index / count)]?.continuous;
        const endFrame = continuous && index % count < count - 1 ? frames[offset + 1].bytes : undefined;
        return submitShot(bytes, {
          id: film.id, motion: film.motion, duration: film.duration, ratio: film.ratio, index, groupSize: film.groupSize,
        }, action, continuous ? { endFrame } : undefined);
      }))];
    } catch (error) {
      if (error instanceof GenerationError && error.submissionUncertain) throw error;
      shots = ["failed"];
    }
  }
  const next = { ...film, checked: Date.now(), shots, speech, ...(photos && { photos }) };
  const update = () => ledger().update({
    properties: next, event_name: !film.review && [...shots, ...speech, ...(photos ?? [])].every(shot => typeof shot === "string")
      ? finished(row) : "video_rendering",
  });
  const failed = photos?.includes("failed") || shots.includes("failed") || speech.includes("failed");
  if (failed && film.review) return hold(row,lease,"production_failed");
  // A confirmed failure releases only this receipt. It cannot unlock any
  // later attempt, and already submitted shots still count against spend.
  const saved = await (failed ? ledger().delete() : update()).eq("id", row.id).eq("event_name", "video_rendering")
    .eq("properties->>checked", String(lease)).select("id").maybeSingle();
  if (saved.error) throw saved.error;
  if (failed) throw new RequestError("failed", 422);
  return saved.data ? next : film;
}

export async function fetchFilm(owner: string | undefined, source: MovieSource, id?: string, index?: number, audio = false, photo = false) {
  if (source.adminTest && (!owner || !id)) throw new RequestError("notFound", 404);
  const key = source.orderId ? "video_scene:" + source.orderId + ":0" : adminKey(owner!, source.adminTest!, id!);
  const { data, error } = await ledger().select(fields).eq("dedupe_key", key).maybeSingle();
  if (error) throw error;
  const row = data as Row | null;
  if (row?.event_name === "video_review_failed" && (!id || row.properties.id === id)) throw new RequestError("qualityHold",422);
  if (row?.event_name === "video_pending") throw new RequestError("retry", 503);
  if (!row || !["video_rendering", "video_ready", "video_complete"].includes(row.event_name)
    || (id && row.properties.id !== id)) throw new RequestError("notFound", 404);
  if (Date.now() - row.properties.startedAt >= lifetime) throw new RequestError("expired", 410);
  if (index !== undefined) {
    if (row.properties.review) throw new RequestError("notFound",404);
    const url = photo ? row.properties.photos?.[index] : audio ? row.properties.speech?.[index] : row.properties.shots[index];
    if (!id || typeof url !== "string") throw new RequestError("notFound", 404);
    return openFalMedia(url, photo ? "image" : audio ? "audio" : "video");
  }
  const film = await advance(row);
  const complete = !film.review && film.shots.every(s => typeof s === "string") &&
    (film.speech ?? []).every(s => typeof s === "string") && (film.photos ?? []).every(s => typeof s === "string");
  const primary = film.shots.slice(0, filmSpec(film.duration, !!film.screenplay).count);
  return {
    ...(complete && film.extraScripts && { extraScripts: film.extraScripts }),
    ...(complete && film.photos && { photoCount: film.photos.length }),
    id: film.id, duration: film.duration, motion: film.motion, ratio: film.ratio, music: film.music,
    startedAt: film.startedAt, ...(film.screenplay && { screenplay: film.screenplay }),
    ready: film.review || (!complete && (film.photos || film.extraScripts)) ? [] : primary.flatMap((shot, i) => typeof shot === "string" &&
      (!film.speech?.length || typeof film.speech[i] === "string") ? [i] : []),
  } satisfies FilmStatus;
}

export async function sweepFilms() {
  const cutoff = new Date(Date.now() - lifetime).toISOString();
  const expired = await ledger().update({ event_name: "video_expired", properties: {} })
    .in("event_name", ["video_complete", "video_ready"]).lt("created_at", cutoff);
  if (expired.error) throw expired.error;
  const stale = await ledger().delete().in("event_name", ["video_pending", "video_rendering"]).lt("created_at", cutoff);
  if (stale.error) throw stale.error;
  const { data, error } = await ledger().select(fields).in("event_name", ["video_rendering", "video_ready"])
    .order("properties->>checked").limit(12);
  if (error) throw error;
  // Only one frame decoder per cron invocation. Other films can still progress.
  let inspecting = false;
  const settled = await Promise.allSettled((data as Row[]).map(async row => {
    if (canInspect(row.properties) && Date.now() - row.properties.checked >= 6000) {
      if (inspecting) return;
      inspecting = true;
    }
    if (row.event_name === "video_rendering") {
      try { await advance(row); }
      catch (e) { if (!(e instanceof RequestError)) throw e; }
      return;
    }
    // Move each attempt behind other waiting films, even if a mail provider
    // outage keeps a notification pending. Resend also deduplicates by row ID.
    const attempt = await ledger().update({ properties: { ...row.properties, checked: Date.now() } })
      .eq("id", row.id).eq("event_name", "video_ready")
      .eq("properties->>checked", String(row.properties.checked)).select("id").maybeSingle();
    if (attempt.error) throw attempt.error;
    if (!attempt.data) return;
    if (row.order_id) await sendFilmEmail(row.order_id, row.id);
    const sent = await ledger().update({ event_name: "video_complete" }).eq("id", row.id).eq("event_name", "video_ready");
    if (sent.error) throw sent.error;
  }));
  if (settled.some(job => job.status === "rejected")) throw new Error("film_maintenance_failed");
}
