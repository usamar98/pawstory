"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useReducedMotion, motion } from "framer-motion";
import type { Locale } from "@/lib/core";
import { phrase } from "@/lib/messages";
import { pixelPageView } from "@/lib/client/meta-pixel";
import { browserConsent, rememberAttribution, syncMarketing, track, type Consent } from "@/lib/client/analytics";

export function Preferences({ locale, marketingEnabled, pixelId }: { locale: Locale; marketingEnabled: boolean; pixelId?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const reducedMotion = useReducedMotion();
  const privatePath = /^\/[^/]+\/(create|gift|orders|recover|admin|share)(\/|$)/.test(pathname);

  const creator = /^\/[^/]+\/(create|pet-video-maker)$/.test(pathname);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("pawstory:cookie-preferences", show);
    const timer = window.setTimeout(() => {
      const saved = browserConsent();
      const recheck = marketingEnabled && saved === "marketing" && !/(?:^|;\s*)pawstory_meta_consent=v2(?:;|$)/.test(document.cookie);
      if ((!privatePath || creator) && (!saved || recheck)) setOpen(true);
    }, 1800);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pawstory:cookie-preferences", show);
    };
  }, [privatePath, creator, marketingEnabled]);

  useEffect(() => {
    syncMarketing(marketingEnabled, !privatePath || creator);
    pixelPageView(pixelId, locale, pathname, marketingEnabled);
    if (privatePath) return;
    rememberAttribution(pathname);
    track("landing_viewed", locale);
  }, [locale, pathname, privatePath, creator, marketingEnabled, pixelId]);

  function choose(value: Consent) {
    const previous = browserConsent();
    document.cookie = `pawstory_consent=${value}; Path=/; Max-Age=15552000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    document.cookie = `pawstory_meta_consent=${value === "marketing" ? "v2" : ""}; Path=/; Max-Age=${value === "marketing" ? 15552000 : 0}; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    setOpen(false);
    syncMarketing(marketingEnabled, !privatePath || creator);
    pixelPageView(pixelId, locale, pathname, marketingEnabled);
    if (previous === "marketing" && value !== "marketing") {
      void fetch("/api/analytics", { method: "DELETE", keepalive: true }).catch(() => {});
    }
    if (value === "essential") {
      try { sessionStorage.removeItem("pawstory_attribution"); } catch { /* Storage is optional. */ }
    } else {
      rememberAttribution(pathname);
      if (!privatePath) track("landing_viewed", locale);
    }
  }

  if (!open || (privatePath && !creator)) return null;
  return <motion.aside
    aria-labelledby="consent-title"
    className="site-consent"
    initial={reducedMotion ? false : { opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.2 }}
  >
    <p id="consent-title"><strong>{phrase(locale, "cookiesTitle")}</strong></p>
    <p>{phrase(locale, "cookiesBody")} {marketingEnabled && <>{phrase(locale, "metaOptIn")} <a href={`/${locale}/legal/cookies`} target="_blank" rel="noopener noreferrer">{phrase(locale, "cookies")}</a></>}</p>
    <div className="site-consent-actions">
      <button type="button" onClick={() => choose("essential")}>{phrase(locale, "essentials")}</button>
      <button type="button" onClick={() => choose("analytics")}>{phrase(locale, "analytics")}</button>
      <button type="button" onClick={() => choose("marketing")}>{phrase(locale, "allCookies")}</button>
    </div>
  </motion.aside>;
}
