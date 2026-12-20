"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { languageNames, locales, preferredLocale, type Locale } from "@/lib/core";
import { phrase } from "@/lib/messages";

export function LanguagePicker({ locale }: { locale: Locale }) {
  const router = useRouter();
  const pathname = usePathname();
  const [suggestion, setSuggestion] = useState<Locale>();
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (document.cookie.includes("pawstory_locale=")) return;
      const preferred = navigator.languages.map(preferredLocale).find(Boolean);
      if (preferred && preferred !== locale) setSuggestion(preferred);
    });
    return () => cancelAnimationFrame(frame);
  }, [locale]);

  function switchLanguage(value: Locale) {
    document.cookie = `pawstory_locale=${value}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    setSuggestion(undefined);
    const suffix = pathname.split("/").slice(2);
    const preserve = ["create", "pet-video-maker", "orders", "recover", "legal", "share"].includes(suffix[0] ?? "");
    // Preview and recovery identifiers and other private URLs are not carried through language changes.
    const safe = preserve && (["legal", "share", "orders"].includes(suffix[0]) || suffix.length === 1);
    router.push(`/${value}${safe ? "/" + suffix.join("/") : ""}`);
  }
  return <div className="site-language">
    <label className="site-language-field">
      <Languages size={18} aria-hidden="true" />
      <span className="sr-only">{phrase(locale, "language")}</span>
      <select value={locale} aria-label={phrase(locale, "language")} onChange={(event) => switchLanguage(event.target.value as Locale)}>
        {locales.map((code) => <option key={code} value={code}>{languageNames[code]}</option>)}
      </select>
      <span className="site-language-code" aria-hidden="true">{locale === "pt-br" ? "PT" : locale.toUpperCase()}</span>
    </label>
    {suggestion && <button className="site-language-suggestion" type="button" onClick={() => switchLanguage(suggestion)}>
      {phrase(locale, "suggest")} {languageNames[suggestion]}
    </button>}
  </div>;
}
