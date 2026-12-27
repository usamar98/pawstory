import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { strFromU8, unzipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import { build } from "esbuild";
import sharp from "sharp";
import { tsImport } from "tsx/esm/api";

// The order page is private and dynamic. Mount its real client component with
// intercepted order assets and inspect the actual bytes saved by the browser.
export async function checkBookDownloads(browser, dispatch, origin) {
  const { baseLocale, locales, languageTags } = await tsImport("../lib/core.ts", import.meta.url);
  const { cinema } = await tsImport("../lib/cinema-copy.ts", import.meta.url);
  const { guide } = await tsImport("../lib/guide-copy.ts", import.meta.url);
  const { phrase } = await tsImport("../lib/messages.ts", import.meta.url);
  const { renderEpub } = await tsImport("../lib/generation/epub.ts", import.meta.url);
  const { renderBookPdf } = await tsImport("../lib/generation/book-pdf.ts", import.meta.url);
  const { renderArtwork, coverLayout, panelLayout, renderPdf } = await tsImport("../lib/generation/compose.ts", import.meta.url);
  const { miloComic } = await tsImport("../lib/marketing/milo.ts", import.meta.url);
  const id = crypto.randomUUID(), item = crypto.randomUUID();
  const { outputFiles } = await build({
    stdin: { loader: "tsx", resolveDir: process.cwd(), contents: `
      import { createRoot } from "react-dom/client";
      import { Order } from "./components/studio/order";
      createRoot(document.getElementById("app")).render(
        <Order id="${id}" initialStatus="completed" adminTest={false} locale={document.documentElement.lang} />
      );` },
    bundle: true, write: false, jsx: "automatic", minify: true,
    define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" },
  });
  const html = await readFile(".next/server/app/en.html", "utf8");
  const styles = html.match(/<link rel="stylesheet"[^>]*>/g).join("");
  const site = await browser.newContext({ reducedMotion: "reduce" });
  await site.route("**/*", dispatch);
  const page = await site.newPage();
  const errors = [];
  page.setDefaultTimeout(8000);
  page.on("pageerror", error => errors.push(error.message));
  const endpoint = origin + "/api/orders/" + id;
  const art = await readFile("public/art/superhero.webp");
  const downloads = [];
  page.on("download", file => downloads.push(file.suggestedFilename()));
  try {
    for (const locale of locales) {
      const t = key => phrase(locale, key);
      const title = baseLocale(locale) === "es" ? "¡Súper Milo!" : "Super Milo!";
      const panels = miloComic[locale].pages;
      const premium = locale === "de";
      const movieComic = ["en","fr","es-es"].includes(locale);
      const pages = Array.from({ length: premium ? 24 : 18 }, (_, i) => panels[i % panels.length]).map(([text, dialogue], index) =>
        ({ number: index + 1, text, dialogue }));
      const dedication = premium ? "Für Milo & seine Freunde <3" : "";
      const story = { title, locale, pages, dedication, subtitle: "" };
      const images = [await renderArtwork(coverLayout(title, "", locale), art, 960)];
      const artwork = [art];
      // Repeat the six sample panels as offline fixtures for both current page counts.
      for (const panel of pages) {
        const file = `public/art/super-milo/${baseLocale(locale)}-${(panel.number - 1) % panels.length + 1}.webp`;
        const layout = panelLayout(panel, locale, panel.number);
        const scale = (await sharp(file).metadata()).width / layout.w;
        const crop = await sharp(file).extract({
          left: Math.round(layout.art.x * scale), top: Math.round(layout.art.y * scale),
          width: Math.round(layout.art.w * scale), height: Math.round(layout.art.h * scale),
        }).png().toBuffer();
        artwork.push(crop);
        images.push(await renderArtwork(layout, crop, premium ? 1536 : 960));
      }
      const print = await renderPdf(story, locale, premium ? "premium" : "standard", async i => artwork[i]);
      const data = {
        "book-pdf": Buffer.from(await renderBookPdf(print, pages.length, locale, title)),
        epub: Buffer.from(await renderEpub(story, async i => images[i])),
      };
      let interrupt = locale === "en" ? "book-pdf" : premium ? "epub" : null;
      const videoProgress = ["included", "scheduled", "rendering", "ready", "expired", "ready"][locales.indexOf(locale)];
      await page.route(endpoint, route => route.fulfill({ json: {
        status: "completed", removalRequested: true, videoTier: movieComic ? "short" : premium ? "premium" : "basic", videoProgress,
        ...(movieComic && {offer:"video",comicBook:true}),
        items: [{ id: item, theme: "superhero", title, pdf: true, cover: true, square: true, story: true, pages }],
      } }));
      await page.route(endpoint + "/asset?**", route => {
        const params = new URL(route.request().url()).searchParams;
        assert.equal(params.get("item"), item);
        if (params.get("kind") === "page") return route.fulfill({ contentType: "image/jpeg", body: images[Number(params.get("page"))] });
        const kind = params.get("kind");
        assert.ok(kind === "book-pdf" || kind === "epub");
        const body = data[kind];
        return route.fulfill({
          headers: { "X-Book-Bytes": String(body.length) },
          contentType: kind === "epub" ? "application/epub+zip" : "application/pdf",
          body: interrupt === kind ? body.subarray(0, 512) : body,
        });
      });
      const giftKey = "j".repeat(43);
      const giftActions = [];
      await page.route(endpoint + "/gift", route => {
        const method = route.request().method();
        giftActions.push(method);
        return route.fulfill({ json: { message: "Milo ♥", book: true,
          ...(method === "POST" && { token: giftKey, expires: Date.now() + 86400000 }) } });
      });
      const url = origin + "/" + locale + "/orders/" + id;
      await page.route(url, route => route.fulfill({ contentType: "text/html", body:
        `<!doctype html><html lang="${locale}"><head>${styles}</head><body><div id="app"></div></body></html>` }));
      await page.setViewportSize({ width: locale === "en" ? 1280 : 320, height: 870 });
      await page.goto(url);
      await page.addScriptTag({ content: outputFiles[0].text });
      const pdf = page.getByRole("button", { name: t("downloadBookPdf"), exact: true });
      const epub = page.getByRole("button", { name: t("downloadEpub"), exact: true });
      await pdf.waitFor();
      const sender = page.locator(".story-sender");
      await sender.getByRole("button", { name: guide(locale, "gift") }).click();
      await sender.getByRole("button", { name: guide(locale, "createLink") }).click();
      assert.equal(await sender.locator("#gift-url").inputValue(), origin + "/" + locale + "/gift#" + giftKey);
      assert.equal(await sender.locator("blockquote").innerText(), "Milo ♥");
      assert.equal(await sender.locator("a").getAttribute("rel"), "noreferrer");
      await sender.getByRole("button", { name: guide(locale, "revoke") }).click();
      await sender.locator("#gift-url").waitFor({ state: "detached" });
      assert.deepEqual(giftActions, ["GET","POST","DELETE"]);
      assert.equal(await page.locator(".bundle-status .studio-card").count(), 2);
      if (movieComic) {
        assert.equal(await page.locator(".bundle-status h2").first().innerText(),cinema(locale,"comicBook"));
        assert.equal(await page.locator(".bundle-status strong").first().innerText(),"MP4 · 1080p");
      }
      assert.equal(await page.locator('.bundle-status a[href="#my-book"]').count(), 1);
      const videoLink = page.locator(`[data-video-status="${videoProgress}"] a.site-button`);
      if (videoProgress === "scheduled") assert.equal(await videoLink.count(), 0);
      else assert.equal(await videoLink.getAttribute("href"), `/${locale}/pet-video-maker#order=${id}`);
      const buttons = page.locator(".studio-downloads").first().locator(".site-button");
      assert.equal(await buttons.count(), 3);
      assert.equal(await buttons.first().innerText(), t("downloadBookPdf"));
      assert.equal(await pdf.getAttribute("class"), "site-button");
      assert.match(await epub.getAttribute("class"), /secondary/);
      assert.equal(await page.getByRole("link", { name: t("printPdf") }).getAttribute("href"),
        `/api/orders/${id}/asset?item=${item}&kind=pdf`);
      await page.getByText(t("bookHelp")).waitFor();
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320, 390, 768, 1280]) {
        await page.setViewportSize({ width, height: 870 });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), locale + " at " + width);
        if (width === 1280) {
          const tops = await page.locator(".bundle-status .studio-card").evaluateAll(cards => cards.map(card => card.getBoundingClientRect().top));
          assert.equal(tops[0], tops[1], locale + " book and video panels align");
        }
        if (width === (locale === "en" ? 1280 : 320)) {
          await page.screenshot({ path: path.join("test-results", "book-order-" + locale + ".png") });
        }
      }
      if (interrupt) {
        const previous = downloads.length;
        await (interrupt === "book-pdf" ? pdf : epub).click();
        await page.getByText(t("bookError")).waitFor();
        assert.equal(downloads.length, previous);
        interrupt = null;
      }
      for (const [kind, button, ext] of [["book-pdf", pdf, "pdf"], ["epub", epub, "epub"]]) {
        const saving = page.waitForEvent("download");
        await button.click();
        const saved = await saving;
        assert.match(saved.suggestedFilename(), new RegExp("^MyPawStory-S[uú]per Milo[.]" + ext + "$"));
        const file = path.resolve("test-results", "book-" + locale + "." + ext);
        await saved.saveAs(file);
        const bytes = await readFile(file);
        assert.ok(bytes.equals(data[kind]));
        assert.equal(await page.getByText(t("bookError")).count(), 0);
        if (ext === "pdf") {
          const book = await PDFDocument.load(bytes);
          assert.equal(book.getTitle(), title);
          assert.equal(book.getPageCount(), 1 + Number(Boolean(dedication)) + pages.length / 2);
          assert.ok(book.getPages().every(sheet => sheet.getWidth() > sheet.getHeight()));
        } else {
          const files = unzipSync(bytes);
          assert.ok(strFromU8(files["EPUB/package.opf"]).includes("<dc:language>" + languageTags[locale] + "</dc:language>"));
          assert.ok(strFromU8(files["EPUB/nav.xhtml"]).includes(t("bookCover")));
          assert.equal(Object.keys(files).filter(name => name.endsWith(".jpg")).length, images.length);
          assert.equal(Boolean(files["EPUB/dedication.xhtml"]), Boolean(dedication));
          const xml = Object.entries(files).filter(([name]) => /[.](xml|opf|xhtml)$/.test(name)).map(([, content]) => strFromU8(content));
          assert.ok(await page.evaluate(docs => docs.every(doc =>
            !new DOMParser().parseFromString(doc, "application/xml").querySelector("parsererror")), xml));
        }
      }
      const reader = page.locator(".studio-reader");
      await reader.getByText(t("page") + " 1–2 / " + pages.length).waitFor();
      await reader.getByLabel(t("nextPage")).click();
      await reader.getByText(t("page") + " 3–4 / " + pages.length).waitFor();
      await reader.press("ArrowLeft");
      await reader.getByText(t("page") + " 1–2 / " + pages.length).waitFor();
      await page.setViewportSize({ width: 320, height: 780 });
      await reader.getByText(t("page") + " 1 / " + pages.length).waitFor();
      await reader.locator(".studio-sheets").evaluate(el => {
        const point = clientX => new Touch({ identifier: 1, target: el, clientX, clientY: 100 });
        el.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [point(250)] }));
        el.dispatchEvent(new TouchEvent("touchend", { bubbles: true, changedTouches: [point(80)] }));
      });
      await reader.getByText(t("page") + " 2 / " + pages.length).waitFor();
      await reader.locator("img").first().evaluate(img => img.decode());
      for (const offer of ["comic", "video"]) {
        await page.unroute(endpoint);
        await page.route(endpoint, route => route.fulfill({ json: {
          status: "completed", removalRequested: true, offer,
          ...(offer === "comic" ? { items: [{ id: item, theme: "superhero", title, pdf: true, cover: true, pages }] }
            : { videoTier: "basic", videoProgress: "ready" }),
        } }));
        await page.goto(url);
        await page.addScriptTag({ content: outputFiles[0].text });
        await page.getByRole("heading", { name: t(offer === "comic" ? "comicOrder" : "videoOrder"), exact: true }).waitFor();
        if (offer === "comic") {
          await pdf.waitFor();
          assert.equal(await page.locator("[data-video-status]").count(), 0);
          assert.equal(await page.locator('a[href*="pet-video-maker"]').count(), 0);
        } else {
          assert.equal(await page.locator('[data-video-status="ready"] a.site-button').getAttribute("href"),
            `/${locale}/pet-video-maker#order=${id}`);
          assert.equal(await page.locator("#my-book, .studio-downloads").count(), 0);
          assert.equal(await pdf.count(), 0);
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), offer + " " + locale);
      }
      await page.unroute(endpoint);
      await page.unroute(endpoint + "/asset?**");
      await page.unroute(url);
    }
    assert.equal(downloads.length, locales.length * 2);
    assert.deepEqual(errors, []);
    console.log("Passed standalone order screens, primary book PDF, EPUB, interrupted transfers, print links and online reader in six locales.");
  } catch (error) {
    if (errors.length) console.error(errors.map(error => error.slice(0, 260)));
    throw error;
  } finally {
    await site.close();
  }
}
