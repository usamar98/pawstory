import type { Locale } from "@/lib/core";
import { apexOrigin } from "@/lib/brand";
import { browserConsent } from "./consent";
import { deliverPixel } from "./meta-pixel";
export { browserConsent, type Consent } from "./consent";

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
    try {
      for (const key of Object.keys(sessionStorage)) if (key.startsWith("pawstory_pixel:")) sessionStorage.removeItem(key);
    } catch { /* Storage is optional. */ }
    return;
  }
  const click = publicPage && new URLSearchParams(location.search).get("fbclid");
  if (click && /^[\w-]{8,400}$/.test(click) && !document.cookie.split(";").some(v => v.trim().startsWith("_fbc=") && v.endsWith("." + click))) write("_fbc", "fb.1." + Date.now() + "." + click);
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
  const data = JSON.stringify({ event, locale, properties, projectId, attribution: browserAttribution() });
  void fetch("/api/analytics", {
    method: "POST", body: data, headers: { "Content-Type": "application/json" }, keepalive: true,
  }).then(async response => {
    if (event === "cover_ready" && response.status === 200) await deliverPixel((await response.json()).events);
  }).catch(() => {});
}
