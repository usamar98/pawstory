import type { MetadataRoute } from "next";
import { locales } from "../lib/core";
import { publicUrl } from "../lib/marketing/seo";

const privateSegments = ["admin", "create", "checkout", "orders", "recover", "comic", "uploads"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{
      userAgent: "*",
      allow: ["/", "/api/share/"],
      disallow: ["/api/", "/admin", ...locales.flatMap((locale) => privateSegments.map((segment) => `/${locale}/${segment}`))],
    }],
    sitemap: publicUrl("/sitemap.xml"),
  };
}
