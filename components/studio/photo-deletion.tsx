"use client";

import { useState } from "react";
import { LockKeyhole, Trash2 } from "lucide-react";
import type { Locale } from "@/lib/core";
import { errorText, phrase } from "@/lib/messages";

export function PhotoDeletion({ locale, endpoint, requested, preview, onRequested }: {
  locale: Locale; endpoint: string; requested?: boolean; preview?: boolean; onRequested?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, { method: "DELETE" });
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        setError(result.error || "unavailable");
        return;
      }
      setRemoved(true);
      onRequested?.();
    } catch { setError("network"); }
    finally { setBusy(false); setOpen(false); }
  }

  return <section className="studio-disclosure">
    <LockKeyhole size={16} aria-hidden="true"/>
    <div>
      {requested || removed ? <p role="status">{phrase(locale, "deleteRequested")}</p>
        : <button className="underline underline-offset-4" type="button" onClick={() => setOpen(!open)} aria-expanded={open}>{phrase(locale, "deletePhotos")}</button>}
      {open && <div>
        <p className="mt-2 mb-2">{phrase(locale, preview ? "deletePreviewNote" : "deleteNote")}</p>
        <button type="button" className="site-button secondary" onClick={() => void remove()} disabled={busy}><Trash2 size={15} aria-hidden="true"/>{phrase(locale, busy ? "busy" : "deletePhotos")}</button>
      </div>}
      {error && <p className="studio-error" role="alert">{errorText(locale, error)}</p>}
    </div>
  </section>;
}
