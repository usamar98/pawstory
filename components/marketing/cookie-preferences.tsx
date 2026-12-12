"use client";

export function CookiePreferences({ label }: { label: string }) {
  return <button className="ps-button ps-button-outline" type="button" onClick={() => window.dispatchEvent(new Event("pawstory:cookie-preferences"))}>{label}</button>;
}
