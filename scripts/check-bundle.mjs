import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { tsImport } from "tsx/esm/api";
import { hdFixture } from "./hd-fixture.mjs";

export async function checkBundle(browser, dispatch, origin, marketing = false) {
  const { locales } = await tsImport("../lib/core.ts", import.meta.url);
  const { phrase } = await tsImport("../lib/messages.ts", import.meta.url);
  const { movieWord } = await tsImport("../lib/movie-copy.ts", import.meta.url);
  const context = await browser.newContext({ reducedMotion: "reduce" });
  await context.route("**/*", dispatch);
  await context.addCookies([{ name: "pawstory_consent", value: marketing ? "marketing" : "essential", url: origin },
    { name: "pawstory_meta_consent", value: "v2", url: origin }]);
  const page = await context.newPage();
  page.setDefaultTimeout(8500);
  const errors = [], checkouts = [], uploads = [], renders = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (request.method() === "POST" && new URL(request.url()).pathname.startsWith("/api/video")) renders.push(request.url());
  });
  const expected = [], received = [];
  function action(name, locale, offer) {
    if (!marketing) return [];
    const path = "/" + locale + (offer === "video" ? "/pet-video-maker" : "/create");
    const id = randomUUID();
    expected.push(name + "/" + locale + "/" + id);
    const data = name === "InitiateCheckout" ? { value: 19.99, currency: "USD", content_ids: [offer] } : undefined;
    return [{ name, path, data, id }];
  }
  if (marketing) {
    const covers = new Set();
    await page.route("https://www.facebook.com/tr/**", async route => {
      const req = route.request(), url = new URL(req.url()), params = url.searchParams;
      if (req.headers().referer || /Milo|test@|%40|preview|fixture|checkout.invalid|resume|token/i.test(url.href)) errors.push("Unsafe Pixel URL");
      if (params.get("ev") === "InitiateCheckout" && params.get("cd[currency]") !== "USD") errors.push("Missing currency");
      received.push([params.get("ev"), new URL(params.get("dl")).pathname.split("/")[1], params.get("eid")].join("/"));
      return route.fulfill({ status: 204 });
    });
    await page.route("**/api/analytics", async route => {
      const req = route.request();
      if (req.method() !== "POST") return route.fulfill({ status: 204 });
      const body = req.postDataJSON();
      // Match the API's unique cover_ready:<project> constraint on reload.
      const publish = body.event === "cover_ready" && !covers.has(body.projectId);
      if (publish) covers.add(body.projectId);
      return route.fulfill({ json: { events: publish ? action("CoverReady", body.locale) : [] } });
    });
  }
  let projectId;
  await page.route("**/api/preview", async route => {
    const req = route.request();
    const form = await new Response(req.postDataBuffer(), { headers: { "Content-Type": req.headers()["content-type"] } }).formData();
    uploads.push([JSON.parse(form.get("project")).pets[0].name, form.get("permission"), form.get("photo-0-0").type]);
    return route.fulfill({ status: 202, json: { projectId, events: action("PhotoAdded", JSON.parse(form.get("project")).locale) } });
  });
  await page.route("**/api/preview/**", route => {
    if (route.request().url().includes("?cover")) return route.fulfill({ path: "public/art/superhero.webp", contentType: "image/webp" });
    if (route.request().url().includes("?videoPhoto=")) return route.fulfill({ path: "public/art/milo-run.webp", contentType: "image/webp" });
    return route.fulfill({ json: {
      status: "completed", title: "Milo", petCount: 1, pets: [{ name: "Milo" }], theme: "superhero", style: "classic",
      cover: "/art/superhero.webp", available: { basic: true, premium: true, ultimate: false },
    } });
  });
  const activeCheckouts = new Set();
  await page.route("**/api/checkout", async route => {
    const req = route.request();
    if (req.headers()["content-type"]?.startsWith("multipart/")) {
      const form = await new Response(req.postDataBuffer(), { headers: { "Content-Type": req.headers()["content-type"] } }).formData();
      checkouts.push({ ...JSON.parse(form.get("order")), type: form.get("photo").type });
      const { locale } = JSON.parse(form.get("order"));
      return route.fulfill({ json: { url: origin + "/checkout-fixture",
        events: [...action("PhotoAdded", locale, "video"), ...action("InitiateCheckout", locale, "video")] } });
    }
    const order = req.postDataJSON();
    checkouts.push(order);
    if (activeCheckouts.has(order.projectId)) return route.fulfill({ status: 409, json: { error: "checkoutActive" } });
    activeCheckouts.add(order.projectId);
    return route.fulfill({ json: { url: origin + "/checkout-fixture",
      events: action("InitiateCheckout", new URL(page.url()).pathname.split("/")[1], order.offer) } });
  });
  await page.route(origin + "/checkout-fixture", route => route.fulfill({ contentType: "text/html", body: "<h1>Checkout</h1>" }));
  const fit = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), page.url());
  const next = page.locator(".movie-starter button[type=submit]");
  const duration = page.locator(".movie-options select").last();
  const videoConsent = page.locator(".bundle-editor .studio-checkbox input[type=checkbox]");
  const fillOrder = async () => {
    await page.locator(".studio-card input[type=email]").fill("test@example.invalid");
    await page.locator(".studio-card input[type=checkbox]").last().check();
  };
  try {
    for (const [index, locale] of locales.entries()) {
      projectId = randomUUID();
      const url = origin + "/" + locale;
      const length = ["120", "60", "120", "120", "60", "120"][index];
      const tier = length === "60" ? "basic" : "premium";
      const pay = page.getByRole("button", { name: phrase(locale, "goCheckout") });
      const offer = length === "60" ? "bundle" : "premium";
      await page.setViewportSize({ width: [1366, 320, 390, 768, 360, 390][index], height: 860 });
      // The standalone product never creates a cover, consumes a preview or starts an unpaid render.
      const before = uploads.length, beforeCheckout = checkouts.length;
      await page.goto(url + "/pet-video-maker?offer=video");
      await page.locator(".story-classic").click();
      await page.locator(".movie-starter .studio-field select").selectOption("cat");
      await page.locator(".movie-starter input[type=file]").setInputFiles("public/art/milo-run.webp");
      await page.locator(".movie-starter .movie-pick img").waitFor();
      await page.locator(".movie-starter input[type=checkbox]").check();
      await next.click();
      assert.equal(await duration.inputValue(), "60");
      await page.locator("input[name=story-name]").fill("Milo");
      const prompt = page.locator("textarea[name=story-idea]");
      assert.equal(await page.locator(".story-personal").count(), 0);
      assert.equal(await page.locator(".story-details input:visible:not([required])").count(), 4);
      assert.ok((await page.locator(".story-details small").allTextContents()).every(s => s.includes(phrase(locale, "optional"))));
      assert.ok(await prompt.isVisible());
      assert.ok(await prompt.evaluate(e => e.required && e.validity.valueMissing));
      assert.equal(await prompt.getAttribute("placeholder"), movieWord(locale, "promptExample"));
      await next.click();
      assert.equal(checkouts.length, beforeCheckout);
      assert.ok(await prompt.isVisible());
      await prompt.fill("Milo finds a lost kite");
      const hint = page.locator(".story-prompt-note span").first();
      assert.equal(await hint.innerText(), movieWord(locale, "promptReady"));
      await page.locator("input[name=movie-adventure][value=birthday]").check();
      assert.ok(await prompt.evaluate(e => !e.required));
      assert.equal(await hint.innerText(), movieWord(locale, "promptExtra"));
      assert.equal(await prompt.inputValue(), "Milo finds a lost kite");
      await page.locator(".story-prompt button").click();
      assert.ok(await prompt.evaluate(e => e.required && e === document.activeElement));
      assert.equal(await prompt.inputValue(), "Milo finds a lost kite");
      if (!index) await page.locator(".story-controls").screenshot({ path: "test-results/story-prompt.png" });
      await page.locator("[name=narrator]").selectOption("deep");
      await page.locator("[name=subtitles]").uncheck();
      await fit();
      await next.click();
      assert.match(await page.locator(".story-poster").innerText(), /Milo finds a lost kite/);
      assert.equal(await page.locator('input[name=product]:checked').inputValue(), "video");
      await next.click();
      await page.locator(".movie-starter input[type=email]").fill("test@example.invalid");
      const confirmations = page.locator(".movie-starter input[type=checkbox]");
      await confirmations.first().check();
      await next.click();
      assert.equal(await confirmations.last().evaluate(el => el.validity.valueMissing), true);
      await confirmations.last().check();
      await fit();
      await next.click();
      await page.waitForURL(origin + "/checkout-fixture");
      const standalone = checkouts.at(-1);
      assert.match(standalone.video.id, /^[a-f0-9-]{36}$/);
      assert.deepEqual(standalone, { offer: "video", tier: "basic", type: "image/jpeg", species: "cat", email: "test@example.invalid", consent: true, locale,
        video: { id: standalone.video.id, story: { voice: "deep", subtitles: false, profile: {
          locale, name: "Milo", species: "cat", adventure: "original", style: "cinematic", idea: "Milo finds a lost kite",
          personality: "", toy: "", memory: "", owner: "",
        } }, duration: "60", motion: "tilt", permission: true, music: "playful", ratio: "auto", pet: 0 } });
      assert.equal(uploads.length, before);
      await page.goto(url + "/pet-video-maker#resume=" + standalone.video.id);
      await confirmations.first().waitFor();
      assert.equal(await confirmations.first().isChecked(), false);
      const count = checkouts.length;
      if (!index && !marketing) {
        // A customer returning from an old cancelled checkout keeps the photo and note,
        // but has to pick a current story before seeing payment again.
        await page.evaluate(id => new Promise((resolve, reject) => {
          const open = indexedDB.open("pawstory.video.planner");
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const db = open.result;
            const tx = db.transaction("draft", "readwrite");
            tx.oncomplete = () => { db.close(); resolve(); };
            tx.onabort = () => { db.close(); reject(tx.error); };
            const drafts = tx.objectStore("draft");
            const get = drafts.get(id);
            get.onsuccess = () => {
              Object.assign(get.result.setup.story.profile, { adventure: "heaven", idea: "",
                gift: { occasion: "memorial", recipient: "friend", message: "For you" } });
              drafts.put(get.result, id);
            };
          };
        }), standalone.video.id);
        await page.reload();
        const butterfly = page.locator('input[name=movie-adventure][value="golden-butterfly"]');
        await butterfly.waitFor({ state: "attached" });
        assert.equal(await page.locator("input[name=story-name]").inputValue(), "Milo");
        assert.equal(await page.locator('input[value="heaven"], input[type=email], input[name=movie-adventure]:checked').count(), 0);
        await butterfly.check();
        await next.click();
        assert.match(await page.locator(".story-poster").innerText(), /The Golden Butterfly/);
        assert.equal(checkouts.length, count);
      }
      await page.goto(url + "/pet-video-maker");
      await page.locator(".story-classic").click();
      await page.locator(".movie-starter input[type=file]").setInputFiles("public/art/milo-run.webp");
      await page.locator(".movie-starter .movie-pick img").waitFor();
      await page.locator(".movie-starter input[type=checkbox]").check();
      await next.click();
      await duration.selectOption(length);
      await page.locator(".story-modes button").last().click();
      await page.locator(".movie-looks input[value=run]").evaluate(node => node.click());
      await fit();
      await next.click();
      const music = locale === "es" ? "upload" : "gentle";
      await page.locator(".movie-music select").selectOption(music);
      if (music === "upload") {
        await page.locator(".movie-upload-track input[type=file]").setInputFiles("public/music/disco-short.m4a");
        await page.locator(".movie-audio-file span").waitFor();
      }
      await fit();
      await page.locator('input[name=product][value="' + offer + '"]').check();
      await next.click();
      await page.locator("input[name='pet-name']").fill("Milo");
      const nextComic = page.locator(".studio-footer button[type=submit]");
      await nextComic.click();
      await page.locator('input[name=adventure][value=superhero]').check();
      assert.ok(await page.locator("[name=story-idea]").evaluate(e => !e.required && !e.value));
      await nextComic.click();
      await nextComic.click();
      await videoConsent.waitFor();
      assert.deepEqual(uploads.at(-1), ["Milo", "yes", "image/jpeg"]);
      assert.equal(await page.locator("input[name=package]:checked").inputValue(), offer);
      assert.equal(await page.locator(".movie-looks input:checked").inputValue(), "run");
      assert.equal(await duration.inputValue(), length);
      assert.equal(await page.locator(".movie-music select").inputValue(), music);
      if (["en", "de"].includes(locale)) await page.locator(".bundle-editor").screenshot({ path: "test-results/bundle-" + locale + ".png" });
      await fit();
      await fillOrder();
      await pay.click();
      assert.equal(await videoConsent.evaluate(node => node.validity.valueMissing), true);
      assert.equal(checkouts.length, count);
      const returnUrl = page.url();
      await videoConsent.check();
      await pay.click();
      await page.waitForURL(origin + "/checkout-fixture");
      assert.equal(checkouts.length, count + 1);
      assert.deepEqual(checkouts.at(-1), {
        projectId, offer, tier, email: "test@example.invalid", consent: true, dedication: "",
        video: { id: projectId, duration: length, motion: "run", permission: true, music, ratio: "auto", pet: 0 },
      });

      await page.goto(returnUrl);
      await videoConsent.waitFor();
      assert.equal(await videoConsent.isChecked(), false);
      assert.equal(await duration.inputValue(), length);
      assert.equal(await page.locator(".movie-music select").inputValue(), music);
      if (music === "upload") {
        const orderId = randomUUID();
        const hd = await hdFixture(browser);
        let reads = 0;
        const clips = [];
        await page.route("**/api/orders/" + orderId + "/video", route =>
          route.fulfill({ json: { tier: "basic", started: true, scheduled: ++reads === 1 } }));
        await page.route("**/api/video/film", route => {
          const headers = route.request().headers();
          assert.equal(headers["x-pawstory-order"], orderId);
          const index = headers["x-pawstory-scene"];
          if (index === undefined) return route.fulfill({ json: {
            id: projectId, motion: "run", duration: "60", ratio: "auto", music, ready: [0,1,2], startedAt: Date.now(),
          } });
          assert.equal(headers["x-pawstory-draft"], projectId);
          clips.push(Number(index));
          return route.fulfill({ body: hd, contentType: "video/mp4" });
        });
        const cancel = page.url();
        await page.goto(url + "/pet-video-maker#order=" + orderId);
        await page.getByText(phrase(locale, "bundleScheduled")).waitFor();
        const download = page.locator(".movie-result a[download]");
        await download.waitFor({ timeout: 24000 });
        const saved = page.waitForEvent("download");
        await download.click();
        assert.equal((await saved).suggestedFilename(), "MyPawStory.mp4");
        assert.deepEqual(clips.sort(), [0,1,2]);
        assert.ok(await download.evaluate(async link =>
          new TextDecoder().decode(await (await fetch(link.href)).arrayBuffer()).includes("mp4a")));
        await page.getByRole("button", { name: phrase(locale, "bundleStartOver") }).click();
        await page.locator(".story-classic").click();
        await page.locator(".movie-starter").waitFor();
        await page.goto(cancel);
        await videoConsent.waitFor();
      }
      await page.locator("input[name=video-when]").last().check();
      await fillOrder();
      await pay.click();
      await page.locator(".studio-error").waitFor();
      assert.equal(checkouts.length, count + 2);
      assert.equal("video" in checkouts.at(-1), false);
      await page.reload();
      await videoConsent.waitFor();
      assert.equal(await page.locator(".movie-music select").inputValue(), music);

      // A new customer starting with a book must opt in before a film can start.
      projectId = randomUUID();
      await page.goto(url + "/create?preview=" + projectId + "&tier=basic");
      await page.locator("input[name=package][value=comic]").waitFor();
      assert.equal(await page.locator(".bundle-editor").count(), 0);
      await page.locator(".studio-shell form button.secondary").first().click();
      assert.equal(await page.locator("input[name=package]:checked").inputValue(), "bundle");
      assert.equal(await page.locator("input[name=video-when]").first().isChecked(), true);
      await page.locator("input[name=video-when]").first().check();
      assert.equal(await duration.inputValue(), "60");
      await videoConsent.check();
      await page.locator("input[name=package][value=premium]").evaluate(node => node.click());
      assert.equal(await videoConsent.isChecked(), false);
      assert.equal(await duration.inputValue(), "120");
      await fillOrder();
      await videoConsent.check();
      await pay.click();
      await page.waitForURL(origin + "/checkout-fixture");
      assert.equal(checkouts.at(-1).video.id, projectId);
      assert.equal(checkouts.at(-1).video.duration, "120");
      assert.deepEqual(checkouts.at(-1).video.story, { voice: "warm", subtitles: true });
      assert.deepEqual(errors, []);
      assert.deepEqual(renders, []);
    }
    if (marketing) {
      assert.ok(expected.length >= 20);
      assert.deepEqual(expected.filter(event => !received.includes(event)), [], "Missing Pixel events");
      assert.deepEqual(received.sort(), expected.sort(), "Each server-supplied event must be dispatched once, including on redirect.");
    }
    console.log("Passed standalone video, book-first and video-first checkout, consent, resume and deferral in all six locales.");
  } catch (error) {
    console.error(page.url(), await page.locator("main").innerText().catch(() => ""), errors);
    throw error;
  } finally {
    await context.close();
  }
}
