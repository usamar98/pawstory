import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { themes } from "../lib/core";

// Older MyPawStory installations have the original catalog but no automated SQL deploys.
// Only insert missing IDs. In particular, preserve any owner-disabled adventures.
export async function registerAdventures(client: SupabaseClient) {
  const { data, error } = await client.from("story_templates").select("id").in("id", themes);
  if (error || !data?.some(({ id }) => id === "superhero") || !data.some(({ id }) => id === "secret-life")) {
    throw new Error("Could not verify the existing MyPawStory catalog.");
  }
  const missing = themes.filter((theme) => !data.some(({ id }) => id === theme));
  if (!missing.length) return;
  const inserted = await client.from("story_templates").upsert(missing.map((id) => ({ id })), {
    onConflict: "id", ignoreDuplicates: true,
  });
  if (inserted.error) throw new Error("Could not register the new MyPawStory adventures.");
  const verified = await client.from("story_templates").select("id").in("id", missing);
  if (verified.error || verified.data?.length !== missing.length) throw new Error("Incomplete MyPawStory catalog.");
}

const { VERCEL_ENV, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (process.env.npm_lifecycle_event === "prebuild" && VERCEL_ENV === "production" && NEXT_PUBLIC_SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
  registerAdventures(createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Could not register MyPawStory adventures.");
    process.exitCode = 1;
  });
}
