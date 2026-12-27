"use client";

import Link from "next/link";
import { BookOpen, Copy, Download, ExternalLink, Film } from "lucide-react";
import { useEffect, useState } from "react";
import { brandName, publicUrl } from "@/lib/brand";
import type { Locale, Theme, Offer } from "@/lib/core";
import type { VideoTier } from "@/lib/marketing/movie-plans";
import { cinema } from "@/lib/cinema-copy";
import { videoLengthLabel, errorText, phrase, themeName, type PhraseKey } from "@/lib/messages";
import type { BundleProgress } from "@/lib/video";
import { track } from "@/lib/client/analytics";
import { SendGift } from "./send-gift";
import { PhotoDeletion } from "./photo-deletion";
import { ComicReader, type ComicPage } from "./comic-reader";

type DeliveredItem = {
  id: string; theme: Theme; title: string | null; pdf: boolean; cover: boolean; square: boolean; story: boolean;
  pages: ComicPage[]; share?: string;
};
type Snapshot = {
  comicBook?: boolean; extraFilms?: number; photoPack?: boolean; offer?: Offer; legacy?: boolean; videoTier?: VideoTier; videoProgress?: BundleProgress;
  status: string; progress?: number; stage?: string; removalRequested: boolean; projectId: string; items?: DeliveredItem[];
};
const stages = ["pending","character","story","illustrations","composing","pdf"] as const;
const terminals = ["completed", "generation_failed", "payment_failed", "refunded"];

export function Order({ locale, id, initialStatus, adminTest, initialOffer }: { initialOffer?: Offer; locale: Locale; id: string; initialStatus: string; adminTest: boolean }) {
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
        if (data.videoTier && !adminTest) {
          try { sessionStorage.setItem("pawstory_video_order", id); } catch { /* The order link still works. */ }
        }
        setError("");
        const videoActive = data.videoProgress === "scheduled" || data.videoProgress === "rendering";
        timer = window.setTimeout(load, videoActive ? 9000 : data.status === "generation_failed" ? 30_000 : terminals.includes(data.status) ? 60_000 : 9000);
      } catch {
        if (controller.signal.aborted) return;
        setError("network");
        timer = window.setTimeout(load, 15_000);
      }
    }
    void load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [id, adminTest]);

  const stage = stages.find((value) => value === snapshot?.stage) ?? "pending";
  const status = snapshot?.status ?? initialStatus;
  const waiting = status === "awaiting_payment" || status === "checkout_pending";
  const producing = status === "paid" || status === "generating";
  const finished = status === "completed";
  const video = snapshot?.videoTier === "short" ? "MP4 · 1080p" : snapshot?.videoTier && videoLengthLabel(locale, snapshot.videoTier, snapshot.legacy);
  const film = snapshot?.videoProgress ?? "included";
  const offer = snapshot?.offer ?? initialOffer;
  const standalone = offer === "video" && !snapshot?.comicBook;
  const heading = error === "notFound" ? "notFound" : standalone ? "videoOrder" : offer === "comic" ? "comicOrder" : video ? "bundleTitle" : finished ? "delivered" : adminTest ? "adminComic" : "orderTitle";
  return <main className="studio-page"><div className={`studio-shell${finished ? "" : " narrow"}`}>
    <div className="studio-heading"><h1>{t(heading)}</h1>
      {!error && adminTest && <><p>{t("adminOrderNote")}</p>
        <div className="studio-actions">
          <a className="underline" href={offer === "video" ? `/${locale}/pet-video-maker?offer=video` : `/${locale}/create?test=bundle`}>{t("adminNewTest")}</a>
          <a className="underline" href={`/${locale}/admin`}>{t("adminDashboard")}</a>
        </div></>}
      {!error && !adminTest && ((!standalone && producing) || waiting) && <p>{t(waiting ? "paymentPendingNote" : "checkpointNote")}</p>}
    </div>
    {error && <p className="studio-error" role="alert">{errorText(locale, error)}</p>}
    {error === "notFound" ? <Link className="site-button" href={`/${locale}/${adminTest ? "admin" : "recover"}`}>{t(adminTest ? "adminDashboard" : "recovery")}</Link> : <>
      {video && <div className={standalone ? "bundle-status video-only" : "bundle-status"}>
        {!standalone && <section className="studio-card">
          <h2><BookOpen size={21} />{snapshot?.comicBook ? cinema(locale,"comicBook") : t("bundleBook")}</h2>
          <p>{finished ? t("delivered") : status === "generation_failed" ? t(adminTest ? "adminFailed" : "orderFailed") : t(stage)}</p>
          {finished && <a href="#my-book" className="site-button secondary">{t("reader")} <BookOpen size={16} /></a>}
          {producing && <progress className="studio-progress" value={snapshot?.progress} max={100} aria-label={t(stage)} />}
        </section>}
        <section className="studio-card" data-video-status={film}>
          <h2><Film size={21} />{t(snapshot?.comicBook ? "videoOrder" : standalone ? "videoOnly" : "bundleVideo")}</h2>
          <strong>{video}</strong>
          {snapshot?.photoPack && <p>{cinema(locale,"pack")}</p>}
          {!!snapshot?.extraFilms && <p>{cinema(locale,"moreFilms")} × {snapshot.extraFilms}</p>}
          <p role="status">{film === "qualityHold" ? cinema(locale,"qualityHold") : t(film === "ready" ? "videoReady" : film === "scheduled" ? "bundleScheduled" :
            film === "rendering" ? adminTest ? "adminRendering" : "bundleRendering" : film === "expired" ? "bundleExpired" :
              film === "retry" ? adminTest ? "adminRetry" : "bundleRetry" : adminTest ? "adminDeferred" : "bundleDeferred")}</p>
          {film !== "scheduled" && film !== "qualityHold" && <Link className="site-button" href={`/${locale}/pet-video-maker#order=${id}`}>
            <Film size={17} aria-hidden="true" />{t(film === "ready" || film === "expired" ? "bundleDownload" :
              film === "rendering" ? "bundleProgress" : "videoFromOrder")}
          </Link>}
          {(film === "expired" || film === "qualityHold") && <Link className="underline" href={`/${locale}/legal/contact`}>{t("contact")}</Link>}
        </section>
      </div>}
      {(waiting || (!standalone && producing && !video)) && <section className="studio-card">
        <h2 role="status">{t(waiting ? "awaitingPayment" : stage)}</h2>
        <progress className="studio-progress" value={producing && snapshot ? snapshot.progress : undefined} max={100} aria-label={t(waiting ? "awaitingPayment" : stage)}/>
        {producing && snapshot?.progress !== undefined && <p className="studio-note">{snapshot.progress}%</p>}
      </section>}
      {status === "generation_failed" && <div className="studio-card">
        <p>{t(adminTest ? "adminFailed" : "orderFailed")}</p>
        <Link className="site-button secondary" href={`/${locale}/${adminTest ? "admin#admin-failures" : "legal/contact"}`}>{t(adminTest ? "adminDashboard" : "contact")}</Link>
      </div>}
      {status === "payment_failed" && <div className="studio-card"><p>{t("paymentFailed")}</p>
        <Link className="site-button secondary" href={offer === "video" ? `/${locale}/pet-video-maker#resume=${snapshot?.projectId ?? ""}` : `/${locale}/create${snapshot ? `?preview=${snapshot.projectId}&offer=${offer ?? "bundle"}` : ""}`}>{t("back")}</Link>
      </div>}
      {status === "refunded" && <div className="studio-card"><p>{t("refunded")}</p></div>}
      {finished && snapshot && (!standalone || film === "ready") && <SendGift key={id + film} id={id}
        locale={locale} admin={adminTest} bundle={!standalone && !!video}/>}
      {finished && !standalone && <div id="my-book" />}
      {finished && !snapshot && <p role="status">{t("busy")}</p>}
      {finished && !standalone && snapshot?.items?.map((item) => <Comic key={item.id} locale={locale} id={id} item={item}/>)}
      {snapshot && <PhotoDeletion locale={locale} endpoint={`/api/orders/${id}`} requested={snapshot.removalRequested}/>}
    </>}
  </div></main>;
}

