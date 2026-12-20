// Production terminates HTTPS at www. The bare domain already redirects there
// at Vercel, so no request header or legacy build setting can invert this.
export const brandName = "MyPawStory";
export const siteUrl = "https://www.mypawstory.app";
export const apexOrigin = "https://mypawstory.app";
export const previousOrigin = "https://pawstory-eosin.vercel.app";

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
export function sessionOrigin(requestOrigin: string) {
  return requestOrigin === previousOrigin ? previousOrigin : siteUrl;
}
