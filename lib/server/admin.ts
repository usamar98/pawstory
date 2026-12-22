import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { locales, offers, themes, tiers, type ActiveTheme, type Offer, type Tier } from "@/lib/core";
import { hashAdminPassword, maxAdminPasswordInputLength, meetsAdminPasswordLength, normalizeAdminPassword, verifyAdminPassword } from "./admin-password";
import { oneDay, privateServicesReady, setting, splitAiBudget, videoCents, workerLimits } from "./config";
import { budgetSnapshot, utcDay } from "./ai-budget";
import { db, rpc } from "./db";
import { isId, keyedHash, randomToken, RequestError, secretEquals } from "./security";

const cookieName = "pawstory_admin_session";
const sessionLifetime = 8 * 60 * 60;
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
} as const;

export const reportingCurrencies = ["usd", "eur", "brl", "mxn"] as const;
const email = z.email().max(254).transform((value) => value.toLowerCase());
const sessionPayload = z.strictObject({
  email,
  exp: z.number().int(),
  nonce: z.string().regex(/^[\w-]{43}$/),
  credential: z.string().regex(/^[a-f0-9]{64}$/),
});
const submittedPassword = z.string().min(1).max(maxAdminPasswordInputLength).transform(normalizeAdminPassword)
  .refine((password) => [...password].length <= 128 && !/[\r\n]/.test(password));

type AdminCredential = { email: string; password_hash: string };

function allowedEmails() {
  return new Set(setting("ADMIN_EMAILS").split(",").flatMap((entry) => {
    const parsed = email.safeParse(entry.trim());
    return parsed.success ? [parsed.data] : [];
  }));
}

export function adminReady() {
  return privateServicesReady() && allowedEmails().size > 0;
}

export function adminAddressAllowed(address: string) {
  return adminReady() && allowedEmails().has(address);
}

function adminSetupCode() {
  // Installations with token sign-in can use their current token during password setup.
  const code = setting("ADMIN_SETUP_CODE") || setting("ADMIN_TOKEN");
  return code.length >= 43 ? code : "";
}

export async function adminPasswordState() {
  const emails = [...allowedEmails()];
  const { data, error } = await db().from("admin_credentials").select("email").in("email", emails);
  if (error) throw error;
  return { hasPassword: data.length > 0, canSetPassword: Boolean(adminSetupCode()) && data.length < emails.length };
}

async function readAdminCredential(address: string): Promise<AdminCredential | null> {
  const { data, error } = await db().from("admin_credentials")
    .select("email,password_hash").eq("email", address).maybeSingle<AdminCredential>();
  if (error) throw error;
  return data;
}

export async function authenticateAdmin(address: string, password: string) {
  if (!adminReady()) return null;
  const credential = await readAdminCredential(address);
  const matches = await verifyAdminPassword(password, credential?.password_hash);
  return matches && allowedEmails().has(address) ? credential : null;
}

export function validateNewAdminPassword(password: string, confirmation: string) {
  if (!meetsAdminPasswordLength(password)) throw new RequestError("passwordLength", 400);
  if (!secretEquals(password, confirmation)) throw new RequestError("passwordMismatch", 400);
  if (secretEquals(password, adminSetupCode())) throw new RequestError("passwordMatchesSetupCode", 400);
}

export async function setUpAdminPassword(address: string, setupCode: string, password: string, confirmation: string) {
  const expectedCode = adminSetupCode();
  if (!adminReady() || !expectedCode) throw new RequestError("setupUnavailable", 503);
  if (!secretEquals(setupCode, expectedCode) || !allowedEmails().has(address)) throw new RequestError("unauthorized", 403);
  validateNewAdminPassword(password, confirmation);
  const password_hash = await hashAdminPassword(password);
  const { data, error } = await db().from("admin_credentials")
    .upsert({ email: address, password_hash }, { onConflict: "email", ignoreDuplicates: true })
    .select("email,password_hash").maybeSingle<AdminCredential>();
  if (error) throw error;
  if (!data) throw new RequestError("passwordAlreadySet", 409);
  return data;
}

function signAdminPayload(payload: string) {
  return keyedHash("founder-password-session", payload);
}

function credentialProof(credential: AdminCredential) {
  return keyedHash("founder-credential", credential.password_hash);
}

export function createAdminCookie(credential: AdminCredential, now = Date.now()) {
  if (!adminReady() || !allowedEmails().has(credential.email)) throw new RequestError("unauthorized", 403);
  const payload = Buffer.from(JSON.stringify({
    email: credential.email, exp: Math.floor(now / 1000) + sessionLifetime, nonce: randomToken(),
    credential: credentialProof(credential),
  })).toString("base64url");
  return `${payload}.${signAdminPayload(payload)}`;
}

