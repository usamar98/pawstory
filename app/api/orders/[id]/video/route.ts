import { privateServicesReady } from "@/lib/server/config";
import { errorResponse, noStore, RequestError } from "@/lib/server/security";
import { requireVideoOrder, videoStarted } from "@/lib/server/paid-video";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!privateServicesReady()) throw new RequestError("unavailable", 503);
    const id = (await params).id.toLowerCase();
    const tier = await requireVideoOrder(id);
    return noStore({ tier, started: await videoStarted(id) });
  } catch (error) { return errorResponse(error); }
}
