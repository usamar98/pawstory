import { siteUrl } from "@/lib/brand";
import { browserPixelId } from "@/lib/server/meta";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", Vary: "Cookie" };
  const cookies = request.headers.get("cookie") ?? "";
  const pixel = browserPixelId();
  if (!pixel || new URL(request.url).origin !== siteUrl || /(?:^|;\s*)pawstory_admin_session=/.test(cookies)
    || !/(?:^|;\s*)pawstory_consent=marketing(?:;|$)/.test(cookies)) {
    return new Response(null, { status: 204, headers });
  }
  const url = new URL("https://www.facebook.com/tr/");
  url.search = new URLSearchParams({ id: pixel, ev: "PageView", dl: siteUrl, noscript: "1" }).toString();
  return new Response(null, { status: 302, headers: { ...headers, Location: url.href } });
}
