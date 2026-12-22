import "server-only";
import { type Tier } from "@/lib/core";
import { GenerationError } from "@/lib/generation/config";
import { openFalMedia } from "@/lib/generation/fal";
import type { QueueReceipt } from "@/lib/generation/schemas";
import { checkShot, submitShot } from "@/lib/generation/video";
import { filmSpec, type FilmStatus, type MovieSource, type VideoMusic, type VideoPlan } from "@/lib/video";
import { db } from "./db";
import { sendFilmEmail } from "./email";
import { claimScene, releaseScene } from "./paid-video";
import { keyedHash, RequestError } from "./security";
import { reserveFilm } from "./video-budget";

// Only service-role code can read this ledger. Keep temporary private references,
// never the input photo, movement text, audio upload or a CDN access token.
type Film = Omit<FilmStatus, "ready"> & { checked: number; shots: (QueueReceipt | string)[]; adminOrder?: true };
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
  tier: Tier, photo: Buffer, music: VideoMusic, adminOrder = false) {
  const { duration, id, motion, ratio } = plan;
  const { count } = filmSpec(duration);
  const receipt = plan.orderId ? await claimScene(plan.orderId, 0) : await claimTest(owner, plan.adminTest!, id);
  try {
    await reserveFilm(owner, ip, plan, tier, adminOrder);
  } catch (error) {
    await releaseScene(receipt);
    throw error;
  }
  const startedAt = Date.now();
  // At most six queue requests. Only fal schedules GPU work. An uncertain
  // submission must never be repeated automatically, even on reload.
  const jobs = await Promise.allSettled(Array.from({ length: count }, (_, index) => submitShot(photo, { ...plan, index })));
  const uncertain = jobs.find(job => job.status === "rejected" &&
    (!(job.reason instanceof GenerationError) || job.reason.submissionUncertain));
  if (uncertain) throw new GenerationError("image_submission_unconfirmed", false, true);
  const shots: QueueReceipt[] = [];
  for (const job of jobs) {
    if (job.status === "rejected") {
      await releaseScene(receipt);
      throw job.reason;
    }
    shots.push(job.value);
  }
  const properties: Film = { id, duration, motion, ratio, music, startedAt, checked: startedAt, shots,
    ...(adminOrder && { adminOrder: true }) };
  const { data, error } = await ledger().update({ event_name: "video_rendering", properties })
    .eq("id", receipt).eq("event_name", "video_pending").select("id").maybeSingle();
  if (error || !data) throw new GenerationError("image_submission_unconfirmed", false, true);
  return { ticket: id, status: "queued" };
}

// The open editor and the minute cron share a lease. Only read provider
// results, never re-enqueue work, and preserve the original timeline order.
async function advance(row: Row) {
  const film = row.properties;
  const now = Date.now();
  if (row.event_name !== "video_rendering" || now - film.checked < 6000) return film;
  const { data, error } = await ledger().update({ properties: { ...film, checked: now + 20_000 } })
    .eq("id", row.id).eq("event_name", "video_rendering")
    .eq("properties->>checked", String(film.checked)).select("id").maybeSingle();
  if (error) throw error;
  if (!data) return film;
  const shots = await Promise.all(film.shots.map(async shot => {
    if (typeof shot === "string") return shot;
    try { return await checkShot(shot) ?? shot; }
    catch (error) {
      if (error instanceof GenerationError && error.retryable) return shot;
      return "failed";
    }
  }));
  const next = { ...film, checked: Date.now(), shots };
  const update = () => ledger().update({
    properties: next, event_name: shots.every(shot => typeof shot === "string")
      ? (row.order_id && !film.adminOrder ? "video_ready" : "video_complete") : "video_rendering",
  });
  const failed = shots.includes("failed");
  // A confirmed failure releases only this receipt. It cannot unlock any
  // later attempt, and already submitted shots still count against spend.
  const saved = await (failed ? ledger().delete() : update()).eq("id", row.id).eq("event_name", "video_rendering")
    .eq("properties->>checked", String(now + 20_000)).select("id").maybeSingle();
  if (saved.error) throw saved.error;
  if (failed) throw new RequestError("failed", 422);
  return saved.data ? next : film;
}

export async function fetchFilm(owner: string | undefined, source: MovieSource, id?: string, index?: number) {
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
    const url = row.properties.shots[index];
    if (!id || typeof url !== "string") throw new RequestError("notFound", 404);
    return openFalMedia(url, "video");
  }
  const film = await advance(row);
  return {
    id: film.id, duration: film.duration, motion: film.motion, ratio: film.ratio, music: film.music,
    startedAt: film.startedAt, ready: film.shots.flatMap((shot, i) => typeof shot === "string" ? [i] : []),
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
