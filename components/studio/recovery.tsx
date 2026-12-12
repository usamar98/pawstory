"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";
import { type Locale } from "@/lib/core";
import { errorText, phrase } from "@/lib/messages";

export function Recovery({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const token = location.hash.slice(1);
    if (!token) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setChecking(true);
      try {
        const response = await fetch("/api/recover", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ locale, token }), signal: controller.signal,
        });
        const result = await response.json() as { url?: string; error?: string };
        if (controller.signal.aborted) return;
        if (!response.ok || !result.url) {
          if (response.status === 404) history.replaceState(null, "", location.pathname);
          setError(result.error || "unavailable");
          return;
        }
        history.replaceState(null, "", location.pathname);
        router.replace(result.url);
      } catch { if (!controller.signal.aborted) setError("network"); }
      finally { if (!controller.signal.aborted) setChecking(false); }
    }, 0);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [locale, router]);

  async function requestLink(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/recover", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale, email: email.trim() }),
      });
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        setError(result.error || "unavailable");
        return;
      }
      setSent(true);
    } catch { setError("network"); }
    finally { setBusy(false); }
  }

  return <main className="studio-page"><div className="studio-shell narrow">
    <div className="studio-heading"><h1>{phrase(locale, "recovery")}</h1><p>{phrase(locale, "recoverNote")}</p></div>
    {error && <p role="alert" className="studio-error">{errorText(locale, error)}</p>}
    <div className="studio-card">
      {checking ? <p role="status">{phrase(locale, "busy")}</p>
        : sent ? <p role="status">{phrase(locale, "recoverSent")}</p>
          : <form onSubmit={requestLink}>
            <label className="studio-field"><span>{phrase(locale, "email")}</span><input type="email" autoComplete="email" maxLength={254} required value={email} onChange={(event) => setEmail(event.target.value)}/></label>
            <div className="studio-actions"><button type="submit" className="site-button" disabled={busy}><Mail size={16} aria-hidden="true"/>{phrase(locale, busy ? "busy" : "sendLink")}</button></div>
          </form>}
    </div>
  </div></main>;
}
