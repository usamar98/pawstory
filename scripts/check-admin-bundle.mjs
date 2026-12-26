import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { hdFixture } from "./hd-fixture.mjs";
import { build } from "esbuild";
import { tsImport } from "tsx/esm/api";

// Render the real private order page client against a local fixture. The
// dashboard and payment services are never contacted during these checks.
export async function checkAdminBundle(browser, dispatch, origin) {
  const hd = await hdFixture(browser);
  const { locales } = await tsImport("../lib/core.ts", import.meta.url);
  const { phrase } = await tsImport("../lib/messages.ts", import.meta.url);
  const { outputFiles } = await build({
    stdin: { loader: "tsx", resolveDir: process.cwd(), contents: `
      import { createRoot } from "react-dom/client";
      import { Order } from "./components/studio/order";
      createRoot(document.getElementById("app")).render(
        <Order id={location.pathname.split("/").at(-1)} initialStatus="generating" adminTest locale={document.documentElement.lang} />
      );` },
    bundle: true, write: false, jsx: "automatic", minify: true,
    define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" },
  });
  const styles = (await readFile(".next/server/app/en.html", "utf8")).match(/<link rel="stylesheet"[^>]*>/g).join("");
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  await ctx.route("**/*", dispatch);
  await ctx.addCookies([{ name: "pawstory_consent", value: "essential", url: origin }]);
  const page = await ctx.newPage();
  page.setDefaultTimeout(9000);
  const errors = [], orders = [];
  let signedIn = true, projectId, locale, orderId, progress;
  page.on("pageerror", e => errors.push(e.message));
  page.on("request", request => {
    if (request.url().includes("stripe.com") || request.url().includes("/api/checkout") ||
      (request.method() === "POST" && request.url().includes("/api/video"))) errors.push(request.url());
  });
  const tests = [{ tier: "basic", id: "b".repeat(43) }, { tier: "premium", id: "p".repeat(43) }];
  await page.route("**/api/admin/video", route => route.fulfill({ json: { tests: signedIn ? tests : [] } }));
  await page.route("**/api/preview", async route => {
    const request = route.request();
    const content = await new Response(request.postDataBuffer(), { headers: { "content-type": request.headers()["content-type"] } }).formData();
    const project = JSON.parse(content.get("project"));
    assert.equal(project.idea, "Milo sends a message in a bottle");
    assert.equal(project.adventure, "letter");
    assert.equal(project.theme, "the-day-i-found-you");
    assert.equal(project.style, "cinematic");
    assert.equal(project.pets[0].name, "Milo");
    assert.equal(route.request().headers()["x-pawstory-admin-preview"], "1");
    return route.fulfill({ status: 202, json: { projectId } });
  });
  await page.route("**/api/preview/*", route => {
    if (route.request().url().includes("?cover")) return route.fulfill({ path: "public/art/superhero.webp", contentType: "image/webp" });
    if (route.request().url().includes("?videoPhoto=")) return route.fulfill({ path: "public/art/milo-run.webp", contentType: "image/webp" });
    return route.fulfill({ json: {
      title: "Milo", status: "completed", style: "classic", theme: "superhero", cover: "/art/superhero.webp",
      locale, adminTest: signedIn, available: { basic: true, premium: true, ultimate: false }, petCount: 1, pets: [{ name: "Milo" }],
    } });
  });
  await page.route("**/api/admin/comics", route => {
    orders.push(route.request().postDataJSON());
    orderId = randomUUID();
    return route.fulfill({ json: { url: "/" + locale + "/orders/" + orderId } });
  });
  await page.route(origin + "/*/orders/*", route => route.fulfill({ contentType: "text/html",
    body: `<!doctype html><html lang="${locale}"><head>${styles}</head><body><div id="app"></div></body></html>` }));
  await page.route("**/api/orders/*", route => route.fulfill({ json: {
    status: "generating", stage: "illustrations", progress: 43, videoTier: orders.at(-1).tier, videoProgress: progress,
  } }));
  await page.route("**/api/orders/*/video", route => route.fulfill({ json: {
    tier: orders.at(-1).tier, adminOrder: true, started: progress === "ready",
  } }));
  await page.route("**/api/video/film", route => {
    const headers = route.request().headers();
    assert.equal(headers["x-pawstory-order"], orderId);
    assert.equal(headers["x-pawstory-admin-video"], undefined);
    return headers["x-pawstory-scene"] === undefined ? route.fulfill({ json: {
      ...orders.at(-1).video, ready: orders.at(-1).tier === "basic" ? [0,1,2] : [0,1,2,3,4,5], startedAt: Date.now(),
    } }) : route.fulfill({ body: hd, contentType: "video/mp4" });
  });
  const t = key => phrase(locale, key);
  const fit = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), page.url());
  const review = async () => {
    await page.locator(".bundle-editor").waitFor();
    assert.equal(await page.locator("main .studio-price, main .payment-options, main input[type=email]").count(), 0);
    assert.equal(await page.getByText(t("bundleNow"), { exact: true }).count(), 0);
    await fit();
  };
  const openOrder = async () => {
    await page.waitForURL(origin + "/" + locale + "/orders/" + orderId);
    await page.addScriptTag({ content: outputFiles[0].text });
    await page.getByText(t("adminOrderNote")).waitFor();
    await page.locator('[data-video-status="' + progress + '"]').waitFor();
    assert.equal(await page.locator(".bundle-status .studio-card").count(), 2);
    assert.equal(await page.evaluate(() => sessionStorage.getItem("pawstory_video_order")), null);
    await fit();
  };
  try {
    for (const [i, code] of locales.entries()) {
      locale = code;
      projectId = randomUUID();
      const url = origin + "/" + code;
      await page.setViewportSize({ width: [1320, 320, 375, 768, 414, 390][i], height: 925 });
      await page.goto(url + "/pet-video-maker#admin");
      await page.locator('a[href="#admin=bundle"]').click();
      const next = page.locator(".movie-starter button[type=submit]");
      await page.locator(".movie-starter input[type=file]").setInputFiles("public/art/milo-run.webp");
      await page.locator(".movie-starter .movie-pick img").waitFor();
      await page.locator(".movie-starter input[type=checkbox]").check();
      await next.click();
      const length = ["60","120","60","120","60","120"][i];
      const tier = length === "60" ? "basic" : "premium";
      await page.locator(".movie-options select").last().selectOption(length);
      await page.locator("input[name=story-name]").fill("Milo");
      await page.locator("input[name=movie-adventure][value=letter]").check();
      await page.locator("[name=story-idea]").fill("Milo sends a message in a bottle");
      await page.locator("select[name=narrator]").selectOption("deep");
      await next.click();
      await page.locator(".movie-music select").selectOption("lofi");
      await next.click();
      await page.getByText(t("adminBundleSaved")).waitFor();
      assert.equal(await page.locator('input[name="pet-name"]').inputValue(), "Milo");
      const nextComic = page.locator(".studio-footer button[type=submit]");
      await nextComic.click();
      assert.equal(await page.locator("input[name=adventure]:checked").inputValue(), "letter");
      assert.equal(await page.locator("[name=story-idea]").inputValue(), "Milo sends a message in a bottle");
      await nextComic.click();
      await nextComic.click();
      await review();
      const combined = page.getByRole("button", { name: t("adminBoth"), exact: true });
      await combined.click();
      const confirm = page.locator(".bundle-editor .studio-checkbox input[type=checkbox]");
      assert.equal(await confirm.evaluate(node => node.validity.valueMissing), true);
      assert.equal(orders.length, i * 2);
      await confirm.check();
      if (!i) await page.locator(".studio-shell form").screenshot({ path: "test-results/admin-bundle-form.png" });
      progress = ["ready", "scheduled", "rendering", "retry", "rendering", "ready"][i];
      await combined.click();
      await openOrder();
      assert.deepEqual(orders.at(-1), { projectId, offer: tier === "basic" ? "bundle" : "premium", tier, dedication: "",
        video: { id: projectId, duration: length, motion: "tilt", story: { voice: "deep", subtitles: true }, music: "lofi", ratio: "auto", permission: true, pet: 0 } });
      if (progress === "rendering") await page.getByText(t("adminRendering")).waitFor();
      if (progress === "retry") await page.getByText(t("adminRetry")).waitFor();
      if (i < 2) await page.screenshot({ path: "test-results/admin-bundle-order-" + code + ".png" });
      if (progress === "ready") {
        await page.locator("[data-video-status] a.site-button").click();
        await page.locator(".movie-result a[download]").waitFor({ timeout: 30000 });
        assert.equal(await page.getByText(t("adminNewTest")).count(), 1);
      }
      // Dashboard entry with an existing cover. Test a deliberate deferral.
      projectId = randomUUID();
      await page.goto(url + "/create?test=bundle");
      await page.locator(".story-classic").click();
      await page.locator(".studio-shell > .bundle-summary").waitFor();
      assert.ok((await page.locator(".studio-shell > .bundle-summary").innerText()).includes(t("adminBundle")));
      await page.goto(url + "/create?test=bundle&preview=" + projectId + "&tier=basic");
      await review();
      await combined.waitFor();
      await page.locator("input[name=video-when]").last().check();
      progress = "included";
      await page.getByRole("button", { name: t("generateTestComic"), exact: true }).click();
      await openOrder();
      assert.deepEqual(orders.at(-1), { projectId, offer: "bundle", tier: "basic", dedication: "" });
      await page.getByText(t("adminDeferred")).waitFor();
      await page.locator("[data-video-status] a.site-button").click();
      await page.locator(".movie-options select").last().waitFor();
      assert.equal(await page.locator(".movie-options select").last().inputValue(), "60");
      assert.deepEqual(errors, []);
    }
    signedIn = false;
    await page.goto(origin + "/es/create?test=bundle&preview=" + projectId);
    await page.locator(".studio-error").waitFor();
    assert.equal(await page.locator(".bundle-editor, .payment-options").count(), 0);
    assert.equal(orders.length, locales.length * 2);
    assert.deepEqual(errors, []);
    console.log("Passed joint admin tests in six locales, signed-out denial, deferred videos, progress and MP4 recovery without checkout.");
  } catch (error) {
    console.error(page.url(), (await page.locator("body").innerText()).slice(-450), errors);
    throw error;
  } finally {
    await ctx.close();
  }
}
