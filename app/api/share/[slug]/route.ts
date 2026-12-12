import { privateServicesReady } from "@/lib/server/config";
import { getSharedCover } from "@/lib/server/orders";
import { signPrivate } from "@/lib/server/db";
import { errorResponse, privateRedirect, RequestError } from "@/lib/server/security";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    if (!privateServicesReady()) throw new RequestError("notFound", 404);
    const { slug } = await params;
    const share = await getSharedCover(slug);
    if (!share?.cover_path) throw new RequestError("notFound", 404);
    const square = new URL(request.url).searchParams.has("social");
    return privateRedirect(await signPrivate((square && share.share_square_path) || share.cover_path, 60));
  } catch (error) { return errorResponse(error); }
}
