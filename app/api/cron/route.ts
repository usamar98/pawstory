import { brandName } from "@/lib/brand";
import { runGeneration } from "@/lib/generation/runner";
import { hasDatabase, setting } from "@/lib/server/config";
import { cleanFilmReferences, removePrivate, rpc } from "@/lib/server/db";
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
  if (Math.floor(started / 60_000) % 10 < 2) work.push(rpc("cleanup_database_ephemera", {}), cleanFilmReferences());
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
