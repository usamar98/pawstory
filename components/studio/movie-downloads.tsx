"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { cinema } from "@/lib/cinema-copy";
import type { Locale } from "@/lib/core";
import { editorText } from "@/lib/marketing/video-editor";
import { backstageClip, filmClip, narrationClip } from "@/lib/client/pet-video";
import { draftKey, readMusic, type VideoDraft } from "@/lib/client/video-draft";
import { filmSpec, videoScores } from "@/lib/video";

async function exportExtra(draft: VideoDraft, index: number, signal: AbortSignal) {
  const script = draft.extraScripts![index];
  const { plan, music } = draft;
  const { count } = filmSpec(plan.duration, true);
  const start = (index + 1) * count;
  let audio = null;
  if (music === "upload") audio = await readMusic(draftKey(plan));
  else if (videoScores.some(id => id === music)) {
    const response = await fetch("/music/" + music + ".m4a", { signal });
    if (!response.ok) throw new Error("Music unavailable");
    audio = await response.blob();
  }
  const { assembleStory } = await import("@/lib/client/assemble-story");
  return assembleStory(script, count,
    i => filmClip(plan, signal, plan.id, start + i),
    i => narrationClip(plan, signal, plan.id, start + i), audio, signal);
}

export function ExtraDownloads({ draft, locale }: { draft: VideoDraft; locale: Locale }) {
  const [loading, setLoading] = useState("");
  const [failed, fail] = useState(false);
  const task = useRef<AbortController | null>(null);
  const t = editorText(locale);
  useEffect(() => () => task.current?.abort(), []);
  async function save(index: number, photo: boolean) {
    if (task.current) return;
    const controller = new AbortController();
    task.current = controller;
    fail(false);
    setLoading((photo ? "p" : "m") + index);
    try {
      const blob = photo ? await backstageClip(draft.plan, controller.signal, draft.plan.id, index)
        : await exportExtra(draft, index, controller.signal);
      controller.signal.throwIfAborted();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "MyPawStory-" + (photo ? "photo-" + (index + 1) + ".jpg" : "film-" + (index + 2) + ".mp4");
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    } catch { if (!controller.signal.aborted) fail(true); }
    finally { task.current = null; setLoading(""); }
  }
  return <section className="cinema-downloads">
    {draft.extraScripts?.map((script,index) => <button type="button" className="site-button secondary" key={index}
      disabled={!!loading} onClick={() => save(index,false)}>
      <Download size={16}/>{script.title} · {loading === "m"+index ? "…" : "MP4"}</button>)}
    {!!draft.photoCount && <><h3>{cinema(locale,"pack")}</h3><div>
      {Array.from({ length: draft.photoCount }, (_,index) => <button type="button" className="studio-chip" key={index}
        disabled={!!loading} onClick={() => save(index,true)}>
        <Download size={14}/>{cinema(locale,"photo")} {loading === "p"+index ? "…" : index+1}
      </button>)}
    </div></>}
    {failed && <p className="studio-error" role="alert">{t.exportFailed}</p>}
  </section>;
}
