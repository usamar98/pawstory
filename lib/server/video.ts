import "server-only";
import { sceneCount, type VideoPlan } from "@/lib/video";
import { integerSetting, oneDay, videoDailyKey } from "./config";
import { rpc, runtimeSettings } from "./db";
import { isId, rateLimit, RequestError, scopedToken, secretEquals } from "./security";

const validFor = 30 * 60_000;
const dayMs = oneDay * 1000;

// Keep the original 5-second ticket format valid during a rolling deployment.
export function videoTicket(owner: string, requestId: string, now = Date.now(), plan?: VideoPlan) {
  let job = requestId + "." + (now + validFor);
  if (plan && plan.duration !== "5") job += "." + Buffer.from(JSON.stringify(plan)).toString("base64url");
  return job + "." + scopedToken("pet-video:" + owner, job);
}

export function videoForTicket(owner: string | undefined, ticket: string | null, now = Date.now()) {
  if (!owner || !ticket || ticket.length > 512) throw new RequestError("notFound", 404);
  const parts = ticket.split(".");
  const signature = parts.pop();
  const [id, expiry, data] = parts;
  if (!isId(id) || !/^\d{13}$/.test(expiry) || !signature || parts.length > 3
    || !secretEquals(signature, scopedToken("pet-video:" + owner, parts.join(".")))) {
    throw new RequestError("notFound", 404);
  }
  if (Number(expiry) <= now) throw new RequestError("expired", 410);
  const plan: VideoPlan | undefined = data ? JSON.parse(Buffer.from(data, "base64url").toString()) : undefined;
  return { id, plan };
}

function proof(owner: string, plan: VideoPlan, day: number) {
  const { id, motion, ratio, duration, index } = plan;
  return day + "." + scopedToken("video-continuation:" + owner, JSON.stringify([id, motion, ratio, duration, index, day]));
}

// Only the owner of a *completed* scene gets permission to make the next one.
// A continuation skips the per-film admission count, never the per-scene spend limit.
export function nextScene(owner: string, plan?: VideoPlan, now = Date.now()) {
  if (!plan || plan.index + 1 >= sceneCount(plan.duration)) return undefined;
  return proof(owner, { ...plan, index: plan.index + 1 }, Math.floor(now / dayMs));
}

export function verifyContinuation(owner: string, plan: VideoPlan, token: string | null, now = Date.now()) {
  if (plan.index === 0 && !token) return;
  const day = Number(token?.split(".")[0]);
  const today = Math.floor(now / dayMs);
  if (!token || !plan.index || !Number.isInteger(day) || day > today || today - day > 7
    || !secretEquals(token, proof(owner, plan, day))) throw new RequestError("expired", 410);
}

export async function reserveVideo(owner: string, ip: string, plan: VideoPlan) {
  const limits = await runtimeSettings();
  if (limits.paused) throw new RequestError("paused", 503);
  if (!limits.dailyVideos) throw new RequestError("capacity", 429);
  // Atomic UTC windows in hosted Postgres, shared across instances. Charge every
  // five-second scene against the same cap, including uncertain submissions.
  const key = "video:submit:" + plan.id + (plan.index ? ":" + plan.index : "");
  await rateLimit(key, 1, oneDay);
  if (plan.index === 0) {
    await rateLimit("video:session:" + owner, Math.min(limits.sessionLimit, integerSetting("VIDEO_SESSION_LIMIT", 2, 0, 10)), oneDay);
    await rateLimit("video:ip:" + ip, Math.min(limits.ipLimit, integerSetting("VIDEO_IP_LIMIT", 3, 0, 100)), oneDay);
  }
  if (!await rpc<boolean>("take_rate_limit", { p_key: videoDailyKey, p_limit: limits.dailyVideos, p_window_seconds: oneDay })) {
    throw new RequestError("capacity", 429);
  }
}
