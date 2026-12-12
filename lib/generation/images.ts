import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { type ArtQuality, GenerationError } from "./config";
import { type FalUsage, falUsageSchema, type QueueReceipt, queueReceiptSchema } from "./schemas";

const queueOrigin = "https://queue.fal.run";
const cdnOrigin = "https://v3b.fal.media";
const cdnTokenEndpoint = "https://rest.fal.ai/storage/auth/token?storage_type=fal-cdn-v3";
export const referenceLinkSeconds = 900;
const outputLimit = 18 * 1024 * 1024;

type IllustrationInput = {
  prompt: string;
  referenceUrls: string[];
  quality: ArtQuality;
  aspectRatio: "3:4" | "4:3";
  sceneKey: string;
};

type ImageResult = { status: "waiting" } | { status: "complete"; bytes: Buffer; usage?: FalUsage } | { status: "failed"; canRetry: boolean };

export interface IllustrationProvider {
  submit(input: IllustrationInput): Promise<QueueReceipt>;
  retrieve(receipt: QueueReceipt): Promise<ImageResult>;
}

const statusSchema = z.object({
  status: z.enum(["IN_QUEUE", "IN_PROGRESS", "COMPLETED"]),
  error: z.string().nullish(),
  error_type: z.string().nullish(),
});

const outputSchema = z.object({ images: z.array(z.object({ url: z.string().url() })).min(1), usage: z.unknown().optional() });
const tokenSchema = z.object({ token: z.string().min(1) });

function apiKey() {
  const key = process.env.FAL_KEY?.trim();
  if (!key) throw new GenerationError("generation_configuration", false);
  return key;
}

function endpoint(quality: ArtQuality) {
  const model = (quality === "preview" ? process.env.FAL_PREVIEW_MODEL : process.env.FAL_IMAGE_MODEL)?.trim();
  if (!model || !/^[a-z0-9_-]+\/[a-z0-9_.-]+(?:\/[a-z0-9_-]+)*$/i.test(model)) {
    throw new GenerationError("generation_configuration", false);
  }
  return model;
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

async function queueFetch(url: URL, submission?: { payload: object; preview: boolean }) {
  const key = apiKey();
  try {
    const headers = new Headers({ Authorization: `Key ${key}` });
    if (submission) {
      headers.set("Content-Type", "application/json");
      headers.set("X-Fal-Request-Start-Timeout", String(referenceLinkSeconds - 180));
      // Retention controls for fal request-history payloads and generated CDN media.
      headers.set("X-Fal-Store-IO", "0");
      headers.set("X-Fal-Object-Lifecycle-Preference", JSON.stringify({
        expiration_duration_seconds: 7200,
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

async function download(url: string) {
  const asset = new URL(url);
  // Credentials are only ever sent to the fal v3 CDN, whose private ACLs we request.
  if (asset.origin !== cdnOrigin || asset.username || asset.password || !asset.pathname.startsWith("/files/")) {
    throw new GenerationError("image_cdn_origin", false);
  }
  const response = await fetch(asset, {
    headers: { Authorization: `Bearer ${await cdnToken()}` },
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok || !response.body) {
    if (response.status === 401 || response.status === 403) cdnCredential = undefined;
    throw new GenerationError("image_cdn_unavailable", true);
  }
  const type = response.headers.get("content-type")?.split(";")[0];
  if (type && !["image/jpeg", "image/png", "image/webp", "application/octet-stream"].includes(type)) {
    await response.body.cancel();
    throw new GenerationError("image_format_invalid", false);
  }
  const reader = response.body.getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > outputLimit) {
        await reader.cancel();
        throw new GenerationError("image_output_too_large", false);
      }
      parts.push(value);
    }
    return Buffer.concat(parts, total);
  } finally {
    reader.releaseLock();
  }
}

export const imageProvider: IllustrationProvider = {
  async submit(input) {
    const model = endpoint(input.quality);
    if (!input.referenceUrls.length) throw new GenerationError("pet_reference_missing", false);
    const payload = {
      prompt: input.prompt,
      image_urls: input.referenceUrls,
      num_images: 1,
      aspect_ratio: input.aspectRatio,
      resolution: input.quality === "premium" ? "2K" : "1K",
      output_format: "jpeg",
      // Seed helps reproduce a scene on compatible models; references carry identity.
      ...((model === "fal-ai/nano-banana-2/edit" || model === "google/nano-banana-2.1/edit") && {
        seed: createHash("sha256").update(input.sceneKey).digest().readUInt32BE(0) & 0x7fff_ffff,
      }),
    };
    const response = await queueFetch(new URL(`/${model}`, queueOrigin), { payload, preview: input.quality === "preview" });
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
  },
  async retrieve(receipt) {
    const statusResponse = await queueFetch(requireQueueUrl(receipt.status_url, receipt.request_id, "/status"));
    if (!statusResponse.ok) throw new GenerationError("image_status_unavailable", statusResponse.status === 429 || statusResponse.status >= 500);
    const status = statusSchema.parse(await statusResponse.json());
    if (status.status !== "COMPLETED") return { status: "waiting" };
    if (status.error || status.error_type) {
      const errorType = status.error_type ?? "";
      const canRetry = errorType.startsWith("runner_") || ["request_timeout", "startup_timeout", "internal_error"].includes(errorType);
      return { status: "failed", canRetry };
    }
    const result = await queueFetch(requireQueueUrl(receipt.response_url, receipt.request_id));
    if (result.status === 404 || result.status === 410) return { status: "failed", canRetry: true };
    if (result.status === 422) return { status: "failed", canRetry: false };
    if (!result.ok) throw new GenerationError("image_result_unavailable", result.status === 429 || result.status >= 500);
    const { images, usage } = outputSchema.parse(await result.json());
    return { status: "complete", bytes: await download(images[0].url), usage: falUsageSchema.safeParse(usage).data };
  },
};
