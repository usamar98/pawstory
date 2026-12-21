import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import sharp from "sharp";
import { tsImport } from "tsx/esm/api";

// The order page is private and dynamic. Mount its real client component with
// intercepted order assets, then open the browser's saved file with no network.
export async function checkOfflineBook(browser, dispatch, origin) {
  const { locales, languageTags } = await tsImport("../lib/core.ts", import.meta.url);
  const { phrase } = await tsImport("../lib/messages.ts", import.meta.url);
  const { bookDownload } = await tsImport("../lib/generation/offline-book.ts", import.meta.url);
  const { renderArtwork, coverLayout } = await tsImport("../lib/generation/compose.ts", import.meta.url);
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
  const offline = await browser.newContext({ offline: true, hasTouch: true, reducedMotion: "reduce" });
  await site.route("**/*", dispatch);
  const page = await site.newPage(), local = await offline.newPage();
  const errors = [];
  for (const tab of [page, local]) {
    tab.setDefaultTimeout(8000);
    tab.on("pageerror", error => errors.push(error.message));
  }
  local.on("request", request => { if (/^https?:/.test(request.url())) errors.push(request.url()); });
  local.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  const endpoint = origin + "/api/orders/" + id;
  const art = await readFile("public/art/superhero.webp");
  const dedication = "For Milo <3 </script><img src=x> & friends";
  let interrupt = true;
  try {
    for (const locale of locales) {
      const t = key => phrase(locale, key);
      const title = locale === "es" ? "¡Súper Milo!" : "Super Milo!";
      const pages = miloComic[locale].pages.map(([text, dialogue], index) => ({ number: index + 1, text, dialogue }));
      const images = [await renderArtwork(coverLayout(title, "", locale), art, 960)];
      for (const { number } of pages) {
        images.push(await sharp(`public/art/super-milo/${locale}-${number}.webp`).jpeg({ quality: 92 }).toBuffer());
      }
      const data = await bookDownload({ title, locale, pages, dedication }, async i => images[i]);
      const body = Buffer.from(await data.arrayBuffer());
      await page.route(endpoint, route => route.fulfill({ json: {
        status: "completed", removalRequested: true,
        items: [{ id: item, theme: "superhero", title, pdf: true, cover: true, square: true, story: true, pages }],
      } }));
      await page.route(endpoint + "/asset?**", route => {
        const params = new URL(route.request().url()).searchParams;
        assert.equal(params.get("item"), item);
        if (params.get("kind") === "page") return route.fulfill({ contentType: "image/jpeg", body: images[Number(params.get("page"))] });
        assert.equal(params.get("kind"), "book");
        assert.equal(params.get("locale"), locale);
        return route.fulfill({ contentType: "application/octet-stream", body: interrupt ? body.subarray(0, 512) : body });
      });
      const url = origin + "/" + locale + "/orders/" + id;
      await page.route(url, route => route.fulfill({ contentType: "text/html", body:
        `<!doctype html><html lang="${locale}"><head>${styles}</head><body><div id="app"></div></body></html>` }));
      await page.setViewportSize({ width: locale === "en" ? 1280 : 320, height: 870 });
      await page.goto(url);
      await page.addScriptTag({ content: outputFiles[0].text });
      const download = page.getByRole("button", { name: t("downloadBook") });
      await download.waitFor();
      assert.equal(await page.getByRole("link", { name: t("downloadPdf") }).getAttribute("href"),
        `/api/orders/${id}/asset?item=${item}&kind=pdf`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (locale === "en" || locale === "de") {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: path.join("test-results", "book-order-" + locale + ".png") });
      }
      if (interrupt) {
        await download.click();
        await page.getByText(t("bookError")).waitFor();
        interrupt = false;
      }
      const saving = page.waitForEvent("download");
      await download.click();
      const saved = await saving;
      assert.match(saved.suggestedFilename(), /^MyPawStory-S[uú]per Milo\.html$/);
      const file = path.resolve("test-results", "book-" + locale + ".html");
      await saved.saveAs(file);
      assert.ok((await readFile(file)).equals(body));
      await local.setViewportSize({ width: 1250, height: 860 });
      await local.goto(pathToFileURL(file).href);
      await local.locator(".book-trigger img").evaluate(img => img.decode());
      assert.equal(await local.locator("html").getAttribute("lang"), languageTags[locale]);
      assert.equal(await local.locator(".dedication").textContent(), dedication);
      await local.locator(".book-trigger").click();
      const status = local.getByRole("status");
      assert.equal(await status.innerText(), t("page") + " 1–2 / 6");
      assert.ok(await local.getByLabel(t("prevPage")).isDisabled());
      await local.getByText(t("pageText")).click();
      assert.ok((await local.locator("details").textContent()).includes(pages[0].text));
      await local.keyboard.press("ArrowRight");
      await local.getByText(t("page") + " 3–4 / 6").waitFor();
      await local.getByLabel(t("nextPage")).click();
      assert.ok(await local.getByLabel(t("nextPage")).isDisabled());
      await local.setViewportSize({ width: 320, height: 780 });
      await local.getByText(t("page") + " 5 / 6").waitFor();
      const sheets = local.locator(".studio-sheets");
      await sheets.evaluate(el => {
        const point = clientX => new Touch({ identifier: 1, target: el, clientX, clientY: 100 });
        el.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [point(250)] }));
        el.dispatchEvent(new TouchEvent("touchend", { bubbles: true, changedTouches: [point(80)] }));
      });
      await local.getByText(t("page") + " 6 / 6").waitFor();
      await local.locator(".book-single img").evaluate(img => img.decode());
      assert.ok(await local.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const jpg = local.waitForEvent("download");
      await local.getByRole("link", { name: t("downloadPage") }).click();
      assert.ok((await readFile(await (await jpg).path())).equals(images[6]));
      await local.keyboard.press("Escape");
      await local.locator(".book-trigger").waitFor();
      await page.unroute(endpoint);
      await page.unroute(endpoint + "/asset?**");
    }
    assert.deepEqual(errors, []);
    console.log("Passed private order downloads, interrupted transfer, offline page turns, swipes and JPEG downloads in five languages.");
  } catch (error) {
    if (errors.length) console.error(errors.map(error => error.slice(0, 260)));
    throw error;
  } finally {
    await site.close();
    await offline.close();
  }
}
