import { offers, siteUrl, type Locale } from "@/lib/core";
import { movieTiers } from "../marketing/movie-plans";
import { pixelPath, privateSurface, type BrowserEvent } from "../marketing/meta-events";
import { browserConsent } from "./consent";

export { pixelPath, privateSurface };

declare global {
  interface Window {
    pawstoryPixel?: (event: BrowserEvent["name"], data: BrowserEvent["data"], eventID: string) => void;
    fbq?: (command: "consent", state: "revoke") => void;
  }
}

let pixel: string | undefined;
let lastPage: string | undefined;
let privateDocument = false;
const seen = new Set<string>();

function safeSdkPage() {
  if (privateDocument || privateSurface(location.pathname) || location.hash) return false;
  if (location.search && !/^\?fbclid=[\w-]{8,400}$/.test(location.search)) return false;
  if (!document.referrer) return true;
  const source = new URL(document.referrer);
  return source.origin === siteUrl && !source.search && !source.hash && !privateSurface(source.pathname);
}

// An SDK in the studio could inspect photos, form fields and token-bearing
// locations. Use the Pixel's image transport there with an allowlisted URL,
// no referrer and the same event ID (wire parameter eid) as the server.
async function privateBeacon(id: string, event: BrowserEvent) {
  const query = new URLSearchParams({ id, ev: event.name, eid: event.id, dl: siteUrl + event.path });
  for (const [key, value] of Object.entries(event.data ?? {})) {
    query.set("cd[" + key + "]", Array.isArray(value) ? JSON.stringify(value) : String(value));
  }
  const fbp = document.cookie.match(/(?:^|;\s*)_fbp=(fb\.\d{1,2}\.\d{13}\.\d{1,25})(?:;|$)/)?.[1];
  const fbc = document.cookie.match(/(?:^|;\s*)_fbc=(fb\.\d{1,2}\.\d{13}\.[\w-]{8,500})(?:;|$)/)?.[1];
  if (fbp) query.set("fbp", fbp);
  if (fbc) query.set("fbc", fbc);
  // keepalive survives navigation. Never wait indefinitely on an ad blocker.
  await Promise.race([
    fetch("https://www.facebook.com/tr/?" + query, {
      mode: "no-cors", credentials: "include", referrerPolicy: "no-referrer", keepalive: true, cache: "no-store",
    }),
    new Promise(resolve => setTimeout(resolve, 350)),
  ]);
}

export async function deliverPixel(events?: BrowserEvent[]) {
  try {
    const id = pixel;
    if (!id || !events?.length || location.origin !== siteUrl || browserConsent() !== "marketing") return;
    await Promise.all(events.map(async event => {
      if (seen.has(event.id)) return;
      const key = "pawstory_pixel:" + event.id;
      if (event.name === "InitiateCheckout") {
        try {
          if (sessionStorage.getItem(key)) return;
          sessionStorage.setItem(key, "1");
        } catch { /* In-memory suppression still applies. */ }
      }
      seen.add(event.id);
      if (safeSdkPage() && event.path === location.pathname && window.pawstoryPixel) {
        window.pawstoryPixel(event.name, event.data ?? {}, event.id);
      } else {
        window.fbq?.("consent", "revoke");
        await privateBeacon(id, event);
      }
    }));
  } catch { /* Marketing cannot block payment or product delivery. */ }
}

export function pixelPageView(id: string | undefined, locale: Locale, pathname: string, enabled = !!id) {
  pixel = id;
  const page = pixelPath(locale, pathname);
  privateDocument ||= privateSurface(pathname);
  if (!enabled || !page || browserConsent() !== "marketing") {
    lastPage = undefined;
    window.fbq?.("consent", "revoke");
    return;
  }
  if ((id && location.origin !== siteUrl) || location.pathname !== pathname || page === lastPage) return;
  lastPage = page;
  const query = new URLSearchParams(location.search);
  const selected = query.get("offer");
  const tier = page === `/${locale}/pet-video-maker` ? movieTiers.find(tier => tier === query.get("tier")) : undefined;
  const offer = offers.find(o => o === selected);
  const body = JSON.stringify({ event: "pixel_navigation", locale, path: page, properties: { offer, tier }, attribution: {},
    navigationId: crypto.randomUUID() });
  // Server checks the HttpOnly admin cookie and consent before either channel.
  void fetch("/api/analytics", {
    method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true,
  }).then(async response => {
    if (response.status === 200) await deliverPixel((await response.json()).events);
  }).catch(() => {});
}
