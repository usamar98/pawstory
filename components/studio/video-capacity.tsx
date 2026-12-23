"use client";

import { useEffect, useState } from "react";
import { capacityProblem, readCapacity, VideoError, type VideoProblem } from "@/lib/client/pet-video";
import { languageTags, type Locale } from "@/lib/core";
import type { EditorText } from "@/lib/marketing/video-editor";
import type { MovieSource, VideoCapacity } from "@/lib/video";

export function useVideoCapacity({ locale, text: t, orderId, adminTest, draft, active, needed, mode }: {
  locale: Locale; text: EditorText; draft?: string; active: boolean; needed: number; mode?: string;
} & MovieSource) {
  const [revision, refresh] = useState(0);
  const [snapshot, setSnapshot] = useState<{
    revision: number; draft?: string; value?: VideoCapacity; error?: VideoProblem;
  }>();
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const source = adminTest === undefined ? { orderId } : { adminTest };
    readCapacity(source, draft, controller.signal, mode).then(value => {
      if (!controller.signal.aborted) setSnapshot({ revision, draft, value });
    }).catch(error => {
      if (!controller.signal.aborted) setSnapshot({ revision, draft, error: error instanceof VideoError ? error.reason : undefined });
    });
    return () => controller.abort();
  }, [active, draft, orderId, adminTest, revision, mode]);

  if (!active || snapshot?.draft !== draft || !snapshot) return {};
  const { value } = snapshot;
  // Previously signed customer drafts still reserve one scene per step.
  const blocked = snapshot.error ?? (value && capacityProblem(value, draft && !adminTest ? 1 : needed));
  const usd = new Intl.NumberFormat(languageTags[locale], { style: "currency", currency: "USD" });
  const reserved = Math.min(needed, value?.reserved ?? 0);
  const panel = <div className="movie-capacity" aria-live="polite">
    {value && !value.blocked ? <>
      <div><span>{t.neededScenes}</span><b>{needed}</b></div>
      <div><span>{reserved ? t.heldScenes : t.remainingScenes}</span><b>{reserved || value.remaining}</b></div>
      {value.sceneCents && <>
        <div><span>{t.estimate}</span><b>{usd.format(needed * value.sceneCents / 100)}</b></div>
        {value.falCents == null ? <small>{t.unknownBalance}</small> :
          <div><span>{t.falBalance}</span><b>{usd.format(value.falCents / 100)}</b></div>}
      </>}
    </> : !blocked && <small>{t.capacityUnavailable}</small>}
    {blocked && <strong>{t[blocked]}</strong>}
    <div><small>{t.resetTime}</small>
      <button type="button" className="movie-link" disabled={snapshot.revision !== revision}
        onClick={() => refresh(value => value + 1)}>{t.refresh}</button>
    </div>
  </div>;
  return { blocked, panel };
}
