import "server-only";
import { randomUUID } from "node:crypto";
import type { Locale } from "@/lib/core";
import { adminAddressAllowed, validateNewAdminPassword } from "./admin";
import { hashAdminPassword } from "./admin-password";
import { setting } from "./config";
import { db, rpc } from "./db";
import { sendAdminResetEmail } from "./email";
import { keyedHash, randomToken, RequestError } from "./security";

const lifetimeMinutes = 30;
const resetDigest = (token: string) => keyedHash("founder-password-reset", token);

// The availability check is independent of the supplied address. Defer the actual
// lookup and delivery until after the generic response, including for unknown emails.
export async function requestAdminReset(email: string, locale: Locale, schedule: (task: () => Promise<void>) => void) {
  if (!setting("EMAIL_FROM") || !setting("RESEND_API_KEY")) throw new RequestError("unavailable", 503);
  const { error } = await db().from("admin_password_resets").select("email", { head: true }).limit(1);
  if (error) throw error;
  schedule(async () => {
    try {
      if (!adminAddressAllowed(email)) return;
      const { data, error } = await db().from("admin_credentials").select("email").eq("email", email).maybeSingle();
      if (error) throw error;
      if (data?.email !== email) return;

      const token = randomToken();
      const { error: saveError } = await db().from("admin_password_resets").upsert({
        email, token_hash: resetDigest(token),
        expires_at: new Date(Date.now() + lifetimeMinutes * 60_000).toISOString(),
      }, { onConflict: "email" });
      if (saveError) throw saveError;
      await sendAdminResetEmail(email, locale, token, lifetimeMinutes, randomUUID());
    } catch (error) {
      // Never log provider responses, addresses, links or credentials.
      console.error("Founder password reset email failed", error instanceof Error ? error.name : "DatabaseError");
    }
  });
}

export async function completeAdminReset(token: string, password: string, confirmation: string) {
  const digest = resetDigest(token);
  const { data, error } = await db().from("admin_password_resets").select("email")
    .eq("token_hash", digest).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (error) throw error;
  if (!data || !adminAddressAllowed(data.email)) throw new RequestError("invalidLink", 400);

  validateNewAdminPassword(password, confirmation);
  // The database rechecks the token and expiry atomically. Only one concurrent submit can win.
  const changed = await rpc<boolean>("redeem_admin_password_reset", {
    p_email: data.email, p_token_hash: digest, p_password_hash: await hashAdminPassword(password),
  });
  if (changed !== true) throw new RequestError("invalidLink", 400);
}
