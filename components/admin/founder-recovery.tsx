"use client";

import { KeyRound, MailCheck, CheckCircle } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/core";

type Step = "loading" | "request" | "sent" | "reset" | "done" | "invalid";
const titles: Record<Step, string> = {
  loading: "Password recovery",
  request: "Forgot your password?",
  sent: "Check your email",
  reset: "Choose a new password",
  done: "Password updated",
  invalid: "Link unavailable",
};

export function FounderRecovery({ locale, minimum, maximum }: { locale: Locale; minimum: number; maximum: number }) {
  const [step, setStep] = useState<Step>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const token = useRef("");
  const dashboard = `/${locale}/admin`;

  useEffect(() => {
    // Keep the secret out of requests, persistent storage and the browser history.
    // A mail scanner opening the page cannot consume the link.
    function readLink() {
      const hash = location.hash.slice(1);
      if (hash) history.replaceState(history.state, "", location.pathname);
      token.current = /^[\w-]{43}$/.test(hash) ? hash : "";
      setStep(token.current ? "reset" : hash ? "invalid" : "request");
      setError("");
    }
    const timer = setTimeout(readLink, 0);
    window.addEventListener("hashchange", readLink);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", readLink);
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || (step !== "request" && step !== "reset")) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const password = String(values.get("password") ?? "");
    const confirmPassword = String(values.get("confirmPassword") ?? "");
    const lengthMessage = `Choose a password with ${minimum} to 128 characters.`;
    if (step === "reset" && password !== confirmPassword) return setError("The passwords don’t match. Try again.");
    const length = [...password.normalize("NFC")].length;
    if (step === "reset" && (length < minimum || length > 128 || !password.trim())) return setError(lengthMessage);

    setBusy(true);
    setError("");
    try {
      const payload = step === "request"
        ? { action: step, email: String(values.get("email")).trim(), locale }
        : { action: step, token: token.current, password, confirmPassword };
      const response = await fetch("/api/admin/password-reset", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
        referrerPolicy: "same-origin", cache: "no-store",
      });
      const result = await response.json();
      if (response.ok && result.ok) {
        token.current = "";
        form.reset();
        setStep(step === "request" ? "sent" : "done");
      } else if (result.error === "invalidLink") {
        token.current = "";
        form.reset();
        setStep("invalid");
      } else if (response.status === 429) {
        setError("Too many attempts. Please wait before trying again.");
      } else if (result.error === "invalid" && step === "request") {
        setError("Enter a valid email address.");
      } else if (result.error === "passwordMatchesSetupCode") {
        setError("Choose a password different from your setup code.");
      } else if (result.error === "passwordLength") {
        setError(lengthMessage);
      } else {
        setError("Password recovery is temporarily unavailable. Please try again later.");
      }
    } catch {
      setError("Couldn’t reach MyPawStory. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const Icon = step === "sent" ? MailCheck : step === "done" ? CheckCircle : KeyRound;
  return <section className="admin-panel admin-recovery" aria-labelledby="reset-title">
    <Icon className="admin-reset-icon" size={32} aria-hidden="true" />
    <div aria-live="polite">
      <h1 id="reset-title">{titles[step]}</h1>
      {step === "request" && <p>Enter your founder email to get a private password reset link.</p>}
      {step === "sent" && <p>If this email belongs to a registered founder, a link will arrive shortly. Check your spam folder. Only the latest link works, for 30 minutes.</p>}
      {step === "invalid" && <p>This link is incomplete, expired or already used. Open the latest email or request a new link.</p>}
      {step === "done" && <p>Sign in with your new password. Your previous sessions have ended.</p>}
    </div>
    {(step === "request" || step === "reset") && <form key={step} method="post" action="/api/admin/password-reset" className="admin-form" onSubmit={submit}>
      {step === "request" ? <label>Founder email<input name="email" type="email" required maxLength={254} autoComplete="username" /></label>
        : <>
          <label>New password
            <input name="password" type="password" minLength={minimum} maxLength={maximum} autoComplete="new-password" required aria-describedby="password-hint" />
            <small id="password-hint">Use {minimum} to 128 characters.</small>
          </label>
          <label>Confirm new password
            <input name="confirmPassword" type="password" minLength={minimum} maxLength={maximum} autoComplete="new-password" required />
          </label>
        </>}
      <button className="admin-button" type="submit" disabled={busy}>{busy ? "Working…" : step === "reset" ? "Save new password" : "Email me a reset link"}</button>
      {error && <p role="alert" className="admin-form-message admin-error">{error}</p>}
    </form>}
    {(step === "sent" || step === "invalid") && <button className="admin-button admin-button-secondary mt-4" type="button" onClick={() => setStep("request")}>Request a new link</button>}
    <p className="admin-note"><a className="admin-entry-link" href={dashboard}>{step === "done" ? "Sign in" : "Back to sign-in"}</a></p>
  </section>;
}
