import "server-only";
import { siteUrl } from "@/lib/brand";
import { z } from "zod";
import { GenerationError } from "./config";
import { type QueueReceipt, queueReceiptSchema } from "./schemas";

const queueOrigin = "https://queue.fal.run";
const cdnOrigin = "https://v3b.fal.media";
const cdnTokenEndpoint = "https://rest.fal.ai/storage/auth/token?storage_type=fal-cdn-v3";
export const referenceLinkSeconds = 900;

const statusSchema = z.object({
  status: z.enum(["IN_QUEUE", "IN_PROGRESS", "COMPLETED"]),
  error: z.string().nullish(),
  error_type: z.string().nullish(),
});

const tokenSchema = z.object({ token: z.string().min(1) });

function apiKey() {
  const key = process.env.FAL_KEY?.trim();
  if (!key) throw new GenerationError("generation_configuration", false);
  return key;
}

function requireQueueUrl(url: string, requestId: string, suffix = "") {
  const candidate = new URL(url);
  if (
    candidate.origin !== queueOrigin || candidate.username || candidate.password ||
    candidate.search || candidate.hash ||
    !candidate.pathname.endsWith(`/requests/${requestId}${suffix}`)
  ) throw new GenerationError("image_receipt_invalid", false);
  return candidate;
}

async function queueFetch(url: URL, submission?: { payload: object; preview: boolean; video?: boolean }) {
  const key = apiKey();
  try {
    const headers = new Headers({ Authorization: `Key ${key}` });
    if (submission) {
      headers.set("Content-Type", "application/json");
      // New film shots carry inline JPEGs, so queued work has no expiring input link.
      if (!submission.video) headers.set("X-Fal-Request-Start-Timeout", String(referenceLinkSeconds - 180));
      // Retention controls for fal request-history payloads and generated CDN media.
      headers.set("X-Fal-Store-IO", "0");
      headers.set("X-Fal-Object-Lifecycle-Preference", JSON.stringify({
        expiration_duration_seconds: submission.video ? 86400 : 7200,
        initial_acl: { default: "hide" },
      }));
      headers.set("X-Fal-No-Retry", "1");
      headers.set("x-app-fal-disable-fallback", "true");
      if (!submission.preview) headers.set("X-Fal-Queue-Priority", "low");
    }
    return await fetch(url, {
      method: submission ? "POST" : "GET",
      headers,
      body: submission ? JSON.stringify(submission.payload) : undefined,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    // A submission timeout can mean fal accepted the request and lost the response.
    throw new GenerationError(submission ? "image_submission_unconfirmed" : "image_provider_unavailable", !submission, !!submission);
  }
}

let cdnCredential: { value: string; refreshAt: number } | undefined;
let cdnTokenInFlight: Promise<string> | undefined;

async function refreshCdnToken() {
  const response = await fetch(cdnTokenEndpoint, {
    method: "POST",
    headers: { Authorization: `Key ${apiKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ expiration_seconds: 600 }),
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new GenerationError("image_cdn_access", response.status === 429 || response.status >= 500);
  const { token } = tokenSchema.parse(await response.json());
  cdnCredential = { value: token, refreshAt: Date.now() + 300_000 };
  return token;
}

function cdnToken() {
  if (cdnCredential && cdnCredential.refreshAt > Date.now()) return Promise.resolve(cdnCredential.value);
  cdnTokenInFlight ??= refreshCdnToken().finally(() => { cdnTokenInFlight = undefined; });
  return cdnTokenInFlight;
}

export async function submitFal(model: string, payload: object, preview: boolean, video = false) {
  const endpoint = new URL(`/${model}`, queueOrigin);
  if (preview && !video && process.env.VERCEL_ENV === "production") {
    endpoint.searchParams.set("fal_webhook", siteUrl + "/api/webhooks/fal-preview");
  }
  const response = await queueFetch(endpoint, { payload, preview, video });
  if (response.status >= 500) throw new GenerationError("image_submission_unconfirmed", false, true);
  if (!response.ok) throw new GenerationError("image_submission_rejected", response.status === 429);
  try {
    const receipt = queueReceiptSchema.parse(await response.json());
    requireQueueUrl(receipt.status_url, receipt.request_id, "/status");
    requireQueueUrl(receipt.response_url, receipt.request_id);
    return receipt;
  } catch {
    throw new GenerationError("image_submission_unconfirmed", false, true);
  }
}

export async function readFalResult(receipt: QueueReceipt) {
  const statusResponse = await queueFetch(requireQueueUrl(receipt.status_url, receipt.request_id, "/status"));
  if (!statusResponse.ok) throw new GenerationError("image_status_unavailable", statusResponse.status === 429 || statusResponse.status >= 500);
  const status = statusSchema.parse(await statusResponse.json());
  if (status.status !== "COMPLETED") return { state: status.status } as const;
  if (status.error || status.error_type) {
    const errorType = status.error_type ?? "";
    const canRetry = errorType.startsWith("runner_") || ["request_timeout", "startup_timeout", "internal_error"].includes(errorType);
    return { state: "failed" as const, canRetry };
  }
  const result = await queueFetch(requireQueueUrl(receipt.response_url, receipt.request_id));
  if (result.status === 404 || result.status === 410) return { state: "failed" as const, canRetry: true };
  if (result.status === 422) return { state: "failed" as const, canRetry: false };
  if (!result.ok) throw new GenerationError("image_result_unavailable", result.status === 429 || result.status >= 500);
  return { state: "complete" as const, output: await result.json() as unknown };
}

// Keep private media on fal's authenticated CDN. Never forward a bearer token to a model-supplied host.
export function privateFalAsset(url: string) {
  const asset = new URL(url);
  // Credentials are only ever sent to the fal v3 CDN, whose private ACLs we request.
  if (asset.origin !== cdnOrigin || asset.username || asset.password || !asset.pathname.startsWith("/files/")) {
    throw new GenerationError("image_cdn_origin", false);
  }
  return asset;
}

export async function openFalMedia(url: string, kind: "image" | "video" | "audio", maxBytes = Infinity) {
  const asset = privateFalAsset(url);
  const response = await fetch(asset, {
    headers: { Authorization: `Bearer ${await cdnToken()}` },
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(kind === "video" ? 30_000 : 12_000),
  });
  if (!response.ok || !response.body) {
    if (response.status === 401 || response.status === 403) cdnCredential = undefined;
    throw new GenerationError("image_cdn_unavailable", true);
  }
  const type = response.headers.get("content-type")?.split(";")[0];
  const allowed = kind === "image" ? ["image/jpeg", "image/png", "image/webp"] : kind === "audio" ? ["audio/mp3", "audio/mpeg"] : ["video/mp4"];
  if (type && type !== "application/octet-stream" && !allowed.includes(type)) {
    await response.body.cancel();
    throw new GenerationError("image_format_invalid", false);
  }
  const limit = Math.min(maxBytes, (kind === "image" ? 18 : kind === "audio" ? 2 : 128) * 1024 * 1024);
  if (Number(response.headers.get("content-length")) > limit) {
    await response.body.cancel();
    throw new GenerationError("image_output_too_large", false);
  }
  let total = 0;
  return response.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      total += chunk.byteLength;
      if (total > limit) throw new GenerationError("image_output_too_large", false);
      controller.enqueue(chunk);
    },
  }));
}
