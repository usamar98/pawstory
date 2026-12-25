import { manageGift } from "@/lib/server/gifts";
import { assertOrigin, errorResponse, ipHash, noStore, rateLimit } from "@/lib/server/security";

type Context = { params: Promise<{ id: string }> };
async function handle(request: Request, context: Context, publish?: boolean) {
  try {
    if (publish !== undefined) assertOrigin(request);
    await rateLimit("gift-owner:" + ipHash(request), 60, 600);
    const { id } = await context.params;
    return noStore(await manageGift(id, publish));
  } catch (error) { return errorResponse(error); }
}
export const GET = (request: Request, context: Context) => handle(request, context);
export const POST = (request: Request, context: Context) => handle(request, context, true);
export const DELETE = (request: Request, context: Context) => handle(request, context, false);
