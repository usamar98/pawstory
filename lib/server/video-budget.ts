import "server-only";
import { imageEstimateCents, llmEstimateCents } from "@/lib/generation/config";
import { storyCost } from "@/lib/movie";
import { photoPackSize } from "@/lib/movie-extras";
import { productionTier, type VideoTier } from "@/lib/marketing/movie-plans";
import { filmSpec, includedDurations, sceneCount, type MovieSource, type VideoCapacity, type VideoPlan } from "@/lib/video";
import { adminVideoPrefix, budgetSnapshot, paidVideoPrefix, utcDay, windowHits, withSpendLock } from "./ai-budget";
import { integerSetting, oneDay, videoCents, videoDailyKey } from "./config";
import { motionFilm } from "@/lib/generation/motion";
import { db, runtimeSettings } from "./db";
import { checkFalCredits, falBalanceCents } from "./fal-balance";
import { isId, keyedHash, rateLimit, RequestError } from "./security";

export function movieSource(headers: Headers): MovieSource {
  const orderId = headers.get("x-pawstory-order")?.toLowerCase();
  const adminTest = headers.get("x-pawstory-admin-video");
  if (adminTest === null && isId(orderId)) return { orderId };
  if (adminTest && orderId === undefined) return { adminTest };
  throw new RequestError("orderRequired", 403);
}

type Limits = Awaited<ReturnType<typeof runtimeSettings>>;

function customerWindows(owner: string | undefined, ip: string, limits: Limits) {
  return [
    { key: "video:session:" + owner, max: Math.min(limits.sessionLimit, integerSetting("VIDEO_SESSION_LIMIT", 2, 0, 10)), error: "sessionLimit" },
    { key: "video:ip:" + ip, max: Math.min(limits.ipLimit, integerSetting("VIDEO_IP_LIMIT", 3, 0, 100)), error: "networkLimit" },
  ] as const;
}

function filmKey(owner: string, adminTest: string, id: string) {
  return adminVideoPrefix + keyedHash("admin-video-film", JSON.stringify([owner, adminTest, id]));
}

async function customerCapacity(owner: string | undefined, ip: string, limits: Limits, started: boolean, day: string) {
  const windows = customerWindows(owner, ip, limits);
  const [used, blocked] = await Promise.all([
    windowHits(videoDailyKey, day),
    started ? [] : Promise.all(windows.map(async w => await windowHits(w.key, day) >= w.max)),
  ]);
  return { remaining: Math.max(0, limits.dailyVideos - used), reserved: 0,
    blocked: windows.find((_, index) => blocked[index])?.error };
}

async function availableScenes(limits: Limits, day: string) {
  return Math.floor((await budgetSnapshot(limits, day)).remaining / videoCents);
}

// Kling O3 Pro editing costs $0.168 per second. Round up to the
// existing ten-cent accounting unit and include a visual review allowance.
const editCents = 168;
const reviewCents = () => Math.max(8, 2 * llmEstimateCents("comic"));
export function movieBudget(duration: VideoPlan["duration"], mode?: string) {
  const { count, cents } = filmSpec(duration, !!mode);
  if (duration === "30" && mode?.startsWith("reference")) {
    const total = count * editCents + reviewCents() + (mode.endsWith("voice") ? count * 2 : 0);
    const units = Math.ceil(total / videoCents);
    return { count, units, scene: units * videoCents / count };
  }
  const extra = mode ? storyCost(count, mode.endsWith("voice"), mode.startsWith("solo"), imageEstimateCents("standard"), llmEstimateCents("comic")) : 0;
  const units = Math.ceil((count * cents + extra) / videoCents);
  return { count, units, scene: units * videoCents / count };
}