function Comic({ item, id, locale }: { item: DeliveredItem; id: string; locale: Locale }) {
  const t = (key: PhraseKey) => phrase(locale, key);
  const [slug, setSlug] = useState(item.share);
  const [publishConsent, setPublishConsent] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [book, setBook] = useState<"idle" | "book-pdf" | "epub" | "error">("idle");
  const preparing = book === "book-pdf" || book === "epub";
  const hasEpub = item.cover && item.pages.length > 0;
  const [error, setError] = useState("");
  const title = item.title ?? themeName(locale, item.theme);
  const asset = (kind: string, more = "") => `/api/orders/${id}/asset?item=${item.id}&kind=${kind}${more}`;
  const sharePath = slug ? `/${locale}/share/${slug}` : "";
  const shareUrl = sharePath ? publicUrl(sharePath) : "";
  const shareEncoded = encodeURIComponent(shareUrl);

  async function downloadBook(kind: "book-pdf" | "epub") {
    if (preparing) return;
    setBook(kind);
    try {
      const response = await fetch(asset(kind), { cache: "no-store", redirect: "error" });
      const type = kind === "epub" ? "application/epub+zip" : "application/pdf";
      if (!response.ok || response.headers.get("content-type")?.split(";")[0] !== type) throw new Error();
      const file = await response.blob();
      if (!file.size || file.size !== Number(response.headers.get("x-book-bytes"))) throw new Error();
      const link = document.createElement("a");
      const name = title.replace(/[^\p{L}\p{M}\p{N} -]+/gu, "").trim().slice(0, 72);
      link.download = `${brandName}-${name || "book"}.${kind === "epub" ? "epub" : "pdf"}`;
      link.href = URL.createObjectURL(file);
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
      setBook("idle");
    } catch { setBook("error"); }
  }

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
    <div className="studio-actions studio-downloads">
      {item.pdf && <button className="site-button" type="button" disabled={preparing}
        onClick={() => void downloadBook("book-pdf")}>
        <Download size={17} aria-hidden="true"/>{t(book === "book-pdf" ? "bookPreparing" : "downloadBookPdf")}
      </button>}
      {hasEpub && <button className="site-button secondary" type="button" disabled={preparing}
        onClick={() => void downloadBook("epub")}>
        <BookOpen size={17} aria-hidden="true"/>{t(book === "epub" ? "bookPreparing" : "downloadEpub")}
      </button>}
      {item.pdf && <a className="site-button quiet" href={asset("pdf")}>{t("printPdf")}</a>}
    </div>
    {item.pdf && hasEpub && <p className="studio-note" role="status">{t(preparing ? "bookPreparing" : "bookHelp")}</p>}
    {book === "error" && <p role="alert" className="studio-error">{t("bookError")}</p>}
    <ComicReader locale={locale} pages={item.pages} source={asset("page")} title={title}/>
    <div className="studio-actions studio-downloads">
      {item.cover && <a className="site-button secondary" href={asset("cover", "&download=1")}>{t("downloadCover")}</a>}
      {item.square && <a className="site-button secondary" href={asset("square", "&download=1")}>{t("square")}</a>}
      {item.story && <a className="site-button secondary" href={asset("story", "&download=1")}>{t("storyAsset")}</a>}
    </div>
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
