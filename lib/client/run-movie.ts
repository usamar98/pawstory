import { needsAnchor, sceneCount, type VideoMusic, type VideoPlan } from "../video";
import { receiveVideo, startVideo, VideoError, type VideoProgress } from "./pet-video";
import { sceneFrame } from "./scene-frame";
import { discardDraft, loadDraft, readScene, saveDraft, withDraftLock, type VideoDraft } from "./video-draft";

export type MovieStage = VideoProgress | "preparing" | "submitting" | "assembling";
type MovieAction =
  | { kind: "new"; plan: VideoPlan; music: VideoMusic; photo: File }
  | { kind: "restore" }
  | { kind: "resume" | "partial" | "discard"; id: string };
type Controls = {
  signal: AbortSignal;
  paused: () => boolean;
  progress: (step: MovieStage) => void;
  update: (draft?: VideoDraft) => void;
};

async function exportMovie(draft: VideoDraft, { progress, signal }: Controls) {
  progress("assembling");
  try {
    const { assembleVideo } = await import("./assemble-video");
    const count = draft.plan.index;
    let music = null;
    if (draft.music !== "silent") {
      const url = "/music/" + draft.music + (count === 1 ? "-short" : "") + ".m4a";
      const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)]) });
      if (!response.ok) throw new Error("Music unavailable");
      music = await response.blob();
    }
    return await assembleVideo(count, readScene, music, signal);
  } catch (error) {
    if (error instanceof VideoError) throw error;
    throw new VideoError("exportFailed");
  }
}

export function runMovie(action: MovieAction, controls: Controls) {
  return withDraftLock(async () => {
    const { update, signal, progress } = controls;
    let draft = await loadDraft();
    signal.throwIfAborted();
    if (action.kind === "new") {
      if (draft) throw new VideoError("busy");
      draft = { plan: action.plan, music: action.music, updated: Date.now() };
    } else {
      if (action.kind !== "restore" && draft?.plan.id !== action.id) throw new VideoError("busy");
      if (action.kind === "discard") {
        await discardDraft();
        update();
        return;
      }
      if (!draft) return;
      update(draft);
      if (action.kind === "partial") return exportMovie(draft, controls);
    }
    const count = sceneCount(draft.plan.duration);
    while (draft.plan.index < count) {
      signal.throwIfAborted();
      const plan: VideoPlan = draft.plan;
      if (!draft.ticket) {
        // A reload can retrieve an outstanding render, but cannot start a new one.
        if (action.kind === "restore" || controls.paused()) return;
        if (plan.index && !draft.next) throw new VideoError("expired");
        progress("submitting");
        const photo = plan.index ? await sceneFrame(await readScene(plan.index - 1))
          : action.kind === "new" ? action.photo : null;
        if (!photo) throw new VideoError("expired");
        const anchor = needsAnchor(plan) ? await sceneFrame(await readScene(0), true) : undefined;
        signal.throwIfAborted();
        if (plan.index && controls.paused()) return;
        const ticket: string = await startVideo(photo, plan, signal, draft.next, anchor);
        draft = { ...draft, ticket, updated: Date.now() };
        await saveDraft(draft);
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
            await discardDraft();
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
