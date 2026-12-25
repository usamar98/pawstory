import { randomUUID } from "node:crypto";
import { isLocale } from "@/lib/core";
import { marketingNavigation } from "@/lib/server/meta";
import { siteUrl } from "@/lib/brand";
import { browserPixelId } from "@/lib/server/meta";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", Vary: "Cookie" };
  const cookies = request.headers.get("cookie") ?? "";
  const pixel = browserPixelId();
  if (!pixel || new URL(request.url).origin !== siteUrl || /(?:^|;\s*)pawstory_admin_session=/.test(cookies)
    || !/(?:^|;\s*)pawstory_consent=marketing(?:;|$)/.test(cookies)) {
    return new Response(null, { status: 204, headers });
  }
  const locale = new URL(request.url).searchParams.get("locale");
  if (locale && isLocale(locale)) {
    const id = randomUUID();
    return marketingNavigation(request, undefined, locale, "/" + locale, id)
      .then(() => redirect(pixel, headers, "/" + locale, id));
  }
  return redirect(pixel, headers, "");
}

function redirect(pixel: string, headers: Record<string, string>, path: string, id?: string) {
  const url = new URL("https://www.facebook.com/tr/");
  url.search = new URLSearchParams({ id: pixel, ev: "PageView", dl: siteUrl + path, noscript: "1", ...(id && { eid: id }) }).toString();
  return new Response(null, { status: 302, headers: { ...headers, Location: url.href } });
}
