import { videoReference } from "@/lib/server/bundle-video";
import { adminSession } from "@/lib/server/admin";
import { adminComicAvailability, salesAvailability, videoEnabled } from "@/lib/server/config";
import { db, runtimeSettings, signPrivate } from "@/lib/server/db";
import { getAdminTestOrderId } from "@/lib/server/orders";
import { getOwnedPreview } from "@/lib/server/preview";
import { assertOrigin, errorResponse, noStore, privateRedirect, rateLimit, RequestError } from "@/lib/server/security";
import { isLocale, tiers } from "@/lib/core";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const item = await getOwnedPreview(id);
    if (!item) throw new RequestError("notFound", 404);
    const pet = new URL(request.url).searchParams.get("videoPhoto");
    if (pet !== null) {
      if (!item.canOrder || item.status !== "completed" || !/^[01]$/.test(pet) || Number(pet) >= item.project.input.pets.length) {
        throw new RequestError("notFound", 404);
      }
      return privateRedirect(await signPrivate(await videoReference(id, Number(pet))));
    }
    if (new URL(request.url).searchParams.has("cover")) {
      if (item.status !== "completed" || !item.cover_path) throw new RequestError("notFound", 404);
      return privateRedirect(await signPrivate(item.cover_path));
    }
    const locale = item.project.locale as string;
    if (!isLocale(locale)) throw new RequestError("notFound", 404);
    const admin = item.status === "completed" ? await adminSession() : undefined;
    const available = admin ? adminComicAvailability() : salesAvailability(locale);
    const adminOrderId = admin ? await getAdminTestOrderId(id, admin.email) : undefined;
    if (item.status === "completed" && tiers.some((tier) => available[tier])) {
      const controls = await runtimeSettings();
      for (const tier of tiers) available[tier] = item.canOrder && !controls.paused && available[tier]
        && !controls.disabledTiers.includes(tier);
    }
    const waiting = item.status === "pending" || item.status === "generating";
    const job = waiting ? (await db().from("generation_jobs").select("progress")
      .eq("project_id", id).eq("kind", "preview").maybeSingle()).data : null;
    return noStore({
      locale, ...(job && { progress: job.progress }),
      ...(item.status === "completed" && {
        pets: item.project.input.pets.map(({ name, habits }: { name: string; habits?: string }) => ({ name, habits })),
      }),
      status: item.status, title: item.title, intro: item.intro, style: item.project.input.style,
      theme: item.project.input.theme, petCount: item.project.input.pets.length, available, videoAvailable: videoEnabled(),
      ...(admin && { adminTest: true, adminOrderId }),
      removalRequested: Boolean(item.project.photos_deletion_requested_at || item.project.photos_deleted_at),
      ...(item.status === "completed" && item.cover_path ? { cover: `/api/preview/${id}?cover` } : {}),
    });
  } catch (error) { return errorResponse(error); }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertOrigin(request);
    const { id } = await params;
    const item = await getOwnedPreview(id);
    if (!item) throw new RequestError("notFound", 404);
    await rateLimit(`photo-removal:${id}`, 3, 600);
    const { error } = await db().from("story_projects").update({ photos_deletion_requested_at: new Date().toISOString() })
      .eq("id", id).is("photos_deletion_requested_at", null);
    if (error) throw error;
    return noStore({ requested: true }, 202);
  } catch (error) { return errorResponse(error); }
}
