import { adminReady, adminSessionAction, clearAdminSession, setAdminSession, validAdminCredentials } from "@/lib/server/admin";
import { assertOrigin, errorResponse, ipHash, noStore, rateLimit, readJson, RequestError } from "@/lib/server/security";

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    if (!adminReady()) throw new RequestError("unavailable", 503);
    const parsed = adminSessionAction.safeParse(await readJson(request, 1_500));
    if (!parsed.success) throw new RequestError("invalid", 400);

    if (parsed.data.action === "logout") {
      await clearAdminSession();
    } else {
      await rateLimit(`owner-login:ip:${ipHash(request)}`, 5, 900);
      await rateLimit("owner-login:global", 30, 900);
      if (!validAdminCredentials(parsed.data.email, parsed.data.secret)) throw new RequestError("unauthorized", 403);
      await setAdminSession(parsed.data.email);
    }
    return noStore({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
