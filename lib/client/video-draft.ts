import type { FilmChoice, MovieSource, VideoMusic, VideoPlan } from "../video";
import { VideoError } from "./pet-video";

// The index counts full scenes. A pending ticket is for that next index only.
// A rendering draft needs no source photo. The separate planner below holds
// a local photo for the comic handoff or to resume a cancelled checkout.
export type VideoDraft = {
  plan: VideoPlan & MovieSource;
  music: VideoMusic;
  updated: number;
  batch?: boolean;
  screenplay?: import("../movie").Screenplay;
  extraScripts?: import("../movie").Screenplay[];
  photoCount?: number;
  rendered?: number;
  startedAt?: number;
  next?: string;
  ticket?: string;
};

// The video-first handoff and the Stripe cancellation path never put a
// photo, song, custom motion or personal data into URLs or Stripe metadata.
export type VideoSetup = Omit<FilmChoice, "id" | "permission" | "music" | "customMotion"> & {
  customMotion: string; sound: { music: VideoMusic; upload?: import("./custom-music").CustomTrack };
};
type SetupDraft = { photo?: File; others?: File[]; species?: "dog" | "cat"; setup: VideoSetup; enabled: boolean; prepared?: Blob; updated: number };

export async function saveSetup(key: string, draft: Omit<SetupDraft, "updated">) {
  return store("planner", "readwrite", data => {
    const cursor = data.openCursor();
    cursor.onsuccess = () => {
      const entry = cursor.result;
      if (!entry) return;
      if (entry.value.updated < Date.now() - week) entry.delete();
      entry.continue();
    };
    return data.put({ ...draft, updated: Date.now() }, key);
  });
}

export async function readSetup(key: string): Promise<SetupDraft | undefined> {
  return store("planner", "readwrite", data => {
    const request = data.get(key);
    request.onsuccess = () => {
      if (request.result && request.result.updated < Date.now() - week) data.delete(key);
    };
    return request;
  }).then(value => value && value.updated >= Date.now() - week ? value : undefined);
}

export function clearSetup(key: string) {
  return store("planner", "readwrite", data => data.delete(key));
}

// Keep existing order databases readable and isolate every founder test plan.
export function draftKey(source: MovieSource) {
  return source.adminTest === undefined ? source.orderId : "admin." + source.adminTest;
}

const name = (key: string) => `pawstory.video.${key}`;
const week = 7 * 86400_000;

async function store<T>(key: string, mode: IDBTransactionMode, operation: (data: IDBObjectStore) => IDBRequest<T>) {
  try {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name(key), 1);
      request.onupgradeneeded = () => request.result.createObjectStore("draft");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<T>((resolve, reject) => {
        const transaction = db.transaction("draft", mode);
        transaction.onabort = () => reject(transaction.error);
        const request = operation(transaction.objectStore("draft"));
        transaction.oncomplete = () => resolve(request.result);
      });
    } finally {
      db.close();
    }
  } catch {
    throw new VideoError("storage");
  }
}

export function discardDraft(key: string) {
  return store(key, "readwrite", (data) => data.clear());
}

export async function loadDraft(key: string): Promise<VideoDraft | undefined> {
  const draft: VideoDraft | undefined = await store(key, "readonly", (data) => data.get("meta"));
  if (draft && Date.now() - draft.updated > week) {
    await discardDraft(key);
    return;
  }
  return draft;
}

export async function saveDraft(draft: VideoDraft, clip?: Blob, soundtrack?: Blob, narration?: Blob) {
  // Atomically advance the continuation only after its clip has been stored.
  await store(draftKey(draft.plan), "readwrite", (data) => {
    if (clip) data.put(clip, draft.plan.index - 1);
    if (narration) data.put(narration, "voice-" + (draft.plan.index - 1));
    if (soundtrack) data.put(soundtrack, "music");
    else if (draft.music !== "upload") data.delete("music");
    return data.put(draft, "meta");
  });
}

export async function readScene(key: string, index: number): Promise<Blob> {
  const clip = await store(key, "readonly", (data) => data.get(index));
  if (!(clip instanceof Blob)) throw new VideoError("storage");
  return clip;
}

export async function readVoice(key: string, index: number): Promise<Blob> {
  const voice = await store(key, "readonly", data => data.get("voice-" + index));
  if (!(voice instanceof Blob)) throw new VideoError("storage");
  return voice;
}

export async function readMusic(key: string): Promise<Blob> {
  const music = await store(key, "readonly", data => data.get("music"));
  if (!(music instanceof Blob)) throw new VideoError("storage");
  return music;
}

// Keep a second tab from replacing the active draft or submitting its next shot.
export async function withDraftLock<T>(key: string, work: () => Promise<T>) {
  if (!navigator.locks) return work();
  return navigator.locks.request(name(key), { ifAvailable: true }, (lock) => {
    if (!lock) throw new VideoError("busy");
    return work();
  });
}
