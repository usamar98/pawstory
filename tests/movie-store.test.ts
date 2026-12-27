import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";
import { ALL_FORMATS, FilePathSource, Input } from "mediabunny";
import { stagePremise } from "../lib/generation/cinematic";
import { matchingBreeds } from "../lib/breeds";
import { validLook } from "../lib/pet-look";
import { storyChoices } from "../lib/movie";
import { locales } from "../lib/core";
import { newProfile, occasions, sharedMovie } from "../lib/movie";
import { type MovieExtras, movieTotal } from "../lib/movie-extras";
import { movieTitle } from "../lib/movie-copy";
import { archivedFilms, featuredFilms, films, filmTitle, legacyPremieres, occasionFilms, premieres } from "../lib/occasion-films";
import { captionAt, storyCaptions } from "../lib/story-captions";
import { videoCheckoutSchema } from "../lib/server/input";

test("each occasion offers four live action films per species and preserves the six additional stories", async () => {
  assert.equal(occasions.length, 6);
  assert.equal(premieres.length, 48);
  assert.equal(legacyPremieres.length, 6);
  assert.equal(archivedFilms.length, 48);
  assert.equal(new Set(films.map(f => f.id)).size, 138);
  assert.equal(new Set(films.map(f => f.premise)).size, 138);
  for (const category of occasions) {
    const choices = occasionFilms(category);
    assert.equal(choices.length, 6);
    for (const species of ["dog","cat"] as const) {
      const slate = featuredFilms(species, category);
      assert.equal(slate.length, 4);
      assert.ok(slate.every(f => f.species === species && f.occasion === category));
      for (const locale of locales) {
        assert.equal(new Set(slate.map(f => filmTitle(locale, f))).size, 4);
        assert.equal(new Set(choices.map(f => filmTitle(locale, f))).size, 6);
      }
      for (const f of choices)
        assert.ok((await stat("public/teasers/" + species + "/" + f.id + ".webp")).size > 1000);
    }
  }
});

test("every cinematic choice has a distinct cover and a practical action for the same pet", async () => {
  const images = new Set(), plots = new Set();
  for (const f of premieres) {
    const data = await readFile("public/teasers/" + f.species + "/" + f.id + ".webp");
    assert.equal(data.toString("ascii",8,12), "WEBP");
    images.add(createHash("sha256").update(data).digest("hex"));
    const profile = { ...newProfile("en"), species:f.species, concept:f.id, adventure:f.adventure };
    const plot = stagePremise(profile);
    assert.equal(profile.style,"realistic");
    assert.ok(plot && plot.length <= 500);
    assert.match(plot, new RegExp(f.species,"i"));
    assert.equal(stagePremise({ ...profile, style:"cinematic" }), f.premise);
    plots.add(plot);
  }
  assert.equal(images.size,48);
  assert.equal(plots.size,48);
});

test("every live action preview has a matching production title and synchronized captions in all locales", () => {
  for (const f of premieres) {
    for (const locale of locales) {
      const profile = { ...newProfile(locale), species:f.species, concept:f.id, adventure:f.adventure, name:"Milo" };
      assert.equal(movieTitle(profile), filmTitle(locale,f));
      const captions = storyCaptions(locale,f.id);
      assert.ok(captions.length >= 6);
      assert.equal(captions[0].start, 0);
      assert.equal(captionAt(captions, 0), captions[0].text);
      assert.equal(captionAt(captions, 30), captions.at(-1)?.text);
      for (const [i, cue] of captions.entries()) {
        assert.ok(cue.start > (captions[i-1]?.start ?? -1) && cue.start < 30);
        assert.ok(cue.text.trim() && cue.text.length <= 100);
        assert.equal(captionAt(captions, cue.start), cue.text);
      }
    }
  }
});

test("each preview has a full localized narration track, including earlier films", async () => {
  const voices = new Set<string>();
  for (const f of [...premieres, ...legacyPremieres]) {
    for (const locale of locales) {
      const narration = "public/teasers/voice/" + locale + "/" + f.id + ".m4a";
      const hash = createHash("sha256").update(await readFile(narration)).digest("hex");
      const signature = locale + ":" + hash;
      assert.ok(!voices.has(signature), "Repeated narration " + narration);
      voices.add(signature);
      const voice = new Input({ formats: ALL_FORMATS, source: new FilePathSource(narration) });
      try {
        assert.equal(await (await voice.getPrimaryAudioTrack())?.getCodec(), "aac");
        assert.ok(Math.abs(await voice.computeDuration() - 30) < .06, narration);
      } finally { voice.dispose(); }
    }
  }
});

