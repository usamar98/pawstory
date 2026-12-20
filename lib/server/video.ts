import "server-only";
import { integerSetting, oneDay, videoDailyKey } from "./config";
import { rpc, runtimeSettings } from "./db";
import { isId, rateLimit, RequestError, scopedToken, secretEquals } from "./security";

const validFor = 30 * 60_000;

// A signed handle survives page refreshes in the same tab. Never sign a client-supplied
// fal ID or accept a caller-provided queue URL, output location or model.
export function videoTicket(owner: string, requestId: string, now = Date.now()) {
  const job = requestId + "." + (now + validFor);
  return job + "." + scopedToken("pet-video:" + owner, job);
}

export function videoForTicket(owner: string | undefined, ticket: string | null, now = Date.now()) {
  if (!owner || !ticket || ticket.length > 128) throw new RequestError("notFound", 404);
  const [id, expiry, signature, extra] = ticket.split(".");
  if (!isId(id) || !/^\d{13}$/.test(expiry) || !signature || extra !== undefined
    || !secretEquals(signature, scopedToken("pet-video:" + owner, id + "." + expiry))) {
    throw new RequestError("notFound", 404);
  }
  if (Number(expiry) <= now) throw new RequestError("expired", 410);
  return id;
}

export async function reserveVideo(owner: string, ip: string, submission: string) {
  const limits = await runtimeSettings();
  if (limits.paused) throw new RequestError("paused", 503);
  if (!limits.dailyVideos) throw new RequestError("capacity", 429);
  // Atomic UTC windows in hosted Postgres, shared across instances. Reserve before
  // the billable call and never release or retry on a lost provider response.
  await rateLimit("video:submit:" + submission, 1, oneDay);
  await rateLimit("video:session:" + owner, Math.min(limits.sessionLimit, integerSetting("VIDEO_SESSION_LIMIT", 2, 0, 10)), oneDay);
  await rateLimit("video:ip:" + ip, Math.min(limits.ipLimit, integerSetting("VIDEO_IP_LIMIT", 3, 0, 100)), oneDay);
  if (!await rpc<boolean>("take_rate_limit", { p_key: videoDailyKey, p_limit: limits.dailyVideos, p_window_seconds: oneDay })) {
    throw new RequestError("capacity", 429);
  }
}
