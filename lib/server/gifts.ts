import "server-only";

import { baseLocale, isLocale } from "../core";
import { edition, regionalFields } from "./regional-locale";
import { deliverable, type GiftFilm, type GiftState } from "../gift";
import { oneDay, orderLinkDays } from "./config";
import { db } from "./db";
import { getOwnedOrder, type OrderSummary } from "./orders";
import { isToken, randomToken, RequestError, scopedToken, secretEquals, tokenHash } from "./security";
import { filmSpec, type FilmStatus } from "../video";

// A gift is a separate, expiring read grant. It never grants order access,
// payment, new generation, original photos or the existing public cover share.
type Grant = { nonce: string; digest: string; expires: number; filmId?: string; regionalLocale?: "es-es" };
const grants = () => db().from("analytics_events");
const key = (id: string) => "gift:" + id;
const tokenFor = (id: string, nonce: string) => scopedToken("gift-delivery", id + ":" + nonce);
export function missing(): never { throw new RequestError("notFound", 404); }

async function note(projectId: string) {
  const { data, error } = await db().from("story_projects")
    .select("input").eq("id", projectId).is("deleted_at", null).is("deletion_requested_at", null).maybeSingle();
  if (error) throw error;
  if (!data) missing();
  const message = data.input?.gift?.message;
  return typeof message === "string" ? message.slice(0, 200) : "";
}

// Read only a completed render. The guest cannot poll generation forward
// or provide a source URL. Uploaded music never leaves the original browser.
async function finishedFilm(id: string) {
  const { data, error } = await grants().select("properties,created_at")
    .eq("dedupe_key", "video_scene:" + id + ":0").eq("order_id", id)
    .in("event_name", ["video_ready", "video_complete"]).maybeSingle();
  if (error) throw error;
  if (!data) return;
  const film = data.properties as FilmStatus & { shots: string[]; speech?: string[] };
  const expires = Math.min(film.startedAt, Date.parse(data.created_at)) + oneDay * 1000;
  if (!(expires > Date.now()) || !film.id || !Array.isArray(film.shots)) return;
  const { count } = filmSpec(film.duration, !!film.screenplay);
  // Extras are private to the buyer. A gift link grants only the main film.
  const total = count * (1 + (film.extraScripts?.length ?? 0));
  if (film.shots.length !== total || film.shots.some(entry => typeof entry !== "string")) return;
  if (film.screenplay && film.screenplay.voice !== "off" &&
    (film.speech?.length !== total || film.speech.some(entry => typeof entry !== "string"))) return;
  const info: GiftFilm = { duration: film.duration, screenplay: film.screenplay, music: film.music, expires };
  return { info, id: film.id, shots: film.shots.slice(0, count), speech: film.speech?.slice(0, count) };
}

export async function manageGift(id: string, publish?: boolean): Promise<GiftState> {
  const order = await getOwnedOrder(id);
  if (!order) missing();
  if (publish === false) {
    const { error } = await grants().delete().eq("dedupe_key", key(id)).eq("order_id", id).eq("event_name", "gift_access");
    if (error) throw error;
    return { book: false, message: "" };
  }
  // getOwnedOrder also enforces the founder session and email on test orders.
  if (!deliverable(order, true)) missing();
  const [message, film] = await Promise.all([note(order.project_id), order.offer === "comic" ? undefined : finishedFilm(id)]);
  const book = order.offer !== "video" || !!order.extras?.comic;
  if (publish && !film && !book) missing();
  let grant: Grant | undefined;
  if (publish) {
    const nonce = randomToken();
    const expires = book ? Date.now() + orderLinkDays * oneDay * 1000 : film!.info.expires;
    grant = { nonce, digest: tokenHash(tokenFor(id, nonce)), expires, filmId: film?.id, ...regionalFields(order.locale) };
    const { error } = await grants().upsert({
      event_name: "gift_access", dedupe_key: key(id), order_id: id, project_id: order.project_id,
      locale: baseLocale(order.locale), properties: grant,
    }, { onConflict: "dedupe_key" });
    if (error) throw error;
  } else {
    const { data, error } = await grants().select("properties").eq("dedupe_key", key(id)).eq("event_name", "gift_access").maybeSingle();
    if (error) throw error;
    if (data && data.properties?.expires > Date.now()) grant = data.properties;
  }
  return { book, message, includesFilm: !!film && grant?.filmId === film.id, filmUntil: film?.info.expires, expires: grant?.expires,
    token: grant && tokenFor(id, grant.nonce) };
}

export async function openGift(token: string) {
  if (!isToken(token)) missing();
  const { data, error } = await grants().select("order_id,properties,project_id").eq("event_name", "gift_access")
    .eq("properties->>digest", tokenHash(token)).maybeSingle();
  if (error) throw error;
  const grant = data?.properties as Grant | undefined;
  if (!data?.order_id || !grant || !(grant.expires > Date.now()) ||
    !secretEquals(token, tokenFor(data.order_id, grant.nonce))) missing();
  const { data: row, error: problem } = await db().from("orders").select("id,status,locale,paid_at,is_admin_test,project_id")
    .eq("id", data.order_id).eq("project_id", data.project_id).maybeSingle();
  if (problem) throw problem;
  const order = row as Pick<OrderSummary, "id" | "status" | "paid_at" | "project_id" | "locale" | "is_admin_test"> | null;
  if (!order || !isLocale(order.locale) || !deliverable(order, order.is_admin_test && !!await getOwnedOrder(order.id))) missing();
  const message = await note(order.project_id);
  return { id: order.id, project: order.project_id, locale: edition(order.locale, grant), message,
    async film() {
      if (!grant.filmId) return;
      const film = await finishedFilm(order.id);
      return film?.id === grant.filmId ? film : undefined;
    } };
}
