import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import path from "node:path";
import { tsImport } from "tsx/esm/api";

export async function checkPhotoSelection(browser, dispatch, origin) {
  const { phrase } = await tsImport("../lib/messages.ts", import.meta.url);
  const context = await browser.newContext({ reducedMotion: "reduce" });
  await context.route("**/*", dispatch);
  await context.addCookies([{ name: "pawstory_consent", value: "essential", url: origin }]);
  const page = await context.newPage();
  page.setDefaultTimeout(12_000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const files = ["real-pet", "milo-run", "milo-coast", "milo-movie", "classic", "cinematic",
    "birthday", "superhero", "secret-life", "real-pet"].map(name => path.resolve("public/art", name + ".webp"));
  const picker = page.locator(".studio-drop input").first();
  const photos = page.locator(".studio-photo");
  const selected = page.locator('.studio-photo[data-selected="true"]');
  const primary = page.locator('.studio-photo-choice[aria-pressed="true"]');
  const next = page.locator(".studio-footer button[type=submit]");
  let uploads = 0;
  await page.route("**/api/preview", route => {
    uploads++;
    return route.fulfill({ status: 429, json: { error: "limited" } });
  });

  async function checkSubmission(locale) {
    // Compare the bytes of marked thumbnails to the outgoing files, including
    // primary position. No real preview service is used.
    const chosen = await page.locator(".studio-photo-grid").evaluateAll(async grids => Promise.all(grids.map(grid => {
      const images = [...grid.querySelectorAll('[data-selected="true"] button[aria-pressed]')];
      images.sort((a, b) => Number(b.ariaPressed === "true") - Number(a.ariaPressed === "true"));
      return Promise.all(images.map(async button => {
        const bytes = await (await fetch(button.querySelector("img").src)).arrayBuffer();
        return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))).join(",");
      }));
    })));
    await page.locator(".studio-checkbox input").check();
    await next.click();
    if (chosen.length > 1) {
      assert.equal(await page.locator(".studio-pet-heading img").count(), chosen.length);
      const details = page.locator(".studio-profile-extras").last();
      await details.locator("summary").click();
      await details.locator("textarea").first().fill("Chases the sprinkler");
      await details.locator("summary").click();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    }
    for (let i = 0; i < chosen.length; i++) await page.locator(".studio-fields").nth(i).locator("input").first().fill("Milo " + i);
    await next.click();
    const prompt = page.locator("[name=story-idea]");
    const idea = "A moonlit walk to the lighthouse";
    if (chosen.length === 1) {
      assert.equal(await page.locator("input[name=adventure]:checked").count(), 0);
      await prompt.fill(idea);
    } else {
      await page.locator('input[name="adventure"][value="superhero"]').check();
    }
    await next.click();
    if (!await next.isEnabled()) return; // A build with previews switched off still allows reviewing picks.
    const request = page.waitForRequest(origin + "/api/preview");
    await next.click();
    const sent = await request;
    const bytes = sent.postDataBuffer();
    assert.ok(bytes.length < 3_700_000);
    const form = await new Response(bytes, { headers: { "Content-Type": sent.headers()["content-type"] } }).formData();
    const project = JSON.parse(form.get("project"));
    assert.equal(project.locale, locale);
    assert.equal(project.adventure, chosen.length === 1 ? "original" : "superhero");
    assert.equal(project.idea, chosen.length === 1 ? idea : undefined);
    if (chosen.length > 1) assert.equal(project.pets.at(-1).habits, "Chases the sprinkler");
    assert.doesNotMatch(JSON.stringify(project), /blob:|quality|signature|pinned|\.webp/);
    assert.deepEqual(project.pets.map(p => p.photoCount), chosen.map(g => g.length));
    const actual = [];
    for (const [key, file] of form) {
      if (typeof file === "string") continue;
      assert.equal(file.name, "pet.jpg");
      assert.equal(file.type, "image/jpeg");
      assert.ok(file.size <= 700_000);
      actual.push([key, [...createHash("sha256").update(new Uint8Array(await file.arrayBuffer())).digest()].join(",")]);
    }
    assert.deepEqual(actual.map(([key]) => key), chosen.flatMap((group, pet) => group.map((_, i) => `photo-${pet}-${i}`)));
    for (const [pet, group] of chosen.entries()) {
      const hashes = actual.filter(([key]) => key.startsWith(`photo-${pet}-`)).map(([,hash]) => hash);
      assert.equal(hashes[0], group[0]);
      assert.deepEqual(hashes.sort(), group.sort());
    }
    await page.locator(".studio-error").waitFor();
  }

  try {
    // The picker now mounts after the customer chooses a story. Exercise
    // an immediate multi-file selection on that first guided upload.
    await page.goto(origin + "/en/create?species=cat", { waitUntil: "domcontentloaded" });
    await page.locator('[data-question=recipient] .story-answers button').first().click();
    await page.locator('[data-question=occasion] .story-answers button').first().click();
    await page.locator('input[name=gift-story]').first().check();
    await next.click();
    await picker.setInputFiles(files.slice(0, 4));
    await photos.nth(3).waitFor();
    assert.equal(await picker.evaluate(input => input.files.length), 0);
    assert.equal(await selected.count(), 4);
    assert.equal(uploads, 0);

    for (const locale of ["en", "de", "fr", "pt-br", "es", "es-es"]) {
      const before = uploads;
      await page.goto(origin + "/" + locale + "/create");
      await page.locator(".story-classic").click();
      await picker.setInputFiles([...files, files[0]]);
      assert.equal(await page.locator(".studio-error").innerText(), phrase(locale, "photoLimit"));
      assert.equal(await photos.count(), 0);
      await picker.setInputFiles(files);
      await photos.nth(9).waitFor();
      assert.equal(await selected.count(), 5);
      assert.equal(await primary.count(), 1);
      assert.equal(await page.locator(".studio-picks strong").innerText(), phrase(locale, "smartPicks").replace("{picked}", "5").replace("{total}", "10"));
      assert.equal(await photos.last().getAttribute("data-selected"), "false");
      assert.equal(await page.locator(".studio-actions button").isDisabled(), true);
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll(".studio-photo-label, .studio-photo-choice")].every(el => el.scrollWidth <= el.clientWidth + 1)), locale + " at " + width);
      }
      await photos.last().locator(".studio-photo-choice").click();
      assert.equal(await photos.last().locator(".studio-photo-choice").getAttribute("aria-pressed"), "true");
      assert.equal(await photos.first().getAttribute("data-selected"), "false");
      await page.locator(".studio-picks button").click();
      assert.equal(await photos.last().getAttribute("data-selected"), "false");
      await photos.last().locator(".studio-photo-choice").click();
      assert.equal(uploads, before);
      await checkSubmission(locale);
    }

    await page.goto(origin + "/en/create");
    await page.locator(".story-classic").click();
    await picker.setInputFiles(files.slice(0, 8));
    await photos.nth(7).waitFor();
    await page.locator(".studio-actions button").click();
    await picker.setInputFiles(files.slice(0, 2));
    await page.locator(".studio-error").waitFor();
    assert.equal(await photos.count(), 8);
    await page.locator(".studio-drop input").last().setInputFiles(files.slice(0, 2));
    await photos.nth(9).waitFor();
    assert.equal(await primary.count(), 2);
    assert.equal(await selected.count(), 5);
    await page.locator(".studio-card").first().locator('.studio-photo[data-selected="true"] .studio-photo-remove').first().click();
    assert.equal(await photos.count(), 9);
    assert.equal(await selected.count(), 5);
    assert.equal(await primary.count(), 2);
    await checkSubmission("en");
    for (const locale of ["en", "de", "fr", "pt-br", "es", "es-es"]) {
      await page.goto(origin + "/" + locale + "/create?offer=comic");
      await page.locator(".story-classic").click();
      for (let i = 0; i < 5; i++) {
        if (i) await page.locator(".studio-actions button").click();
        await page.locator(".studio-drop input").last().setInputFiles(files.slice(i * 2, i * 2 + 2));
        await photos.nth(2 * i + 1).waitFor();
        assert.equal(await primary.count(), i + 1);
        assert.match(await page.locator(".studio-upload-price").innerText(), [ /19[.,]99/, /29[.,]99/, /39[.,]99/, /39[.,]99/, /39[.,]99/ ][i]);
      }
      assert.equal(await page.locator(".studio-actions button").count(), 0);
      assert.equal(await selected.count(), 5);
      await page.locator(".studio-card-head button").nth(2).click();
      assert.equal(await photos.count(), 8);
      assert.equal(await primary.count(), 4);
      await page.locator(".studio-actions button").click();
      await page.locator(".studio-drop input").last().setInputFiles(files.slice(4, 6));
      await photos.nth(9).waitFor();
      await checkSubmission(locale);
    }
    assert.deepEqual(errors, []);
    console.log("Smart picks passed in six locales, with duplicate removal, manual main photo, two- and five-pet uploads and " + uploads + " intercepted uploads.");
  } finally {
    await context.close();
  }
}
