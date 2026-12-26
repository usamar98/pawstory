import { marketPricing, type Locale, type Offer } from "../core";
import { moviePlans, type VideoTier } from "./movie-plans";
import { findIntent, legalPages } from "./landing-paths";

export function privateSurface(path: string) {
  return /^\/[^/]+\/(create|gift|orders|recover|share|admin|pet-video-maker)(?:[/?#]|$)/.test(path);
}

export function pixelPath(locale: Locale, pathname: string) {
  if (!pathname.startsWith("/")) return;
  const [, code, slug, detail, extra] = pathname.split("/");
  if (code !== locale || extra !== undefined) return;
  if (slug === "orders" || slug === "share") return `/${locale}/${slug}`;
  if (slug === "legal" && legalPages.some(page => page === detail)) return pathname;
  if (detail !== undefined) return;
  if (!slug || findIntent(locale, slug) || ["create", "recover", "pet-video-maker"].includes(slug)) return pathname;
}


export type BrowserEvent = {
  name: "PageView" | "ViewContent" | "PhotoAdded" | "CoverReady" | "InitiateCheckout";
  id: string;
  path: string;
  data?: Record<string, string | number | string[]>;
};

export function productData(offer: Offer, cents: number, currency: string) {
  return { content_type: "product", content_ids: [offer], content_name: "MyPawStory " + offer,
    value: cents / 100, currency: currency.toUpperCase() };
}

// Only public catalogue fields can leave the application. A navigation to a
// product page represents intent. A generic home page view alone does not.
export function navigationEvents(locale: Locale, path: string, id: string, selected?: Offer, tier?: VideoTier): BrowserEvent[] {
  if (path !== pixelPath(locale, path)) return [];
  const events: BrowserEvent[] = [{ name: "PageView", path, id }];
  const slug = path.split("/")[2];
  const offer = slug === "pet-video-maker" ? "video" : slug === "create" ? selected ?? "comic"
    : findIntent(locale, slug) ? "comic" : undefined;
  const prices = marketPricing[locale];
  if (offer) {
    const cents = offer === "video" && tier && tier !== "ultimate" ? moviePlans[tier].cents : prices[offer];
    events.push({ name: "ViewContent", path, id: id + "-product", data: productData(offer, cents, prices.currency) });
  }
  return events;
}