// The requested mode is advisory. Admission derives it again from the validated plan.
export async function videoCapacity(owner: string | undefined, ip: string, source: MovieSource,
  tier: VideoTier, draft?: string, adminOrder = false, legacy = false, mode?: string): Promise<VideoCapacity> {
  const limits = await runtimeSettings();
  const day = utcDay();
  if (limits.paused) return { remaining: 0, reserved: 0, blocked: "paused" };
  const estimate = draft ? { count: 1, units: 1, scene: videoCents } : movieBudget(includedDurations(tier, legacy)[0], legacy ? undefined : mode);
  const toScenes = (available: number) => Math.floor(available * estimate.count / estimate.units);
  const test = adminOrder ? source.orderId : source.adminTest;
  if (test) {
    if (limits.disabledTiers.includes(productionTier(tier))) return { remaining: 0, reserved: 0, blocked: "planDisabled" };
    const [remaining, reserved, falCents] = await Promise.all([
      availableScenes(limits, day),
      owner && draft ? windowHits(filmKey(owner, test, draft), day) : 0,
      falBalanceCents(),
    ]);
    return { remaining: toScenes(remaining), reserved: toScenes(reserved), sceneCents: estimate.scene, falCents };
  }
  const quota = await customerCapacity(owner, ip, limits, !!draft, day);
  if (draft || quota.blocked) return quota;
  return { ...quota, remaining: toScenes(await paidFilmUnits(limits, day)) };
}

// Counters are 10-cent units so the old five-second reservations, books and
// both models share the same hard daily ceiling. A zero allocation pauses customer renders.
async function paidFilmUnits(limits: Limits, day: string) {
  if (!limits.dailyVideos) return 0;
  const { books, admin, customers } = await budgetSnapshot(limits, day);
  // Subtract usage before clamping. A mid-day cap reduction may have
  // already consumed some or all of the protected customer allocation.
  return Math.max(0, Math.floor((limits.dailyAi - books) / videoCents) + limits.dailyVideos - admin - customers);
}

export function filmUnits(plan: Pick<VideoPlan, "duration" | "story" | "extras">) {
  const mode = plan.story && ((plan.story.profile ? "solo" : "book") + (plan.story.voice === "off" ? "" : "-voice"));
  const primary = motionFilm(plan.story?.profile,plan.duration)
    ? plan.story?.voice === "off" ? "reference" : "reference-voice" : mode;
  return movieBudget(plan.duration, primary).units +
    movieBudget(plan.duration, mode).units * (plan.extras?.films.length ?? 0) +
    (plan.extras?.photos ? Math.ceil(photoPackSize * imageEstimateCents("standard") / videoCents) : 0);
}

export async function reserveFilm(owner: string, ip: string, plan: VideoPlan, tier: VideoTier, adminOrder = false) {
  const limits = await runtimeSettings();
  if (limits.paused) throw new RequestError("paused", 503);
  const needed = filmUnits(plan);
  const day = utcDay();
  const admin = adminOrder ? plan.orderId : plan.adminTest;
  if (admin && limits.disabledTiers.includes(productionTier(tier))) throw new RequestError("planDisabled", 503);
  if (admin) await checkFalCredits(needed * videoCents);
  const key = admin ? filmKey(owner, admin, plan.id)
    : paidVideoPrefix + keyedHash("paid-film", JSON.stringify([plan.orderId, plan.id]));
  await withSpendLock(async () => {
    const free = admin ? await availableScenes(limits, day) : await paidFilmUnits(limits, day);
    if (free < needed) throw new RequestError(admin ? "adminBudget" : "capacity", 429);
    if (!admin) {
      for (const w of customerWindows(owner, ip, limits)) await rateLimit(w.key, w.max, oneDay, w.error);
    }
    if (day !== utcDay()) throw new RequestError("budgetBusy", 503);
    const { error } = await db().from("rate_limit_windows").insert({
      rate_key: key, window_seconds: oneDay, window_started_at: day + "T00:00:00Z", hits: needed,
    });
    if (error?.code === "23505") throw new RequestError("sceneReplay", 429);
    if (error) throw error;
  });
}

