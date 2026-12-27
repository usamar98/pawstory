import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { baseLocale, marketPricing, styles, themes } from "@/lib/core";
import { movieTotal } from "@/lib/movie-extras";
import { productionTier } from "@/lib/marketing/movie-plans";
import { baseTheme } from "@/lib/movie";
import { validateBundleVideo } from "./bundle-video";
import { offerAvailability } from "./config";
import { db, putPrivate, runtimeSettings } from "./db";
import { adminMovieComicSchema, attributionSchema, normalizePhoto, parseUpload, videoCheckoutSchema } from "./input";
import { createMovieComicTest, prepareMovieComic } from "./movie-comic";
import { getAdminTestOrderId } from "./orders";
import { adminPreviewOwner, ipHash, keyedHash, rateLimit, RequestError } from "./security";

function jsonField(form: FormData, key: string) {
  const raw = form.get(key);
  if (typeof raw !== "string" || raw.length > 8192) throw new RequestError("invalid", 422);
  try { return JSON.parse(raw) as unknown; } catch { throw new RequestError("invalid", 422); }
}

// Only the authenticated admin endpoint supplies the founder email. The
// customer endpoint never reads admin flags or prices from a browser.
export async function videoOrder(request: Request, sessionHash: string, adminEmail?: string) {
  const ip = ipHash(request);
  if (!adminEmail) await rateLimit("video-checkout:" + ip, 15, 600);
  const form = await parseUpload(request);
  const parsed = (adminEmail ? adminMovieComicSchema : videoCheckoutSchema).safeParse(jsonField(form, "order"));
  if (!parsed.success) throw new RequestError("invalid", 422);
  const { locale, video, offer, species, tier: movieTier } = parsed.data;
  const email = adminEmail ?? ("email" in parsed.data ? parsed.data.email : undefined);
  if (typeof email !== "string" || !email) throw new RequestError("invalid", 422);
  const owner = adminEmail ? adminPreviewOwner(sessionHash, adminEmail, video.id) : sessionHash;
  const tier = productionTier(movieTier);
  const market = marketPricing[locale];
  const amount = adminEmail ? 0 : movieTotal(video.extras);
  const profile = video.story?.profile;
  const cast = [{ name: profile?.name ?? "Pet", species }, ...(profile?.companions ?? [])];
  const files = form.getAll("photo");
  if (files.length !== cast.length) throw new RequestError("invalid", 422);
  validateBundleVideo(video, movieTier, cast.length);
  const controls = await runtimeSettings();
  if ((!adminEmail && !offerAvailability(locale).video) || controls.paused || controls.disabledTiers.includes(tier)) {
    throw new RequestError("unavailable", 503);
  }
  const comic = video.extras?.comic && profile ? await prepareMovieComic(profile, controls) : undefined;
  const photos: Buffer[] = [];
  for (const file of files) {
    if (!(file instanceof File)) throw new RequestError("invalid", 422);
    photos.push(await normalizePhoto(file, 1920));
  }
  const id = video.id;
  // A retry must refer to the same tier, story and ordered set of reference images.
  const fingerprint = keyedHash("solo-video", JSON.stringify([locale, email, video, species,
    ...photos.map(photo => createHash("sha256").update(photo).digest("hex"))]));
  const marketing = /(?:^|;\s*)pawstory_consent=marketing(?:;|$)/.test(request.headers.get("cookie") ?? "");
  const consent = marketing || /(?:^|;\s*)pawstory_consent=analytics(?:;|$)/.test(request.headers.get("cookie") ?? "");
  const source = consent && form.has("attribution") ? attributionSchema.safeParse(jsonField(form, "attribution")) : undefined;
  const attribution = {
    ...(source?.success ? source.data : {}), marketing_consent: marketing,
    country: process.env.VERCEL ? request.headers.get("x-vercel-ip-country") ?? undefined : undefined,
  };
  // Only the paid add-on has the complete inputs for book production.
  const { error: createError } = await db().from("story_projects").insert({
    id, session_hash: owner, ip_hash: ip, request_hash: fingerprint, locale: baseLocale(locale), attribution,
    theme: profile ? baseTheme(profile.adventure) : themes[0],
    style: comic?.input.style ?? (profile && profile.style !== "realistic" ? profile.style : styles[0]),
    input: comic?.input ?? { product: offer, locale, gift: profile?.gift, pets: cast.map(pet => ({ species: pet.species, photoCount: 1 })) },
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

  const result = { locale, video, movieTier, amount, petCount:cast.length, projectId:id, email, offer, market, owner };
  const current = async () => {
    if (adminEmail) {
      const previous = await getAdminTestOrderId(id, adminEmail);
      return previous ? { id:previous, stripe_session_id:null } : null;
    }
    const { data, error } = await db().from("orders").select("id,stripe_session_id,status")
      .eq("project_id", id).eq("email", email).eq("tier", tier).eq("is_admin_test", false)
      .eq("currency", market.currency).eq("subtotal_cents", amount)
      .neq("status", "payment_failed").maybeSingle();
    if (error) throw error;
    if (data && !["checkout_pending","awaiting_payment"].includes(data.status)) throw new RequestError("checkoutActive", 409);
    return data;
  };
  let row = createError ? await current() : null;
  if (!row) {
    for (const [index, pet] of cast.entries()) {
      const path = id + "/photos/" + index + "-0.jpg";
      const { error: petError } = await db().from("pets").upsert({
        project_id: id, pet_index: index, name: pet.name, species: pet.species, details: { product: offer },
      }, { onConflict: "project_id,pet_index", ignoreDuplicates: true });
      if (petError) throw petError;
      const { error: imageError } = await db().from("pet_images").upsert({
        project_id: id, pet_index: index, position: 0, object_path: path,
      }, { onConflict: "project_id,pet_index,position", ignoreDuplicates: true });
      if (imageError) throw imageError;
      await putPrivate(path, photos[index], "image/jpeg");
    }
    if (adminEmail) {
      if (!comic) throw new RequestError("invalid", 422);
      const orderId = await createMovieComicTest(comic, video, photos[0], owner, adminEmail, locale, controls);
      return { ...result, orderId, sessionId:null };
    }
    const orderId = randomUUID();
    const { error } = await db().from("orders").insert({
      id: orderId, project_id: id, email, locale: baseLocale(locale), tier, currency: market.currency,
      subtotal_cents: amount, consent_at: new Date().toISOString(),
    });
    if (error && error.code !== "23505") throw error;
    row = error ? await current() : { id: orderId, stripe_session_id: null, status: "checkout_pending" };
  }
  if (!row) throw new RequestError("checkoutActive", 409);
  if (comic && !adminEmail) {
    // Must succeed before Stripe can charge. The existing paid webhook queues
    // the one job for this item. Retrying a partial checkout never resets it.
    const { error } = await db().from("order_items").upsert({ order_id:row.id, ...comic.item },
      { onConflict:"order_id,theme", ignoreDuplicates:true });
    if (error) throw error;
  }
  return { ...result, orderId: row.id as string, sessionId:row.stripe_session_id as string | null };
}
