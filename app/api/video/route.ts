import { brandName } from "@/lib/brand";
import { z } from "zod";
import { GenerationError } from "@/lib/generation/config";
import { readVideo, submitVideo } from "@/lib/generation/video";
import { requireAdminVideo } from "@/lib/server/admin-video";
import { groupArtwork, movieReferences } from "@/lib/server/bundle-video";
import { readPrivate } from "@/lib/server/db";
import { beginFilm } from "@/lib/server/film";
import { videoEnabled } from "@/lib/server/config";
import { claimScene, deliverScene, releaseScene, requireVideoOrder, videoScheduled } from "@/lib/server/paid-video";
import { extrasSchema, movieChoiceSchema, maxPhotoBytes, maxSubmitBytes, normalizePhoto, parseUpload } from "@/lib/server/input";
import { assertOrigin, errorResponse, ipHash, noStore, rateLimit, RequestError, session } from "@/lib/server/security";
import { nextScene, verifyContinuation, videoForTicket, videoTicket } from "@/lib/server/video";
import { movieSource, reserveVideo } from "@/lib/server/video-budget";
import { availableRatios, includedDurations, legacyDurations, motionLimit, motionText, needsAnchor, sceneCount, videoMusic, videoMotions, videoRatios } from "@/lib/video";

export const runtime = "nodejs";
export const maxDuration = 120;

