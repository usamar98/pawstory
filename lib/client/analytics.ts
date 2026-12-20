import { siteUrl, type Locale } from "@/lib/core";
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
    if (enabled && /(?:^|;\s*)_fb[pc]=/.test(document.cookie)) { write("_fbp", ""); write("_fbc", ""); }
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
  }).then(async response => {
    // An isolated image pixel on public comic pages only. Never load a third-party
    // library into the creator or expose the address bar, query or referrer.
    if (!path || response.status !== 200 || browserConsent() !== "marketing") return;
    const { pixel, id } = await response.json();
    if (!/^\d{5,25}$/.test(pixel) || !id || browserConsent() !== "marketing") return;
    const beacon = new Image();
    beacon.referrerPolicy = "no-referrer";
    beacon.src = "https://www.facebook.com/tr/?" + new URLSearchParams({
      id: pixel, ev: "ViewContent", eid: id, dl: siteUrl + path, noscript: "1",
    });
  }).catch(() => {});
}
