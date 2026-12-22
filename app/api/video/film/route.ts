import { GenerationError } from "@/lib/generation/config";
import { requireAdminVideo } from "@/lib/server/admin-video";
import { fetchFilm } from "@/lib/server/film";
import { requireVideoOrder } from "@/lib/server/paid-video";
import { errorResponse, isId, noStore, RequestError, session } from "@/lib/server/security";
import { movieSource } from "@/lib/server/video-budget";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: Request) {
  try {
    const source = movieSource(request.headers);
    if (source.adminTest !== undefined) await requireAdminVideo(source.adminTest);
    else await requireVideoOrder(source.orderId);
    const draft = request.headers.get("x-pawstory-draft");
    const scene = request.headers.get("x-pawstory-scene");
    if ((draft !== null && !isId(draft)) || (scene !== null && !/^[0-5]$/.test(scene))) {
      throw new RequestError("invalid", 422);
    }
    const result = await fetchFilm(await session(), source, draft ?? undefined, scene === null ? undefined : Number(scene));
    if (!(result instanceof ReadableStream)) return noStore(result);
    return new Response(result, { headers: {
      "Content-Type": "video/mp4", "Content-Disposition": "attachment",
      "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, noarchive", "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) {
    if (error instanceof GenerationError) return noStore({ error: "retry" }, 503);
    return errorResponse(error);
  }
}
