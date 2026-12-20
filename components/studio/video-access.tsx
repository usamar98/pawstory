"use client";

import { useEffect, useState, type ReactNode } from "react";
import { isId, tiers, type Locale, type Tier } from "@/lib/core";
import { comicFeatures, phrase } from "@/lib/messages";
import { editorText } from "@/lib/marketing/video-editor";
import { VideoMaker } from "./video-maker";

type Access = { orderId: string; tier: Tier; started: boolean };

// An order ID points to the private order, it never authorizes generation.
// Keep it out of public page requests, analytics and shared marketing URLs.
export function VideoAccess({ locale, offers, sample }: { locale: Locale; offers: ReactNode; sample: ReactNode }) {
  const [access, setAccess] = useState<Access>();
  const [problem, setProblem] = useState<string>();
  useEffect(() => {
    const controller = new AbortController();
    async function check() {
      const fromOrder = new URLSearchParams(location.hash.slice(1)).get("order");
      let id = fromOrder;
      try { id ??= sessionStorage.getItem("pawstory_video_order"); } catch { /* Storage is optional. */ }
      if (!isId(id)) return;
      id = id.toLowerCase();
      try {
        const result = await fetch(`/api/orders/${id}/video`, { signal: controller.signal, cache: "no-store" });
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
    void check();
    return () => controller.abort();
  }, [locale]);

  if (!access) return <>
    {problem && <p role="alert" className="studio-error">{problem}</p>}
    <div className="movie-maker movie-plans">{offers}<div className="movie-view">{sample}</div></div>
  </>;
  const features = comicFeatures(locale, access.tier);
  return <>
    <div className="movie-entitlement">
      <strong>{phrase(locale, access.tier)} · {features.video} · {features.lengths}</strong>
      <a href={`/${locale}/orders/${access.orderId}`}>{phrase(locale, "orderTitle")}</a>
    </div>
    <VideoMaker key={access.orderId} {...access} text={editorText(locale)} sample={sample} />
  </>;
}
