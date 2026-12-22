import { privateServicesReady } from "@/lib/server/config";
import { errorResponse, noStore, RequestError } from "@/lib/server/security";
import { requireVideoOrder, videoProgress } from "@/lib/server/paid-video";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!privateServicesReady()) throw new RequestError("unavailable", 503);
    const id = (await params).id.toLowerCase();
    const { tier, adminOrder } = await requireVideoOrder(id);
    const progress = await videoProgress(id);
    return noStore({ tier, started: progress !== "included" && progress !== "retry",
      ...(adminOrder && { adminOrder: true }), ...(progress === "scheduled" && { scheduled: true }) });
  } catch (error) { return errorResponse(error); }
}