test("previews have distinct posters and 30 seconds each of H.264 and AAC", async () => {
  const signatures = new Set<string>();
  for (const f of [...premieres, ...legacyPremieres]) {
    const path = "public/teasers/" + f.species + "/" + f.id;
    assert.ok((await stat(path + ".webp")).size > 1000);
    for (const extension of [".webp", ".mp4"]) {
      const hash = createHash("sha256").update(await readFile(path + extension)).digest("hex");
      assert.ok(!signatures.has(hash), "Duplicate preview file " + path + extension);
      signatures.add(hash);
    }
    const input = new Input({ formats: ALL_FORMATS, source: new FilePathSource(path + ".mp4") });
    try {
      const track = await input.getPrimaryVideoTrack();
      assert.equal(await track?.getCodec(), "avc");
      assert.ok(Math.abs(await track!.computeDuration() - 30) < .04, path);
      assert.equal(track?.displayWidth, "width" in f ? f.width : f.portrait ? 864 : 1280);
      assert.equal(track?.displayHeight, "height" in f ? f.height : f.portrait ? 1080 : 720);
      const music = await input.getPrimaryAudioTrack();
      assert.equal(await music?.getCodec(), "aac");
      assert.ok(Math.abs(await music!.computeDuration() - 30) < .06, path);
      assert.ok(Math.abs(await input.computeDuration() - 30) < .04, path);
    } finally { input.dispose(); }
  }
});

test("all sixteen basket totals, one pet, distinct films and valid biography fields are enforced", () => {
  const profile = { ...newProfile("en"), species:"dog", name:"Bella", adventure:films[0].adventure,
    concept:films[0].id, birthDate:"2020-02-29", gender:"girl", breed:"Mixed" };
  const order = { offer:"video", tier:"short", email:"buyer@example.invalid", species:"dog", locale:"en", consent:true };
  const video = { id:randomUUID(), duration:"30", motion:"tilt", pet:0, ratio:"auto", permission:true,
    story:{ ...sharedMovie(), profile }, music:"gentle" };
  const valid = (change:object) => videoCheckoutSchema.safeParse({ ...order, video:{ ...video, ...change } }).success;
  for (const film of [...premieres, ...archivedFilms, ...legacyPremieres]) {
    const story = { ...video.story, profile:{ ...profile, concept:film.id, adventure:film.adventure } };
    assert.equal(valid({ story }), film.species === "dog");
    assert.equal(valid({ extras:{ photos:false, films:[film.id] } }), false);
  }
  for (const photos of [true,false]) for (let n=0; n<=3; n++) {
    const extras: MovieExtras = { photos, films:films.slice(1,n+1).map(f => f.id) };
    assert.ok(valid({ extras }));
    assert.equal(movieTotal(extras), 4900 + 2450*n + Number(photos)*1000);
    assert.ok(valid({ extras:{ ...extras, comic:true } }));
    assert.equal(movieTotal({ ...extras, comic:true }), 7800 + 2450*n + Number(photos)*1000);
    assert.equal(valid({ extras:{ ...extras, comic:"false" } }),false);
    assert.equal(valid({ extras:{ ...extras, comic:true, comicCents:0 } }),false);
  }
  assert.ok(valid({ story:{ ...sharedMovie(), profile:{ ...profile, look:{ size:"medium",build:"slim",tail:"curled",curl:"loose" } } } }));
  for (const change of [{ look:{ size:"giant" } }, { look:{ tail:"fluffy" } }, { look:{ tail:"short",curl:"tight" } },
    { look:{ curl:"loose" } }, { look:{ arbitrary:"text" } }, { gender:"x" },{ birthDate:"2023-02-29" },{ birthDate:"2999-01-01" },
    { breed:"<script>" },{ companions:[{ name:"Mia", species:"cat" }] },{ concept:"unknown" }])
    assert.equal(valid({ story:{ ...video.story, profile:{ ...profile,...change } } }), false);
  for (const list of [["cake"],["key","key"],["rocket","duck","bat","boat"],["unlisted"]])
    assert.equal(valid({ extras:{ photos:false, films:list } }), false);
  for (const duration of ["60","120","180"]) assert.equal(valid({ duration }),false);
});

test("breed prefixes, species and tail follow-ups stay separate in all storefronts", () => {
  assert.ok(storyChoices.every(key => String(key) !== "royal"));
  for (const locale of locales) {
    const dogs = matchingBreeds(locale, "dog", " A ");
    const cats = matchingBreeds(locale, "cat", "a");
    assert.ok(dogs.includes("Akita") && !dogs.includes("American Curl"));
    assert.ok(cats.includes("American Curl") && !cats.includes("Akita"));
    assert.ok([...dogs,...cats].every(option => /^a/i.test(option.normalize("NFD"))));
    assert.deepEqual(matchingBreeds(locale,"cat","coon"),[]);
    assert.deepEqual(matchingBreeds(locale,"dog","iever"),[]);
    assert.deepEqual(matchingBreeds(locale,"dog","Corg"),["Corgi"]);
  }
  assert.ok(matchingBreeds("es-es","dog","dalm").includes("Dálmata"));
  assert.ok(matchingBreeds("de","cat","agypt").includes("Ägyptische Mau"));
  assert.ok(validLook("cat",{ tail:"fluffy" }));
  assert.ok(!validLook("cat",{ tail:"curled", curl:"tight" }));
  assert.ok(validLook("dog",{ tail:"none" }));
  assert.ok(!validLook("dog",{ tail:"short", curl:"loose" }));
});
