import type { FilmStatus, VideoMusic, MovieSource, VideoCapacity, VideoPlan } from "../video";

export type VideoProgress = "queued" | "generating" | "receiving";
export type VideoProblem = "orderRequired" | "adminRequired" | "videoUsed" | "badPhoto" | "badMotion" | "badMusic"
  | "failed" | "qualityHold" | "limited" | "capacity" | "unavailable" | "unconfirmed" | "expired" | "interrupted" | "provider"
  | "storage" | "busy" | "exportFailed" | "adminBudget" | "falCredits" | "sessionLimit" | "networkLimit"
  | "burstLimit" | "sceneReplay" | "generationPaused" | "planDisabled" | "budgetBusy";
export class VideoError extends Error {
  constructor(readonly reason: VideoProblem) { super(reason); }
}

function sourceHeaders(plan: Pick<VideoPlan, "orderId" | "adminTest">) {
  const headers = new Headers();
  if (plan.adminTest) headers.set("x-pawstory-admin-video", plan.adminTest);
  else if (plan.orderId) headers.set("x-pawstory-order", plan.orderId);
  else throw new VideoError("orderRequired");
  return headers;
}

export async function readCapacity(source: MovieSource, draft: string | undefined, signal: AbortSignal, mode?: string): Promise<VideoCapacity> {
  const headers = sourceHeaders(source);
  if (mode) headers.set("x-pawstory-format", mode);
  if (draft) headers.set("x-pawstory-draft", draft);
  const response = await fetch("/api/video/capacity", {
    headers, cache: "no-store", signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
  });
  if (response.status === 403) throw new VideoError(source.adminTest ? "adminRequired" : "orderRequired");
  if (!response.ok) throw new Error("capacity");
  return response.json();
}

export function capacityProblem(capacity: VideoCapacity, needed: number): VideoProblem | undefined {
  if (capacity.blocked) return capacity.blocked === "paused" ? "generationPaused" : capacity.blocked;
  if (!capacity.sceneCents) return capacity.remaining < needed ? "capacity" : undefined;
  if (capacity.falCents != null && capacity.falCents < needed * capacity.sceneCents) return "falCredits";
  if (Math.max(capacity.remaining, capacity.reserved) < needed) return "adminBudget";
}

export async function startVideo(photo: File | undefined, plan: VideoPlan, signal: AbortSignal, proof?: string, anchor?: File, music?: VideoMusic, others?: File[]) {
  const headers = sourceHeaders(plan);
  if (proof) headers.set("x-pawstory-next", proof);
  const form = new FormData();
  if (photo) form.set("photo", photo);
  for (const other of others ?? []) form.append("photo", other);
  if (music) form.set("music", music);
  if (anchor) form.set("anchor", anchor);
  form.set("id", plan.id);
  form.set("motion", plan.motion);
  if (plan.adminTest && plan.extras) form.set("extras", JSON.stringify(plan.extras));
  if (plan.story) form.set("story", JSON.stringify(plan.story));
  if (plan.motion === "custom" && plan.customMotion) form.set("customMotion", plan.customMotion);
  form.set("ratio", plan.ratio);
  form.set("duration", plan.duration);
  form.set("index", String(plan.index));
  form.set("permission", "yes");
  // A failed POST can still have reached the model. Never re-submit automatically.
  const response = await fetch("/api/video", {
    method: "POST", body: form, headers,
    signal: AbortSignal.any([signal, AbortSignal.timeout(125_000)]),
  });
  const data = await response.json();
  if (response.status === 202 && typeof data.ticket === "string" && data.ticket) return data.ticket as string;
  switch (data.error) {
    case "paused": throw new VideoError("generationPaused");
    case "adminBudget": case "falCredits": case "sessionLimit": case "networkLimit": case "burstLimit":
    case "sceneReplay": case "planDisabled": case "budgetBusy": throw new VideoError(data.error);
    case "orderRequired": case "adminRequired": case "videoUsed": throw new VideoError(data.error);
    case "badMotion": throw new VideoError("badMotion");
    case "invalid": case "photoInvalid": throw new VideoError("badPhoto");
    case "expired": case "capacity": case "limited": case "provider": case "unconfirmed": throw new VideoError(data.error);
    default: throw new VideoError("unavailable");
  }
}

export function wait(ms: number, signal: AbortSignal) {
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

async function filmResponse(source: MovieSource, signal: AbortSignal, id?: string, scene?: number, audio = false, photo = false) {
  const headers = sourceHeaders(source);
  if (id) headers.set("x-pawstory-draft", id);
  if (photo) headers.set("x-pawstory-photo", "1");
  if (audio) headers.set("x-pawstory-narration", "1");
  if (scene !== undefined) headers.set("x-pawstory-scene", String(scene));
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch("/api/video/film", {
        headers, cache: "no-store", signal: AbortSignal.any([signal, AbortSignal.timeout(scene === undefined ? 135_000 : 65_000)]),
      });
      if (response.status === 403) throw new VideoError(source.adminTest ? "adminRequired" : "orderRequired");
      if (response.status === 404 || response.status === 410) throw new VideoError("expired");
      if (response.status === 422) throw new VideoError((await response.json().catch(() => null))?.error === "qualityHold" ? "qualityHold" : "failed");
      if (response.ok) return response;
      throw new Error("retry");
    } catch (error) {
      if (signal.aborted || error instanceof VideoError) throw error;
      if (attempt >= 3) throw new VideoError("interrupted");
      await wait(2000 * (attempt + 1), signal);
    }
  }
}

export async function filmStatus(source: MovieSource, signal: AbortSignal, id?: string): Promise<FilmStatus> {
  return (await filmResponse(source, signal, id)).json();
}

export async function backstageClip(source: MovieSource, signal: AbortSignal, id: string, index: number) {
  const photo = await (await filmResponse(source, signal, id, index, false, true)).blob();
  if (!photo.size || photo.type !== "image/jpeg") throw new VideoError("failed");
  return photo;
}

export async function narrationClip(source: MovieSource, signal: AbortSignal, id: string, scene: number) {
  const clip = await (await filmResponse(source, signal, id, scene, true)).blob();
  if (!clip.size || !clip.type.startsWith("audio/")) throw new VideoError("failed");
  return clip;
}

export async function filmClip(source: MovieSource, signal: AbortSignal, id: string, scene: number) {
  const clip = await (await filmResponse(source, signal, id, scene)).blob();
  if (await clip.slice(4, 8).text() !== "ftyp") throw new VideoError("failed");
  return clip;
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
        return { clip, next: response.headers.get("x-pawstory-next") ?? undefined };
      }
      if (response.status === 403) {
        const { error } = await response.json();
        throw new VideoError(error === "adminRequired" ? "adminRequired" : "orderRequired");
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
