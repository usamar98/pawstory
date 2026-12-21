"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { isId, tiers, type Locale, type Tier } from "@/lib/core";
import { comicFeatures, phrase } from "@/lib/messages";
import { editorText } from "@/lib/marketing/video-editor";
import { VideoMaker } from "./video-maker";

type Access = { orderId: string; tier: Tier; started: boolean };
type AdminPlan = { id: string; tier: Tier };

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
  if (!selected) return <div className="movie-maker movie-plans">
    <section className="movie-controls movie-bundles">
      <h2>{text.adminTitle}</h2>
      <p>{text.adminIntro}</p>
      <ul>{plans.map(({ tier }) => <li key={tier}>
        <a href={`#admin=${tier}`}>
          <span><strong>{phrase(locale, tier)}</strong><small>{comicFeatures(locale, tier).lengths}</small></span>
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
      <strong>{text.adminTitle} · {phrase(locale, selected.tier)} · {comicFeatures(locale, selected.tier).lengths}</strong>
      <a href="#admin">{text.adminChange}</a>
      {dashboard}
      <span>{text.adminNote}</span>
    </div>
    <VideoMaker locale={locale} key={selected.id} adminTest={selected.id} tier={selected.tier} started={false} text={text} sample={sample} />
  </>;
}

// An order ID points to the private order, it never authorizes generation.
// Keep it out of public page requests, analytics and shared marketing URLs.
export function VideoAccess({ locale, offers, sample }: { locale: Locale; offers: ReactNode; sample: ReactNode }) {
  const [access, setAccess] = useState<Access>();
  const [tests, setTests] = useState<AdminPlan[]>();
  const cards = useRef<HTMLDivElement>(null);
  const [adminError, setAdminError] = useState(false);
  const [problem, setProblem] = useState<string>();
  useEffect(() => {
    const controller = new AbortController();
    // Keep server-rendered purchase links usable without JS. During the
    // private check a fast click must not send a founder to the comic wizard.
    const currentCards = cards.current;
    if (currentCards) currentCards.inert = true;
    const signal = AbortSignal.any?.([controller.signal, AbortSignal.timeout(10_000)]) ?? controller.signal;
    async function check() {
      const fragment = new URLSearchParams(location.hash.slice(1));
      const fromOrder = fragment.get("order");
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
        const { tier, started } = await result.json();
        if (!tiers.includes(tier) || typeof started !== "boolean") throw new Error();
        if (controller.signal.aborted) return;
        setAccess({ orderId: id, tier, started });
        try { sessionStorage.setItem("pawstory_video_order", id); } catch { /* The direct link still works. */ }
      } catch {
        if (!controller.signal.aborted) setProblem(phrase(locale, "network"));
      }
    }
    void check().finally(() => {
      if (!controller.signal.aborted && currentCards) currentCards.inert = false;
    });
    return () => controller.abort();
  }, [locale]);

  if (tests) return <AdminVideo locale={locale} plans={tests} sample={sample} />;
  if (adminError) return <div className="movie-entitlement">
    <p role="alert">{problem ?? editorText(locale).adminRequired}</p>
    <a href={`/${locale}/admin`}>{phrase(locale, "adminDashboard")}</a>
  </div>;
  if (!access) return <>
    {problem && <p role="alert" className="studio-error">{problem}</p>}
    <div className="movie-maker movie-plans" ref={cards}>{offers}<div className="movie-view">{sample}</div></div>
  </>;
  const features = comicFeatures(locale, access.tier);
  return <>
    <div className="movie-entitlement">
      <strong>{phrase(locale, access.tier)} · {features.video} · {features.lengths}</strong>
      <a href={`/${locale}/orders/${access.orderId}`}>{phrase(locale, "orderTitle")}</a>
    </div>
    <VideoMaker locale={locale} key={access.orderId} {...access} text={editorText(locale)} sample={sample} />
  </>;
}
