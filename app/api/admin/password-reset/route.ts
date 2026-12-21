import { after } from "next/server";
import { adminReady, adminResetAction } from "@/lib/server/admin";
import { completeAdminReset, requestAdminReset } from "@/lib/server/admin-recovery";
import { assertOrigin, errorResponse, ipHash, keyedHash, noStore, rateLimit, readJson, RequestError } from "@/lib/server/security";

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    if (!adminReady()) throw new RequestError("unavailable", 503);
    const parsed = adminResetAction.safeParse(await readJson(request, 4_000));
    if (!parsed.success) throw new RequestError("invalid", 400);

    const attempt = parsed.data;
    const scope = `owner-reset:${attempt.action}`;
    await rateLimit(`${scope}:ip:${ipHash(request)}`, 6, 900);
    await rateLimit(`${scope}:global`, 30, 900);
    if (attempt.action === "request") {
      await rateLimit(`${scope}:email:${keyedHash("owner-email", attempt.email)}`, 3, 3600);
      await requestAdminReset(attempt.email, attempt.locale, after);
      return noStore({ ok: true }, 202);
    }

    await completeAdminReset(attempt.token, attempt.password, attempt.confirmPassword);
    // Updating the credential invalidates existing sessions. Sign in normally with the new password.
    return noStore({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