// A repair is part of an already claimed film. It never creates another
// customer allowance, Stripe charge, or full-film submission. The unique
// reservation also blocks a stale worker from submitting the same repair.
export async function reserveRevision(receipt: number, attempt: number, count: number, admin: boolean) {
  const limits = await runtimeSettings();
  if (limits.paused) throw new RequestError("paused", 503);
  const units = Math.ceil((count * editCents + reviewCents()) / videoCents);
  if (admin && count) await checkFalCredits(count * editCents);
  const day = utcDay();
  const key = (admin ? adminVideoPrefix : paidVideoPrefix) + keyedHash("film-review", receipt + "/" + attempt);
  await withSpendLock(async () => {
    const free = admin ? await availableScenes(limits,day) : await paidFilmUnits(limits,day);
    if (free < units) throw new RequestError(admin ? "adminBudget" : "capacity", 429);
    if (day !== utcDay()) throw new RequestError("budgetBusy",503);
    const {error} = await db().from("rate_limit_windows").insert({
      rate_key:key, window_seconds:oneDay, window_started_at:day+"T00:00:00Z", hits:units,
    });
    if (error?.code === "23505") throw new RequestError("sceneReplay",429);
    if (error) throw error;
  });
}

// A verified test uses the shared AI budget outside the customer video slice.
// Reserve the entire remainder once, including on a new UTC day. A cancelled
// or uncertain submission stays charged conservatively until the day resets.
async function reserveAdminFilm(owner: string, adminTest: string, plan: VideoPlan, limits: Limits) {
  const day = utcDay();
  const key = filmKey(owner, adminTest, plan.id);
  const needed = sceneCount(plan.duration) - plan.index;
  const held = await windowHits(key, day);
  if (held) {
    if (!plan.index || held < needed) throw new RequestError("sceneReplay", 429);
    return key;
  }
  await checkFalCredits(needed * videoCents);
  await withSpendLock(async () => {
    const free = await availableScenes(limits, day);
    if (utcDay() !== day) throw new RequestError("budgetBusy", 503);
    if (free < needed) throw new RequestError("adminBudget", 429);
    const { error } = await db().from("rate_limit_windows").insert({
      rate_key: key, window_seconds: oneDay, window_started_at: day + "T00:00:00Z", hits: needed,
    });
    if (error?.code === "23505") throw new RequestError("sceneReplay", 429);
    if (error) throw error;
  });
  return key;
}

export async function reserveVideo(owner: string, ip: string, plan: VideoPlan, tier: VideoTier) {
  const limits = await runtimeSettings();
  if (limits.paused) throw new RequestError("paused", 503);
  if (plan.adminTest) {
    if (limits.disabledTiers.includes(productionTier(tier))) throw new RequestError("planDisabled", 503);
    if (!limits.dailyAi) throw new RequestError("adminBudget", 429);
    const key = await reserveAdminFilm(owner, plan.adminTest, plan, limits);
    // The initial insert is itself the first scene's replay guard. Subsequent
    // scenes also need the previous scene's signed continuation.
    if (plan.index) await rateLimit("video:submit:" + key + ":" + plan.index, 1, oneDay, "sceneReplay");
    return;
  }

  // Keep the original paid per-film and per-scene limits. Check capacity
  // before consuming a submission key so a refused retry gives the same reason.
  const capacity = await customerCapacity(owner, ip, limits, plan.index > 0, utcDay());
  if (capacity.blocked) throw new RequestError(capacity.blocked, 429);
  if (!capacity.remaining) throw new RequestError("capacity", 429);
  const key = "video:submit:" + plan.id + (plan.index ? ":" + plan.index : "");
  await rateLimit(key, 1, oneDay, "sceneReplay");
  if (!plan.index) {
    for (const w of customerWindows(owner, ip, limits)) await rateLimit(w.key, w.max, oneDay, w.error);
  }
  await withSpendLock(async () => {
    if (!await paidFilmUnits(limits, utcDay())) throw new RequestError("capacity", 429);
    await rateLimit(videoDailyKey, limits.dailyVideos, oneDay, "capacity");
  });
}
