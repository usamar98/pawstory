"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { isId, tiers, type Locale } from "@/lib/core";
import { phrase, videoLengthLabel } from "@/lib/messages";
import { guide } from "@/lib/guide-copy";
import { movieStart, moviePlanName, type MovieTier, type VideoTier } from "@/lib/marketing/movie-plans";
import { editorText } from "@/lib/marketing/video-editor";
import { isActiveAdventure } from "@/lib/movie";
import { readSetup } from "@/lib/client/video-draft";
import { VideoStarter, type VideoStore } from "./bundle-video";
import { Wizard } from "./wizard";
import { VideoMaker } from "./video-maker";

type Access = { orderId: string; tier: VideoTier; started: boolean; scheduled?: boolean; adminOrder?: boolean; legacy?: boolean; book?: boolean; bookReady?: boolean; groupSize?: number };
type AdminPlan = { id: string; tier: MovieTier };

function selectedTest() {
  return new URLSearchParams(location.hash.slice(1)).get("admin");
}

function AdminVideo({ locale, plans, sample }: { locale: Locale; plans: AdminPlan[]; sample: ReactNode }) {
  const [choice, setChoice] = useState(selectedTest);
  useEffect(() => {
    const change = () => setChoice(selectedTest());
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const text = editorText(locale);
  const selected = plans.find(plan => plan.tier === choice);
  const dashboard = <a href={`/${locale}/admin`}>{phrase(locale, "adminDashboard")}</a>;
  if (choice === "bundle") return <>
    <div className="movie-entitlement"><strong>{text.adminNote}</strong>{dashboard}</div>
    <VideoStarter locale={locale} sample={sample} admin />
  </>;
  if (!selected) return <div className="movie-maker movie-plans">
    <section className="movie-controls movie-bundles">
      <h2>{text.adminTitle}</h2>
      <a className="site-button secondary" href={movieStart(locale)}>{guide(locale, "guided")} <ArrowRight size={16}/></a>
      <a className="site-button" href="#admin=bundle">{phrase(locale, "adminBundle")} <ArrowRight size={16} /></a>
      <p>{text.adminIntro}</p>
      <ul>{plans.map(({ tier }) => <li key={tier}>
        <a href={`#admin=${tier}`}>
          <span><strong>{moviePlanName(locale, tier)}</strong><small>{videoLengthLabel(locale, tier)}</small></span>
          <ArrowRight size={18} aria-hidden="true" />
        </a>
      </li>)}</ul>
      <p className="movie-wait">{text.adminNote}</p>
      <nav>{dashboard}</nav>
    </section>
    <div className="movie-view">{sample}</div>
  </div>;
  return <>
    <div className="movie-entitlement">
      <strong>{text.adminTitle} · {moviePlanName(locale, selected.tier)} · {videoLengthLabel(locale, selected.tier)}</strong>
      <a href="#admin">{text.adminChange}</a>
      {dashboard}
      <span>{text.adminNote}</span>
    </div>
    <VideoMaker locale={locale} key={selected.id} adminTest={selected.id} tier={selected.tier} started={false} text={text} sample={sample} />
  </>;
}

// An order ID points to the private order, it never authorizes generation.
// Keep it out of public page requests, analytics and shared marketing URLs.
export function VideoAccess({ locale, sample, store, previewEnabled }: { previewEnabled: boolean; locale: Locale; sample: ReactNode; store: VideoStore }) {
  const [access, setAccess] = useState<Access>();
  const [tests, setTests] = useState<AdminPlan[]>();
  const [checked, setChecked] = useState(false);
  const [adminError, setAdminError] = useState(false);
  const [resume, setResume] = useState(false);
  const [newOrder, setNewOrder] = useState(false);
  const [revision, setRevision] = useState(0);
  const restart = () => setRevision(value => value + 1);
  const [problem, setProblem] = useState<string>();
  useEffect(() => {
    if (newOrder) return;
    const controller = new AbortController();
    let timer: number | undefined;
    async function check() {
      const signal = AbortSignal.any?.([controller.signal, AbortSignal.timeout(10_000)]) ?? controller.signal;
      const fragment = new URLSearchParams(location.hash.slice(1));
      const fromOrder = fragment.get("order");
      const saved = fragment.get("resume");
      if (isId(saved)) {
        const draft = await readSetup(saved).catch(() => undefined);
        if (controller.signal.aborted) return;
        setResume(!!draft?.photo && draft.setup.duration === "30" && !!draft.setup.story?.profile && isActiveAdventure(draft.setup.story.profile.adventure) && !draft.others?.length);
      }
      // A direct paid link always opens that order. An admin visiting the
      // general video page must never consume an old order from sessionStorage.
      if (!fromOrder) {
        try {
          const response = await fetch("/api/admin/video", { signal, cache: "no-store" });
          if (!response.ok) throw new Error();
          const { tests }: { tests: AdminPlan[] } = await response.json();
          if (controller.signal.aborted) return;
          if (tests.length) {
            setTests(tests);
            return;
          }
        } catch {
          if (controller.signal.aborted) return;
          if (fragment.has("admin")) setProblem(phrase(locale, "network"));
        }
        if (fragment.has("admin")) {
          setAdminError(true);
          return;
        }
      }
      if (!fromOrder && (fragment.has("resume") || new URLSearchParams(location.search).get("offer") === "video")) return;
      let id = fromOrder;
      try { id ??= sessionStorage.getItem("pawstory_video_order"); } catch { /* Storage is optional. */ }
      if (!isId(id)) return;
      id = id.toLowerCase();
      try {
        const result = await fetch(`/api/orders/${id}/video`, { signal, cache: "no-store" });
        if (result.status === 403 || result.status === 404) {
          if (fromOrder) setProblem(editorText(locale).orderRequired);
          return;
        }
        if (!result.ok) throw new Error();
        const { tier, started, scheduled, adminOrder, legacy, groupSize, book, bookReady } = await result.json();
        if ((!tiers.includes(tier) && tier !== "short") || typeof started !== "boolean") throw new Error();
        if (controller.signal.aborted) return;
        setAccess({ orderId: id, tier, started, scheduled, adminOrder, legacy, groupSize, book, bookReady });
        if (scheduled || (book && !bookReady)) timer = window.setTimeout(check, 9000);
        if (!adminOrder) {
          try { sessionStorage.setItem("pawstory_video_order", id); } catch { /* The direct link still works. */ }
        }
      } catch {
        if (!controller.signal.aborted) setProblem(phrase(locale, "network"));
      }
    }
    void check().finally(() => {
      if (!controller.signal.aborted) setChecked(true);
    });
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [locale, newOrder]);

  if (tests && !resume && !selectedTest() && new URLSearchParams(location.search).get("offer") === "video") {
    return <Wizard key={locale + ".admin." + revision} locale={locale} seller={store.seller} methods={store.methods} videoAvailable={store.available}
      enabled={previewEnabled} filmPage={{ plans: tests, restart }} />;
  }
  if (tests) return <AdminVideo locale={locale} plans={tests} sample={sample} />;
  if (adminError) return <div className="movie-entitlement">
    <p role="alert">{problem ?? editorText(locale).adminRequired}</p>
    <a href={`/${locale}/admin`}>{phrase(locale, "adminDashboard")}</a>
  </div>;
  if (!access) return <>
    {problem && <p role="alert" className="studio-error">{problem}</p>}
    {checked && !problem ? resume ? <VideoStarter locale={locale} sample={null} store={store} initial="short" /> : <>
      <Wizard key={locale + revision} locale={locale} seller={store.seller} methods={store.methods} videoAvailable={store.available}
        enabled={previewEnabled} filmPage={{ restart }} />
    </> : problem ?
      <a className="site-button" href={`/${locale}/recover`}>{phrase(locale, "videoRecover")}</a>
      : <p role="status">{phrase(locale, "busy")}</p>}
  </>;
  return <>
    <div className="movie-entitlement">
      <strong>{phrase(locale, "includedVideo")}{access.tier !== "short" && " · " + videoLengthLabel(locale, access.tier, access.legacy)}</strong>
      <a href={`/${locale}/orders/${access.orderId}`}>{phrase(locale, "openOrder")}</a>
      {access.adminOrder ? <>
        <a href={`/${locale}/create?test=bundle`}>{phrase(locale, "adminNewTest")}</a>
        <span>{editorText(locale).adminNote}</span>
      </> : <button type="button" className="movie-link" onClick={() => {
        try { sessionStorage.removeItem("pawstory_video_order"); } catch { /* Storage is optional. */ }
        history.replaceState(history.state, "", location.pathname);
        setNewOrder(true);
        setAccess(undefined);
        setProblem(undefined);
      }}>{phrase(locale, "bundleStartOver")}</button>}
    </div>
    {access.scheduled ? <p className="movie-entitlement" role="status">{phrase(locale, "bundleScheduled")}</p> :
      <VideoMaker locale={locale} key={access.orderId} {...access} text={editorText(locale)} sample={sample} />}
  </>;
}
