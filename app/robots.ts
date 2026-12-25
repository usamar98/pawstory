import type { MetadataRoute } from "next";
import { locales } from "../lib/core";
import { publicUrl } from "../lib/brand";

const privateSegments = ["admin", "create", "gift", "checkout", "orders", "recover", "comic", "uploads"];
const privatePaths = ["/admin", ...locales.flatMap((locale) => privateSegments.map((segment) => `/${locale}/${segment}`))];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{
      userAgent: "*",
      allow: ["/", "/api/share/"],
      // No prefix match on public slugs such as /es/comic-superheroe-mascota.
      disallow: ["/api/", ...privatePaths.flatMap((path) => [path + "$", path + "/", path + "?"])],
    }],
    sitemap: publicUrl("/sitemap.xml"),
  };
}
