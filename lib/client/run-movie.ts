import { type FilmStatus, filmSpec, needsAnchor, sceneCount, videoScores, type MovieSource, type VideoMusic, type VideoPlan } from "../video";
import { prepareMusic, type CustomTrack } from "./custom-music";
import { narrationClip, filmClip, filmStatus, wait, receiveVideo, startVideo, VideoError, type VideoProgress } from "./pet-video";
import { sceneFrame } from "./scene-frame";
import { discardDraft, draftKey, loadDraft, readMusic, readVoice, readScene, readSetup, saveDraft, withDraftLock, type VideoDraft } from "./video-draft";

export type MovieStage = VideoProgress | "preparing" | "mixing" | "submitting" | "assembling";
type MusicChoice = { music: VideoMusic; upload?: CustomTrack };
type MovieAction =
  | ({ kind: "new"; plan: Omit<VideoPlan, keyof MovieSource>; photo?: File; others?: File[] } & MusicChoice)
  | ({ kind: "remix"; id: string } & MusicChoice)
  | { kind: "restore"; started?: boolean }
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
      const url = "/music/" + draft.music + (count === 1 && !draft.batch ? "-short" : "") + ".m4a";
      const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)]) });
      if (!response.ok) throw new Error("Music unavailable");
      music = await response.blob();
    }
    if (draft.screenplay) {
      const { assembleStory } = await import("./assemble-story");
      return await assembleStory(draft.screenplay, count, index => readScene(key, index), index => readVoice(key, index), music, signal);
    }
    return await assembleVideo(count, index => readScene(key, index), music, signal, draft.batch ? filmSpec(draft.plan.duration).seconds : 5);
  } catch (error) {
    if (error instanceof VideoError) throw error;
    throw new VideoError("exportFailed");
  }
}

async function finishFilm(initial: VideoDraft, controls: Controls, recovered?: FilmStatus) {
  const { progress, update, source, signal } = controls;
  let draft = initial;
  const { count } = filmSpec(draft.plan.duration, !!(draft.plan.story || draft.screenplay));
  const id = draft.plan.id;
  while (draft.plan.index < count) {
    signal.throwIfAborted();
    if (controls.paused()) return;
    progress(draft.rendered ? "generating" : "queued");
    const state = recovered ?? await filmStatus(source, signal, id);
    recovered = undefined;
    if (state.id !== id || state.duration !== draft.plan.duration) throw new VideoError("expired");
    if (!!state.screenplay !== !!(draft.screenplay || draft.plan.story) ||
      (state.screenplay && state.screenplay.lines.length !== count)) throw new VideoError("failed");
    draft = { ...draft, screenplay: state.screenplay, extraScripts: state.extraScripts, photoCount: state.photoCount, rendered: state.ready.length, startedAt: state.startedAt };
    update(draft);
    // Only commit a contiguous prefix. A partial download, refresh or a
    // provider finishing out of order cannot scramble the final timeline.
    while (state.ready.includes(draft.plan.index) && !controls.paused()) {
      progress("receiving");
      const index = draft.plan.index;
      const indices = state.ready.includes(index + 1) ? [index, index + 1] : [index];
      const narrated = state.screenplay && state.screenplay.voice !== "off";
      const pair = await Promise.all(indices.map(i => Promise.all([
        filmClip(source, signal, id, i), narrated ? narrationClip(source, signal, id, i) : undefined,
      ])));
      for (const [clip, voice] of pair) {
        signal.throwIfAborted();
        draft = { ...draft, updated: Date.now(), plan: { ...draft.plan, index: draft.plan.index + 1 } };
        await saveDraft(draft, clip, undefined, voice);
        update(draft);
      }
    }
    if (draft.plan.index < count && !controls.paused()) await wait(3500, signal);
  }
  return exportMovie(draft, controls);
}

export function runMovie(action: MovieAction, controls: Controls) {
  const key = draftKey(controls.source);
  return withDraftLock(key, async () => {
    const { update, signal, progress } = controls;
    let draft = await loadDraft(key);
    if (draft && draftKey(draft.plan) !== key) throw new VideoError("storage");
    let recovered: FilmStatus | undefined;
    let prepared: Blob | undefined;
    signal.throwIfAborted();
    if (action.kind === "new") {
      if (draft) throw new VideoError("busy");
      prepared = await soundtrack(action, action.plan, controls);
      draft = { plan: { ...action.plan, ...controls.source }, music: action.music, updated: Date.now(), batch: true };
      progress("submitting");
      // Verify that the browser can save the draft before spending any credits.
      await saveDraft(draft, undefined, prepared);
      try {
        await startVideo(action.photo, draft.plan, signal, undefined, undefined, action.music, action.others);
      } catch (error) {
        if (error instanceof VideoError && error.reason !== "unconfirmed") await discardDraft(key);
        else update(draft);
        throw error;
      }
      update(draft);
    } else {
      if (action.kind !== "restore" && draft?.plan.id !== action.id) throw new VideoError("busy");
      if (action.kind === "discard") {
        await discardDraft(key);
        update();
        return;
      }
      if (!draft && action.kind === "restore" && action.started && controls.source.orderId) {
        recovered = await filmStatus(controls.source, signal);
        const { id, motion, ratio, duration, music, startedAt } = recovered;
        // An uploaded soundtrack stays in its original browser. On a second
        // device export silent footage first and allow a local remix.
        const local = music === "upload" ? (await readSetup(id))?.prepared : undefined;
        draft = { plan: { ...controls.source, id, motion, ratio, duration, index: 0 },
          screenplay: recovered.screenplay, music: music === "upload" && !local ? "silent" : music, updated: Date.now(), batch: true, startedAt };
        await saveDraft(draft, undefined, local);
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
    if (draft.batch) {
      try { return await finishFilm(draft, controls, recovered); }
      catch (error) {
        if (error instanceof VideoError && ["expired", "failed"].includes(error.reason) && !draft.plan.index) {
          const current = await loadDraft(key);
          if (!current?.plan.index) {
            await discardDraft(key);
            update();
          }
        }
        throw error;
      }
    }
    // Existing signed, sequential drafts from before the plan change.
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
