import "server-only";
import { isIP } from "node:net";
import { after } from "next/server";
import { z } from "zod";
import { baseLocale, isLocale, siteUrl, type Locale, type Offer } from "@/lib/core";
import type { VideoTier } from "@/lib/marketing/movie-plans";
import { edition, regionalFields } from "./regional-locale";
import { navigationEvents, pixelPath, productData, type BrowserEvent } from "@/lib/marketing/meta-events";
import { setting } from "./config";
import { db } from "./db";
import { keyedHash, tokenHash } from "./security";

const fbp = /^fb\.\d{1,2}\.\d{13}\.\d{1,25}$/;
const fbc = /^fb\.\d{1,2}\.\d{13}\.[\w-]{8,500}$/;
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const userData = z.object({
  client_user_agent: z.string().min(1).max(512).optional(),
  client_ip_address: z.string().refine(ip => !!isIP(ip)).optional(),
  fbp: z.string().regex(fbp).optional(),
  fbc: z.string().regex(fbc).optional(),
  em: z.array(digest).max(1).optional(),
  external_id: z.array(digest).max(1).optional(),
});
type Visitor = z.infer<typeof userData>;

const defaultPixel = "29475574262107860";

// Browser events need only the public Pixel ID. An explicit off switch,
// preview build or Test Events configuration must never produce live views.
function browserPixelConfig() {
  if (setting("VERCEL_ENV") !== "production") return { state: "nonProduction" } as const;
  const mode = setting("META_EVENTS_MODE");
  if (mode === "off") return { state: "off" } as const;
  if (mode === "test" || setting("META_TEST_EVENT_CODE")) return { state: "testing" } as const;
  const id = setting("NEXT_PUBLIC_META_PIXEL_ID") || defaultPixel;
  if (!["", "live"].includes(mode) || !/^\d{5,25}$/.test(id)) return { state: "invalid" } as const;
  return { state: "configured", id } as const;
}

export function browserPixelId() {
  return browserPixelConfig().id;
}

export function metaSettings() {
  const mode = setting("META_EVENTS_MODE");
  const pixel = mode === "live" ? browserPixelId() : setting("NEXT_PUBLIC_META_PIXEL_ID");
  const code = setting("META_TEST_EVENT_CODE");
  if (!pixel || !/^\d{5,25}$/.test(pixel) || !setting("META_ACCESS_TOKEN")) return;
  if (mode === "test" && setting("VERCEL_ENV") !== "production" && pixel !== defaultPixel && /^(sk|rk)_test_/.test(setting("STRIPE_SECRET_KEY")) && /^TEST\w{1,60}$/.test(code)) return { mode, pixel, code } as const;
  if (mode === "live" && /^(sk|rk)_live_/.test(setting("STRIPE_SECRET_KEY")) && !code && setting("VERCEL_ENV") === "production") return { mode, pixel } as const;
}

// Only expose configuration status. Event receipt is visible in Events Manager.
export function metaStatus() {
  return { pixel: browserPixelConfig(), api: metaSettings()?.mode ?? "inactive" } as const;
}

function cookie(request: Request, key: string) {
  return request.headers.get("cookie")?.split(";").map(v => v.trim()).find(v => v.startsWith(key + "="))?.slice(key.length + 1);
}

export function metaVisitor(request: Request, sessionHash?: string, email?: string) {
  if (cookie(request, "pawstory_consent") !== "marketing" || cookie(request, "pawstory_admin_session")) return;
  const visitor: Visitor = {};
  const agent = request.headers.get("user-agent")?.slice(0, 512);
  if (agent) visitor.client_user_agent = agent;
  const browser = cookie(request, "_fbp"), click = cookie(request, "_fbc");
  if (browser && fbp.test(browser)) visitor.fbp = browser;
  if (click && fbc.test(click)) visitor.fbc = click;
  // Older marketing notices explicitly excluded email. Never silently extend
  // those permissions. Only use the IP set by the trusted Vercel edge.
  if (cookie(request, "pawstory_meta_consent") === "v2") {
    const ip = setting("VERCEL") === "1" && request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim();
    if (ip && isIP(ip)) visitor.client_ip_address = ip;
    if (email?.trim()) visitor.em = [tokenHash(email.trim().toLowerCase())];
    if (sessionHash) visitor.external_id = [tokenHash("mypawstory:visitor:" + sessionHash)];
  }
  return visitor;
}

type Conversion = Omit<BrowserEvent, "name"> & { name: BrowserEvent["name"] | "Purchase" };

