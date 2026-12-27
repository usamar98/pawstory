import type { NextConfig } from "next";

const privateHeaders = [
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
  { key: "Cache-Control", value: "private, no-store" },
  { key: "Referrer-Policy", value: "no-referrer" },
];

const motionFiles = [
  "./lib/generation/film-decoder.mjs", "./lib/generation/motion-frames/*.jpg",
  "./node_modules/@ffmpeg/core/package.json", "./node_modules/@ffmpeg/core/dist/umd/ffmpeg-core.*",
];

const config: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/api/webhooks/fal-preview": ["./lib/generation/fonts/**/*"],
    "/api/preview": ["./lib/generation/fonts/**/*"],
    "/api/cron": ["./lib/generation/fonts/**/*", ...motionFiles],
    "/api/video/film": motionFiles,
    "/api/gift": ["./lib/generation/book-frames/*"],
    "/api/orders/*/asset": ["./lib/generation/book-frames/*"],
  },
  serverExternalPackages: ["fontkit"],
  async headers() {
    return [
      { source: "/:path*", headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
      ] },
      { source: "/api/:path*", headers: privateHeaders },
      { source: "/:locale/:privatePath(create|gift|orders|recover|admin|checkout|comic|uploads)/:path*", headers: privateHeaders },
      { source: "/:locale/share/:path*", headers: privateHeaders },
    ];
  },
};

export default config;
