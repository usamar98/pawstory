import { rootLocation } from "@/lib/domain-routing";

export function GET(request: Request) {
  const location = rootLocation(request.headers.get("cookie"), new URL(request.url).search);
  return new Response(null, { status: 307, headers: {
    Location: location, "Cache-Control": "private, no-store", Vary: "Cookie",
  } });
}
