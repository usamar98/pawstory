import { createHash } from "node:crypto";
import { previewEnabled } from "@/lib/server/config";
import { previewReservationCents } from "@/lib/server/costs";
import { db, putPrivate, rpc, runtimeSettings } from "@/lib/server/db";
import { attributionSchema, maxSubmitBytes, normalizePhoto, projectSchema } from "@/lib/server/input";
import { assertOrigin, errorResponse, ipHash, isId, noStore, rateLimit, RequestError, session } from "@/lib/server/security";

export const runtime = "nodejs";
export const maxDuration = 30;

function field(form: FormData, key: string) {
  const value = form.get(key);
  if (typeof value !== "string" || value.length > 5000) throw new RequestError("invalid", 400);
  try { return JSON.parse(value) as unknown; } catch { throw new RequestError("invalid", 400); }
}

async function parseUpload(request: Request) {
  const type = request.headers.get("content-type") || "";
  if (!type.startsWith("multipart/form-data")) throw new RequestError("invalid", 400);
  if (Number(request.headers.get("content-length")) > maxSubmitBytes) throw new RequestError("photoInvalid", 413);
  const stream = request.body?.getReader();
  if (!stream) throw new RequestError("invalid", 400);
  const chunks: Buffer[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await stream.read();
    if (done) break;
    size += value.length;
    if (size > maxSubmitBytes) {
      await stream.cancel();
      throw new RequestError("photoInvalid", 413);
    }
    chunks.push(Buffer.from(value));
  }
  try {
    return await new Response(Buffer.concat(chunks), { headers: { "Content-Type": type } }).formData();
  } catch {
    throw new RequestError("invalid", 400);
  }
}

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    if (!previewEnabled()) throw new RequestError("unavailable", 503);
    const ip = ipHash(request);
    await rateLimit(`preview-ingress:${ip}`, 15, 300);
    const limits = await runtimeSettings();
    if (limits.paused) throw new RequestError("unavailable", 503);
    const form = await parseUpload(request);
    const suppliedId = form.get("id");
    if (!isId(suppliedId) || form.get("permission") !== "yes") throw new RequestError("invalid", 400);
    const id = suppliedId.toLowerCase();
    const parsed = projectSchema.safeParse(field(form, "project"));
    if (!parsed.success) throw new RequestError("invalid", 422);
    const input = parsed.data;
    const country = process.env.VERCEL ? request.headers.get("x-vercel-ip-country") ?? undefined : undefined;
    const marketingConsent = /(?:^|;\s*)pawstory_consent=marketing(?:;|$)/.test(request.headers.get("cookie") ?? "");
    const analyticsConsent = marketingConsent || /(?:^|;\s*)pawstory_consent=analytics(?:;|$)/.test(request.headers.get("cookie") ?? "");
    const source = attributionSchema.safeParse(form.has("attribution") ? field(form, "attribution") : {});
    const attribution = { ...(analyticsConsent && source.success ? source.data : {}), country, marketing_consent: marketingConsent };

    const files = input.pets.flatMap((pet, pet_index) => Array.from({ length: pet.photoCount }, (_, position) => {
      const photo = form.get(`photo-${pet_index}-${position}`);
      if (!(photo instanceof File)) throw new RequestError("photoInvalid", 422);
      return { photo, pet_index, position, object_path: `${id}/photos/${pet_index}-${position}.jpg` };
    }));
    const normalized = await Promise.all(files.map(async ({ photo, ...meta }) => ({ ...meta, data: await normalizePhoto(photo) })));
    const hash = createHash("sha256").update(JSON.stringify(input));
    for (const { data } of normalized) hash.update(String(data.length)).update(":").update(data);
    const sessionHash = (await session(true))!;
    const reservation = await rpc<{ result: string; project_id?: string; status?: string }>("reserve_preview", {
      p_project_id: id, p_session_hash: sessionHash, p_ip_hash: ip, p_request_hash: hash.digest("hex"),
      p_input: input, p_attribution: attribution, p_images: normalized.map(({ pet_index, position, object_path }) => ({ pet_index, position, object_path })),
      p_estimated_cents: previewReservationCents(), p_session_limit: limits.sessionLimit, p_ip_limit: limits.ipLimit,
      p_daily_preview_cents: limits.dailyPreview, p_daily_ai_cents: limits.dailyAi,
    });
    if (reservation.result === "limited" || reservation.result === "budget") throw new RequestError("limited", 429);
    if (reservation.result === "conflict") throw new RequestError("conflict", 409);
    if (!reservation.project_id) throw new RequestError("unavailable", 503);
    if (reservation.result === "reserved" || reservation.status === "awaiting_upload") {
      await Promise.all(normalized.map((file) => putPrivate(file.object_path, file.data, "image/jpeg")));
      if (!await rpc<boolean>("activate_preview", { p_project_id: id, p_session_hash: sessionHash })) {
        const { data: current } = await db().from("previews").select("status").eq("project_id", id).maybeSingle();
        if (!current || current.status === "awaiting_upload") throw new RequestError("unavailable", 503);
      }
    }
    return noStore({ projectId: reservation.project_id }, 202);
  } catch (error) { return errorResponse(error); }
}
