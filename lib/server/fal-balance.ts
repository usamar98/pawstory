import "server-only";
import { setting } from "./config";
import { RequestError } from "./security";

// Read-only billing permission is optional. A generation-only key cannot
// report credit. Never misrepresent the application's daily limit as fal cash.
export async function falBalanceCents(): Promise<number | null> {
  const key = setting("FAL_BILLING_KEY") || setting("FAL_KEY");
  if (!key) return null;
  try {
    const result = await fetch("https://api.fal.ai/v1/account/billing?expand=credits", {
      headers: { Authorization: "Key " + key }, signal: AbortSignal.timeout(4500),
      cache: "no-store", redirect: "error",
    });
    if (!result.ok) return null;
    const credits = (await result.json()).credits;
    if (credits?.currency !== "USD" || typeof credits.current_balance !== "number" || !Number.isFinite(credits.current_balance)) return null;
    return Math.max(0, Math.floor(credits.current_balance * 100 + 1e-6));
  } catch { return null; }
}

export async function checkFalCredits(estimateCents: number) {
  const balance = await falBalanceCents();
  if (balance !== null && balance < estimateCents) throw new RequestError("falCredits", 429);
}
