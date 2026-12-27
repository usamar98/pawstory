import { requireAdminVideo } from "@/lib/server/admin-video";
import { videoEnabled } from "@/lib/server/config";
import { requireVideoOrder } from "@/lib/server/paid-video";
import { errorResponse, ipHash, isId, noStore, RequestError, session } from "@/lib/server/security";
import { movieSource, videoCapacity } from "@/lib/server/video-budget";

export async function GET(request: Request) {
  try {
    const source = movieSource(request.headers);
    if (!videoEnabled()) throw new RequestError("unavailable", 503);
    const { tier, adminOrder, legacy } = source.adminTest === undefined ? await requireVideoOrder(source.orderId)
      : { tier: await requireAdminVideo(source.adminTest), adminOrder: false, legacy: false };
    const draft = request.headers.get("x-pawstory-draft");
    if (draft !== null && !isId(draft)) throw new RequestError("invalid", 422);
    const mode = request.headers.get("x-pawstory-format") ?? undefined;
    if (mode && !/^(solo|book|reference)(-voice)?$/.test(mode)) throw new RequestError("invalid", 422);
    return noStore(await videoCapacity(await session(), ipHash(request), source, tier, draft?.toLowerCase(), adminOrder, legacy, mode));
  } catch (error) { return errorResponse(error); }
}