const submission = z.strictObject({
  id: z.uuid().toLowerCase(), permission: z.literal("yes"), photo: z.instanceof(File).optional(),
  anchor: z.instanceof(File).optional(), duration: z.enum(legacyDurations), music: z.enum(videoMusic).default("playful"),
  index: z.string().regex(/^(0|[1-9]\d?)$/).default("0").transform(Number),
  motion: z.enum(videoMotions), ratio: z.enum(videoRatios),
  customMotion: z.string().optional(),
  extras: z.string().max(256).transform((raw, ctx) => {
    try { return JSON.parse(raw) as unknown; }
    catch { ctx.addIssue({ code: "custom", message: "Invalid extras" }); return z.NEVER; }
  }).pipe(extrasSchema).optional(),
  story: z.string().max(8192).transform((raw, ctx) => {
    try { return JSON.parse(raw) as unknown; }
    catch { ctx.addIssue({ code: "custom", message: "Invalid movie" }); return z.NEVER; }
  }).pipe(movieChoiceSchema).optional(),
});

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const source = movieSource(request.headers);
    if (!videoEnabled()) throw new RequestError("unavailable", 503);
    const ip = ipHash(request);
    const continuation = request.headers.get("x-pawstory-next");
    const { tier, extras, adminOrder, legacy, groupSize, projectId, book, bookReady } = source.adminTest === undefined ? await requireVideoOrder(source.orderId)
      : { tier: await requireAdminVideo(source.adminTest), adminOrder: false, extras: undefined, legacy: false, book: false, bookReady: false, groupSize: undefined, projectId: undefined };
    if (source.orderId && !adminOrder) {
      if (continuation) await rateLimit("video:continuation:" + ip, 45, 300, "burstLimit");
      else await rateLimit("video:ingress:" + ip, 12, 300, "burstLimit");
    }
    const form = await parseUpload(request, source.adminTest && tier === "premium" ? maxSubmitBytes : maxPhotoBytes * 2 + 16_384);
    const input = submission.safeParse(Object.fromEntries(form));
    if (!input.success || form.getAll("motion").length !== 1) throw new RequestError("invalid", 422);
    const { id, motion, ratio, duration, index, anchor, story } = input.data;
    const photos = form.getAll("photo");
    const companions = story?.profile?.companions?.length ?? 0;
    const savedGroup = !!groupSize && !book && !legacy;
    const adminGroup = !!source.adminTest && tier === "premium" && companions > 0;
    if ((companions && !adminGroup && !savedGroup) || (savedGroup && (!story || (companions && companions + 1 !== groupSize))) ||
        photos.length !== (groupSize || (story && book) ? 0 : 1 + companions) || photos.some(file => !(file instanceof File))) {
      throw new RequestError("invalid", 422);
    }
    if (story && (legacy || !!story.profile === book || motion !== "tilt" || index || continuation || form.getAll("story").length !== 1))
      throw new RequestError("invalid", 422);
    if (story && book && !bookReady) throw new RequestError("unavailable", 503);
    if ((adminOrder || groupSize) && (index || continuation)) throw new RequestError("invalid", 422);
    // An existing signed continuation can finish a legacy movie. All starts
    // must use the current paid plan, even if the browser sends old fields.
    if (!index && ((tier === "short" && !story?.profile) || !includedDurations(tier, legacy).some(value => value === duration)
      || !availableRatios(tier, legacy).includes(ratio))) throw new RequestError("orderRequired", 403);
    const customMotion = motionText(input.data.customMotion ?? "");
    if ((input.data.customMotion?.length ?? 0) > motionLimit ||
      form.getAll("customMotion").length !== (motion === "custom" ? 1 : 0) || (motion === "custom" && !customMotion)) {
      throw new RequestError("badMotion", 422);
    }
    if (input.data.extras && (input.data.extras.comic || !source.adminTest || tier !== "short" || !story?.profile ||
      input.data.extras.films.some(id => id === story.profile?.concept))) throw new RequestError("invalid", 422);
    const plan = { ...source, extras: source.adminTest ? input.data.extras : extras, id, motion, ratio, duration, index, groupSize: adminGroup ? 1 + companions : groupSize, story, ...(customMotion && { customMotion }) };
    if (index >= sceneCount(duration) || !!anchor !== needsAnchor(plan) || form.getAll("anchor").length > 1) {
      throw new RequestError("invalid", 422);
    }
    const owner = (await session(true))!;
    verifyContinuation(owner, plan, continuation);
    const references: Buffer[] = [];
    if (story && book) references.push(Buffer.alloc(0));
    else if (groupSize && projectId) {
      if (savedGroup) references.push(...await movieReferences(projectId, groupSize));
      else references.push(Buffer.from(await readPrivate(groupArtwork(projectId))));
    } else {
      for (const photo of photos) references.push(await normalizePhoto(photo as File, !index && (!legacy || duration !== "30") ? 1920 : 1200));
    }
    const [jpeg, ...others] = references;
    if (!index && source.orderId && await videoScheduled(source.orderId)) throw new RequestError("videoUsed", 409);
    if (!index) return noStore(await beginFilm(owner, ip, plan, tier, jpeg, input.data.music, adminOrder, others), 202);
    const end = anchor ? await normalizePhoto(anchor) : undefined;
    // Only a purchase consumes a fulfillment receipt or customer quota.
    const receipt = source.orderId ? await claimScene(source.orderId, index) : undefined;
    let requestId: string;
    try {
      await reserveVideo(owner, ip, plan, tier);
      requestId = await submitVideo(jpeg, plan, end);
    } catch (error) {
      if (receipt && !(error instanceof GenerationError && error.submissionUncertain)) await releaseScene(receipt);
      throw error;
    }
    return noStore({ ticket: videoTicket(owner, requestId, Date.now(), plan, receipt), status: "queued" }, 202);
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
    if (plan?.adminTest) await requireAdminVideo(plan.adminTest);
    if (plan?.orderId) await requireVideoOrder(plan.orderId);
    const result = await readVideo(id);
    if (result.state === "failed") {
      if (plan?.receipt) await releaseScene(plan.receipt);
      throw new RequestError("failed", 422);
    }
    if (result.state !== "complete") return noStore({ status: result.state === "IN_QUEUE" ? "queued" : "generating" }, 202);
    // Stream the MP4 through this session. Never expose a CDN credential or cache a visitor's video.
    if (plan?.receipt) await deliverScene(plan.receipt);
    const continuation = plan?.orderId || plan?.adminTest ? nextScene(owner, plan) : undefined;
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
