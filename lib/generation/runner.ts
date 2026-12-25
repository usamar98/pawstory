import "server-only";
import { after } from "next/server";
import { brandName } from "@/lib/brand";
import { advanceJob, type GenerationJob, GenerationError, type JobAdvance } from "./worker";
import { setting } from "@/lib/server/config";
import { bookBudgetRpc } from "@/lib/server/ai-budget";
import { rpc, runtimeSettings } from "@/lib/server/db";

const leaseSeconds = 115;
const workerStartWindowMs = 37_000;
const batchSize = 4;
const roundLimit = 7;

function hasModel(job: GenerationJob) {
  return Boolean(setting(job.kind === "preview" ? "FAL_PREVIEW_MODEL" : "FAL_IMAGE_MODEL"));
}

async function settleFailure(job: GenerationJob, error: unknown) {
  const known = error instanceof GenerationError;
  const code = known ? error.code : "generation_error";
  const retryable = known ? error.retryable : true;
  const delay = Math.min(15 * 2 ** Math.min(job.failures, 5), 600);
  await rpc<boolean>("fail_generation_job", {
    p_job_id: job.id,
    p_run_token: job.run_token,
    p_error_code: code,
    p_retry: retryable,
    p_delay_seconds: delay,
    p_max_failures: 5,
  });
  console.error(brandName + " generation step failed", code);
}

async function advanceLeasedJob(job: GenerationJob, interactive: boolean) {
  let next: JobAdvance;
  try {
    if (!hasModel(job)) throw new GenerationError("generation_configuration", true);
    next = await advanceJob(job, interactive);
  } catch (error) {
    await settleFailure(job, error);
    return;
  }
  // If this settlement is interrupted, the lease expires and the durable checkpoints remain.
  const committed = await rpc<boolean>("finish_generation_job", {
    p_job_id: job.id,
    p_run_token: job.run_token,
    p_stage: next.stage,
    p_state: next.state,
    p_progress: next.progress,
    p_delay_seconds: next.delaySeconds ?? 0,
    p_estimated_cents: next.estimatedCents ?? 0,
    p_preview: next.preview ?? null,
    p_comic: next.comic ?? null,
  });
  if (committed && next.preview && job.created_at) {
    // No order, photo, session, URL or prompt information in timing logs.
    console.info("Cover completed", { elapsedMs: Math.max(0, Date.now() - Date.parse(job.created_at)), interactive });
  }
}

export async function runGeneration(started: number, interactive = false) {
  const providersReady = setting("OPENAI_API_KEY") && setting("FAL_KEY") && (setting("FAL_PREVIEW_MODEL") || setting("FAL_IMAGE_MODEL"));
  if (!providersReady) {
    await rpc<number>("expire_generation_jobs", { p_limit: 20 });
    return { processed: 0, blocked: false };
  }
  const settings = await runtimeSettings();
  if (settings.paused) {
    await rpc<number>("expire_generation_jobs", { p_limit: 20 });
    return { processed: 0, blocked: false };
  }
  let processed = 0;
  let blocked = false;
  for (let round = 0; round < roundLimit && Date.now() - started < workerStartWindowMs; round += 1) {
    const jobs = await bookBudgetRpc<GenerationJob[]>("claim_generation_jobs", {
      p_limit: Math.min(interactive ? 1 : batchSize, settings.concurrency),
      p_concurrency: settings.concurrency,
      p_lease_seconds: leaseSeconds,
      p_daily_preview_cents: settings.dailyPreview,
    }, settings);
    if (!jobs.length) break;
    const settled = await Promise.allSettled(jobs.map(job => advanceLeasedJob(job, interactive)));
    for (const result of settled) {
      if (result.status === "fulfilled") processed += 1;
      else blocked = true;
    }
    if (blocked) break;
  }
  return { processed, blocked };
}

// The same RPC enforces the global concurrency cap, queue order, spend limits
// and run token whether cron or an upload reaches the queue first.
export function wakePreviewQueue() {
  try {
    after(async () => {
      try { await runGeneration(Date.now(), true); }
      catch { console.warn("Preview worker deferred to scheduler"); }
    });
  } catch {
    // Outside the Next request lifecycle, the scheduled worker owns recovery.
    console.warn("Preview wake unavailable");
  }
}
