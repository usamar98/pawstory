import "server-only";
import type { VideoTier } from "@/lib/marketing/movie-plans";
import { GenerationError } from "@/lib/generation/config";
import { openFalMedia, readFalResult, privateFalAsset } from "@/lib/generation/fal";
import type { QueueReceipt } from "@/lib/generation/schemas";
import { checkShot, submitShot } from "@/lib/generation/video";
import { filmSpec, type FilmStatus, type MovieSource, type VideoMusic, type VideoPlan } from "@/lib/video";
import { checkSpeech, produce, submitBatch, type Production, type Shot } from "./movie-production";
import { db } from "./db";
import { sendFilmEmail } from "./email";
import { claimScene, releaseScene } from "./paid-video";
import { keyedHash, RequestError } from "./security";
import { reserveFilm } from "./video-budget";

// Only service-role code can read this ledger. Keep temporary private references,
// never the input photo, movement text, audio upload or a CDN access token.
type Film = Omit<FilmStatus, "ready"> & Production & { groupSize?: number; checked: number; animating?: boolean; adminOrder?: true };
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
  tier: VideoTier, photo: Buffer, music: VideoMusic, adminOrder = false, others: Buffer[] = []) {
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
  let production: Production;
  try {
    production = await produce(plan, count, photo, others);
  } catch (error) {
    if (!(error instanceof GenerationError && error.submissionUncertain)) await releaseScene(receipt);
    throw error;
  }
  const properties: Film = { id, duration, motion, ratio, music, startedAt, checked: startedAt, ...production,
    ...(others.length && { groupSize: others.length + 1 }), ...(adminOrder && { adminOrder: true }) };
  const { data, error } = await ledger().update({ event_name: "video_rendering", properties })
    .eq("id", receipt).eq("event_name", "video_pending").select("id").maybeSingle();
  if (error || !data) throw new GenerationError("image_submission_unconfirmed", false, true);
  return { ticket: id, status: "queued" };
}

async function poll(shot: Shot, audio = false): Promise<Shot> {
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
    return await (audio ? checkSpeech(shot) : checkShot(shot)) ?? shot;
  } catch (error) {
    if (error instanceof GenerationError && error.retryable) return shot;
    return "failed";
  }
}

// The editor and cron share a lease. Persist a second, non-replayable
// checkpoint immediately before converting standalone artwork to video.
async function advance(row: Row) {
  const film = row.properties;
  const now = Date.now();
  if (row.event_name !== "video_rendering" || now - film.checked < 6000) return film;
  const lease = now + (film.screenplay ? 60_000 : 20_000);
  const { data, error } = await ledger().update({ properties: { ...film, checked: lease } })
    .eq("id", row.id).eq("event_name", "video_rendering")
    .eq("properties->>checked", String(film.checked)).select("id").maybeSingle();
  if (error) throw error;
  if (!data) return film;
  let shots: Shot[] = [];
  let photos = film.photos;
  let speech: (QueueReceipt | string)[] = [];
  // An interrupted transition is never submitted twice, even after lease expiry.
  if (film.animating) {
    if (now - film.startedAt < 35 * 60_000) return film;
    shots = ["failed"];
  } else {
    [shots, speech, photos] = await Promise.all([
      Promise.all(film.shots.map(shot => poll(shot))),
      Promise.all((film.speech ?? []).map(clip => poll(clip, true))) as Promise<(QueueReceipt | string)[]>,
      film.photos && Promise.all(film.photos.map(async still => {
        if (typeof still === "string") return still;
        const result = await poll({ still, action: "" });
        return typeof result === "string" ? result : "still" in result ? result.still : still;
      })),
    ]);
  }
  if (shots.length && !photos?.includes("failed") && !speech.includes("failed") && shots.every(s => typeof s !== "string" && "still" in s && typeof s.still === "string")) {
    const frames = await Promise.all(shots.map(async shot => {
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
      shots = await submitBatch(frames.map(({ bytes, action }, index) => {
        const continuous = scripts[Math.floor(index / count)]?.continuous;
        const endFrame = continuous && index % count < count - 1 ? frames[index + 1].bytes : undefined;
        return submitShot(bytes, {
          id: film.id, motion: film.motion, duration: film.duration, ratio: film.ratio, index, groupSize: film.groupSize,
        }, action, continuous ? { endFrame } : undefined);
      }));
    } catch (error) {
      if (error instanceof GenerationError && error.submissionUncertain) throw error;
      shots = ["failed"];
    }
  }
  const next = { ...film, checked: Date.now(), shots, speech, ...(photos && { photos }) };
  const update = () => ledger().update({
    properties: next, event_name: [...shots, ...speech, ...(photos ?? [])].every(shot => typeof shot === "string")
      ? (row.order_id && !film.adminOrder ? "video_ready" : "video_complete") : "video_rendering",
  });
  const failed = photos?.includes("failed") || shots.includes("failed") || speech.includes("failed");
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
  if (row?.event_name === "video_pending") throw new RequestError("retry", 503);
  if (!row || !["video_rendering", "video_ready", "video_complete"].includes(row.event_name)
    || (id && row.properties.id !== id)) throw new RequestError("notFound", 404);
  if (Date.now() - row.properties.startedAt >= lifetime) throw new RequestError("expired", 410);
  if (index !== undefined) {
    const url = photo ? row.properties.photos?.[index] : audio ? row.properties.speech?.[index] : row.properties.shots[index];
    if (!id || typeof url !== "string") throw new RequestError("notFound", 404);
    return openFalMedia(url, photo ? "image" : audio ? "audio" : "video");
  }
  const film = await advance(row);
  const complete = film.shots.every(s => typeof s === "string") &&
    (film.speech ?? []).every(s => typeof s === "string") && (film.photos ?? []).every(s => typeof s === "string");
  const primary = film.shots.slice(0, filmSpec(film.duration, !!film.screenplay).count);
  return {
    ...(complete && film.extraScripts && { extraScripts: film.extraScripts }),
    ...(complete && film.photos && { photoCount: film.photos.length }),
    id: film.id, duration: film.duration, motion: film.motion, ratio: film.ratio, music: film.music,
    startedAt: film.startedAt, ...(film.screenplay && { screenplay: film.screenplay }),
    ready: !complete && (film.photos || film.extraScripts) ? [] : primary.flatMap((shot, i) => typeof shot === "string" &&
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
  const settled = await Promise.allSettled((data as Row[]).map(async row => {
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
