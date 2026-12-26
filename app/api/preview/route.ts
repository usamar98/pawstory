import { marketingStep } from "@/lib/server/meta";
import { storeProject } from "@/lib/server/regional-locale";
import { wakePreviewQueue } from "@/lib/generation/runner";
import { previewEnabled } from "@/lib/server/config";
import { imageEstimateCents } from "@/lib/generation/config";
import { checkFalCredits } from "@/lib/server/fal-balance";
import { adminSession } from "@/lib/server/admin";
import { bookBudgetRpc } from "@/lib/server/ai-budget";
import { previewReservationCents } from "@/lib/server/costs";
import { db, putPrivate, rpc, runtimeSettings } from "@/lib/server/db";
import { attributionSchema, parseUpload, projectSchema } from "@/lib/server/input";
import { prepareComicReferences } from "@/lib/server/comic-references";
import { adminPreviewOwner, assertOrigin, errorResponse, ipHash, isId, keyedHash, noStore, rateLimit, RequestError, session } from "@/lib/server/security";

export const runtime = "nodejs";
export const maxDuration = 170;

function field(form: FormData, key: string) {
  const value = form.get(key);
  if (typeof value !== "string" || value.length > 10_000) throw new RequestError("invalid", 400);
  try { return JSON.parse(value) as unknown; } catch { throw new RequestError("invalid", 400); }
}

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    if (!previewEnabled()) throw new RequestError("unavailable", 503);
    const ip = ipHash(request);
    const admin = await adminSession();
    // An expired founder session must never silently become a customer preview.
    if (!admin && request.headers.get("x-pawstory-admin-preview") === "1") throw new RequestError("adminRequired", 403);
    if (!admin) await rateLimit(`preview-ingress:${ip}`, 15, 300);
    const limits = await runtimeSettings();
    if (limits.paused) throw new RequestError("unavailable", 503);
    const form = await parseUpload(request);
    const suppliedId = form.get("id");
    if (!isId(suppliedId) || form.get("permission") !== "yes") throw new RequestError("invalid", 400);
    const id = suppliedId.toLowerCase();
    const parsed = projectSchema.safeParse(field(form, "project"));
    if (!parsed.success) throw new RequestError("invalid", 422);
    const country = process.env.VERCEL ? request.headers.get("x-vercel-ip-country") ?? undefined : undefined;
    const marketingConsent = /(?:^|;\s*)pawstory_consent=marketing(?:;|$)/.test(request.headers.get("cookie") ?? "");
    const analyticsConsent = marketingConsent || /(?:^|;\s*)pawstory_consent=analytics(?:;|$)/.test(request.headers.get("cookie") ?? "");
    const source = attributionSchema.safeParse(form.has("attribution") ? field(form, "attribution") : {});
    const attribution = { ...(analyticsConsent && source.success ? source.data : {}), country, marketing_consent: marketingConsent };

    const { input, images, requestHash } = await prepareComicReferences(form, parsed.data, id);
    if (admin) await checkFalCredits(imageEstimateCents("preview"));
    const hash = (await session(true))!;
    const sessionHash = admin ? adminPreviewOwner(hash, admin.email, id) : hash;
    const networkHash = admin ? keyedHash("admin-preview-network", sessionHash) : ip;
    const reservation = await bookBudgetRpc<{ result: string; project_id?: string; status?: string }>("reserve_preview", {
      p_project_id: id, p_session_hash: sessionHash, p_ip_hash: networkHash, p_request_hash: requestHash,
      p_input: storeProject(input), p_attribution: attribution, p_images: images.map(({ pet_index, position, object_path }) => ({ pet_index, position, object_path })),
      p_estimated_cents: previewReservationCents(), p_session_limit: limits.sessionLimit, p_ip_limit: limits.ipLimit,
      p_daily_preview_cents: limits.dailyPreview,
    }, limits);
    if (admin && reservation.result === "budget") throw new RequestError("adminBudget", 429);
    if (reservation.result === "limited" || reservation.result === "budget") throw new RequestError("limited", 429);
    if (reservation.result === "conflict") throw new RequestError("conflict", 409);
    if (!reservation.project_id) throw new RequestError("unavailable", 503);
    const needsUpload = reservation.result === "reserved" || reservation.status === "awaiting_upload";
    if (needsUpload) {
      await Promise.all(images.map((file) => putPrivate(file.object_path, file.data, "image/jpeg")));
      if (await rpc<boolean>("activate_preview", { p_project_id: id, p_session_hash: sessionHash })) {
        wakePreviewQueue();
      } else {
        const { data: current } = await db().from("previews").select("status").eq("project_id", id).maybeSingle();
        if (!current || current.status === "awaiting_upload") throw new RequestError("unavailable", 503);
      }
    }
    const events = !admin && needsUpload
      ? await marketingStep(request, hash, input.locale, id, "PhotoAdded").catch(() => []) : [];
    return noStore({ projectId: reservation.project_id, ...(events.length && { events }) }, 202);
  } catch (error) { return errorResponse(error); }
}