export async function verifyAdminCookie(cookie: string | undefined, now = Date.now()) {
  if (!adminReady() || !cookie || cookie.length > 600) return undefined;
  const match = /^([\w-]+)\.([a-f0-9]{64})$/.exec(cookie);
  if (!match || !secretEquals(match[2], signAdminPayload(match[1]))) return undefined;

  try {
    const result = sessionPayload.safeParse(JSON.parse(Buffer.from(match[1], "base64url").toString("utf8")));
    const nowSeconds = Math.floor(now / 1000);
    if (!result.success || result.data.exp <= nowSeconds || result.data.exp > nowSeconds + sessionLifetime
      || !allowedEmails().has(result.data.email)) return undefined;
    const credential = await readAdminCredential(result.data.email);
    return credential && secretEquals(result.data.credential, credentialProof(credential)) ? { email: credential.email } : undefined;
  } catch {
    return undefined;
  }
}

export async function adminSession() {
  return verifyAdminCookie((await cookies()).get(cookieName)?.value);
}

export async function setAdminSession(credential: AdminCredential) {
  (await cookies()).set(cookieName, createAdminCookie(credential), { ...cookieOptions, maxAge: sessionLifetime });
}

export async function clearAdminSession() {
  (await cookies()).set(cookieName, "", { ...cookieOptions, maxAge: 0 });
}

export const adminSessionAction = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("login"), email, password: submittedPassword }),
  z.strictObject({
    action: z.literal("setup"), email, setupCode: z.string().trim().min(1).max(512),
    password: submittedPassword, confirmPassword: submittedPassword,
  }),
  z.strictObject({ action: z.literal("logout") }),
]);

export const adminResetAction = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("request"), email, locale: z.enum(locales) }),
  z.strictObject({
    action: z.literal("reset"), token: z.string().regex(/^[\w-]{43}$/),
    password: submittedPassword, confirmPassword: submittedPassword,
  }),
]);

const currencyInput = z.string().regex(/^\d{1,7}(?:\.\d{1,2})?$/).transform((value) => {
  const [dollars, cents = ""] = value.split(".");
  return Number(dollars) * 100 + Number(cents.padEnd(2, "0"));
});
const optionalBudget = z.union([z.literal("").transform(() => null), currencyInput.pipe(z.number().int().max(1_000_000))]);
const optionalLimit = (max: number) => z.union([z.literal("").transform(() => null), z.string().regex(/^\d{1,3}$/).transform(Number).pipe(z.number().int().max(max))]);
const enabled = z.literal("yes").optional();

export const adminControlAction = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("limits"),
    revision: z.iso.datetime({ offset: true }),
    paused: enabled,
    disable_basic: enabled,
    disable_premium: enabled,
    disable_ultimate: enabled,
    dailyAi: optionalBudget,
    dailyPreview: optionalBudget,
    sessionLimit: optionalLimit(10),
    ipLimit: optionalLimit(100),
  }),
  z.strictObject({ action: z.literal("theme"), theme: z.enum(themes), enabled: z.enum(["true", "false"]).transform((value) => value === "true") }),
  z.strictObject({ action: z.literal("retry"), job: z.string().refine(isId) }),
  z.strictObject({
    action: z.literal("ad-spend"),
    date: z.iso.date(),
    currency: z.enum(reportingCurrencies),
    amount: currencyInput.pipe(z.number().int().max(100_000_000)),
  }),
]);

type AdminControl = z.output<typeof adminControlAction>;

export async function applyAdminControl(control: AdminControl) {
  switch (control.action) {
    case "limits": {
      const updated_at = new Date(Math.max(Date.now(), Date.parse(control.revision) + 1)).toISOString();
      const { data, error } = await db().from("app_settings").update({
        generation_paused: control.paused === "yes",
        daily_ai_cents: control.dailyAi,
        daily_preview_cents: control.dailyPreview,
        preview_session_limit: control.sessionLimit,
        preview_ip_limit: control.ipLimit,
        disabled_tiers: tiers.filter((tier) => control[`disable_${tier}`] === "yes"),
        updated_at,
      }).eq("id", 1).eq("updated_at", control.revision).select("id").maybeSingle();
      if (error) throw error;
      if (!data) throw new RequestError("stale", 409);
      break;
    }
    case "theme": {
      const { data, error } = await db().from("story_templates").update({ enabled: control.enabled }).eq("id", control.theme).select("id").maybeSingle();
      if (error) throw error;
      if (!data) throw new RequestError("stale", 409);
      break;
    }
    case "retry": {
      if (!await rpc<boolean>("retry_generation_job", { p_job_id: control.job })) throw new RequestError("jobNotRetryable", 409);
      break;
    }
    case "ad-spend": {
      const { error } = await db().from("owner_ad_spend").upsert({
        spend_date: control.date,
        currency: control.currency,
        amount_cents: control.amount,
        updated_at: new Date().toISOString(),
      }, { onConflict: "spend_date,currency" });
      if (error) throw error;
      break;
    }
  }
}

