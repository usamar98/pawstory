"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Copy, Download, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import type { Locale, Theme } from "@/lib/core";
import { errorText, phrase, themeName, type PhraseKey } from "@/lib/messages";
import { track } from "@/lib/client/analytics";
import { PhotoDeletion } from "./photo-deletion";

type PageData = { number: number; text: string; dialogue: string };
type DeliveredItem = {
  id: string; theme: Theme; title: string | null; pdf: boolean; cover: boolean; square: boolean; story: boolean;
  pages: PageData[]; share?: string;
};
type Snapshot = {
  status: string; progress?: number; stage?: string; removalRequested: boolean; projectId: string; items?: DeliveredItem[];
};
const stages = ["pending","character","story","illustrations","composing","pdf"] as const;
const terminals = ["completed", "generation_failed", "payment_failed", "refunded"];

export function Order({ locale, id, initialStatus, adminTest }: { locale: Locale; id: string; initialStatus: string; adminTest: boolean }) {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [error, setError] = useState("");
  const t = (key: PhraseKey) => phrase(locale, key);

  useEffect(() => {
    const controller = new AbortController();
    let timer: number | undefined;
    async function load() {
      try {
        const response = await fetch(`/api/orders/${id}`, { cache: "no-store", signal: controller.signal });
        const data = await response.json() as Snapshot & { error?: string };
        if (controller.signal.aborted) return;
        if (response.status === 404) { setError("notFound"); return; }
        if (!response.ok) throw new Error();
        setSnapshot(data);
        setError("");
        timer = window.setTimeout(load, data.status === "generation_failed" ? 30_000 : terminals.includes(data.status) ? 60_000 : 9000);
      } catch {
        if (controller.signal.aborted) return;
        setError("network");
        timer = window.setTimeout(load, 15_000);
      }
    }
    void load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [id]);

  const stage = stages.find((value) => value === snapshot?.stage) ?? "pending";
  const status = snapshot?.status ?? initialStatus;
  const waiting = status === "awaiting_payment" || status === "checkout_pending";
  const producing = status === "paid" || status === "generating";
  const finished = status === "completed";
  const heading = error === "notFound" ? "notFound" : finished ? "delivered" : adminTest ? "adminComic" : "orderTitle";
  return <main className="studio-page"><div className={`studio-shell${finished ? "" : " narrow"}`}>
    <div className="studio-heading"><h1>{t(heading)}</h1>{!error && (producing || waiting) && <p>{t(adminTest ? "adminProgress" : "checkpointNote")}</p>}</div>
    {error && <p className="studio-error" role="alert">{errorText(locale, error)}</p>}
    {error === "notFound" ? <Link className="site-button" href={`/${locale}/${adminTest ? "admin" : "recover"}`}>{t(adminTest ? "adminDashboard" : "recovery")}</Link> : <>
      {(waiting || producing) && <section className="studio-card">
        <h2 role="status">{t(waiting ? "awaitingPayment" : stage)}</h2>
        <progress className="studio-progress" value={producing && snapshot ? snapshot.progress : undefined} max={100} aria-label={t(waiting ? "awaitingPayment" : stage)}/>
        {producing && snapshot?.progress !== undefined && <p className="studio-note">{snapshot.progress}%</p>}
      </section>}
      {status === "generation_failed" && <div className="studio-card">
        <p>{t(adminTest ? "adminFailed" : "orderFailed")}</p>
        <Link className="site-button secondary" href={`/${locale}/${adminTest ? "admin#admin-failures" : "legal/contact"}`}>{t(adminTest ? "adminDashboard" : "contact")}</Link>
      </div>}
      {status === "payment_failed" && <div className="studio-card"><p>{t("paymentFailed")}</p>
        <Link className="site-button secondary" href={`/${locale}/create${snapshot ? `?preview=${snapshot.projectId}` : ""}`}>{t("back")}</Link>
      </div>}
      {status === "refunded" && <div className="studio-card"><p>{t("refunded")}</p></div>}
      {finished && !snapshot && <p role="status">{t("busy")}</p>}
      {finished && snapshot?.items?.map((item) => <Comic key={item.id} locale={locale} id={id} item={item}/>)}
      {snapshot && <PhotoDeletion locale={locale} endpoint={`/api/orders/${id}`} requested={snapshot.removalRequested}/>}
    </>}
  </div></main>;
}

function Comic({ item, id, locale }: { item: DeliveredItem; id: string; locale: Locale }) {
  const t = (key: PhraseKey) => phrase(locale, key);
  const [position, setPosition] = useState(0);
  const [slug, setSlug] = useState(item.share);
  const [publishConsent, setPublishConsent] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const page = item.pages[position];
  const title = item.title ?? themeName(locale, item.theme);
  const asset = (kind: string, more = "") => `/api/orders/${id}/asset?item=${item.id}&kind=${kind}${more}`;
  const sharePath = slug ? `/${locale}/share/${slug}` : "";
  const shareUrl = typeof window === "undefined" || !sharePath ? "" : location.origin + sharePath;
  const shareEncoded = encodeURIComponent(shareUrl);

  async function updateShare(publish: boolean) {
    if (publishing || (publish && !publishConsent)) return;
    setPublishing(true);
    setError("");
    try {
      const response = await fetch(`/api/orders/${id}/share`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ item: item.id, publish }),
      });
      const result = await response.json() as { slug: string | null; error?: string };
      if (!response.ok) { setError(result.error ?? "unavailable"); return; }
      setSlug(result.slug ?? undefined);
      setCopied(false);
      setPublishConsent(false);
      if (publish) track("social_share", locale, { channel: "publish" });
    } catch { setError("network"); }
    finally { setPublishing(false); }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      track("social_share", locale, { channel: "copy" });
    } catch {
      const control = document.getElementById(`share-${item.id}`);
      if (control instanceof HTMLInputElement) { control.focus(); control.select(); }
    }
  }

  return <article className="studio-card">
    <h2>{title}</h2>
    <div className="studio-actions">
      {item.pdf && <a className="site-button" href={asset("pdf")}><Download size={16} aria-hidden="true"/>{t("downloadPdf")}</a>}
      {item.cover && <a className="site-button secondary" href={asset("cover", "&download=1")}>{t("downloadCover")}</a>}
      {item.square && <a className="site-button secondary" href={asset("square", "&download=1")}>{t("square")}</a>}
      {item.story && <a className="site-button secondary" href={asset("story", "&download=1")}>{t("storyAsset")}</a>}
    </div>
    {page && <figure className="studio-reader mt-7" aria-label={t("reader")}>
      <Image className="studio-reader-image" unoptimized src={asset("page", `&page=${page.number}`)} width={900} height={1200} alt={`${t("page")} ${page.number} · ${title}`}/>
      <div className="studio-reader-controls">
        <button type="button" className="site-button secondary" aria-label={t("prevPage")} disabled={position === 0} onClick={() => setPosition(position - 1)}><ArrowLeft size={18} aria-hidden="true"/></button>
        <span role="status">{t("page")} {position + 1} / {item.pages.length}</span>
        <button type="button" className="site-button secondary" aria-label={t("nextPage")} disabled={position >= item.pages.length - 1} onClick={() => setPosition(position + 1)}><ArrowRight size={18} aria-hidden="true"/></button>
      </div>
      <figcaption className="studio-reader-caption"><p>{page.text}</p>{page.dialogue && <p>{page.dialogue}</p>}</figcaption>
      <a className="site-button quiet" href={asset("page", `&page=${page.number}&download=1`)}>{t("downloadPage")}</a>
    </figure>}
    <section className="mt-6 border-t border-[var(--line)] pt-5">
      <h3>{t("share")}</h3>
      {!slug ? <>
        <label className="studio-checkbox"><input type="checkbox" checked={publishConsent} onChange={(event) => setPublishConsent(event.target.checked)}/><span>{t("shareInfo")}</span></label>
        <button type="button" className="site-button secondary" disabled={!publishConsent || publishing} onClick={() => void updateShare(true)}>{t(publishing ? "busy" : "publish")}</button>
      </> : <>
        <p>{t("shareInfo")}</p>
        <input id={`share-${item.id}`} className="studio-copy-input" readOnly value={shareUrl} aria-label={t("share")} />
        <div className="studio-actions">
          <button type="button" className="site-button secondary" onClick={() => void copy()}><Copy size={16} aria-hidden="true"/>{t(copied ? "copied" : "copy")}</button>
          <a className="site-button secondary" href={`https://www.facebook.com/sharer/sharer.php?u=${shareEncoded}`} target="_blank" rel="noopener noreferrer" onClick={() => track("social_share", locale, { channel: "facebook" })}>Facebook <ExternalLink size={14} aria-hidden="true"/></a>
          <a className="site-button secondary" href={`https://wa.me/?text=${shareEncoded}`} target="_blank" rel="noopener noreferrer" onClick={() => track("social_share", locale, { channel: "whatsapp" })}>WhatsApp <ExternalLink size={14} aria-hidden="true"/></a>
          <button type="button" className="site-button quiet" disabled={publishing} onClick={() => void updateShare(false)}>{t(publishing ? "busy" : "unpublish")}</button>
        </div>
      </>}
      {error && <p className="studio-error" role="alert">{errorText(locale, error)}</p>}
    </section>
  </article>;
}
