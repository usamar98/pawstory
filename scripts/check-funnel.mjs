import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { tsImport } from "tsx/esm/api";

export async function checkFunnel(browser, dispatch, origin) {
  const { locales, formatPrice } = await tsImport("../lib/core.ts", import.meta.url);
  const { landingPath, comicPath, offerPath } = await tsImport("../lib/marketing/landing-paths.ts", import.meta.url);
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true,
    hasTouch: true, reducedMotion: "reduce", locale: "de-DE" });
  const issues = [];
  await context.route("**/*", route => {
    if (new URL(route.request().url()).origin !== origin) issues.push("Unexpected external request");
    return dispatch(route);
  });
  await context.addCookies([{ name: "pawstory_consent", value: "essential", url: origin },
    { name: "pawstory_locale", value: "de", url: origin }]);
  const page = await context.newPage();
  page.on("pageerror", error => issues.push(error.message));
  page.setDefaultTimeout(8000);
  const events = [];
  await page.route("**/api/analytics", async route => {
    if (route.request().method() === "POST") events.push(route.request().postDataJSON());
    await route.fulfill({ status: 204 });
  });
  const clean = value => value.replaceAll(/\s/g, "");
  const priceIn = async (selector, locale, tier) => assert.ok(clean(await page.locator(selector).innerText()).includes(clean(formatPrice(locale, tier))), selector + " " + locale);
  try {
    for (const locale of locales) for (const intent of ["cat","dog","superhero"]) {
      const path = landingPath(locale, intent);
      await page.goto(origin + path);
      await page.evaluate(() => document.fonts.ready);
      await priceIn(".ps-landing-free", locale, "basic");
      for (const tier of ["comic", "bundle", "premium"]) await priceIn(".ps-landing-prices", locale, tier);
      assert.equal(await page.locator(".site-nav a").last().getAttribute("href"), "#pricing");
      for (const selector of [".site-header .site-creator-links a:last-child", ".ps-landing-hero .ps-button", ".ps-final .ps-button"])
        assert.equal(await page.locator(selector).getAttribute("href"), comicPath(locale,intent), path + " " + selector);
      const plans = page.locator(".ps-landing-prices li a");
      if (await plans.count()) assert.equal(await plans.count(), 4);
      for (const href of await plans.evaluateAll(links => links.map(a => a.getAttribute("href")))) {
        const offer = new URL(href, origin).searchParams.get("offer");
        assert.equal(href, offerPath(locale, offer, intent));
      }
      assert.equal(await page.locator(".ps-proof .book-trigger").count(), intent === "cat" ? 0 : 1);
      if (intent === "cat") {
        assert.equal(await page.locator(".ps-proof img").count(), 1);
        assert.match(await page.locator(".ps-proof img").getAttribute("src"), /secret-life/);
      }
      for (const [width,height] of [[360,740],[390,844],[430,932],[1440,920]]) {
        await page.setViewportSize({ width, height });
        const fits = await page.evaluate(async () => {
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const visible = sel => {
            const box = document.querySelector(sel).getBoundingClientRect();
            return box.width > 0 && box.top >= 0 && box.bottom <= innerHeight && box.left >= 0 && box.right <= innerWidth;
          };
          return document.documentElement.scrollWidth <= innerWidth + 1 &&
            [".ps-landing-free",".ps-landing-hero .ps-button",".ps-proof img"].every(visible);
        });
        assert.ok(fits, path + " at " + width + "px");
      }
      await page.setViewportSize({ width: 390, height: 844 });
      if (intent !== "cat") {
        const sample = page.locator(".ps-proof .book-trigger");
        await sample.click();
        const link = page.locator("dialog[open] .book-create");
        await link.waitFor();
        assert.equal(await link.getAttribute("href"), comicPath(locale, "superhero"));
        await page.keyboard.press("Escape");
        assert.ok(await sample.evaluate(button => button === document.activeElement));
      }
    }
    assert.equal(events.length, 0);
    await context.clearCookies();
    await page.goto(origin + "/de/personalisierter-katzen-comic?utm_source=meta&utm_campaign=cat&fbclid=valid-click-123&token=discard");
    await page.locator(".site-consent").waitFor();
    await page.locator(".ps-offer-copy a").click({ trial: true });
    await page.locator(".site-consent-actions button").last().click();
    await page.locator(".ps-offer-copy a").click();
    await page.waitForURL(origin + comicPath("de","cat"));
    await page.locator(".story-classic").click();
    await priceIn(".studio-upload-price","de","basic");
    await priceIn(".studio-actions","de","bundle");
    const picker = page.locator('input[type="file"][multiple]').first();
    await picker.setInputFiles({ name: "phone.heic", mimeType: "image/heic", buffer: Buffer.from("unreadable fixture") });
    await page.locator(".studio-error[role=alert]").getByText(/HEIC/).waitFor();
    await picker.setInputFiles({ name: "large.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(25_000_001) });
    await page.locator(".studio-error[role=alert]").getByText(/25 MB/).waitFor();
    const cameraPhoto = await sharp({ create: { width: 1800, height: 1200, channels: 3, background: "#de8432" } })
      .jpeg().withMetadata({ orientation: 6 }).toBuffer();
    await page.locator("input[capture=environment]").setInputFiles({ name: "private-camera.jpg", mimeType: "image/jpeg", buffer: cameraPhoto });
    const photo = page.locator(".studio-photo img");
    await photo.waitFor();
    assert.deepEqual(await photo.evaluate(async img => { await img.decode(); return [img.naturalWidth,img.naturalHeight]; }), [960,1440]);
    await page.locator(".studio-actions button").click();
    assert.equal(await page.locator(".studio-drop").count(), 2);
    await page.locator(".studio-card-head button").last().click();
    await page.locator(".studio-checkbox input").check();
    const next = page.locator(".studio-footer button[type=submit]");
    await next.click();
    assert.equal(await page.locator(".studio-fields select").inputValue(), "cat");
    await page.locator(".studio-fields input").first().fill("TestCat");
    await page.locator(".studio-fields textarea").first().fill("finds socks");
    await next.click();
    assert.equal(await page.locator('input[name=adventure]:checked').inputValue(), "secret-life");
    await page.goBack();
    await page.locator(".studio-fields select").waitFor();
    assert.equal(await page.locator(".studio-fields input").first().inputValue(), "TestCat");
    await next.click();
    await page.locator('input[name=adventure][value=birthday]').check();
    await page.locator('input[name=adventure][value=secret-life]').check();
    await next.click();
    if (await next.isEnabled()) {
      const id = "1334a421-228a-4838-a5bf-f86123456789";
      const submitted = [];
      await page.route("**/api/preview", async route => {
        const form = await new Request(route.request().url(), {
          headers: { "content-type": route.request().headers()["content-type"] },
          body: route.request().postDataBuffer(), method: "POST",
        }).formData();
        submitted.push({ project: JSON.parse(form.get("project")), attribution: JSON.parse(form.get("attribution")), id: form.get("id") });
        if (submitted.length === 1) return route.abort("connectionreset");
        await new Promise(resolve => setTimeout(resolve, 300));
        await route.fulfill({ json: { projectId: id } });
      });
      await page.route(origin + "/api/preview/" + id, route => route.fulfill({ json: {
        status: "completed", locale: "de", title: "TestCat", intro: "Ein Abenteuer", pets: [{ name: "TestCat", habits: "finds socks" }],
        theme: "secret-life", petCount: 1, cover: "/api/preview/" + id + "?cover", available: { basic: true, premium: true },
      } }));
      let release;
      const pending = new Promise(resolve => { release = resolve; });
      await page.route(origin + "/api/preview/" + id + "?cover", async route => {
        await pending;
        await route.fulfill({ body: await readFile("public/art/secret-life.webp"), contentType: "image/webp" });
      });
      await next.click();
      await page.locator(".studio-error[role=alert]").waitFor();
      await next.click();
      await page.locator(".studio-excerpt").waitFor();
      assert.equal(submitted.length, 2);
      assert.deepEqual(submitted[0], submitted[1]);
      assert.equal(submitted[0].project.theme, "secret-life");
      assert.deepEqual(submitted[0].attribution, { landing: "/de/personalisierter-katzen-comic", utm_source: "meta", utm_campaign: "cat" });
      assert.equal(events.filter(e => e.event === "cover_ready").length, 0);
      release();
      await page.locator(".studio-book img").evaluate(img => img.decode());
      await page.locator(".studio-excerpt").getByText(/finds socks/).waitFor();
      await page.locator("input[value=premium]").check();
      await page.locator("input[maxlength='200']").fill("Für meine Familie");
      assert.equal(await page.locator(".studio-dedication").innerText(), "Für meine Familie");
      await page.locator("input[value=comic]").check();
      await page.locator("input[type=email]").fill("test@example.invalid");
      await page.locator(".studio-checkbox input").check();
      let checkout;
      await page.route("**/api/checkout", async route => {
        checkout = route.request().postDataJSON();
        await route.fulfill({ json: { url: origin + "/de/create?preview=" + id + "&tier=basic" } });
      });
      await page.locator("button[type=submit]").click();
      await page.waitForURL("**/de/create?preview=" + id + "&tier=basic");
      await page.locator(".studio-book img").waitFor();
      assert.equal(checkout.tier, "basic");
      assert.equal(checkout.offer, "comic");
      assert.equal("video" in checkout, false);
      assert.equal(checkout.dedication, "");
      assert.equal(await page.locator("input[value=comic]").isChecked(), true);
      assert.equal(events.filter(e => e.event === "checkout_started").length, 1);
      assert.ok(events.some(e => e.event === "cover_ready"));
    }
    assert.equal(events.filter(e => e.event === "photo_uploaded").length, 1);
    assert.doesNotMatch(JSON.stringify(events), /TestCat|finds socks|private-camera|test@example|valid-click-123|discard/);
    await page.goto(origin + comicPath("de","dog"));
    await page.locator(".story-classic").click();
    await picker.setInputFiles("public/art/real-pet.webp");
    await photo.waitFor();
    await page.locator(".studio-checkbox input").check();
    await next.click();
    await page.locator(".studio-fields input").first().fill("Milo");
    await next.click();
    assert.equal(await page.locator("input[name=adventure]:checked").count(), 0);
    await next.click();
    await page.locator(".studio-error[role=alert]").waitFor();
    await page.locator("input[name=adventure][value=superhero]").check();
    await next.click();
    await page.locator("input[name=art-style]").first().waitFor();
    assert.deepEqual(issues, []);
    console.log("Passed 15 comic offers at four widths, sample controls, consent, photo recovery, orientation and story selection.");
  } finally { await context.close(); }
}
