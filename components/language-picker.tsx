"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { languageNames, languageTags, locales, preferredLocale, type Locale } from "@/lib/core";
import { languagePath } from "@/lib/marketing/landing-paths";
import { phrase } from "@/lib/messages";

export function LanguagePicker({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [suggestion, setSuggestion] = useState<Locale>();
  const code = languageTags[locale].split("-")[0] === "es" ? languageTags[locale] : locale.split("-")[0];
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
    router.push(languagePath(locale, value, location));
  }
  return <div className="site-language">
    <label className="site-language-field">
      <Languages size={18} aria-hidden="true" />
      <span className="sr-only">{phrase(locale, "language")}</span>
      <select value={locale} aria-label={phrase(locale, "language")} onChange={(event) => switchLanguage(event.target.value as Locale)}>
        {locales.map((code) => <option key={code} value={code} lang={languageTags[code]}>{languageNames[code]}</option>)}
      </select>
      <span className="site-language-code" aria-hidden="true">{code.toUpperCase()}</span>
    </label>
    {suggestion && <button className="site-language-suggestion" type="button" onClick={() => switchLanguage(suggestion)}>
      {phrase(locale, "suggest")} {languageNames[suggestion]}
    </button>}
  </div>;
}