type Revenue = {
  currency: string;
  gross_cents: number;
  tax_cents: number;
  refund_cents: number;
  fee_cents: number;
  fee_known_orders: number;
  paid_orders: number;
  average_order_cents: number | null;
  ad_spend_cents: number | null;
  estimated_contribution_cents: number | null;
};

type Breakdown = { value: string; currency: string; orders: number; gross_cents: number };
type CatalogBreakdown = { value: string; orders: number };

export type OwnerMetrics = {
  since: string;
  visitors: number;
  landing_views: number;
  previews: number;
  previews_requested: number;
  paid_orders: number;
  conversion_rate: number | null;
  failed_jobs: number;
  ai_estimated_usd_cents: number;
  revenue: Revenue[];
  countries: Breakdown[];
  languages: Breakdown[];
  sources: Breakdown[];
  themes: CatalogBreakdown[];
  styles: CatalogBreakdown[];
  recent_orders: {
    id: string;
    created_at: string;
    status: string;
    tier: Tier;
    offer?: Offer;
    locale: string;
    currency: string;
    total_cents: number | null;
    confirmation_sent_at: string | null;
    email_sent_at: string | null;
  }[];
  recent_failed_jobs: {
    id: string;
    updated_at: string;
    kind: string;
    stage: string;
    error_code: string | null;
    failures: number;
    estimated_cents: number;
    order_id: string | null;
    can_retry: boolean | null;
  }[];
};

type OwnerSettings = {
  generation_paused: boolean;
  preview_session_limit: number | null;
  preview_ip_limit: number | null;
  daily_preview_cents: number | null;
  daily_ai_cents: number | null;
  disabled_tiers: Tier[];
  updated_at: string;
};

export async function loadOwnerSettings() {
  const { data, error } = await db().from("app_settings").select(
    "generation_paused,preview_session_limit,preview_ip_limit,daily_preview_cents,daily_ai_cents,disabled_tiers,updated_at",
  ).eq("id", 1).single().overrideTypes<OwnerSettings, { merge: false }>();
  if (error) throw error;
  const limits = workerLimits();
  const budget = splitAiBudget(Math.min(limits.dailyAi, data.daily_ai_cents ?? limits.dailyAi));
  const usage = await budgetSnapshot(budget, utcDay()).catch(() => null);
  return { settings: data, limits, dailyVideos: budget.dailyVideos, videoCents, usage };
}

export async function loadOwnerThemes() {
  const { data, error } = await db().from("story_templates").select("id,enabled").in("id", themes).order("id")
    .overrideTypes<{ id: ActiveTheme; enabled: boolean }[], { merge: false }>();
  if (error) throw error;
  return data;
}

export async function loadOwnerAdSpend() {
  const { data, error } = await db().from("owner_ad_spend").select("spend_date,currency,amount_cents").order("spend_date", { ascending: false }).order("currency").limit(12)
    .overrideTypes<{ spend_date: string; currency: (typeof reportingCurrencies)[number]; amount_cents: number }[], { merge: false }>();
  if (error) throw error;
  return data;
}

export async function loadOwnerMetrics(days: number) {
  const start = new Date(Date.now() - (days - 1) * oneDay * 1000);
  start.setUTCHours(0, 0, 0, 0);
  const metrics = await rpc<OwnerMetrics>("owner_metrics", { p_since: start.toISOString() });
  if (metrics.recent_orders.length) {
    const { data, error } = await db().from("analytics_events").select("order_id,properties")
      .eq("event_name", "order_offer").in("order_id", metrics.recent_orders.map(order => order.id));
    if (error) throw error;
    const products = new Map(data.map(row => [row.order_id, row.properties?.offer]));
    for (const order of metrics.recent_orders) order.offer = offers.find(key => key === products.get(order.id));
  }
  return metrics;
}
