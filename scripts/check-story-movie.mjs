import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ALL_FORMATS, FilePathSource, Input } from "mediabunny";
import { hdFixture } from "./hd-fixture.mjs";

// Real offline AVC encode and audio mix through the production editor. Use
// our own five-second instrumental in place of a paid provider voice sample.
export async function checkStoryMovie(browser, dispatch, origin) {
  await checkLength(browser, dispatch, origin, 30);
  await checkLength(browser, dispatch, origin, 60);
  await checkLength(browser, dispatch, origin, 120);
}

async function checkLength(browser, dispatch, origin, seconds) {
  const tier = seconds === 30 ? "short" : seconds === 60 ? "basic" : "premium";
  const count = seconds / 10;
  const narrated = seconds <= 60;
  const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } });
  await context.route("**/*", dispatch);
  await context.addCookies([{ name: "pawstory_consent", value: "essential", url: origin }]);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const film = await hdFixture(browser, 10);
  const audio = await readFile("public/music/gentle-short.m4a");
  const admin = "t".repeat(43);
  const title = "Milo · Mission im All";
  let submitted = 0, voices = 0, scenes = 0, id;
  const lines = Array.from({ length: count }, (_, i) => "Kapitel " + (i + 1) + " – Milo fliegt durch die Sterne und findet seinen Freund.");
  await page.route("**/api/admin/video", r => r.fulfill({ json: { tests: [{ tier, id: admin }] } }));
  await page.route("**/api/video/capacity", r => r.fulfill({ json: { remaining: 100, reserved: 0, sceneCents: 70 } }));
  await page.route("**/api/video", async route => {
    submitted++;
    const request = route.request();
    const form = await new Response(request.postDataBuffer(), { headers: { "content-type": request.headers()["content-type"] } }).formData();
    assert.equal(request.headers()["x-pawstory-admin-video"], admin);
    assert.equal(request.headers()["x-pawstory-order"], undefined);
    assert.equal(form.get("duration"), String(seconds));
    const story = JSON.parse(form.get("story"));
    assert.equal(story.profile.name, "Milo");
    assert.equal(story.profile.adventure, narrated ? "space-explorer" : "original");
    assert.equal(story.profile.idea, narrated ? "" : "Milo rettet einen kleinen Stern.");
    assert.equal(story.profile.locale, "de");
    assert.equal(story.profile.style, "realistic");
    assert.equal(story.subtitles, narrated);
    assert.equal(story.voice, narrated ? "deep" : "off");
    id = form.get("id");
    await route.fulfill({ status: 202, json: { ticket: id } });
  });
  await page.route("**/api/video/film", async route => {
    const headers = route.request().headers();
    assert.equal(headers["x-pawstory-draft"], id);
    if (headers["x-pawstory-photo"]) {
      assert.equal(headers["x-pawstory-scene"], "5");
      return route.fulfill({ body: await readFile("public/art/social-dog.jpg"), contentType: "image/jpeg" });
    }
    if (headers["x-pawstory-narration"]) {
      voices++;
      return route.fulfill({ body: audio, contentType: "audio/mp4" });
    }
    if (headers["x-pawstory-scene"]) {
      scenes++;
      return route.fulfill({ body: film, contentType: "video/mp4" });
    }
    return route.fulfill({ json: { id, startedAt: Date.now(), duration: String(seconds), ready: lines.map((_, i) => i),
      ...(seconds === 30 && { photoCount: 6, extraScripts: [{ title:"Bonus", lines, locale:"de", voice:"deep", subtitles:true }] }),
      screenplay: { title, lines, continuous: true, locale: "de", voice: narrated ? "deep" : "off", subtitles: narrated } } });
  });
  try {
    await page.goto(origin + "/de/pet-video-maker#admin=" + tier);
    await page.locator('.movie-upload input[type=file]').setInputFiles("public/art/milo-run.webp");
    await page.locator("[name=story-name]").fill("Milo");
    if (narrated) await page.locator("[name=movie-adventure][value=space-explorer]").check();
    else await page.locator("[name=story-idea]").fill("Milo rettet einen kleinen Stern.");
    await page.locator("[name=narrator]").selectOption(narrated ? "deep" : "off");
    if (!narrated) await page.locator("[name=subtitles]").uncheck();
    if (narrated) await page.locator(".movie-maker").screenshot({ path: "test-results/movie-settings-de.png" });
    await page.locator(".movie-permission input").check();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.locator(".movie-submit").click();
    const download = page.locator(".movie-result a[download]");
    await download.or(page.locator(".movie-maker .studio-error")).first().waitFor({ timeout: 180_000 });
    assert.ok(await download.isVisible(), (await page.locator(".movie-maker").innerText()).slice(-550));
    assert.equal(submitted, 1);
    assert.equal(voices, narrated ? count : 0);
    assert.equal(scenes, count);
    const save = page.waitForEvent("download");
    await download.click();
    const target = await (await save).path();
    const result = new Input({ formats: ALL_FORMATS, source: new FilePathSource(target) });
    try {
      const video = await result.getPrimaryVideoTrack();
      assert.equal(await video.getCodec(), "avc");
      assert.equal(await video.getDisplayHeight(), 1080);
      assert.equal(await video.getDisplayWidth(), 1920);
      assert.equal(await (await result.getPrimaryAudioTrack()).getCodec(), "aac");
      assert.ok(Math.abs(await result.computeDuration() - seconds) < .1);
    } finally { result.dispose(); }
    // Source fixture has a solid dark background in both text areas.
    const pixels = await page.locator("video.movie-screen").evaluate(async (video, seconds) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1920;
      canvas.height = 1080;
      const ctx = canvas.getContext("2d");
      video.pause();
      // A seek can finish before Chrome has presented the new frame to the canvas.
      const seek = async time => {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error(`No decoded frame at ${time}s`)), 12000);
          const presented = (_, frame) => {
            if (Math.abs(frame.mediaTime - time) > .08) {
              video.requestVideoFrameCallback(presented);
              return;
            }
            clearTimeout(timer);
            resolve();
          };
          video.requestVideoFrameCallback(presented);
          video.currentTime = time;
        });
        ctx.drawImage(video, 0, 0);
      };
      const countText = y => {
        const frame = ctx.getImageData(0, y, 1920, 220).data;
        let n = 0;
        for (let i = 0; i < frame.length; i += 4) if (frame[i] > 185 && frame[i + 1] > 160) n++;
        return n;
      };
      await seek(1);
      const opening = [countText(75), countText(780)];
      await seek(8);
      const afterSpeech = countText(780);
      // Check decoded pixels at the two joins. A per-shot fade turns the
      // burgundy background almost black for a quarter of a second.
      for (const boundary of [9.96, 10, 19.96, 20]) {
        await seek(boundary);
        if (ctx.getImageData(40, 40, 1, 1).data[0] < 50) throw new Error("Dark cut at " + boundary);
      }
      await seek(seconds - 1);
      return [...opening, afterSpeech, countText(75)];
    }, seconds);
    assert.ok(pixels[0] > 100 && (narrated ? pixels[1] > 100 : pixels[1] === 0) && pixels[2] === 0 && pixels[3] > 100, pixels.join(","));
    if (seconds === 30) {
      const photos = page.locator(".cinema-downloads .studio-chip");
      assert.equal(await photos.count(),6);
      const image = page.waitForEvent("download");
      await photos.last().click();
      assert.equal((await image).suggestedFilename(),"MyPawStory-photo-6.jpg");
      const more = page.waitForEvent("download",{timeout:120000});
      await page.locator(".cinema-downloads .site-button").click();
      const bonus = await more;
      assert.equal(bonus.suggestedFilename(),"MyPawStory-film-2.mp4");
      const mp4 = new Input({formats:ALL_FORMATS,source:new FilePathSource(await bonus.path())});
      try {
        assert.ok(Math.abs(await mp4.computeDuration()-30)<.1);
        assert.equal(await (await mp4.getPrimaryAudioTrack()).getCodec(),"aac");
      } finally { mp4.dispose(); }
      assert.equal(voices,6);
      assert.equal(scenes,6);
    }
    assert.deepEqual(errors, []);
    console.log("Verified offline story movie", { seconds, narrated, scenes, voices, pixels });
  } finally { await context.close(); }
}
