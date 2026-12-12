import { adminReady, adminSessionAction, authenticateAdmin, clearAdminSession, setAdminSession, setUpAdminPassword } from "@/lib/server/admin";
import { assertOrigin, errorResponse, ipHash, keyedHash, noStore, rateLimit, readJson, RequestError } from "@/lib/server/security";

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    if (!adminReady()) throw new RequestError("unavailable", 503);
    const parsed = adminSessionAction.safeParse(await readJson(request, 4_000));
    if (!parsed.success) throw new RequestError("invalid", 400);

    if (parsed.data.action === "logout") {
      await clearAdminSession();
    } else {
      const attempt = parsed.data;
      await rateLimit(`owner-auth:ip:${ipHash(request)}`, 5, 900);
      await rateLimit(`owner-auth:email:${keyedHash("owner-email", attempt.email)}`, 8, 900);
      await rateLimit("owner-auth:global", 30, 900);
      const credential = attempt.action === "setup"
        ? await setUpAdminPassword(attempt.email, attempt.setupCode, attempt.password, attempt.confirmPassword)
        : await authenticateAdmin(attempt.email, attempt.password);
      if (!credential) throw new RequestError("unauthorized", 403);
      await setAdminSession(credential);
    }
    return noStore({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
