import type { Locale } from "@/lib/core";

export type Consent = "essential" | "analytics" | "marketing";
export function browserConsent(): Consent | undefined {
  if (typeof document === "undefined") return undefined;
  const value = document.cookie.match(/(?:^|;\s*)pawstory_consent=(essential|analytics|marketing)(?:;|$)/)?.[1];
  return value as Consent | undefined;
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
      if (value) cached[field] = value.slice(0, 70);
    }
    sessionStorage.setItem("pawstory_attribution", JSON.stringify(cached));
  } catch { /* Browser storage can be disabled. */ }
}

export function browserAttribution() {
  try { return JSON.parse(sessionStorage.getItem("pawstory_attribution") ?? "{}") as Record<string, string>; }
  catch { return {}; }
}

export function track(event: string, locale: Locale, properties: Record<string, string> = {}) {
  if (!["analytics", "marketing"].includes(browserConsent() ?? "")) return;
  const data = JSON.stringify({ event, locale, properties, attribution: browserAttribution() });
  void fetch("/api/analytics", {
    method: "POST", body: data, headers: { "Content-Type": "application/json" }, keepalive: true,
  }).catch(() => {});
}
