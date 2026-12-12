import { adminControlAction, adminSession, applyAdminControl } from "@/lib/server/admin";
import { assertOrigin, errorResponse, keyedHash, noStore, rateLimit, readJson, RequestError } from "@/lib/server/security";

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const session = await adminSession();
    if (!session) throw new RequestError("unauthorized", 403);
    await rateLimit(`owner-control:${keyedHash("owner-email", session.email)}`, 30, 60);
    const parsed = adminControlAction.safeParse(await readJson(request, 2_500));
    if (!parsed.success) throw new RequestError("invalid", 400);
    await applyAdminControl(parsed.data);
    return noStore({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
