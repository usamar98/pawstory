import { previousOrigin, productionOrigin, siteUrl, wwwOrigin } from "./brand";
import { isLocale } from "./core";
import { findIntent } from "./marketing/landings";
import { legalPages } from "./marketing/legal";

export function rootLocation(cookie: string | null, query: string) {
  const pref = cookie?.match(/(?:^|;\s*)pawstory_locale=([a-z-]+)(?:;|$)/)?.[1];
  return "/" + (pref && isLocale(pref) ? pref : "en") + query;
}

function isPublicPath(url: URL) {
  const { pathname, searchParams } = url;
  if (pathname === "/sitemap.xml" || /^\/(art|video|music)\/[\w.-]+$/.test(pathname)) return true;
  const [, locale, slug, policy, ...rest] = pathname.split("/");
  if (!isLocale(locale) || rest.length) return false;
  if (slug === "legal") return legalPages.some((page) => page === policy);
  if (policy !== undefined) return false;
  if (!slug || findIntent(locale, slug)) return true;
  // Old drafts are private to the old browser origin. Keep an explicit way back.
  if (slug === "pet-video-maker") return !searchParams.has("resume");
  return slug === "create" && !searchParams.has("preview");
}

export function domainDestination(request: Request, active: string = siteUrl) {
  if (active !== productionOrigin || !["GET", "HEAD"].includes(request.method)) return null;
  const url = new URL(request.url);
  if (url.origin !== previousOrigin && url.origin !== wwwOrigin) return null;
  if (url.pathname === "/") return productionOrigin + rootLocation(request.headers.get("cookie"), url.search);
  if (!isPublicPath(url)) return null;
  // Appending the raw search preserves encoded values, duplicate keys and attribution.
  return productionOrigin + url.pathname + url.search;
}
