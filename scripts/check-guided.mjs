import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { tsImport } from "tsx/esm/api";
import { hdFixture } from "./hd-fixture.mjs";

export async function checkGuided(browser, dispatch, origin) {
  const { locales, formatPrice, formatUSD, offers } = await tsImport("../lib/core.ts", import.meta.url);
  const { giftStories } = await tsImport("../lib/movie.ts", import.meta.url);
  const { adventureName } = await tsImport("../lib/movie-copy.ts", import.meta.url);
  const { guide } = await tsImport("../lib/guide-copy.ts", import.meta.url);
  const context = await browser.newContext({ reducedMotion: "reduce" });
  await context.route("**/*", dispatch);
  await context.addCookies([{ name: "pawstory_consent", value: "essential", url: origin }]);
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [], orders = [], previews = [];
  let admin = false;
  const id = randomUUID(), token = "v".repeat(43);
  page.on("pageerror", e => errors.push(e.message));
  page.on("request", r => {
    if (r.url().includes(token) || /facebook\.com|stripe\.com|fal\.run/.test(r.url())) errors.push("unsafe request");
  });
  async function payload(req) {
    return new Response(req.postDataBuffer(), { headers: { "Content-Type": req.headers()["content-type"] } }).formData();
  }
  await page.route("**/api/admin/video", r => r.fulfill({ json: { tests: admin ? [{ tier: "short", id: "w".repeat(43) }, { tier: "basic", id: "x".repeat(43) }, { tier: "premium", id: "y".repeat(43) }] : [] } }));
  await page.route("**/api/video/capacity", r => r.fulfill({ json: { remaining: 36, reserved: 0, falCents: 3000, sceneCents: 120 } }));
  await page.route("**/api/preview", async r => {
    const req = r.request(), body = await payload(req);
    previews.push({ data: JSON.parse(body.get("project")), admin: req.headers()["x-pawstory-admin-preview"], photo: body.get("photo-0-0").type });
    return r.fulfill({ status: 202, json: { projectId: id } });
  });
  await page.route("**/api/preview/*", r => {
    const { pets, style, theme } = previews.at(-1).data;
    return r.fulfill({ json: { status: "completed", title: "Milo", pets, style, theme, petCount: pets.length,
      cover: "/art/milo-story.webp", available: { basic: true, premium: true }, adminTest: admin, videoAvailable: true } });
  });
  await page.route("**/api/checkout", async r => {
    const req = r.request();
    const form = req.headers()["content-type"].includes("multipart") ? await payload(req) : undefined;
    orders.push(form ? { ...JSON.parse(form.get("order")), photos: form.getAll("photo").length } : req.postDataJSON());
    return r.fulfill({ status: 409, json: { error: "checkoutActive" } });
  });
  await page.route("**/api/admin/comics", r => {
    orders.push({ ...r.request().postDataJSON(), admin: true });
    return r.fulfill({ status: 409, json: { error: "checkoutActive" } });
  });
  const film = await hdFixture(browser, 10);
  const voice = await readFile("public/music/gentle-short.m4a");
  const media = [];
  await page.route("**/api/gift", r => {
    const data = r.request().postDataJSON();
    if (data.token !== token) return r.fulfill({ status: 404 });
    media.push(data.kind);
    if (data.kind === "page") return r.fulfill({ path: "public/art/superhero.webp", contentType: "image/webp" });
    if (data.kind === "scene") return r.fulfill({ body: film, contentType: "video/mp4" });
    if (data.kind === "voice") return r.fulfill({ body: voice, contentType: "audio/mp4" });
    return r.fulfill({ json: { message: "For you, Milo ♥", locale: "en",
      books: [{ title: "Milo", pages: [1, 2].map(number => ({ number, text: "Our walk", dialogue: "" })) }],
      film: { expires: Date.now() + 100000, duration: "60", music: "gentle",
        screenplay: { title: "Milo", lines: Array(6).fill("Milo sets off."), voice: "deep", subtitles: true, locale: "en" } } } });
  });

  const next = () => page.locator(".story-guide button[type=submit]").click();
  const at = async (name) => {
    await page.locator('[data-question="' + name + '"]').waitFor();
    assert.equal(await page.locator(".story-question").count(), 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name + " overflow");
  };
  const answer = i => page.locator(".story-answers button").nth(i).click();
  try {
    for (let i = 0; i < 15; i++) {
      const locale = i === 9 ? "es-es" : locales[i % locales.length], story = giftStories[i % giftStories.length];
      admin = [5,7,10,12,14].includes(i);
      const count = [1, 1, 2, 5, 1, 2, 1, 1, 5, 1, 5, 1, 1, 1, 1][i];
      const offer = ["comic", "video", "bundle", "premium", "video", "bundle", "comic", "video", "video", "video", "video", "bundle", "video", "video", "video"][i];
      const moviesOnly = i === 1 || i >= 8;
      const premium = i === 8 || i === 9 || i === 10;
      const short = i === 13 || i === 14;
      const entry = moviesOnly ? "pet-video-maker?offer=video&tier=" + (short ? "short" : i === 9 ? "premium" : "basic") : "create" + (admin ? "?test=bundle" : "");
      const base = origin + "/" + locale;
      const before = previews.length, sales = orders.length;
      const width = [1440,320,390,768,360,1280,414,390,390,1440,390,390,320,390,1280][i];
      await page.setViewportSize({ width, height: 900 });
      await page.goto(base + "/" + entry);
      await at("recipient");
      assert.equal(await page.locator(".story-question").innerText(), guide(locale, "recipient"));
      if (i === 0 || i === 1) await page.screenshot({ path: "test-results/guided-" + locale + ".png", fullPage: true });
      await answer(1); await at("occasion"); await answer(i === 4 ? 1 : 3);
      await at("story");
      assert.equal(await page.locator("[name=gift-story]").count(), 8);
      assert.equal(await page.locator('input[value="heaven"]').count(), 0);
      assert.equal(await page.locator('.story-shelf label:has(input[value="golden-butterfly"]) strong').innerText(), adventureName(locale, "golden-butterfly"));
      if (i === 4) await page.locator('.story-shelf label:has(input[value="by-your-side"]) small').waitFor();
      assert.equal(await page.locator(".story-trailers video").count(), 2);
      await page.locator('[name=gift-story][value="' + story + '"]').check();
      if (i < 2) await page.locator(".story-guide").screenshot({ path: "test-results/stories-" + locale + ".png" });
      await next(); await at("photo");
      for (let n = 0; n < count; n++) {
        if (n) await page.locator(".studio-actions button").click();
        await page.locator(".studio-drop input").last().setInputFiles("public/art/milo-run.webp");
        await page.locator(".studio-photo").nth(n).waitFor();
      }
      if (i === 1) {
        await page.locator(".studio-drop input").first().setInputFiles("public/art/real-pet.webp");
        await page.locator(".studio-photo").nth(1).waitFor();
        await page.locator(".studio-photo-choice").last().click();
        assert.equal(await page.locator('.studio-photo[data-selected="true"]').count(), 1);
        assert.equal(await page.locator(".studio-photo-choice").last().getAttribute("aria-pressed"), "true");
      }
      await page.locator(".studio-checkbox input").check();
      await next();
      for (let n = 0; n < count; n++) {
        await at("species"); await answer(n % 2); await at("name");
        await page.fill("[name=pet-name]", "Milo" + n); await next(); await at("personality");
        await page.fill("[name=habits]", "Loves cheese"); await next();
      }
      await at("memory");
      await page.fill("[name=memory]", "Walking along the beach"); await next();
      await at("message");
      await page.fill("[name=message]", "For you ♥"); await next();
      await at("free");
      const poster = page.locator(".story-print a[download]");
      await poster.waitFor();
      assert.deepEqual(await poster.evaluate(async a => {
        const image = new Image(); image.src = a.href; await image.decode();
        return [image.naturalWidth, image.naturalHeight, a.href.startsWith("data:image/jpeg")];
      }), [1200,1600,true]);
      assert.equal(previews.length, before);
      assert.equal(orders.length, sales);
      if (i < 4) await page.locator(".story-guide").screenshot({ path: "test-results/poster-" + locale + ".png" });
      await next(); await at("choices");
      if (moviesOnly) {
        const options = page.locator("input[name=movie-tier]");
        assert.equal(await options.count(), 3);
        assert.equal(await page.locator("input[name=story-product]").count(), 0);
        assert.equal(await page.locator("input[name=movie-tier]:checked").inputValue(), short ? "short" : premium ? "premium" : "basic");
        assert.equal(await options.first().isDisabled(), count > 1);
        if (i === 9) {
          await options.nth(1).check();
          assert.equal(await page.locator(".story-guide .story-classic").count(), 1);
          await options.last().check();
          assert.equal(await page.locator(".story-guide .story-classic").count(), 0);
        }
        for (const [index, cents] of [1900,2900,4900].entries()) {
          assert.equal((await page.locator(".story-products label").nth(index).textContent()).includes(formatUSD(locale, cents)), !admin);
        }
        if (i === 11) await page.locator(".story-guide .story-classic").click();
        else await next();
      } else {
        for (const product of offers) {
          const card = page.locator('.story-products label:has(input[value="' + product + '"])');
          assert.equal((await card.textContent()).includes(formatPrice(locale, product)), !admin);
        }
        if (count > 1) assert.ok(await page.locator('[value=video]').isDisabled());
        if (count === 5) assert.ok(await page.locator('[value=bundle]').isDisabled());
        await page.locator('[name=story-product][value="' + offer + '"]').check();
        await next();
      }
      if (offer === "video") {
        await page.locator(".story-review").waitFor();
        if (admin) {
          await page.locator(".movie-submit").waitFor();
          assert.equal(await page.locator("input[type=email]").count(), 0);
          if (moviesOnly) {
            await page.route("**/api/video", route => route.fulfill({ status: 422, json: { error: "invalid" } }));
            await page.locator(".movie-permission input").check();
            const sent = page.waitForRequest(req => req.method() === "POST" && new URL(req.url()).pathname === "/api/video");
            await page.locator(".movie-submit").click();
            const req = await sent;
            const body = await payload(req);
            assert.equal(req.headers()["x-pawstory-admin-video"], (short ? "w" : premium ? "y" : "x").repeat(43));
            assert.equal(body.getAll("photo").length, count);
            assert.equal(body.get("duration"), short ? "30" : premium ? "120" : "60");
            assert.equal(previews.length, before);
          }
          assert.equal(orders.length, sales);
          continue;
        }
        await page.locator(".story-review summary").first().click();
        await page.locator("[name=narrator]").selectOption("deep");
        await page.locator("[name=subtitles]").uncheck();
        await page.locator(".story-review input[type=email]").fill("tester@example.invalid");
        for (const check of await page.locator(".movie-permission input").all()) await check.check();
        await page.locator(".movie-starter button[type=submit]").click();
        await page.locator(".movie-starter [role=alert]").waitFor();
        const order = orders.at(-1);
        assert.equal(order.locale, locale);
        assert.equal(order.video.story.profile.locale, locale);
        assert.equal(order.video.story.profile.adventure, story);
        assert.equal(order.video.story.profile.gift.message, "For you ♥");
        assert.equal(order.video.story.voice, "deep");
        assert.equal(order.video.story.subtitles, false);
        assert.equal(order.video.duration, short ? "30" : premium ? "120" : "60");
        assert.equal(order.tier, short ? "short" : premium ? "premium" : "basic");
        assert.equal(order.photos, count);
        assert.deepEqual((order.video.story.profile.companions ?? []).map(p => p.name),
          Array.from({length:count-1}, (_,n) => "Milo" + (n+1)));
        if (i === 4) assert.equal(order.video.music, "gentle");
        assert.equal(previews.length, before);
      } else {
        await page.locator(".studio-book img").first().waitFor();
        const request = previews.at(-1);
        assert.equal(request.admin, admin ? "1" : undefined);
        assert.equal(request.data.adventure, story);
        assert.equal(request.data.gift.message, "For you ♥");
        assert.equal(request.data.gift.recipient, "partner");
        assert.equal(request.data.pets.length, count);
        assert.equal(request.data.pets[0].memory, "Walking along the beach");
        assert.equal(request.photo, "image/jpeg");
        assert.equal(await page.locator("[name=package]:checked").inputValue(), offer);
        if (offer !== "comic") await page.locator(".bundle-editor .studio-checkbox input").check();
        if (!admin) {
          await page.locator("input[type=email]").fill("buyer@example.invalid");
          await page.locator(".studio-card input[type=checkbox]").last().check();
        }
        await page.locator(".studio-card button[type=submit]").click();
        await page.locator(".studio-card [role=alert]").waitFor();
        const order = orders.at(-1);
        assert.equal(!!order.admin, admin);
        if (offer !== "comic") {
          assert.equal(order.video.duration, offer === "premium" ? "120" : "60");
          assert.deepEqual(order.video.story, { voice: "warm", subtitles: true });
        }
      }
      assert.equal(orders.length, sales + 1);
      assert.equal(orders.at(-1).offer, offer);
      console.log(locale, story, count, offer, admin ? "admin" : "customer");
    }

    for (const locale of locales) {
      await page.goto(origin + "/" + locale + "/gift#" + token);
      await page.locator(".gift-letter button").click();
      assert.equal(await page.locator(".gift-letter blockquote").innerText(), "For you, Milo ♥");
      await page.locator(".studio-reader img").first().waitFor();
      assert.equal(await page.locator("input, a[href*=orders]").count(), 0);
      if (locale === "en") {
        await page.locator(".story-download button").first().click();
        const video = page.locator(".story-download video");
        await video.waitFor({ timeout: 120000 });
        await page.waitForFunction(() => document.querySelector(".story-download video")?.duration > 59);
        assert.equal(media.filter(k => k === "voice").length, 6);
        assert.equal(media.filter(k => k === "scene").length, 6);
      }
    }
    await page.goto(origin + "/en/gift#" + "f".repeat(43));
    await page.locator(".gift-letter button").click();
    await page.locator(".gift-letter [role=alert]").waitFor();
    assert.deepEqual(errors, []);
    console.log("Passed guided creation, posters, all 8 story choices, customer and admin flows, gift reading and movie assembly.");
  } catch (e) {
    console.error(page.url().split("#")[0], await page.locator("body").innerText().then(s => s.slice(-850)), errors);
    await page.screenshot({ path: "test-results/guided-error.png" });
    throw e;
  } finally { await context.close(); }
}
