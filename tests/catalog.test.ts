import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { bookForPets, locales, petLimits, plans, themes } from "../lib/core";
import { adventures } from "../lib/adventures";
import { registerAdventures } from "../scripts/register-adventures";
import { editorText } from "../lib/marketing/video-editor";
import { navigationEvents } from "../lib/marketing/meta-events";
import { movieLabels } from "../lib/marketing/movie-plans";
import { videoCopy } from "../lib/marketing/video-copy";
import { comicFeatures } from "../lib/messages";
import { videoMotions, videoMusic, videoRatios } from "../lib/video";

test("each language has six distinct covers with localized titles and an image", async () => {
  for (const locale of locales) {
    assert.equal(new Set(themes.map((id) => adventures[locale][id].sample)).size, 6);
    for (const id of themes) assert.ok(adventures[locale][id].title && adventures[locale][id].alt);
  }
  for (const id of themes) {
    const bytes = await readFile(`public/art/${id}.webp`);
    assert.equal(bytes.subarray(8, 12).toString(), "WEBP");
  }
});

test("the production catalog sync verifies the existing project and never resets disabled stories", async () => {
  const catalog = new Map<string, boolean>();
  const writes: string[] = [];
  const client = createClient("https://db.invalid", "test", {
    global: { fetch: async (input, init) => {
      const request = new Request(input, init);
      const url = new URL(request.url);
      assert.equal(url.pathname, "/rest/v1/story_templates");
      if (request.method === "POST") {
        assert.equal(url.searchParams.get("on_conflict"), "id");
        assert.match(request.headers.get("prefer") ?? "", /resolution=ignore-duplicates/);
        for (const { id } of await request.json()) {
          writes.push(id);
          catalog.set(id, true);
        }
        return new Response(null, { status: 201 });
      }
      const ids = url.searchParams.get("id") ?? "";
      return Response.json([...catalog.keys()].filter((key) => ids.includes(key)).map((id) => ({ id })));
    } },
  });
  await assert.rejects(registerAdventures(client), /verify/);
  assert.equal(writes.length, 0);
  catalog.set("superhero", true);
  catalog.set("secret-life", true);
  catalog.set("birthday", false);
  await registerAdventures(client);
  await registerAdventures(client);
  assert.deepEqual(writes, ["space-explorer", "pirate-treasure", "the-day-i-found-you"]);
  assert.equal(catalog.get("birthday"), false);
});

test("the catalog and localized cards distinguish single pets, pairs and larger casts", () => {
  assert.deepEqual(petLimits, { comic: 1, video: 1, bundle: 2, premium: 5 });
  assert.equal(plans.basic.pages, 18);
  assert.equal(plans.premium.pages, 24);
  assert.deepEqual([1,2,3,4,5].map(n => bookForPets("comic", n)), ["comic", "bundle", "premium", "premium", "premium"]);
  assert.equal(bookForPets("premium", 2), "premium");
  for (const locale of locales) {
    assert.match(comicFeatures(locale, "basic", "comic").pets, /1/);
    assert.match(comicFeatures(locale, "basic", "bundle").pets, /2/);
    assert.match(comicFeatures(locale, "premium", "premium").pets, /5/);
  }
});

test("all locales describe the AI clip and label every supported movement and shape", () => {
  for (const locale of locales) {
    const text = editorText(locale);
    for (const option of [...videoMotions, ...videoMusic, ...videoRatios]) assert.ok(text[option].trim());
    assert.match(text.permission, /fal/);
    const moviePath = "/" + locale + "/pet-video-maker";
    assert.equal(navigationEvents(locale, moviePath, "example", "video")[1].data?.value, 29);
    assert.equal(navigationEvents(locale, moviePath, "example", "video", "short")[1].data?.value, 19);
    assert.equal(navigationEvents(locale, moviePath, "example", "video", "premium")[1].data?.value, 49);
    assert.match(videoCopy[locale].description, /1080p.*30.*19.*29.*49/);
    assert.ok(videoCopy[locale].answers.some(([, body]) => movieLabels[locale].plans.every(name => body.includes(name))));
    assert.equal(videoMotions.at(-1), "custom");
    assert.equal(videoMusic.at(-1), "upload");
    assert.ok(text.motionExample.length <= 180 && text.motionTip.includes("fal"));
    assert.equal(videoCopy[locale].ideas.length, 3);
    assert.ok(videoCopy[locale].answers.some(([, body]) => body.includes("MP3")));
    assert.ok(videoCopy[locale].answers.some(([, body]) => body.includes("1080p") && body.includes("MP4")));
  }
});
