import type { VideoMotion, VideoRatio } from "../video";

const jobKey = "pawstory.video";
export type VideoProgress = "queued" | "generating" | "receiving";
export type VideoProblem = "badPhoto" | "failed" | "limited" | "capacity" | "unavailable" | "unconfirmed" | "expired" | "interrupted" | "provider";
export class VideoError extends Error {
  constructor(readonly reason: VideoProblem) { super(reason); }
}

// Only persist the short-lived handle in this tab. It requires the matching HttpOnly session.
export function pendingVideo() {
  try { return sessionStorage.getItem(jobKey); } catch { return null; }
}

export function rememberVideo(ticket?: string) {
  try {
    if (ticket) sessionStorage.setItem(jobKey, ticket);
    else sessionStorage.removeItem(jobKey);
  } catch { /* Storage may be disabled. Current-page generation still works. */ }
}

export async function startVideo(photo: File, motion: VideoMotion, ratio: VideoRatio, signal: AbortSignal) {
  const form = new FormData();
  form.set("photo", photo);
  form.set("id", crypto.randomUUID());
  form.set("motion", motion);
  form.set("ratio", ratio);
  form.set("permission", "yes");
  // A failed POST can still have reached the model. Never re-submit automatically.
  const response = await fetch("/api/video", {
    method: "POST", body: form, signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)]),
  });
  const data = await response.json();
  if (response.status === 202 && typeof data.ticket === "string" && data.ticket) return data.ticket as string;
  switch (data.error) {
    case "invalid": case "photoInvalid": throw new VideoError("badPhoto");
    case "capacity": case "limited": case "provider": case "unconfirmed": throw new VideoError(data.error);
    default: throw new VideoError("unavailable");
  }
}

function wait(ms: number, signal: AbortSignal) {
  signal.throwIfAborted();
  return new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      signal.removeEventListener("abort", cancel);
      resolve();
    }, ms);
    function cancel() {
      clearTimeout(timeout);
      reject(signal.reason);
    }
    signal.addEventListener("abort", cancel, { once: true });
  });
}

export async function receiveVideo(ticket: string, signal: AbortSignal, progress: (step: VideoProgress) => void) {
  let failures = 0;
  for (;;) {
    signal.throwIfAborted();
    try {
      const response = await fetch("/api/video", {
        cache: "no-store", headers: { "x-pawstory-video": ticket },
        signal: AbortSignal.any([signal, AbortSignal.timeout(65_000)]),
      });
      if (response.status === 200 && response.headers.get("content-type") === "video/mp4") {
        progress("receiving");
        const clip = await response.blob();
        if (await clip.slice(4, 8).text() !== "ftyp") throw new VideoError("failed");
        return clip;
      }
      if (response.status === 404 || response.status === 410) throw new VideoError("expired");
      if (response.status === 422) throw new VideoError("failed");
      if (response.status !== 202) throw new Error("retry");
      const { status } = await response.json();
      progress(status === "generating" ? "generating" : "queued");
      failures = 0;
    } catch (error) {
      if (signal.aborted || error instanceof VideoError) throw error;
      if (++failures >= 4) throw new VideoError("interrupted");
    }
    await wait(failures ? 5_000 * failures : 4_000, signal);
  }
}
