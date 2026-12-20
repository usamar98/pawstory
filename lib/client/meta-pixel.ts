import { siteUrl, type Locale } from "@/lib/core";
import { comicIntent, findIntent, legalPages } from "@/lib/marketing/landing-paths";
import { browserConsent } from "./analytics";

declare global {
  interface Window {
    pawstoryPixel?: (offer: boolean) => void;
    fbq?: (command: "consent", state: "revoke") => void;
  }
}

// Keep the SDK out of forms, uploaded media, and private document URLs.
export function privateSurface(path: string) {
  return /^\/[^/]+\/(create|orders|recover|share|admin|pet-video-maker)(?:[/?#]|$)/.test(path);
}

export function pixelPath(locale: Locale, pathname: string) {
  const [, code, slug, detail, extra] = pathname.split("/");
  if (code !== locale || extra !== undefined) return;
  if (slug === "orders" || slug === "share") return `/${locale}/${slug}`;
  if (slug === "legal" && legalPages.some(page => page === detail)) return pathname;
  if (detail !== undefined) return;
  if (!slug || findIntent(locale, slug) || ["create", "recover", "pet-video-maker"].includes(slug)) return pathname;
}

// A blank document starts a new visit. In-document navigations and repeated
// consent selections share this guard. Never use order IDs as event keys.
let lastPage: string | undefined;
let privateDocument = false;

export function pixelPageView(id: string | undefined, locale: Locale, pathname: string) {
  if (!id || location.origin !== siteUrl || location.pathname !== pathname) return;
  const page = pixelPath(locale, pathname);
  privateDocument ||= privateSurface(pathname);
  if (!page || browserConsent() !== "marketing") {
    lastPage = undefined;
    window.fbq?.("consent", "revoke");
    return;
  }
  if (page === lastPage) return;
  lastPage = page;
  const offer = Boolean(comicIntent(locale, page));
  // The SDK reads document.location and document.referrer itself. For links
  // that can include tokens, use only a clean URL and omit the referrer.
  const safeQuery = !location.search || /^\?fbclid=[\w-]{8,400}$/.test(location.search);
  const safeHash = !location.hash || /^#(examples|themes|pricing|how-it-works|video|styles|faq|impressum)$/.test(location.hash);
  const referrer = document.referrer ? new URL(document.referrer) : undefined;
  const safeReferrer = !referrer || (!referrer.search && !referrer.hash && !privateSurface(referrer.pathname));
  if (!privateDocument && safeQuery && safeHash && safeReferrer && window.pawstoryPixel) {
    window.pawstoryPixel(offer);
    return;
  }
  window.fbq?.("consent", "revoke");
  for (const event of offer ? ["PageView", "ViewContent"] : ["PageView"]) {
    const beacon = new Image();
    beacon.referrerPolicy = "no-referrer";
    beacon.src = "https://www.facebook.com/tr/?" + new URLSearchParams({
      id, ev: event, dl: siteUrl + page, noscript: "1",
    });
  }
}
