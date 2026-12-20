import { brandName } from "@/lib/brand";
import { z } from "zod";
import { GenerationError } from "@/lib/generation/config";
import { readVideo, submitVideo } from "@/lib/generation/video";
import { videoEnabled } from "@/lib/server/config";
import { maxPhotoBytes, normalizePhoto, parseUpload } from "@/lib/server/input";
import { assertOrigin, errorResponse, ipHash, noStore, rateLimit, RequestError, session } from "@/lib/server/security";
import { nextScene, reserveVideo, verifyContinuation, videoForTicket, videoTicket } from "@/lib/server/video";
import { motionLimit, motionText, needsAnchor, sceneCount, videoDurations, videoMotions, videoRatios } from "@/lib/video";

export const runtime = "nodejs";
export const maxDuration = 60;

const submission = z.strictObject({
  id: z.uuid().toLowerCase(), permission: z.literal("yes"), photo: z.instanceof(File),
  anchor: z.instanceof(File).optional(), duration: z.enum(videoDurations).default("5"),
  index: z.string().regex(/^(0|[1-9]\d?)$/).default("0").transform(Number),
  motion: z.enum(videoMotions), ratio: z.enum(videoRatios),
  customMotion: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    if (!videoEnabled()) throw new RequestError("unavailable", 503);
    const ip = ipHash(request);
    const continuation = request.headers.get("x-pawstory-next");
    if (continuation) await rateLimit("video:continuation:" + ip, 45, 300);
    else await rateLimit("video:ingress:" + ip, 12, 300);
    const form = await parseUpload(request, maxPhotoBytes * 2 + 16_384);
    const input = submission.safeParse(Object.fromEntries(form));
    if (!input.success || form.getAll("photo").length !== 1 || form.getAll("motion").length !== 1) {
      throw new RequestError("invalid", 422);
    }
    const { id, photo, motion, ratio, duration, index, anchor } = input.data;
    const customMotion = motionText(input.data.customMotion ?? "");
    if ((input.data.customMotion?.length ?? 0) > motionLimit ||
      form.getAll("customMotion").length !== (motion === "custom" ? 1 : 0) || (motion === "custom" && !customMotion)) {
      throw new RequestError("badMotion", 422);
    }
    const plan = { id, motion, ratio, duration, index, ...(customMotion && { customMotion }) };
    if (index >= sceneCount(duration) || !!anchor !== needsAnchor(plan) || form.getAll("anchor").length > 1) {
      throw new RequestError("invalid", 422);
    }
    const owner = (await session(true))!;
    verifyContinuation(owner, plan, continuation);
    const jpeg = await normalizePhoto(photo);
    const end = anchor ? await normalizePhoto(anchor) : undefined;
    await reserveVideo(owner, ip, plan);
    const requestId = await submitVideo(jpeg, plan, end);
    return noStore({ ticket: videoTicket(owner, requestId, Date.now(), plan), status: "queued" }, 202);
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
    const owner = await session();
    if (!owner) throw new RequestError("notFound", 404);
    const { id, plan } = videoForTicket(owner, request.headers.get("x-pawstory-video"));
    await rateLimit("video:poll:" + id, 30, 60);
    const result = await readVideo(id);
    if (result.state === "failed") throw new RequestError("failed", 422);
    if (result.state !== "complete") return noStore({ status: result.state === "IN_QUEUE" ? "queued" : "generating" }, 202);
    // Stream the MP4 through this session. Never expose a CDN credential or cache a visitor's video.
    const continuation = nextScene(owner, plan);
    return new Response(result.stream, { headers: {
      ...(continuation && { "X-Pawstory-Next": continuation }),
      "Content-Type": "video/mp4", "Content-Disposition": `attachment; filename="${brandName}.mp4"`,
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
