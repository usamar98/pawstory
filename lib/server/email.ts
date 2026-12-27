import "server-only";
import { publicUrl } from "@/lib/brand";
import { brandName, isLocale, languageTags, type Locale } from "@/lib/core";
import { guide } from "@/lib/guide-copy";
import { phrase } from "@/lib/messages";
import { requireSetting, setting } from "./config";
import { db } from "./db";
import { orderTerms } from "./order-offer";
import { edition } from "./regional-locale";
import { issueOrderToken } from "./security";

type MailKind = "confirmation" | "completion" | "recovery" | "video";
type QueueOrder = {
  id: string; email: string; locale: Locale; consent_at: string;
  total_cents: number | null; subtotal_cents: number; currency: string;
};

function escape(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}

export function senderAddress(configured: string) {
  // Preserve the verified mailbox whether EMAIL_FROM includes a display name or not.
  const mailbox = (configured.match(/^[^<>\r\n]*<([^<>\r\n]+)>$/)?.[1] ?? configured).trim();
  if (!/^[^@<>\s,]+@[^@<>\s,]+$/.test(mailbox)) throw new Error("Invalid sender mailbox");
  return `${brandName} <${mailbox}>`;
}

export async function sendOrderEmail(kind: MailKind, order: QueueOrder, language: Locale, queueId = order.id) {
  if (!isLocale(language)) throw new Error("Invalid order locale");
  const termsOfSale = await orderTerms(order.id);
  const offer = termsOfSale.offer;
  const movieComic = offer === "video" && termsOfSale.extras?.comic;
  const locale = edition(language, termsOfSale);
  const t = (key: Parameters<typeof phrase>[1]) => phrase(locale, key);
  const token = await issueOrderToken(order.id, `mail-${kind}-${queueId}`);
  const url = publicUrl(`/${locale}/recover#${token}`);
  const title = movieComic ? "bundleTitle" : offer === "video" ? "videoOrder" : offer === "comic" ? "comicOrder" : "orderTitle";
  const subject = `${brandName} · ${t(kind === "video" ? "videoReady" : kind === "completion" ? "delivered" : title)}`;
  const heading = t(kind === "video" ? "videoReady" : kind === "completion" ? "delivered" : kind === "recovery" ? "openOrder" : title);
  const intro = t(kind === "video" ? "videoReadyEmail" : kind === "completion" ? movieComic || offer === "comic" ? "comicReady" : "deliveredEmail"
    : kind === "recovery" ? "openOrder" : movieComic ? "movieComicConfirm" : offer === "video" ? "soloConfirm" : offer === "comic" ? "comicConfirm" : "confirmEmail");
  const support = setting("SUPPORT_EMAIL");
  const terms = publicUrl(`/${locale}/legal/terms`);
  const refunds = publicUrl(`/${locale}/legal/refunds`);
  const total = new Intl.NumberFormat(languageTags[locale], { style: "currency", currency: order.currency.toUpperCase() })
    .format((order.total_cents ?? order.subtotal_cents) / 100);
  const consent = kind === "confirmation" ? `${new Date(order.consent_at).toISOString()} · ${t(offer === "video" && !movieComic ? "videoConsent" : "payConsent")}` : "";
  const paragraphs = [intro, ...(kind === "video" || kind === "completion" ? [guide(locale, "emailGift")] : []), ...(kind === "confirmation" ? [total, consent] : [])];
  const text = [brandName, heading, ...paragraphs, url, t("linkExpires"), `${t("terms")} — ${terms}`,
    `${t("refunds")} — ${refunds}`, support].filter(Boolean).join("\n\n");
  const html = `<!doctype html><html lang="${languageTags[locale]}"><body style="margin:0;background:#fff8eb;color:#29221e;font:16px Arial,sans-serif">
<div style="max-width:550px;margin:auto;padding:34px 22px"><p style="font-weight:bold;color:#963326">${escape(brandName)}</p>
<h1 style="font:36px Georgia,serif;margin:10px 0 20px">${escape(heading)}</h1>
${paragraphs.map((part) => `<p style="line-height:1.55">${escape(part)}</p>`).join("")}
<p style="margin:24px 0"><a href="${escape(url)}" style="background:#a73323;color:white;border-radius:7px;padding:11px 18px;display:inline-block;text-decoration:none;font-weight:bold">${escape(t("openOrder"))}</a></p>
<p style="font-size:14px;line-height:1.5">${escape(t("linkExpires"))}</p>
<p style="font-size:14px"><a href="${escape(terms)}">${escape(t("terms"))}</a> · <a href="${escape(refunds)}">${escape(t("refunds"))}</a>${support ? ` · <a href="mailto:${escape(support)}">${escape(t("contact"))}</a>` : ""}</p>
</div></body></html>`;
  await deliverEmail(order.email, subject, text, html, `pawstory/${kind}/${queueId}`, support);
}

