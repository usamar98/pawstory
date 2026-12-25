import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { marketPricing, styles, themes } from "@/lib/core";
import { baseTheme } from "@/lib/movie";
import { validateBundleVideo } from "./bundle-video";
import { offerAvailability } from "./config";
import { db, putPrivate, runtimeSettings } from "./db";
import { attributionSchema, normalizePhoto, parseUpload, videoCheckoutSchema } from "./input";
import { ipHash, keyedHash, rateLimit, RequestError } from "./security";

function jsonField(form: FormData, key: string) {
  const raw = form.get(key);
  if (typeof raw !== "string" || raw.length > 4096) throw new RequestError("invalid", 422);
  try { return JSON.parse(raw) as unknown; } catch { throw new RequestError("invalid", 422); }
}

// The payment webhook queues books only for order_items. A standalone film
// has a private photo project and zero book items, previews or story jobs.
export async function videoOrder(request: Request, owner: string) {
  const ip = ipHash(request);
  await rateLimit("video-checkout:" + ip, 15, 600);
  const form = await parseUpload(request, 1_250_000);
  const parsed = videoCheckoutSchema.safeParse(jsonField(form, "order"));
  const image = form.get("photo");
  if (!parsed.success || !(image instanceof File)) throw new RequestError("invalid", 422);
  const { locale, video, email, offer, species } = parsed.data;
  validateBundleVideo(video, "basic", 1);
  const controls = await runtimeSettings();
  if (!offerAvailability(locale).video || controls.paused || controls.disabledTiers.includes("basic")) {
    throw new RequestError("unavailable", 503);
  }
  const photo = await normalizePhoto(image, 1920);
  const id = video.id;
  const profile = video.story?.profile;
  const fingerprint = keyedHash("solo-video", JSON.stringify([locale, email, video, species,
    createHash("sha256").update(photo).digest("hex")]));
  const marketing = /(?:^|;\s*)pawstory_consent=marketing(?:;|$)/.test(request.headers.get("cookie") ?? "");
  const consent = marketing || /(?:^|;\s*)pawstory_consent=analytics(?:;|$)/.test(request.headers.get("cookie") ?? "");
  const source = consent && form.has("attribution") ? attributionSchema.safeParse(jsonField(form, "attribution")) : undefined;
  const attribution = {
    ...(source?.success ? source.data : {}), marketing_consent: marketing,
    country: process.env.VERCEL ? request.headers.get("x-vercel-ip-country") ?? undefined : undefined,
  };
  // Required legacy foreign keys serve only as storage defaults. The input
  // discriminator keeps these projects out of the comic workflow.
  const { error: createError } = await db().from("story_projects").insert({
    id, session_hash: owner, ip_hash: ip, request_hash: fingerprint, locale, attribution,
    theme: profile ? baseTheme(profile.adventure) : themes[0],
    style: profile && profile.style !== "realistic" ? profile.style : styles[0], input: { product: offer, locale, gift: profile?.gift, pets: [{ species, photoCount: 1 }] },
  });
  if (createError) {
    if (createError.code !== "23505") throw createError;
    const { data, error } = await db().from("story_projects").select("input")
      .eq("id", id).eq("session_hash", owner).eq("request_hash", fingerprint)
      .is("deleted_at", null).is("deletion_requested_at", null).is("photos_deleted_at", null)
      .is("photos_cleanup_started_at", null).is("photos_deletion_requested_at", null)
      .gt("uploads_expires_at", new Date().toISOString()).maybeSingle();
    if (error) throw error;
    if (data?.input?.product !== "video") throw new RequestError("conflict", 409);
  }

  const market = marketPricing[locale];
  const current = async () => {
    const { data, error } = await db().from("orders").select("id,stripe_session_id,status")
      .eq("project_id", id).eq("email", email).eq("tier", "basic").eq("is_admin_test", false)
      .eq("currency", market.currency).eq("subtotal_cents", market.video)
      .neq("status", "payment_failed").maybeSingle();
    if (error) throw error;
    if (data && !["checkout_pending","awaiting_payment"].includes(data.status)) throw new RequestError("checkoutActive", 409);
    return data;
  };
  let row = createError ? await current() : null;
  if (!row) {
    // The project hash binds all retry writes to the same normalized image.
    const path = id + "/photos/0-0.jpg";
    const { error: petError } = await db().from("pets").upsert({
      project_id: id, pet_index: 0, name: profile?.name ?? "Pet", species, details: { product: offer },
    }, { onConflict: "project_id,pet_index", ignoreDuplicates: true });
    if (petError) throw petError;
    const { error: imageError } = await db().from("pet_images").upsert({
      project_id: id, pet_index: 0, position: 0, object_path: path,
    }, { onConflict: "project_id,pet_index,position", ignoreDuplicates: true });
    if (imageError) throw imageError;
    await putPrivate(path, photo, "image/jpeg");
    const orderId = randomUUID();
    const { error } = await db().from("orders").insert({
      id: orderId, project_id: id, email, locale, tier: "basic", currency: market.currency,
      subtotal_cents: market.video, consent_at: new Date().toISOString(),
    });
    if (error && error.code !== "23505") throw error;
    row = error ? await current() : { id: orderId, stripe_session_id: null, status: "checkout_pending" };
  }
  if (!row) throw new RequestError("checkoutActive", 409);
  return { locale, video, petCount: 1, projectId: id, email, offer, orderId: row.id as string,
    sessionId: row.stripe_session_id as string | null, market };
}
