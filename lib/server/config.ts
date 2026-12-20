import "server-only";
import { apexOrigin, previousOrigin } from "@/lib/brand";
import { isTierListed, marketPricing, siteUrl, tiers, type Locale, type Tier } from "@/lib/core";

export const oneDay = 86_400;
export const photoRetentionDays = 30;
export const orderLinkDays = 30;

export function setting(name: string) {
  return process.env[name]?.trim() || "";
}

export function integerSetting(name: string, fallback: number, min: number, max: number) {
  const raw = setting(name);
  if (!raw) return fallback;
  const value = Number(raw);
  return Number.isSafeInteger(value) ? Math.max(min, Math.min(max, value)) : fallback;
}

export function requireSetting(name: string): string {
  const value = setting(name);
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export function hasDatabase() {
  return !!(setting("NEXT_PUBLIC_SUPABASE_URL") && setting("SUPABASE_SERVICE_ROLE_KEY"));
}

function hasProductionUrl() {
  // Existing deployments may still identify the same project by a verified alias.
  // This is a readiness check only. Generated links always use the canonical site.
  const configured = setting("NEXT_PUBLIC_APP_URL").replace(/\/$/, "");
  return [siteUrl, previousOrigin, apexOrigin].includes(configured);
}

export function privateServicesReady() {
  return hasDatabase() && setting("SESSION_SECRET").length >= 32;
}

export function previewEnabled() {
  return setting("ENABLE_PREVIEWS") === "true" && hasProductionUrl() && privateServicesReady()
    && ["FAL_KEY", "FAL_PREVIEW_MODEL", "OPENAI_API_KEY", "CRON_SECRET"].every((name) => Boolean(setting(name)));
}

// Wan 2.2 Turbo bills a fixed price per 720p clip. Keep the model, resolution and estimate in sync.
export const videoCents = 10;
export const videoDailyKey = "video:daily";

export function videoEnabled() {
  return (setting("ENABLE_VIDEOS") || setting("ENABLE_PREVIEWS")) === "true"
    && hasProductionUrl() && privateServicesReady() && Boolean(setting("FAL_KEY"));
}

export function splitAiBudget(total: number) {
  // Video and comic admissions use different atomic counters. Give each its own
  // slice of the same ceiling so concurrent claims cannot spend it twice.
  const cap = videoEnabled() ? Math.min(integerSetting("DAILY_VIDEO_CENTS", 100, 0, 100_000), total / 10) : 0;
  const dailyVideos = Math.floor(cap / videoCents);
  return { dailyAi: total - dailyVideos * videoCents, dailyVideos };
}

export function stripePriceId(locale: Locale, tier: Tier) {
  const { currency } = marketPricing[locale];
  return setting(`STRIPE_PRICE_${tier.toUpperCase()}_${currency.toUpperCase()}`);
}

export function salesAvailability(locale: Locale): Record<Tier, boolean> {
  const ready = previewEnabled() && setting("ENABLE_CHECKOUT") === "true"
    && ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "FAL_IMAGE_MODEL", "RESEND_API_KEY",
      "EMAIL_FROM", "MERCHANT_NAME", "MERCHANT_ADDRESS", "SUPPORT_EMAIL"].every((name) => Boolean(setting(name)));
  return Object.fromEntries(tiers.map((tier) => [tier, ready && isTierListed(tier) && stripePriceId(locale, tier).startsWith("price_")])) as Record<Tier, boolean>;
}

export function adminComicAvailability(): Record<Tier, boolean> {
  const ready = privateServicesReady() && ["FAL_KEY", "FAL_IMAGE_MODEL", "OPENAI_API_KEY", "CRON_SECRET"]
    .every((name) => Boolean(setting(name)));
  return { basic: ready, premium: ready, ultimate: ready && isTierListed("ultimate") };
}

export function workerLimits() {
  return {
    concurrency: integerSetting("GENERATION_MAX_CONCURRENCY", 4, 1, 20),
    dailyAi: integerSetting("DAILY_AI_CENTS", 15_000, 0, 1_000_000),
    dailyPreview: integerSetting("DAILY_PREVIEW_CENTS", 1000, 0, 100_000),
    sessionLimit: integerSetting("PREVIEW_SESSION_LIMIT", 2, 1, 10),
    ipLimit: integerSetting("PREVIEW_IP_LIMIT", 8, 1, 100),
  };
}
