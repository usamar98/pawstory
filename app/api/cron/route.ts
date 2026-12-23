import { brandName } from "@/lib/brand";
import { advanceJob, type GenerationJob, GenerationError, type JobAdvance } from "@/lib/generation/worker";
import { hasDatabase, setting } from "@/lib/server/config";
import { bookBudgetRpc } from "@/lib/server/ai-budget";
import { removePrivate, rpc, runtimeSettings } from "@/lib/server/db";
import { deliverMarketingPurchases } from "@/lib/server/meta";
import { startBundleFilms } from "@/lib/server/bundle-video";
import { sweepFilms } from "@/lib/server/film";
import { runEmailQueue } from "@/lib/server/email";
import { noStore, secretEquals } from "@/lib/server/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// A long story can start near the end of the 37s admission window.
// Leave room for the 75s provider timeout and for saving the checkpoint.
export const maxDuration = 130;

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

async function advanceLeasedJob(job: GenerationJob) {
  let next: JobAdvance;
  try {
    if (!hasModel(job)) throw new GenerationError("generation_configuration", true);
    next = await advanceJob(job);
  } catch (error) {
    await settleFailure(job, error);
    return;
  }
  // If this settlement is interrupted, the lease expires and the durable checkpoints remain.
  await rpc<boolean>("finish_generation_job", {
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
}

async function runGeneration(started: number) {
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
      p_limit: Math.min(batchSize, settings.concurrency),
      p_concurrency: settings.concurrency,
      p_lease_seconds: leaseSeconds,
      p_daily_preview_cents: settings.dailyPreview,
    }, settings);
    if (!jobs.length) break;
    const settled = await Promise.allSettled(jobs.map(advanceLeasedJob));
    for (const result of settled) {
      if (result.status === "fulfilled") processed += 1;
      else blocked = true;
    }
    if (blocked) break;
  }
  return { processed, blocked };
}

async function cleanPhotos() {
  const targets = await rpc<{ project_id: string; paths: string[] }[]>("claim_photo_cleanup", { p_limit: 12 });
  if (!targets.length) return;
  await removePrivate(targets.flatMap((target) => target.paths));
  const settled = await Promise.allSettled(targets.map(({ project_id }) => rpc<boolean>("finish_photo_cleanup", { p_project_id: project_id })));
  if (settled.some((result) => result.status === "rejected")) throw new Error("photo_cleanup_incomplete");
}

async function runMaintenance(started: number) {
  const work: Promise<unknown>[] = [cleanPhotos(), startBundleFilms(), sweepFilms(), deliverMarketingPurchases().catch(() => console.warn("Marketing delivery unavailable"))];
  // Run across two nearby ticks so ordinary scheduler jitter does not skip all cleanup.
  if (Math.floor(started / 60_000) % 10 < 2) work.push(rpc("cleanup_database_ephemera", {}));
  const settled = await Promise.allSettled(work);
  return settled.every((result) => result.status === "fulfilled");
}

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const bearer = /^Bearer ([^\s]+)$/i.exec(authorization)?.[1] ?? "";
  if (!secretEquals(bearer, setting("CRON_SECRET"))) return noStore({ error: "unauthorized" }, 401);
  if (!hasDatabase()) return noStore({ error: "worker_unavailable" }, 503);

  const started = Date.now();
  // Confirmed orders become eligible for a generation lease. Work already eligible
  // can progress while email delivery and photo cleanup run.
  const [jobs, maintenance, email] = await Promise.allSettled([
    runGeneration(started), runMaintenance(started), runEmailQueue(),
  ]);
  const workersHealthy = jobs.status === "fulfilled" && !jobs.value.blocked;
  const maintenanceHealthy = maintenance.status === "fulfilled" && maintenance.value;
  const emailHealthy = email.status === "fulfilled";
  const ok = emailHealthy && workersHealthy && maintenanceHealthy;
  if (!ok) console.error(brandName + " cron incomplete", { emailHealthy, workersHealthy, maintenanceHealthy });
  return noStore({ ok, processed: jobs.status === "fulfilled" ? jobs.value.processed : 0 }, ok ? 200 : 503);
}