async function sendMeta(action: Conversion, visitor: Visitor, locale: Locale, time: number) {
  const config = metaSettings();
  const person = userData.safeParse(visitor);
  if (!config || !person.success || !Object.values(person.data).some(Boolean) || !isLocale(locale) ||
    action.path !== pixelPath(locale, action.path) || !Number.isFinite(time)) return false;
  const event = {
    event_name: action.name, event_id: action.id, action_source: "website",
    event_time: Math.floor(time / 1000), event_source_url: siteUrl + action.path,
    user_data: person.data, custom_data: action.data,
  };
  const body = JSON.stringify({ data: [event], ...(config.code && { test_event_code: config.code }) });
  // Reuse both the ID and timestamp after a timeout. A provider error body
  // can echo identifiers, so only log the allowlisted name and HTTP status.
  for (let attempt = 0; attempt < 3; attempt++) {
    let status = 0;
    try {
      const response = await fetch(`https://graph.facebook.com/v25.0/${config.pixel}/events`, {
        method: "POST", signal: AbortSignal.timeout(3500), redirect: "error", cache: "no-store",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + setting("META_ACCESS_TOKEN") },
        body,
      });
      status = response.status;
      if (response.ok && (await response.json()).events_received === 1) return true;
    } catch { /* A transport failure can be retried with the same ID. */ }
    if (attempt === 2 || (status >= 400 && status < 500 && ![408, 429].includes(status))) {
      console.warn("Meta delivery failed", action.name, status);
      break;
    }
    await new Promise(resolve => setTimeout(resolve, 250 * 2 ** attempt));
  }
  return false;
}

async function defer(work: () => Promise<unknown>) {
  const run = async () => { try { await work(); } catch { console.warn("Meta delivery unavailable"); } };
  try { after(run); } catch { await run(); } // Tests and workers outside a Next request.
}

async function dispatch(events: BrowserEvent[], visitor: Visitor, locale: Locale) {
  const now = Date.now();
  if (metaSettings()) await defer(() => Promise.all(events.map(e => sendMeta(e, visitor, locale, now))));
  return browserPixelId() ? events : [];
}

export async function marketingNavigation(request: Request, hash: string | undefined, locale: Locale, path: string, id: string, offer?: Offer, tier?: VideoTier) {
  const visitor = metaVisitor(request, hash);
  if (!visitor) return [];
  return dispatch(navigationEvents(locale, path, id, offer, tier), visitor, locale);
}

// Called only after storage succeeds or an owned, published cover is verified.
// Raw project, checkout, and order identifiers never reach the browser Pixel.
export async function marketingStep(request: Request, hash: string, locale: Locale, projectId: string,
  name: "PhotoAdded" | "CoverReady", video = false) {
  const visitor = metaVisitor(request, hash);
  if (!visitor || (!metaSettings() && !browserPixelId())) return [];
  return dispatch([{ name, id: keyedHash("meta-" + name, projectId),
    path: `/${locale}/${video ? "pet-video-maker" : "create"}` }], visitor, locale);
}

type Checkout = { offer: Offer; email: string; cents: number; currency: string; fresh: boolean };

export async function saveMarketingCheckout(request: Request, sessionHash: string, orderId: string, locale: Locale,
  live: boolean, checkout?: Checkout): Promise<BrowserEvent[]> {
  const config = metaSettings();
  if (config ? live !== (config.mode === "live") : !live || !browserPixelId()) return [];
  const visitor = metaVisitor(request, sessionHash, checkout?.email);
  const key = "meta_checkout:" + orderId;
  if (!visitor) {
    if (config) await db().from("analytics_events").delete().in("event_name", ["meta_checkout", "meta_sending"]).eq("dedupe_key", key).abortSignal(AbortSignal.timeout(2000));
    return [];
  }
  if (config) {
    const { data, error } = await db().from("analytics_events").upsert({
      dedupe_key: key, event_name: "meta_checkout", session_hash: sessionHash, order_id: orderId, locale: baseLocale(locale),
      properties: { visitor, mode: config.mode, pixel: config.pixel, offer: checkout?.offer, ...regionalFields(locale),
        ...(cookie(request, "pawstory_meta_consent") === "v2" && { notice: "v2" }),
        purchaseId: keyedHash("meta-purchase", orderId) },
    }, { onConflict: "dedupe_key", ignoreDuplicates: true }).select("id").abortSignal(AbortSignal.timeout(2500));
    if (error) console.warn("Marketing checkout could not be saved");
    if (!error && !data?.length) return [];
  }
  if (!checkout?.fresh || !Number.isSafeInteger(checkout.cents) || checkout.cents <= 0 ||
      !/^(usd|eur|brl|mxn)$/i.test(checkout.currency)) return [];
  const { offer, cents, currency } = checkout;
  const path = `/${locale}/${offer === "video" ? "pet-video-maker" : "create"}`;
  return dispatch([{ name: "InitiateCheckout", id: keyedHash("meta-checkout", orderId), path,
    data: productData(offer, cents, currency) }], visitor, locale);
}

