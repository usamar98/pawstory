import { z } from "zod";
import { GenerationError } from "@/lib/generation/config";
import { readVideo, submitVideo } from "@/lib/generation/video";
import { videoEnabled } from "@/lib/server/config";
import { maxPhotoBytes, normalizePhoto, parseUpload } from "@/lib/server/input";
import { assertOrigin, errorResponse, ipHash, noStore, rateLimit, RequestError, session } from "@/lib/server/security";
import { reserveVideo, videoForTicket, videoTicket } from "@/lib/server/video";
import { videoMotions, videoRatios } from "@/lib/video";

export const runtime = "nodejs";
export const maxDuration = 60;

const submission = z.strictObject({
  id: z.uuid(), permission: z.literal("yes"), photo: z.instanceof(File),
  motion: z.enum(videoMotions), ratio: z.enum(videoRatios),
});

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    if (!videoEnabled()) throw new RequestError("unavailable", 503);
    const ip = ipHash(request);
    await rateLimit("video:ingress:" + ip, 12, 300);
    const form = await parseUpload(request, maxPhotoBytes + 16_384);
    const input = submission.safeParse(Object.fromEntries(form));
    if (!input.success || form.getAll("photo").length !== 1) throw new RequestError("invalid", 422);
    const { id, photo, motion, ratio } = input.data;
    const jpeg = await normalizePhoto(photo);
    const owner = (await session(true))!;
    await reserveVideo(owner, ip, id.toLowerCase());
    const requestId = await submitVideo(jpeg, motion, ratio);
    return noStore({ ticket: videoTicket(owner, requestId), status: "queued" }, 202);
  } catch (error) {
    if (error instanceof GenerationError) {
      console.error("Pet video submission failed", error.code);
      return noStore({ error: error.submissionUncertain ? "unconfirmed" : "provider" }, 502);
    }
    return errorResponse(error);
  }
}

export async function GET(request: Request) {
  try {
    const id = videoForTicket(await session(), request.headers.get("x-pawstory-video"));
    await rateLimit("video:poll:" + id, 30, 60);
    const result = await readVideo(id);
    if (result.state === "failed") throw new RequestError("failed", 422);
    if (result.state !== "complete") return noStore({ status: result.state === "IN_QUEUE" ? "queued" : "generating" }, 202);
    // Stream the MP4 through this session. Never expose a CDN credential or cache a visitor's video.
    return new Response(result.stream, { headers: {
      "Content-Type": "video/mp4", "Content-Disposition": 'attachment; filename="PawStory.mp4"',
      "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, noarchive", "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) {
    if (error instanceof GenerationError) {
      console.error("Pet video retrieval failed", error.code);
      return error.retryable ? noStore({ error: "retry" }, 503) : noStore({ error: "failed" }, 422);
    }
    return errorResponse(error);
  }
}
