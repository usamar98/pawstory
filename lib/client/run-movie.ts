import { needsAnchor, sceneCount, videoScores, type MovieSource, type VideoMusic, type VideoPlan } from "../video";
import { prepareMusic, type CustomTrack } from "./custom-music";
import { receiveVideo, startVideo, VideoError, type VideoProgress } from "./pet-video";
import { sceneFrame } from "./scene-frame";
import { discardDraft, draftKey, loadDraft, readMusic, readScene, saveDraft, withDraftLock, type VideoDraft } from "./video-draft";

export type MovieStage = VideoProgress | "preparing" | "mixing" | "submitting" | "assembling";
type MusicChoice = { music: VideoMusic; upload?: CustomTrack };
type MovieAction =
  | ({ kind: "new"; plan: Omit<VideoPlan, keyof MovieSource>; photo: File } & MusicChoice)
  | ({ kind: "remix"; id: string } & MusicChoice)
  | { kind: "restore" }
  | { kind: "resume" | "partial" | "discard"; id: string };
type Controls = {
  source: MovieSource;
  signal: AbortSignal;
  paused: () => boolean;
  progress: (step: MovieStage) => void;
  update: (draft?: VideoDraft) => void;
};

async function soundtrack(choice: MusicChoice, plan: VideoPlan, controls: Controls) {
  if (choice.music !== "upload") return;
  if (!choice.upload) throw new VideoError("badMusic");
  controls.progress("mixing");
  try {
    return await prepareMusic(choice.upload, Number(plan.duration), controls.signal);
  } catch {
    throw new VideoError("badMusic");
  }
}

async function exportMovie(draft: VideoDraft, { progress, signal }: Controls, prepared?: Blob) {
  progress("assembling");
  try {
    const { assembleVideo } = await import("./assemble-video");
    const count = draft.plan.index;
    const key = draftKey(draft.plan);
    let music = null;
    if (draft.music === "upload") {
      music = prepared ?? await readMusic(key);
    } else if (draft.music !== "silent") {
      if (!videoScores.some(key => key === draft.music)) throw new VideoError("exportFailed");
      const url = "/music/" + draft.music + (count === 1 ? "-short" : "") + ".m4a";
      const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)]) });
      if (!response.ok) throw new Error("Music unavailable");
      music = await response.blob();
    }
    return await assembleVideo(count, index => readScene(key, index), music, signal);
  } catch (error) {
    if (error instanceof VideoError) throw error;
    throw new VideoError("exportFailed");
  }
}

export function runMovie(action: MovieAction, controls: Controls) {
  const key = draftKey(controls.source);
  return withDraftLock(key, async () => {
    const { update, signal, progress } = controls;
    let draft = await loadDraft(key);
    if (draft && draftKey(draft.plan) !== key) throw new VideoError("storage");
    let prepared: Blob | undefined;
    signal.throwIfAborted();
    if (action.kind === "new") {
      if (draft) throw new VideoError("busy");
      prepared = await soundtrack(action, action.plan, controls);
      draft = { plan: { ...action.plan, ...controls.source }, music: action.music, updated: Date.now() };
    } else {
      if (action.kind !== "restore" && draft?.plan.id !== action.id) throw new VideoError("busy");
      if (action.kind === "discard") {
        await discardDraft(key);
        update();
        return;
      }
      if (!draft) return;
      if (action.kind === "remix") {
        // Only re-mux existing footage. A soundtrack edit must never submit a fal job.
        const audio = await soundtrack(action, draft.plan, controls);
        const edited = { ...draft, music: action.music, updated: Date.now() };
        const movie = await exportMovie(edited, controls, audio);
        signal.throwIfAborted();
        await saveDraft(edited, undefined, audio);
        update(edited);
        return movie;
      }
      update(draft);
      if (action.kind === "partial") return exportMovie(draft, controls);
    }
    const count = sceneCount(draft.plan.duration);
    while (draft.plan.index < count) {
      signal.throwIfAborted();
      const plan: VideoDraft["plan"] = draft.plan;
      if (!draft.ticket) {
        // A reload can retrieve an outstanding render, but cannot start a new one.
        if (action.kind === "restore" || controls.paused()) return;
        if (plan.index && !draft.next) throw new VideoError("expired");
        progress("submitting");
        const photo = plan.index ? await sceneFrame(await readScene(key, plan.index - 1))
          : action.kind === "new" ? action.photo : null;
        if (!photo) throw new VideoError("expired");
        const anchor = needsAnchor(plan) ? await sceneFrame(await readScene(key, 0), true) : undefined;
        signal.throwIfAborted();
        if (plan.index && controls.paused()) return;
        const ticket: string = await startVideo(photo, plan, signal, draft.next, anchor);
        draft = { ...draft, ticket, updated: Date.now() };
        await saveDraft(draft, undefined, prepared);
        prepared = undefined;
        update(draft);
      }
      progress("queued");
      let received;
      try {
        received = await receiveVideo(draft.ticket!, signal, progress);
      } catch (error) {
        // Let the owner explicitly resume from the last saved frame if a pending
        // render expired. The server still enforces one attempt per index per day.
        if (error instanceof VideoError && ["expired", "failed"].includes(error.reason)) {
          if (plan.index) {
            draft = { ...draft, ticket: undefined };
            await saveDraft(draft);
            update(draft);
          } else {
            await discardDraft(key);
            update();
          }
        }
        throw error;
      }
      signal.throwIfAborted();
      draft = { plan: { ...plan, index: plan.index + 1 }, music: draft.music, updated: Date.now(), next: received.next };
      await saveDraft(draft, received.clip);
      update(draft);
    }
    return exportMovie(draft, controls);
  });
}
