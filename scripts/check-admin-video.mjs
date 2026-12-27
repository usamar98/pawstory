import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { hdFixture } from "./hd-fixture.mjs";
import { tsImport } from "tsx/esm/api";

// Use the compiled public page with a private session response. Only a recorded
// Wan clip and locally encoded H.264 fixture are used.
export async function checkAdminVideo(browser, dispatch, origin) {
  const { locales } = await tsImport("../lib/core.ts", import.meta.url);
  const { editorText } = await tsImport("../lib/marketing/video-editor.ts", import.meta.url);
  const context = await browser.newContext({ reducedMotion: "reduce" });
  await context.route("**/*", dispatch);
  await context.addCookies([{ name: "pawstory_consent", value: "essential", url: origin }]);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.setDefaultTimeout(10_000);
  const tests = [{ tier: "basic", id: "b".repeat(43) }, { tier: "premium", id: "p".repeat(43) }];
  const orderId = crypto.randomUUID();
  let signedIn = true;
  const hd = await hdFixture(browser);
  let balance = 1000, remaining = 6;
  let active;
  const posts = [], reads = [], ordered = [];
  await page.route("**/api/video/capacity", route => {
    const headers = route.request().headers();
    if (headers["x-pawstory-order"]) return route.fulfill({ json: { remaining: 10, reserved: 0 } });
    assert.ok(signedIn && tests.some(test => test.id === headers["x-pawstory-admin-video"]));
    return route.fulfill({ json: { remaining, reserved: 0, sceneCents: 120, falCents: balance } });
  });
  await page.route("**/api/admin/video", route => route.fulfill({ json: { tests: signedIn ? tests : [] } }));
  await page.route("**/api/orders/*/video", route => {
    ordered.push(route.request().url());
    return route.fulfill({ json: { tier: "premium", started: false } });
  });
  await page.route("**/api/video", async route => {
    const request = route.request();
    assert.equal(request.method(), "POST");
    posts.push(request);
    const premium = request.headers()["x-pawstory-admin-video"] === tests[1].id;
    assert.equal(request.headers()["x-pawstory-order"], undefined);
    assert.equal(request.headers()["x-pawstory-next"], undefined);
    const data = await new Response(request.postDataBuffer(), { headers: { "content-type": request.headers()["content-type"] } }).formData();
    assert.equal(data.get("index"), "0");
    assert.equal(data.get("duration"), premium ? "120" : "60");
    assert.equal(data.has("anchor"), false);
    active = { id: data.get("id"), duration: data.get("duration"), ready: premium ? [0, 1, 2, 3, 4, 5] : [0, 1, 2], startedAt: Date.now() };
    return route.fulfill({ status: 202, json: { ticket: active.id } });
  });
  await page.route("**/api/video/film", async route => {
    const headers = route.request().headers();
    assert.equal(headers["x-pawstory-draft"], active.id);
    assert.equal(headers["x-pawstory-order"], undefined);
    const shot = headers["x-pawstory-scene"];
    if (!shot) return route.fulfill({ json: active });
    reads.push(Number(shot));
    return route.fulfill({ contentType: "video/mp4", body: hd });
  });
  page.on("request", request => {
    const url = new URL(request.url());
    if (/\/(checkout|preview|comics)$/.test(url.pathname) || (request.isNavigationRequest() && url.pathname.endsWith("/create"))) {
      errors.push("Unexpected comic step " + url.pathname);
    }
  });
  try {
    await page.addInitScript(id => sessionStorage.setItem("pawstory_video_order", id), orderId);
    const lengths = page.locator(".movie-options select").last();
    for (const locale of locales) {
      const t = editorText(locale);
      const url = origin + "/" + locale + "/pet-video-maker";
      await page.setViewportSize({ width: locale === "en" ? 1366 : 360, height: 900 });
      await page.goto(locale === "de" ? url + "#admin" : url);
      await page.getByRole("heading", { name: t.adminTitle }).waitFor();
      const offers = page.locator(".movie-bundles li a");
      assert.deepEqual(await offers.evaluateAll(links => links.map(a => a.hash)), ["#admin=basic", "#admin=premium"]);
      assert.equal(await page.locator(".movie-bundles a[href*='/create']").count(), 0);
      assert.equal(await page.locator(".movie-bundles a[href*='?offer=video']").getAttribute("href"), "/" + locale + "/pet-video-maker?offer=video");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (locale === "en") await page.screenshot({ path: "test-results/admin-video-plans.png" });
      for (const plan of tests) {
        await page.locator(`.movie-bundles a[href="#admin=${plan.tier}"]`).click();
        await lengths.waitFor();
        assert.equal(page.url(), url + "#admin=" + plan.tier);
        const values = plan.tier === "premium" ? ["120"] : ["60"];
        assert.equal(await lengths.inputValue(), values[0]);
        assert.match(await page.locator(".movie-submit").innerText(), /1080p/);
        assert.equal(await page.locator('.movie-options option[value="1:1"]').count(), 0);
        assert.deepEqual(await lengths.locator("option").evaluateAll(options => options.map(o => o.value)), values);
        assert.equal(await page.locator(".story-grid input").count(), 17);
        assert.equal(await page.locator("[name=movie-adventure][value=royal]").count(),0);
        assert.equal(await page.locator("select[name=narrator]").inputValue(), "warm");
        assert.ok(await page.locator("input[name=subtitles]").isChecked());
        await page.locator(".story-modes button").last().click();
        assert.equal(await page.getByRole("radio").count(), 12);
        assert.equal(await page.locator(".movie-music option").count(), 8);
        assert.ok(await page.locator(".movie-submit").isDisabled());
        const panel = page.locator(".movie-capacity");
        await panel.getByText(t.falBalance, { exact: true }).waitFor();
        await panel.getByText(t.remainingScenes).waitFor();
        if (plan.tier === "premium") {
          assert.ok(await lengths.isDisabled());
          const refresh = panel.getByRole("button", { name: t.refresh });
          assert.equal(await panel.locator("b").first().innerText(), "6");
          assert.match(await panel.innerText(), /7[.,]20/);
          await page.locator('.movie-upload input[type="file"]').setInputFiles(path.resolve("public/art/milo-run.webp"));
          await page.locator(".movie-permission input").check();
          assert.ok(await page.locator(".movie-submit").isEnabled());
          balance = 719;
          await refresh.click();
          await panel.getByText(t.falCredits).waitFor();
          assert.ok(await page.locator(".movie-submit").isDisabled());
          balance = null;
          remaining = 5;
          await refresh.click();
          await panel.getByText(t.unknownBalance).waitFor();
          await panel.getByText(t.adminBudget).waitFor();
          assert.ok(await page.locator(".movie-submit").isDisabled());
          balance = 1000;
          remaining = 6;
          await refresh.click();
          await panel.getByText(t.falBalance, { exact: true }).waitFor();
          assert.ok(await page.locator(".movie-submit").isEnabled());
          await panel.scrollIntoViewIfNeeded();
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (plan.tier === "premium" && ["en", "de"].includes(locale)) {
          await page.screenshot({ path: "test-results/admin-video-" + locale + ".png" });
        }
        await page.getByRole("link", { name: t.adminChange }).click();
        await offers.first().waitFor();
      }
    }
    assert.equal(ordered.length, 0);
    assert.equal(posts.length, 0);
    const url = origin + "/en/pet-video-maker";
    await page.goto(url + "#admin=basic");
    await page.locator(".story-modes button").last().click();
    await page.locator('.movie-upload input[type="file"]').setInputFiles(path.resolve("public/art/milo-run.webp"));
    await page.locator(".movie-permission input").check();
    await page.locator(".movie-submit").click();
    const download = page.locator(".movie-result a[download]");
    await download.waitFor();
    assert.equal(posts.length, 1);
    assert.equal(posts[0].headers()["x-pawstory-admin-video"], tests[0].id);
    assert.equal(posts[0].headers()["x-pawstory-order"], undefined);
    assert.deepEqual(reads, [0, 1, 2]);
    const saving = page.waitForEvent("download");
    await download.click();
    const saved = await saving;
    assert.equal(saved.suggestedFilename(), "MyPawStory.mp4");
    assert.equal((await readFile(await saved.path())).toString("ascii", 4, 8), "ftyp");
    const t = editorText("en");
    await page.reload();
    await download.waitFor();
    await page.getByRole("link", { name: t.adminChange }).click();
    await page.locator('.movie-bundles a[href="#admin=premium"]').click();
    await lengths.waitFor();
    await page.goBack();
    await page.locator('.movie-bundles a[href="#admin=basic"]').click();
    await download.waitFor();
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: t.reset }).click();
    await lengths.waitFor();
    assert.equal(posts.length, 1);
    assert.equal(ordered.length, 0);
    assert.equal(await page.evaluate(() => sessionStorage.getItem("pawstory_video_order")), orderId);
    await page.goto(url + "#admin=premium");
    await page.locator(".story-modes button").last().click();
    await lengths.waitFor();
    assert.equal(await lengths.inputValue(), "120");
    await page.locator('.movie-upload input[type="file"]').setInputFiles(path.resolve("public/art/milo-run.webp"));
    await page.locator(".movie-permission input").check();
    await page.locator(".movie-submit").click();
    await download.waitFor({ timeout: 90_000 });
    assert.equal(posts.length, 2);
    assert.equal(reads.length, 9);
    await page.waitForFunction(() => {
      const movie = document.querySelector(".movie-view video");
      return movie?.videoWidth === 1920 && movie.videoHeight === 1080 && Math.abs(movie.duration - 120) < 0.2;
    });
    const savingLong = page.waitForEvent("download");
    await download.click();
    const longMovie = await savingLong;
    assert.equal(longMovie.suggestedFilename(), "MyPawStory.mp4");
    assert.equal((await readFile(await longMovie.path())).toString("ascii", 4, 8), "ftyp");
    signedIn = false;
    await page.reload();
    await page.getByText(t.adminRequired).waitFor();
    assert.equal(await page.locator(".movie-upload").count(), 0);
    assert.equal(ordered.length, 0);
    await page.goto(origin + "/fr/pet-video-maker#order=" + orderId);
    await lengths.waitFor();
    await page.getByText(editorText("fr").remainingScenes).waitFor();
    assert.equal(await page.getByText(editorText("fr").falBalance).count(), 0);
    assert.equal(await lengths.inputValue(), "120");
    assert.deepEqual(ordered, [origin + "/api/orders/" + orderId + "/video"]);
    assert.deepEqual(errors, []);
    console.log("Passed admin budget checks in six locales, isolated drafts, 60s and 120s MP4 exports, sign-out and paid access.");
  } finally {
    await context.close();
  }
}
