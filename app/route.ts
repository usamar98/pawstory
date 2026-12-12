import { isLocale } from "@/lib/core";

export function GET(request: Request) {
  const choice = request.headers.get("cookie")?.match(/(?:^|;\s*)pawstory_locale=([a-z-]+)(?:;|$)/)?.[1];
  const locale = choice && isLocale(choice) ? choice : "en";
  return new Response(null, { status: 307, headers: { Location: `/${locale}`, "Cache-Control": "private, no-store" } });
}
