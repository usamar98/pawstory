import "server-only";
import { oneDay, videoCents, videoDailyKey } from "./config";
import { db, rpc } from "./db";
import { RequestError } from "./security";

export function utcDay() {
  return new Date().toISOString().slice(0, 10);
}

// Shared by all application instances. The SQL functions that admit jobs
// already serialize with one another, but cannot see the video reservations.
// Hold a unique, service-only lease across the balance read and the DB write.
// Never hold this while rendering, uploading, or talking to a model provider.
const lockKey = "internal:ai-reservations";
export async function withSpendLock<T>(work: () => Promise<T>): Promise<T> {
  const locks = () => db().from("analytics_events");
  const deadline = Date.now() + 8_000;
  while (Date.now() < deadline) {
    const { data, error } = await locks().insert({
      event_name: "ai_reservation_lock", dedupe_key: lockKey,
    }).select("id").single();
    if (!error && data) {
      try { return await work(); }
      finally {
        // A crashed instance cannot delete a successor's lease.
        const release = await locks().delete().eq("dedupe_key", lockKey).eq("id", data.id);
        if (release.error) console.error("AI reservation lock release failed");
      }
    }
    if (error?.code !== "23505") throw error;
    // Recover a lease only after the longest function lifetime has elapsed.
    const expired = await locks().delete().eq("dedupe_key", lockKey)
      .lt("created_at", new Date(Date.now() - 120_000).toISOString()).select("id");
    if (expired.error) throw expired.error;
    if (!expired.data.length) await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 120));
  }
  throw new RequestError("budgetBusy", 503);
}

export const paidVideoPrefix = "video:paid-film:";
export const adminVideoPrefix = "video:admin-film:";
export async function windowHits(key: string, day: string) {
  const { data, error } = await db().from("rate_limit_windows").select("hits")
    .eq("window_seconds", oneDay).eq("window_started_at", day + "T00:00:00Z").eq("rate_key", key).maybeSingle();
  if (error) throw error;
  return Number(data?.hits ?? 0);
}

// Page through reservations, including on high volume days. Counting only
// the first PostgREST result page would overstate available credit.
async function sumReservations(day: string, prefix?: string) {
  let total = 0;
  for (let offset = 0; ; offset += 500) {
    const { data, error } = prefix
      ? await db().from("rate_limit_windows").select("hits").eq("window_seconds", oneDay)
        .eq("window_started_at", day + "T00:00:00Z").like("rate_key", prefix + "%")
        .order("rate_key").range(offset, offset + 499)
      : await db().from("ai_spend_reservations").select("reserved_cents").eq("usage_date", day)
        .order("job_id").range(offset, offset + 499);
    if (error) throw error;
    for (const row of data) total += Number("hits" in row ? row.hits : row.reserved_cents);
    if (data.length < 500) return total;
  }
}

export const reservedAdminScenes = (day: string) => sumReservations(day, adminVideoPrefix);
export const reservedBookCents = (day: string) => sumReservations(day);

// The customer video allocation was already subtracted in splitAiBudget.
// Protect money already spent if the owner lowers a cap during the day.
export async function budgetUsage(limits: { dailyAi: number; dailyVideos: number }, day: string) {
  const [admin, films, legacy] = await Promise.all([
    reservedAdminScenes(day), sumReservations(day, paidVideoPrefix), windowHits(videoDailyKey, day),
  ]);
  const customers = films + legacy;
  const pool = Math.max(0, limits.dailyAi - (admin + Math.max(0, customers - limits.dailyVideos)) * videoCents);
  return { admin, customers, pool };
}

export async function budgetSnapshot(limits: { dailyAi: number; dailyVideos: number }, day: string) {
  const [usage, books] = await Promise.all([budgetUsage(limits, day), reservedBookCents(day)]);
  return { ...usage, books, remaining: Math.max(0, usage.pool - books) };
}

export function bookBudgetRpc<T>(name: "reserve_preview" | "create_admin_test_comic" | "claim_generation_jobs",
  args: Record<string, unknown>, limits: { dailyAi: number; dailyVideos: number }, testVideoCents = 0) {
  return withSpendLock(async () => {
    const day = utcDay();
    const { pool } = await budgetUsage(limits, day);
    if (day !== utcDay()) throw new RequestError("budgetBusy", 503);
    // Leave room at book admission for a confirmed admin film. Its actual
    // reservation still happens under this lock when the video worker runs.
    return rpc<T>(name, { ...args, p_daily_ai_cents: Math.max(0, pool - testVideoCents) });
  });
}
