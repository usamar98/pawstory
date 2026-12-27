import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requireSetting, splitAiBudget, workerLimits } from "./config";

const bucket = "pawstory-private";
let client: SupabaseClient | undefined;

export function db(): SupabaseClient {
  client ??= createClient(requireSetting("NEXT_PUBLIC_SUPABASE_URL"), requireSetting("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}

export async function putPrivate(path: string, data: Uint8Array, contentType: string) {
  const { error } = await db().storage.from(bucket).upload(path, Buffer.from(data), {
    contentType, upsert: true, cacheControl: "0",
  });
  if (error) throw error;
}

export async function readPrivate(path: string): Promise<Uint8Array> {
  const { data, error } = await db().storage.from(bucket).download(path);
  if (error) throw error;
  return new Uint8Array(await data.arrayBuffer());
}

export async function signPrivate(path: string, seconds = 90, download?: string): Promise<string> {
  const { data, error } = await db().storage.from(bucket).createSignedUrl(path, seconds, download ? { download } : undefined);
  if (error) throw error;
  return data.signedUrl;
}

// A direct test upload is normally removed immediately on review. Also
// collect abandoned uploads (including interrupted job submissions).
export async function cleanFilmReferences() {
  const { data, error } = await db().storage.from(bucket).list("film-references", {
    limit: 100, sortBy:{column:"created_at",order:"asc"},
  });
  if (error) throw error;
  await removePrivate(data.filter(file => /^\d+\.jpg$/.test(file.name) &&
    Date.parse(file.created_at ?? '') < Date.now() - 86_400_000).map(file => "film-references/" + file.name));
}

export async function removePrivate(paths: string[]) {
  for (let index = 0; index < paths.length; index += 100) {
    const { error } = await db().storage.from(bucket).remove(paths.slice(index, index + 100));
    if (error) throw error;
  }
}

export async function runtimeSettings() {
  const { data, error } = await db().from("app_settings").select("*").eq("id", 1).single();
  if (error) throw error;
  const limit = workerLimits();
  return {
    paused: data.generation_paused === true,
    disabledTiers: (data.disabled_tiers as string[] | null) ?? [],
    ...splitAiBudget(Math.min(limit.dailyAi, data.daily_ai_cents ?? limit.dailyAi)),
    dailyPreview: Math.min(limit.dailyPreview, data.daily_preview_cents ?? limit.dailyPreview),
    sessionLimit: Math.min(limit.sessionLimit, data.preview_session_limit ?? limit.sessionLimit),
    ipLimit: Math.min(limit.ipLimit, data.preview_ip_limit ?? limit.ipLimit),
    concurrency: limit.concurrency,
  };
}

export async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(name, args);
  if (error) throw error;
  return data as T;
}
