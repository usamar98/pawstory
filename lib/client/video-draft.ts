import type { MovieSource, VideoMusic, VideoPlan } from "../video";
import { VideoError } from "./pet-video";

// The index counts full scenes. A pending ticket is for that next index only.
// Never persist the user's source photo or send the film to a storage service.
export type VideoDraft = {
  plan: VideoPlan & MovieSource;
  music: VideoMusic;
  updated: number;
  batch?: boolean;
  rendered?: number;
  startedAt?: number;
  next?: string;
  ticket?: string;
};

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

export async function saveDraft(draft: VideoDraft, clip?: Blob, soundtrack?: Blob) {
  // Atomically advance the continuation only after its clip has been stored.
  await store(draftKey(draft.plan), "readwrite", (data) => {
    if (clip) data.put(clip, draft.plan.index - 1);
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