export type Receipt = {
  id: number; locale: Locale; order_id: string;
  properties: { visitor: Visitor; mode: string; pixel: string; offer?: Offer; attempts?: number; purchaseId?: string; regionalLocale?: "es-es" };
  orders: { paid_at: string | null; total_cents: number | null; currency: string; status: string; is_admin_test: boolean };
};

export async function reportPurchase(row: Receipt) {
  const config = metaSettings();
  const order = row.orders, offer = row.properties.offer;
  const locale = edition(row.locale, row.properties);
  if (!config || row.properties.mode !== config.mode || row.properties.pixel !== config.pixel ||
    !order?.paid_at || !order.total_cents || order.is_admin_test || !Number.isSafeInteger(order.total_cents) ||
    order.total_cents <= 0 || !/^(usd|eur|brl|mxn)$/i.test(order.currency) ||
    !row.order_id || !["paid", "generating", "completed", "generation_failed"].includes(order.status)) return false;
  return sendMeta({
    name: "Purchase", id: row.properties.purchaseId ?? keyedHash("meta-purchase", row.order_id),
    path: `/${locale}/${offer === "video" ? "pet-video-maker" : "create"}`,
    data: offer ? productData(offer, order.total_cents, order.currency)
      : { value: order.total_cents / 100, currency: order.currency.toUpperCase() },
  }, row.properties.visitor, locale, Date.parse(order.paid_at));
}

export async function queuePaidReceipt(orderId: string) {
  if (metaSettings()) await defer(() => deliverMarketingPurchases(orderId));
}

// The signed Stripe webhook atomically sets paid_at and the actual amount.
// A unique checkout row and conditional UPDATE serialize cron and webhook
// delivery. Reclaim crashed sends, preserving event ID and original paid_at.
export async function deliverMarketingPurchases(orderId?: string) {
  const config = metaSettings();
  const expiry = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const events = () => db().from("analytics_events");
  if (!orderId) {
    // Honor the shorter matching window promised to earlier visitors.
    await events().delete().in("event_name", ["meta_checkout", "meta_sending"]).is("properties->>notice", null)
      .lt("created_at", new Date(Date.now() - 6 * 86_400_000).toISOString());
    await events().delete().in("event_name", ["meta_checkout", "meta_sending"]).lt("created_at", expiry);
    await events().update({ event_name: "meta_checkout" }).eq("event_name", "meta_sending")
      .lt("properties->>leasedAt", new Date(Date.now() - 10 * 60_000).toISOString());
  }
  if (!config) return;
  const query = events().select("id,locale,order_id,properties,orders!inner(paid_at,total_cents,currency,status,is_admin_test)")
    .eq("event_name", "meta_checkout").gte("created_at", expiry)
    .eq("properties->>mode", config.mode).eq("properties->>pixel", config.pixel)
    .not("orders.paid_at", "is", null).eq("orders.is_admin_test", false)
    .in("orders.status", ["paid", "generating", "completed", "generation_failed"]);
  if (orderId) query.eq("order_id", orderId);
  const { data, error } = await query.order("created_at").limit(12).returns<Receipt[]>();
  if (error) throw new Error("Marketing receipts unavailable");
  await Promise.all(data.map(async row => {
    const attempts = (row.properties.attempts ?? 0) + 1;
    const leasedAt = new Date().toISOString();
    const properties = { ...row.properties, leasedAt, attempts, purchaseId: row.properties.purchaseId ?? keyedHash("meta-purchase", row.order_id) };
    const { data: claimed, error: claimError } = await events().update({
      event_name: "meta_sending", properties,
    }).eq("id", row.id).eq("event_name", "meta_checkout").select("id");
    if (claimError) throw new Error("Marketing receipt lease unavailable");
    if (!claimed?.length) return;
    const expired = Date.parse(row.orders.paid_at ?? "") < Date.now() - 6 * 86_400_000;
    const sent = !expired && await reportPurchase({ ...row, properties });
    if (!sent && !expired && attempts < 8) return;
    if (!sent) console.warn("Meta purchase delivery exhausted");
    const { error } = await events().update({
      properties: {}, event_name: sent ? "meta_purchase_sent" : "meta_purchase_failed", session_hash: null,
    }).eq("id", row.id).eq("event_name", "meta_sending").eq("properties->>leasedAt", leasedAt);
    if (error) throw new Error("Could not mark marketing receipt sent");
  }));
}
