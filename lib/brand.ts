// The wordmark is fixed, including on deployments with an obsolete brand override.
// Only the verified production build may switch customer links and canonical URLs.
export const brandName = "MyPawStory";
export const productionOrigin = "https://mypawstory.app";
export const wwwOrigin = "https://www.mypawstory.app";
export const previousOrigin = "https://pawstory-eosin.vercel.app";

export function publicOrigin(configured: string | undefined, verified: boolean) {
  const value = configured?.trim().replace(/\/$/, "");
  return value === productionOrigin && verified ? productionOrigin : previousOrigin;
}

export const siteUrl = publicOrigin(process.env.NEXT_PUBLIC_APP_URL, process.env.NEXT_PUBLIC_DOMAIN_VERIFIED === "true");

export function publicUrl(path: string) {
  if (!path.startsWith("/") || path.startsWith("//") || /[\\\r\n\t]/.test(path)) {
    throw new TypeError("Expected a site-relative path");
  }
  const url = new URL(path, siteUrl);
  if (url.origin !== siteUrl) throw new TypeError("Unexpected link origin");
  return url.href;
}

// An existing checkout must come back to the host with the user's HttpOnly cookie.
// A request can select an allowlisted origin, but never supply a destination URL.
export function sessionOrigin(requestOrigin: string, active: string = siteUrl) {
  if (active === productionOrigin && (requestOrigin === previousOrigin || requestOrigin === wwwOrigin)) {
    return requestOrigin === previousOrigin ? previousOrigin : wwwOrigin;
  }
  return active;
}
