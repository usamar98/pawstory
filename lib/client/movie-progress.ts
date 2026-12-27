import * as z from "zod/mini";
import { traits, type Locale } from "../core";
import { adventures, narrators, occasions, promptLimit, recipients, validStory } from "../movie";
import { additionalFilms, findFilm, fitsPet, type ConceptId } from "../occasion-films";
import { maxExtraFilms } from "../movie-extras";
import { curls, petBuilds, petSizes, petTails, validLook } from "../pet-look";
import { comicJpegBytes } from "../photo-limits";
import { videoMusic } from "../video";
import { signatureSize } from "./photo-selection";

export const movieSteps = ["species", "photo", "occasion", "story", "recipient", "about", "breed", "look", "personality", "onSet", "extras", "summary"] as const;
export const draftLifetime = 7 * 86400_000;
const text = (n: number) => z.string().check(z.maxLength(n));
const film = z.custom<ConceptId>(id => typeof id === "string" && !!findFilm(id));
const audio = z.object({
  file: z.custom<File>(f => f instanceof File && f.size > 0 && f.size <= 25 * 1024 * 1024),
  seconds: z.number(), start: z.number(), volume: z.number(),
});
const jpeg = (limit: number) => z.custom<File>(f => f instanceof File && f.type === "image/jpeg" && f.size > 0 && f.size <= limit);
const review = z.object({
  email: text(254), voice: z.enum(narrators), subtitles: z.boolean(),
  sound: z.object({ music: z.enum(videoMusic), upload: z.optional(audio) }),
  // On the last admin step an alternate reference can be chosen without changing the poster.
  ratio: z.optional(z.enum(["auto", "9:16", "16:9"])),
  replacement: z.optional(z.nullable(jpeg(1_150_000))),
});
export type MovieReview = z.infer<typeof review>;

// Only the prepared JPEGs belong in a draft. Blob URLs are valid for one document only.
const photo = z.object({
  file: jpeg(comicJpegBytes),
  quality: z.object({
    score: z.number(), centerDetail: z.number(), aspect: z.number(),
    signature: z.custom<Float32Array>(a => a instanceof Float32Array && a.length === signatureSize),
  }),
  pinned: z.optional(z.boolean()),
});
const progress = z.object({
  step: z.enum(movieSteps), customScene: z.optional(z.boolean()), changing: z.boolean(),
  recipient: z.optional(z.enum(recipients)), occasion: z.optional(z.enum(occasions)),
  adventure: z.optional(z.enum(adventures)), concept: z.optional(film), idea: text(promptLimit),
  pet: z.object({
    species: z.enum(["dog","cat"]), name: text(35), traits: z.array(z.string().check(z.refine(t => traits.some(id => t === id)))).check(z.maxLength(5)),
    habits: z.optional(text(100)), memory: z.optional(text(200)), photos: z.array(photo).check(z.maxLength(2)),
  }),
  permission: z.boolean(), gender: z.optional(z.enum(["boy","girl"])), birthDate: text(10), breed: text(60),
  look: z.object({
    size: z.optional(z.enum(petSizes)), build: z.optional(z.enum(petBuilds)),
    tail: z.optional(z.enum([...petTails.dog, "fluffy"])), curl: z.optional(z.enum(curls)),
  }),
  message: text(200), extras: z.object({ photos: z.boolean(), comic: z.optional(z.boolean()), films: z.array(film).check(z.maxLength(maxExtraFilms)) }),
  review: z.optional(review),
});
export type MovieProgress = z.infer<typeof progress>;

export function readProgress(raw: unknown): MovieProgress | undefined {
  const result = progress.safeParse(raw);
  if (!result.success) return;
  const data = result.data;
  const { pet, concept, adventure, recipient, occasion, idea, extras } = data;
  const selected = findFilm(concept);
  if (!validLook(pet.species, data.look) ||
    (concept && (!selected || selected.adventure !== adventure || !fitsPet(selected, pet.species) ||
      (!("species" in selected) && selected.occasion !== occasion))) ||
    extras.films.some(id => id === concept || !additionalFilms.some(f => f.id === id)) ||
    new Set(extras.films).size !== extras.films.length) return;
  // Never restore past a missing prerequisite, even after a catalog change.
  const limit = !pet.photos.length || !data.permission ? "photo" : !occasion ? "occasion"
    : !validStory(adventure,idea) ? "story" : !recipient ? "recipient" : !pet.name.trim() ? "about" : "summary";
  if (movieSteps.indexOf(data.step) > movieSteps.indexOf(limit)) data.step = limit;
  if (data.step !== "photo" || !pet.name.trim()) data.changing = false;
  return data;
}

export function progressScope(locale: Locale, admin?: string) {
  return locale + (admin ? ".admin." + admin : ".customer");
}

type RecordData = { id: string; scope: string; updated: number; data: MovieProgress };
type Storage = {
  saved?: MovieProgress;
  write: (data: MovieProgress) => Promise<void>;
  remove: () => Promise<void>;
  close: () => void;
};
export type ProgressSession = { id: string; storage?: Storage };

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("pawstory.movie-progress", 1);
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      reject(new Error("Draft storage unavailable"));
    }, 3500);
    request.onupgradeneeded = () => {
      const records = request.result.createObjectStore("drafts", { keyPath: "id" });
      records.createIndex("scope", "scope", { unique: true });
      records.createIndex("updated", "updated");
    };
    request.onerror = () => { clearTimeout(timer); reject(request.error); };
    request.onsuccess = () => {
      clearTimeout(timer);
      const db = request.result;
      if (timedOut) { db.close(); return; }
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

function transact<T>(db: IDBDatabase, action: (records: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction("drafts","readwrite");
    tx.onabort = () => reject(tx.error ?? new Error("Draft changed"));
    const result = action(tx.objectStore("drafts"));
    tx.oncomplete = () => resolve(result.result);
  });
}

// Open once before enabling the form. Every edit queues a transaction immediately,
// so a slow earlier write cannot replace a newer answer or resurrect a cleared photo.
export async function openProgress(scope: string): Promise<ProgressSession> {
  const id = crypto.randomUUID();
  let db: IDBDatabase | undefined;
  try {
    db = await openDatabase();
    const record: RecordData | undefined = await transact(db, records => {
      const now = Date.now();
      const stale = records.index("updated").openKeyCursor(IDBKeyRange.upperBound(now - draftLifetime));
      stale.onsuccess = () => {
        const cursor = stale.result;
        if (cursor) { records.delete(cursor.primaryKey); cursor.continue(); }
      };
      return records.index("scope").get(scope);
    });
    const now = Date.now();
    const saved = record && record.updated > now - draftLifetime && record.updated <= now ? readProgress(record.data) : undefined;
    if (record && !saved) await transact(db, records => records.delete(record.id));
    const connection = db;
    let current = saved && record ? record.id : undefined;
    const key = current ?? id;
    const storage: Storage = {
      saved,
      async write(data) {
        await transact(connection, records => {
          const existing = records.index("scope").getKey(scope);
          existing.onsuccess = () => {
            if (existing.result !== current) { records.transaction.abort(); return; }
            records.put({ id:key, scope, updated:Date.now(), data } satisfies RecordData);
          };
          return existing;
        });
        current = key;
      },
      async remove() {
        await transact(connection, records => records.delete(key));
      },
      close: () => connection.close(),
    };
    return { id:key, storage };
  } catch {
    db?.close();
    // Private browsing, blocked storage and exhausted quota must not prevent creation.
    return { id };
  }
}
