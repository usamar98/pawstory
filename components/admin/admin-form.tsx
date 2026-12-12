"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";

const messages: Record<string, string> = {
  invalid: "Check the form values and try again.",
  limited: "Too many requests. Wait a few minutes before trying again.",
  unavailable: "The admin service is temporarily unavailable.",
  stale: "These values changed while you were editing. Review the latest settings and try again.",
  jobNotRetryable: "This job can no longer be retried. Refresh the failure list before taking action.",
};

type AdminAction = "login" | "logout" | "limits" | "theme" | "retry" | "ad-spend";

export function AdminForm({ action, label, children, compact }: {
  action: AdminAction;
  label: string;
  children?: ReactNode;
  compact?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const sessionAction = action === "login" || action === "logout";
  const endpoint = sessionAction ? "/api/admin/session" : "/api/admin/control";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    setFailed(false);

    try {
      const fields = Object.fromEntries(new FormData(form));
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "same-origin",
        referrerPolicy: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, action }),
      });

      if (response.ok) {
        if (sessionAction) form.reset();
        if (!sessionAction) setMessage(action === "retry" ? "Retry queued." : "Saved.");
        router.refresh();
        return;
      }

      const result = await response.json().catch(() => null) as { error?: string } | null;
      const reason = result?.error ?? "unavailable";
      setFailed(true);
      setMessage(reason === "unauthorized"
        ? (action === "login" ? "The email or access token did not match." : "Sign in again to continue.")
        : messages[reason] ?? messages.unavailable);
      if (reason === "stale" || (reason === "unauthorized" && !sessionAction)) router.refresh();
    } catch {
      setFailed(true);
      setMessage(messages.unavailable);
    } finally {
      if (action === "login") {
        const secret = form.elements.namedItem("secret");
        if (secret instanceof HTMLInputElement) secret.value = "";
      }
      setBusy(false);
    }
  }

  return (
    <form method="post" action={endpoint} onSubmit={submit} className={compact ? "admin-form admin-form-compact" : "admin-form"}>
      {children}
      <button className={compact ? "admin-button admin-button-secondary" : "admin-button"} disabled={busy} type="submit">{busy ? "Working…" : label}</button>
      {message && <p className={`admin-form-message${failed ? " admin-error" : ""}`} role={failed ? "alert" : "status"}>{message}</p>}
    </form>
  );
}
