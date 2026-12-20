import { NextResponse, type NextRequest } from "next/server";
import { siteUrl } from "./lib/brand";
import { domainDestination } from "./lib/domain-routing";

export function proxy(request: NextRequest) {
  const preview = process.env.VERCEL_ENV === "preview";
  const target = !preview && domainDestination(request);
  if (target) {
    const response = NextResponse.redirect(target, 308);
    if (request.nextUrl.pathname === "/") {
      response.headers.set("Cache-Control", "private, no-store");
      response.headers.set("Vary", "Cookie");
    }
    return response;
  }
  const response = NextResponse.next();
  // Do not index aliases while waiting for DNS, or any preview deployment.
  if (preview || request.nextUrl.origin !== siteUrl) response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: ["/((?!api/|_next/|favicon.ico).*)"],
};
