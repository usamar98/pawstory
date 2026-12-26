import { groupArtwork } from "@/lib/server/bundle-video";
import { signPrivate } from "@/lib/server/db";
import { privateServicesReady } from "@/lib/server/config";
import { errorResponse, noStore, privateRedirect, RequestError } from "@/lib/server/security";
import { requireVideoOrder, videoProgress } from "@/lib/server/paid-video";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!privateServicesReady()) throw new RequestError("unavailable", 503);
    const id = (await params).id.toLowerCase();
    const { tier, adminOrder, groupSize, legacy, projectId, book, bookReady } = await requireVideoOrder(id);
    if (new URL(request.url).searchParams.has("art")) {
      if (!book && !(legacy && groupSize)) throw new RequestError("notFound", 404);
      return privateRedirect(await signPrivate(groupArtwork(projectId)));
    }
    const progress = await videoProgress(id);
    return noStore({ tier, legacy, groupSize, ...(book && ["included", "retry"].includes(progress) && { book, bookReady }), started: progress !== "included" && progress !== "retry",
      ...(adminOrder && { adminOrder: true }), ...(progress === "scheduled" && { scheduled: true }) });
  } catch (error) { return errorResponse(error); }
}
