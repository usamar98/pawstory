"use client";

import { Copy, Gift, Share2 } from "lucide-react";
import { useState } from "react";
import type { Locale } from "@/lib/core";
import type { GiftState } from "@/lib/gift";
import { guide, type GuideLabel } from "@/lib/guide-copy";
import { phrase } from "@/lib/messages";

export function giftDate(locale: Locale, date: number) {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function SendGift({ locale, id, admin, bundle }: { locale: Locale; id: string; admin: boolean; bundle: boolean }) {
  const g = (key: GuideLabel) => guide(locale, key);
  const [data, setData] = useState<GiftState>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = data?.token ? location.origin + "/" + locale + "/gift#" + data.token : "";

  async function update(method: "GET" | "POST" | "DELETE") {
    if (busy) return;
    setBusy(true);
    setError(false);
    setCopied(false);
    try {
      const res = await fetch("/api/orders/" + id + "/gift", { method, cache: "no-store" });
      if (!res.ok) throw Error();
      const value = await res.json() as GiftState;
      setData(method === "DELETE" && data ? { ...data, token: undefined, expires: undefined } : value);
    } catch { setError(true); }
    finally { setBusy(false); }
  }

  return <section className="studio-card story-sender">
    {!data ? <button type="button" className="site-button secondary" disabled={busy} onClick={() => void update("GET")}>
      <Gift size={17}/>{g("gift")}
    </button> : <>
      <h2><Gift size={21}/> {g("gift")}</h2>
      <p>{admin ? g("adminOnly") : g("access")}</p>
      {data.message && <blockquote className="studio-dedication">{data.message}</blockquote>}
      {data.expires && <p>{g("expiresLink").replace("{date}", giftDate(locale, data.expires))}</p>}
      {data.filmUntil ? <p>{g("expires").replace("{date}", giftDate(locale, data.filmUntil))}</p> : bundle && <p>{g("onlyBook")}</p>}
      {url && data.filmUntil && !data.includesFilm && <p>{g("newFilm")}</p>}
      {url && <input className="studio-copy-input" id="gift-url" aria-label={g("gift")} readOnly value={url} onFocus={e => e.currentTarget.select()}/>}
      <div className="studio-actions">
        {!url && <button type="button" className="site-button" disabled={busy || (!data.book && !data.filmUntil)} onClick={() => void update("POST")}>{g("createLink")}</button>}
        {url && <>
          <button type="button" className="site-button" disabled={busy} onClick={async () => {
            try { await navigator.clipboard.writeText(url); setCopied(true); }
            catch { document.getElementById("gift-url")?.focus(); }
          }}><Copy size={16}/>{phrase(locale, copied ? "copied" : "copy")}</button>
          <a className="site-button secondary" target="_blank" rel="noreferrer" href={url}>{g("open")}</a>
          {!admin && !!navigator.share && <button type="button" className="site-button secondary" disabled={busy}
            onClick={() => void navigator.share({ title: g("wrapped"), url }).catch(() => {})}><Share2 size={16}/>{g("share")}</button>}
          <button type="button" className="site-button quiet" disabled={busy} onClick={() => void update("DELETE")}>{g("revoke")}</button>
        </>}
      </div>
    </>}
    {busy && <p role="status">{phrase(locale, "busy")}</p>}
    {error && <p className="studio-error" role="alert">{phrase(locale, "network")}</p>}
  </section>;
}