export async function sendAdminResetEmail(to: string, locale: Locale, token: string, minutes: number, requestId: string) {
  const url = publicUrl(`/${locale}/admin/reset#${token}`);
  const subject = `Reset your ${brandName} founder password`;
  const instructions = `This link works once and expires in ${minutes} minutes. Only the most recent link works.`;
  const ignore = "If you didn’t request this, you can ignore this email. Your password will stay the same.";
  const text = [subject, url, instructions, ignore].join("\n\n");
  const html = `<!doctype html><html lang="en"><body style="font:16px/1.6 Arial,sans-serif;color:#29221e;background:#fff8eb">
<div style="max-width:520px;margin:auto;padding:32px 20px">
<p style="font-weight:bold;color:#963326">${escape(brandName)}</p>
<h1 style="font:32px Georgia,serif">Reset your founder password</h1>
<p>${instructions}</p>
<p><a href="${escape(url)}" style="display:inline-block;padding:12px 18px;background:#a73323;color:white;font-weight:bold;text-decoration:none;border-radius:7px">Choose a new password</a></p>
<p>${ignore}</p>
<p style="overflow-wrap:anywhere;font-size:13px">If the button doesn’t work, copy this private link into your browser.<br>${escape(url)}</p>
</div></body></html>`;
  await deliverEmail(to, subject, text, html, `pawstory/admin-reset/${requestId}`);
}

async function deliverEmail(to: string, subject: string, text: string, html: string, idempotencyKey: string, replyTo?: string) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${requireSetting("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({ from: senderAddress(requireSetting("EMAIL_FROM")), to: [to], subject, text, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
    signal: AbortSignal.timeout(9000),
  });
  if (!response.ok) throw new Error(`Email API status ${response.status}`);
}

const selection = "id,email,locale,consent_at,total_cents,subtotal_cents,currency";
const nextAttempt = () => new Date(Date.now() + 5 * 60_000).toISOString();

export async function sendFilmEmail(orderId: string, receipt: number) {
  const { data, error } = await db().from("orders").select(selection)
    .eq("id", orderId).eq("is_admin_test", false).not("paid_at", "is", null)
    .in("status", ["paid", "generating", "completed", "generation_failed"]).maybeSingle();
  if (error) throw error;
  if (!data) return;
  await sendOrderEmail("video", data as QueueOrder, data.locale as Locale, String(receipt));
  const terms = await orderTerms(orderId);
  if (terms.offer === "video" && !terms.extras?.comic) {
    // A film has no book job to finalize the order. Mark delivery together
    // with the mail receipt so the comic email queue cannot pick it up.
    const now = new Date().toISOString();
    const { error: updateError } = await db().from("orders")
      .update({ status: "completed", completed_at: now, email_sent_at: now, updated_at: now })
      .eq("id", orderId).eq("status", "paid").eq("is_admin_test", false);
    if (updateError) throw updateError;
  }
}

async function runOrderMail(kind: "confirmation" | "completion") {
  const status = kind === "confirmation" ? "paid" : "completed";
  const sent = kind === "confirmation" ? "confirmation_sent_at" : "email_sent_at";
  const attempt = kind === "confirmation" ? "confirmation_attempt_after" : "email_attempt_after";
  const now = new Date().toISOString();
  const { data, error } = await db().from("orders").select("id").eq("status", status)
    .eq("is_admin_test", false).is(sent, null).lte(attempt, now).order(attempt).limit(8);
  if (error) throw error;
  for (const { id } of data) {
    try {
      const { data: order, error: lockError } = await db().from("orders").update({ [attempt]: nextAttempt() })
        .eq("id", id).eq("status", status).eq("is_admin_test", false).is(sent, null).lte(attempt, now).select(selection).maybeSingle();
      if (lockError) throw lockError;
      if (!order) continue;
      await sendOrderEmail(kind, order as QueueOrder, order.locale as Locale);
      const { error: saveError } = await db().from("orders").update({ [sent]: new Date().toISOString() }).eq("id", id).is(sent, null);
      if (saveError) throw saveError;
    } catch (error) {
      console.error(brandName + " order email retry queued", kind, error instanceof Error ? error.name : "DatabaseError");
    }
  }
}

async function runRecoveryMail() {
  const now = new Date().toISOString();
  const { data: requests, error } = await db().from("order_recovery_requests").select("id")
    .is("processed_at", null).lte("attempt_after", now).order("created_at").limit(6);
  if (error) throw error;
  for (const { id } of requests) {
    try {
      const { data: pending, error: lockError } = await db().from("order_recovery_requests").update({ attempt_after: nextAttempt() })
        .eq("id", id).is("processed_at", null).lte("attempt_after", now).select("id,email,locale,order_id").maybeSingle();
      if (lockError) throw lockError;
      if (!pending) continue;
      let query = db().from("orders").select(selection).eq("email", pending.email).not("paid_at", "is", null);
      if (pending.order_id) query = query.eq("id", pending.order_id);
      const { data: order, error: orderError } = await query.order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (orderError) throw orderError;
      if (order) {
        const { error: snapshotError } = await db().from("order_recovery_requests").update({ order_id: order.id }).eq("id", id);
        if (snapshotError) throw snapshotError;
        await sendOrderEmail("recovery", order as QueueOrder, pending.locale as Locale, id);
      }
      const { error: completeError } = await db().from("order_recovery_requests")
        .update({ processed_at: new Date().toISOString() }).eq("id", id);
      if (completeError) throw completeError;
    } catch (error) {
      console.error(brandName + " recovery email retry queued", error instanceof Error ? error.name : "DatabaseError");
    }
  }
}

export async function runEmailQueue() {
  if (!setting("RESEND_API_KEY") || !setting("EMAIL_FROM")) return;
  const results = await Promise.allSettled([runOrderMail("confirmation"), runOrderMail("completion"), runRecoveryMail()]);
  for (const result of results) if (result.status === "rejected") console.error(brandName + " email queue unavailable");
}
