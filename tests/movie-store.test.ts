import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { stat } from "node:fs/promises";
import test from "node:test";
import { ALL_FORMATS, FilePathSource, Input } from "mediabunny";
import { locales } from "../lib/core";
import { newProfile, occasions, sharedMovie } from "../lib/movie";
import { type MovieExtras, movieTotal } from "../lib/movie-extras";
import { movieTitle } from "../lib/movie-copy";
import { films, filmTitle, occasionFilms } from "../lib/occasion-films";
import { videoCheckoutSchema } from "../lib/server/input";

test("six occasions each have three pairs of playable previews with localized production briefs", async () => {
  assert.equal(occasions.length, 6);
  assert.equal(new Set(films.map(f => f.id)).size, 36);
  assert.equal(new Set(films.map(f => f.premise)).size, 36);
  for (const category of occasions) {
    const choices = occasionFilms(category);
    assert.equal(choices.length, 6);
    for (const locale of locales) {
      assert.equal(new Set(choices.map(f => filmTitle(locale, f))).size, 6);
      for (const f of choices) {
        const profile = { ...newProfile(locale), concept:f.id, adventure:f.adventure, name:"Milo" };
        assert.equal(movieTitle(profile), filmTitle(locale,f));
      }
    }
    for (const f of choices) {
      const path = "public/teasers/" + f.id;
      assert.ok((await stat(path + ".webp")).size > 1000);
      const input = new Input({ formats: ALL_FORMATS, source: new FilePathSource(path + ".mp4") });
      try {
        assert.equal(await (await input.getPrimaryVideoTrack())?.getCodec(), "avc");
        assert.ok(Math.abs(await input.computeDuration() - 4) < .01);
      } finally { input.dispose(); }
    }
  }
});

test("all eight basket totals, one pet, distinct films and valid biography fields are enforced", () => {
  const profile = { ...newProfile("en"), species:"dog", name:"Bella", adventure:films[0].adventure,
    concept:films[0].id, birthDate:"2020-02-29", gender:"girl", breed:"Mixed" };
  const order = { offer:"video", tier:"short", email:"buyer@example.invalid", species:"dog", locale:"en", consent:true };
  const video = { id:randomUUID(), duration:"30", motion:"tilt", pet:0, ratio:"auto", permission:true,
    story:{ ...sharedMovie(), profile }, music:"gentle" };
  const valid = (change:object) => videoCheckoutSchema.safeParse({ ...order, video:{ ...video, ...change } }).success;
  for (const photos of [true,false]) for (let n=0; n<=3; n++) {
    const extras: MovieExtras = { photos, films:films.slice(1,n+1).map(f => f.id) };
    assert.ok(valid({ extras }));
    assert.equal(movieTotal(extras), 4900 + 2450*n + Number(photos)*1000);
  }
  for (const change of [{ gender:"x" },{ birthDate:"2023-02-29" },{ birthDate:"2999-01-01" },
    { breed:"<script>" },{ companions:[{ name:"Mia", species:"cat" }] },{ concept:"unknown" }])
    assert.equal(valid({ story:{ ...video.story, profile:{ ...profile,...change } } }), false);
  for (const list of [["cake"],["key","key"],["rocket","duck","bat","boat"],["unlisted"]])
    assert.equal(valid({ extras:{ photos:false, films:list } }), false);
  for (const duration of ["60","120","180"]) assert.equal(valid({ duration }),false);
});
