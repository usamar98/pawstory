import assert from "node:assert/strict";
import test from "node:test";
import { occasions } from "../lib/movie";
import { archivedFilms, legacyPremieres, premieres } from "../lib/occasion-films";
import { locales } from "../lib/core";
import { progressScope, readProgress, type MovieProgress } from "../lib/client/movie-progress";
import { comicJpegBytes } from "../lib/photo-limits";

const photo = {
  file: new File(["fixture"], "pet.jpg", { type:"image/jpeg" }), pinned:true,
  quality: { score:1, centerDetail:0.8, aspect:1.2, signature:new Float32Array(768) },
};
const pet = { species:"dog" as const, name:"Milo", traits:[], photos:[photo] };
const draft: MovieProgress = {
  pet, step:"summary", permission:true, changing:false, recipient:"partner", occasion:"everyday",
  adventure:"first-adventure", concept:"duck", idea:"", breed:"Corgi", birthDate:"2020-01-01", gender:"boy",
  look:{ size:"medium", build:"slim", tail:"curled", curl:"loose" }, message:"For Milo",
  extras:{ photos:true, comic:true, films:["kite"] },
};

test("the six creator languages and individual admin profiles have separate drafts", () => {
  const scopes = locales.flatMap(locale => [undefined, "founder1", "founder2"].map(admin => progressScope(locale, admin)));
  assert.equal(new Set(scopes).size, locales.length * 3);
});

test("restore keeps the answers and prepared files and excludes ephemeral and payment state", () => {
  const saved = readProgress({ ...draft, orderId:"order", confirmed:true, consent:true, admin:true,
    pet:{ ...pet, photos:[{ ...photo, url:"blob:expired" }] } });
  assert.deepEqual(saved, draft);
  assert.equal(saved?.pet.photos[0].file, photo.file);
  const original = readProgress({ ...draft, idea:"Milo finds a kitten", concept:undefined, adventure:"original" });
  assert.equal(original?.step, "summary");
  assert.equal(original?.idea, "Milo finds a kitten");
});

test("the original draft and every featured story restore with the chosen occasion and correct pet", () => {
  assert.deepEqual(readProgress(draft), draft);
  for (const film of [...legacyPremieres, ...archivedFilms, ...premieres]) for (const occasion of occasions) {
    const scene = { ...draft, concept:film.id, adventure:film.adventure, occasion, look:{},
      pet:{ ...pet, species:film.species } };
    assert.deepEqual(readProgress(scene), scene);
    const other = film.species === "dog" ? "cat" : "dog";
    assert.equal(readProgress({ ...scene, pet:{ ...pet, species:other } }), undefined);
    assert.equal(readProgress({ ...draft, extras:{ photos:false, films:[film.id] } }), undefined);
  }
});

test("incomplete answers can only resume up to the first missing requirement", () => {
  assert.equal(readProgress({ ...draft, recipient:undefined })?.step, "recipient");
  assert.equal(readProgress({ ...draft, occasion:undefined, concept:undefined })?.step, "occasion");
  assert.equal(readProgress({ ...draft, concept:undefined, adventure:"original" })?.step, "story");
  assert.equal(readProgress({ ...draft, pet:{ ...pet, photos:[] } })?.step, "photo");
  assert.equal(readProgress({ ...draft, permission:false })?.step, "photo");
  assert.equal(readProgress({ ...draft, pet:{ ...pet, name:"  " } })?.step, "about");
  assert.equal(readProgress({ ...draft, step:"photo", changing:true })?.changing, true);
  assert.equal(readProgress({ ...draft, step:"about", changing:true })?.changing, false);
});

test("bad local data cannot restore an invalid photo, story, look or duplicate add-on", () => {
  for (const data of [
    null, {}, { ...draft, step:"checkout" }, { ...draft, concept:"unknown" },
    { ...draft, pet:{ ...pet, species:"cat" } }, { ...draft, adventure:"original" },
    { ...draft, extras:{ photos:false, films:["duck"] } }, { ...draft, extras:{ photos:true, films:["kite","kite"] } },
    { ...draft, pet:{ ...pet, photos:[photo,photo,photo] } },
    ...["blob:invalid", new File([], "blank.jpg", { type:"image/jpeg" }), new File(["fixture"],"bad.svg",{type:"image/svg+xml"}),
      new File([new Uint8Array(comicJpegBytes + 1)], "large.jpg",{type:"image/jpeg"})].map(file =>
        ({ ...draft, pet:{...pet, photos:[{ ...photo, file }] } })),
  ]) assert.equal(readProgress(data), undefined);
});
