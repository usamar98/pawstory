import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { tsImport } from "tsx/esm/api";

// Use the compiled public page with a private session response. Only a recorded
// 5-second fixture is used, so this never submits a paid render.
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
  let balance = 1000, remaining = 36, longScene = 0;
  const posts = [], reads = [], ordered = [];
  await page.route("**/api/video/capacity", route => {
    const headers = route.request().headers();
    if (headers["x-pawstory-order"]) return route.fulfill({ json: { remaining: 10, reserved: 0 } });
    assert.ok(signedIn && tests.some(test => test.id === headers["x-pawstory-admin-video"]));
    return route.fulfill({ json: { remaining, reserved: 0, sceneCents: 10, falCents: balance } });
  });
  await page.route("**/api/admin/video", route => route.fulfill({ json: { tests: signedIn ? tests : [] } }));
  await page.route("**/api/orders/*/video", route => {
    ordered.push(route.request().url());
    return route.fulfill({ json: { tier: "premium", started: false } });
  });
  await page.route("**/api/video", async route => {
    const request = route.request();
    if (request.method() === "POST") {
      posts.push(request);
      if (request.headers()["x-pawstory-admin-video"] === tests[1].id) {
        assert.equal(request.headers()["x-pawstory-order"], undefined);
        assert.equal(request.headers()["x-pawstory-next"], longScene ? "proof-" + longScene : undefined);
        const data = await new Response(request.postDataBuffer(), { headers: { "content-type": request.headers()["content-type"] } }).formData();
        assert.equal(data.get("index"), String(longScene));
        assert.equal(data.get("duration"), "180");
        assert.equal(data.has("anchor"), longScene % 6 === 5 && longScene < 35);
        longScene++;
      }
      return route.fulfill({ status: 202, json: { ticket: "admin-fixture" } });
    }
    reads.push(request.headers()["x-pawstory-video"]);
    return route.fulfill({ contentType: "video/mp4", body: await readFile("public/video/milo.mp4"),
      headers: longScene && longScene < 36 ? { "x-pawstory-next": "proof-" + longScene } : {} });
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
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (locale === "en") await page.screenshot({ path: "test-results/admin-video-plans.png" });
      for (const plan of tests) {
        await page.locator(`.movie-bundles a[href="#admin=${plan.tier}"]`).click();
        await lengths.waitFor();
        assert.equal(page.url(), url + "#admin=" + plan.tier);
        assert.equal(await lengths.inputValue(), "5");
        const values = ["5", "10", "15", "20", "25", "30", "60"];
        if (plan.tier === "premium") values.push("120", "180");
        assert.deepEqual(await lengths.locator("option").evaluateAll(options => options.map(o => o.value)), values);
        assert.equal(await page.getByRole("radio").count(), 12);
        assert.equal(await page.locator(".movie-music option").count(), 8);
        assert.ok(await page.locator(".movie-submit").isDisabled());
        const panel = page.locator(".movie-capacity");
        await panel.getByText(t.falBalance, { exact: true }).waitFor();
        await panel.getByText(t.remainingScenes).waitFor();
        if (plan.tier === "premium") {
          await lengths.selectOption("180");
          const refresh = panel.getByRole("button", { name: t.refresh });
          assert.equal(await panel.locator("b").first().innerText(), "36");
          assert.match(await panel.innerText(), /3[.,]60/);
          await page.locator('.movie-upload input[type="file"]').setInputFiles(path.resolve("public/art/milo-run.webp"));
          await page.locator(".movie-permission input").check();
          assert.ok(await page.locator(".movie-submit").isEnabled());
          balance = 359;
          await refresh.click();
          await panel.getByText(t.falCredits).waitFor();
          assert.ok(await page.locator(".movie-submit").isDisabled());
          balance = null;
          remaining = 35;
          await refresh.click();
          await panel.getByText(t.unknownBalance).waitFor();
          await panel.getByText(t.adminBudget).waitFor();
          assert.ok(await page.locator(".movie-submit").isDisabled());
          balance = 1000;
          remaining = 36;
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
    await page.locator('.movie-upload input[type="file"]').setInputFiles(path.resolve("public/art/milo-run.webp"));
    await page.locator(".movie-permission input").check();
    await page.locator(".movie-submit").click();
    const download = page.locator(".movie-result a[download]");
    await download.waitFor();
    assert.equal(posts.length, 1);
    assert.equal(posts[0].headers()["x-pawstory-admin-video"], tests[0].id);
    assert.equal(posts[0].headers()["x-pawstory-order"], undefined);
    assert.deepEqual(reads, ["admin-fixture"]);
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
    await lengths.selectOption("180");
    await page.locator('.movie-upload input[type="file"]').setInputFiles(path.resolve("public/art/milo-run.webp"));
    await page.locator(".movie-permission input").check();
    await page.locator(".movie-submit").click();
    await download.waitFor({ timeout: 90_000 });
    assert.equal(longScene, 36);
    assert.equal(posts.length, 37);
    assert.equal(reads.length, 37);
    await page.waitForFunction(() => Math.abs(document.querySelector(".movie-view video")?.duration - 180) < 0.2);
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
    assert.equal(await lengths.inputValue(), "30");
    assert.deepEqual(ordered, [origin + "/api/orders/" + orderId + "/video"]);
    assert.deepEqual(errors, []);
    console.log("Passed five-language admin budget checks, isolated drafts, 5s and 180s MP4 exports, sign-out and paid access.");
  } finally {
    await context.close();
  }
}
