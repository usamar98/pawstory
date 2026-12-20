import type { Locale } from "@/lib/core";
import { apexOrigin } from "@/lib/brand";
import { comicIntent } from "@/lib/marketing/landing-paths";

export type Consent = "essential" | "analytics" | "marketing";
export function browserConsent(): Consent | undefined {
  if (typeof document === "undefined") return undefined;
  const value = document.cookie.match(/(?:^|;\s*)pawstory_consent=(essential|analytics|marketing)(?:;|$)/)?.[1];
  return value as Consent | undefined;
}

export function syncMarketing(enabled: boolean, publicPage: boolean) {
  const allowed = enabled && browserConsent() === "marketing";
  const write = (name: string, value: string) => {
    document.cookie = `${name}=${value}; Path=/; Max-Age=${allowed ? 7776000 : 0}; SameSite=Lax; Secure`;
  };
  if (!allowed) {
    if (/(?:^|;\s*)_fb[pc]=/.test(document.cookie)) {
      // The SDK can set cookies on the parent domain as well as the current host.
      const parent = new URL(apexOrigin).hostname;
      for (const name of ["_fbp", "_fbc"]) {
        write(name, "");
        if (location.hostname.endsWith("." + parent)) {
          document.cookie = `${name}=; Domain=${parent}; Path=/; Max-Age=0; SameSite=Lax; Secure`;
        }
      }
    }
    return;
  }
  if (!/(?:^|;\s*)_fbp=fb\.1\.\d{13}\.\d{1,16}(?:;|$)/.test(document.cookie)) {
    write("_fbp", "fb.1." + Date.now() + "." + crypto.getRandomValues(new Uint32Array(1))[0]);
  }
  const click = publicPage && new URLSearchParams(location.search).get("fbclid");
  if (click && /^[\w-]{8,400}$/.test(click)) write("_fbc", "fb.1." + Date.now() + "." + click);
}

export function rememberAttribution(pathname: string) {
  if (!["analytics", "marketing"].includes(browserConsent() ?? "")) return;
  try {
    const params = new URLSearchParams(location.search);
    const keys = { utm_source: "utm_source", utm_medium: "utm_medium", utm_campaign: "utm_campaign", utm_content: "utm_content", creative: "creative", ref: "referral" };
    const cached = JSON.parse(sessionStorage.getItem("pawstory_attribution") ?? "{}") as Record<string, string>;
    cached.landing ||= pathname;
    for (const [key, field] of Object.entries(keys)) {
      const value = params.get(key);
      if (value && (key !== "ref" || /^[A-Za-z0-9_-]{20,45}$/.test(value))) cached[field] = value.slice(0, 70);
    }
    sessionStorage.setItem("pawstory_attribution", JSON.stringify(cached));
  } catch { /* Browser storage can be disabled. */ }
}

export function browserAttribution() {
  if (!["analytics", "marketing"].includes(browserConsent() ?? "")) return {};
  try { return JSON.parse(sessionStorage.getItem("pawstory_attribution") ?? "{}") as Record<string, string>; }
  catch { return {}; }
}

export function track(event: string, locale: Locale, properties: Record<string, string> = {}, projectId?: string) {
  if (!["analytics", "marketing"].includes(browserConsent() ?? "")) return;
  const path = event === "landing_viewed" && comicIntent(locale, location.pathname) ? location.pathname : undefined;
  const data = JSON.stringify({ event, locale, properties, projectId, path, attribution: browserAttribution() });
  void fetch("/api/analytics", {
    method: "POST", body: data, headers: { "Content-Type": "application/json" }, keepalive: true,
  }).catch(() => {});
}
