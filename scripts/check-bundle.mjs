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
      const proceed = page.locator(".cinema-next");
      await page.click("[data-species=cat]");
      await page.locator(".studio-drop input").setInputFiles("public/art/milo-run.webp");
      await page.locator(".studio-photo").waitFor();
      await page.locator(".studio-checkbox input").check();
      await proceed.click();
      if (index % 2) await page.click("[data-own-idea]");
      else await page.click("[data-answer=everyday]");
      const prompt = page.locator("textarea[name=story-idea]");
      assert.ok(await prompt.evaluate(e=>e.required));
      assert.equal(checkouts.length,beforeCheckout);
      await prompt.fill("Milo finds a lost kite");
      const hint = page.locator(".story-prompt-note span").first();
      assert.equal(await hint.innerText(), movieWord(locale,"promptReady"));
      if (index%2 === 0) {
        await page.click("[data-adventure=birthday]");
        assert.ok(await prompt.evaluate(e=>!e.required));
        assert.equal(await hint.innerText(),movieWord(locale,"promptExtra"));
        await page.locator(".story-prompt button").click();
        assert.ok(await prompt.evaluate(e=>e.required && e===document.activeElement));
        assert.equal(await prompt.inputValue(),"Milo finds a lost kite");
      } else {
        assert.equal(await page.locator("[data-film]").count(),0);
        await page.locator('[data-save="savedHere"]').waitFor();
        await page.reload();
        await page.locator('[data-question="story"]').waitFor();
        assert.equal(await prompt.inputValue(),"Milo finds a lost kite");
        assert.equal(await page.locator("[data-film]").count(),0);
      }
      await proceed.click();
      await page.click("[data-answer=myself]");
      await page.fill("[name=pet-name]","Milo");
      for(let n=0;n<6;n++) {
        if (n===4) assert.equal(await page.locator(".cinema-idea").innerText(), "Milo finds a lost kite");
        await proceed.click();
      }
      await page.locator(".movie-starter summary").first().click();
      await page.locator(".movie-starter details select").first().selectOption("deep");
      await page.locator(".movie-starter details input[type=checkbox]").first().uncheck();
      await page.locator(".movie-starter input[type=email]").fill("test@example.invalid");
      const confirmations = page.locator(".movie-starter input[type=checkbox][required]");
      await confirmations.first().check();
      await next.click();
      assert.equal(await confirmations.last().evaluate(el=>el.validity.valueMissing),true);
      await confirmations.last().check();
      await fit();
      await next.click();
      await page.waitForURL(origin + "/checkout-fixture");
      const standalone = checkouts.at(-1);
      assert.match(standalone.video.id, /^[a-f0-9-]{36}$/);
      assert.deepEqual(standalone, { offer: "video", tier: "short", type: "image/jpeg", species: "cat", email: "test@example.invalid", consent: true, locale,
        video: { id: standalone.video.id, extras: { photos: false, films: [] }, story: { voice: "deep", subtitles: false, profile: {
          locale, name: "Milo", species: "cat", adventure: "original", style: "realistic", idea: "Milo finds a lost kite",
          personality: "", toy: "", memory: "", owner: "", gift: { occasion: index%2 ? "other" : "everyday", recipient: "myself", message: "" },
        } }, duration: "30", motion: "tilt", permission: true, music: "playful", ratio: "auto", pet: 0 } });
      assert.equal(uploads.length, before);
      await page.goto(url + "/pet-video-maker#resume=" + standalone.video.id);
      await confirmations.first().waitFor();
      assert.equal(await confirmations.first().isChecked(), false);
      const count = checkouts.length;
      // Exercise the existing comic bundle without exposing a second movie checkout.
      await page.goto(url + "/create?editor=classic&offer=" + offer);
      await page.locator(".studio-drop input").first().setInputFiles("public/art/milo-run.webp");
      await page.locator(".studio-photo").first().waitFor();
      await page.locator(".studio-checkbox input").check();
      const nextComic = page.locator(".studio-footer button[type=submit]");
      await nextComic.click();
      await page.locator("input[name='pet-name']").fill("Milo");
      await nextComic.click();
      await page.locator('input[name=adventure][value=superhero]').check();
      await nextComic.click();
      await nextComic.click();
      await videoConsent.waitFor();
      const bundle = page.locator(".bundle-editor details");
      await bundle.locator("summary").click();
      await page.locator(".story-modes button").last().click();
      await page.locator(".movie-looks input[value=run]").evaluate(node => node.click());
      await fit();
      const music = locale === "es" ? "upload" : "gentle";
      await page.locator(".movie-music select").selectOption(music);
      if (music === "upload") {
        await page.locator(".movie-upload-track input[type=file]").setInputFiles("public/music/disco-short.m4a");
        await page.locator(".movie-audio-file span").waitFor();
      }
      await fit();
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
        await page.locator(".cinema .cinema-stars").waitFor();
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
    console.log("Passed standalone movie and book bundle checkout, consent, resume and deferral in all six locales.");
  } catch (error) {
    console.error(page.url(), await page.locator("main").innerText().catch(() => ""), errors);
    throw error;
  } finally {
    await context.close();
  }
}
