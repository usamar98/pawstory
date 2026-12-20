import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";
import { tsImport } from "tsx/esm/api";

const origin = "https://pawstory.test";
const root = process.cwd();
const artifacts = path.join(root, ".next", "server", "app");
const output = path.join(root, "test-results");
const languages = { en: "en", de: "de-DE", fr: "fr-FR", "pt-br": "pt-BR", es: "es-MX" };
const types = {
  ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".css": "text/css",
  ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff",
  ".rsc": "text/x-component", ".ico": "image/x-icon", ".xml": "application/xml",
};

async function dispatch(route) {
  const url = new URL(route.request().url());
  if (url.origin !== origin) { await route.abort(); return; }
  const pathname = decodeURIComponent(url.pathname);
  if (pathname.startsWith("/api/")) { await route.fulfill({ status: 404, json: { error: "notFound" } }); return; }
  let candidates;
  if (pathname.startsWith("/_next/static/")) {
    candidates = [path.join(root, ".next", pathname.slice("/_next/".length))];
  } else if (pathname.startsWith("/art/") || pathname === "/icon.png" || pathname === "/favicon.ico") {
    candidates = [path.join(root, "public", pathname.substring(1))];
  } else if (pathname === "/_next/image") {
    const asset = url.searchParams.get("url") ?? "";
    candidates = asset.startsWith("/art/") ? [path.join(root, "public", asset.substring(1))] : [];
  } else if (route.request().headers().rsc) {
    candidates = [path.join(artifacts, pathname.substring(1) + ".rsc")];
  } else {
    const name = pathname.replace(/^\/|\/$/g, "") || "en";
    candidates = [path.join(artifacts, name + ".html"), path.join(artifacts, name, "index.html")];
  }
  for (const file of candidates) {
    if (path.relative(root, file).startsWith("..")) continue;
    try {
      const body = await readFile(file);
      await route.fulfill({ status: 200, body, contentType: types[path.extname(file)] ?? "application/octet-stream" });
      return;
    } catch (error) {
      if (error?.code !== "ENOENT" && error?.code !== "EISDIR") throw error;
    }
  }
  await route.fulfill({ status: 404, body: "No built artifact for this request." });
}

async function checkFit(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2), false, "layout overflows viewport");
}

await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.PAWSTORY_BROWSER_PATH || undefined,
  headless: true,
  args: ["--disable-background-networking", "--disable-logging"],
});
try {
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 980 } });
  await desktop.route("**/*", dispatch);
  await desktop.addCookies([{ name: "pawstory_consent", value: "essential", url: origin }]);
  const page = await desktop.newPage();
  const browserErrors = [];
  page.on("pageerror", (error) => browserErrors.push(error.message));
  for (const [locale, lang] of Object.entries(languages)) {
    const response = await page.goto(`${origin}/${locale}`);
    assert.equal(response?.ok(), true);
    assert.equal(await page.locator("html").getAttribute("lang"), lang);
    assert.equal(await page.getByRole("heading", { level: 1 }).count(), 1);
    assert.match(await page.locator('link[rel="canonical"]').getAttribute("href") ?? "", new RegExp(`/${locale}$`));
    assert.equal(await page.locator('link[rel="alternate"][hreflang]').count(), 6);
    assert.doesNotMatch(await page.locator("main").innerHTML(), /christmas|weihnacht|no[eë]l|\bnatal\b|navid/i);
    assert.deepEqual(await page.locator(".ps-theme-grid a").evaluateAll((links) => links.map((link) => link.getAttribute("href"))),
      [`/${locale}/create?theme=superhero`, `/${locale}/create?theme=secret-life`]);
    await checkFit(page);
  }
  await page.goto(`${origin}/en`);
  await page.evaluate(() => document.fonts.ready);
  await page.locator(".ps-opening img").evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
  await page.screenshot({ path: path.join(output, "pawstory-desktop.png"), fullPage: false });
  const sample = page.getByRole("button", { name: /Read a sample/ });
  await sample.click();
  const book = page.getByRole("dialog", { name: "Super Milo!" });
  await book.getByText(/tiny squeak/).waitFor();
  assert.equal(await book.locator(".book-leaf").count(), 2);
  await book.locator("img").evaluate((image) => image.decode());
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
  await page.screenshot({ path: path.join(output, "pawstory-sample.png") });
  await page.keyboard.press("Escape");
  await book.waitFor({ state: "hidden" });
  assert.ok(await sample.evaluate((element) => document.activeElement === element));
  const shelf = page.locator(".ps-theme-grid");
  await shelf.scrollIntoViewIfNeeded();
  await shelf.locator("img").evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
  await shelf.screenshot({ path: path.join(output, "pawstory-books.png") });
  const slider = page.getByRole("slider").first();
  const old = Number(await slider.inputValue());
  await slider.focus();
  await slider.press("ArrowRight");
  assert.ok(Number(await slider.inputValue()) > old);
  assert.deepEqual(browserErrors, []);

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await mobile.route("**/*", dispatch);
  await mobile.addCookies([{ name: "pawstory_consent", value: "essential", url: origin }]);
  const phone = await mobile.newPage();
  phone.on("pageerror", (error) => browserErrors.push(error.message));
  for (const locale of Object.keys(languages)) {
    await phone.goto(`${origin}/${locale}`);
    await checkFit(phone);
  }
  await phone.goto(`${origin}/en`);
  await phone.evaluate(() => document.fonts.ready);
  for (const image of await phone.locator("main img").all()) {
    await image.scrollIntoViewIfNeeded();
    await image.evaluate((element) => element.decode());
  }
  await phone.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await checkFit(phone);
  await phone.screenshot({ path: path.join(output, "pawstory-mobile.png"), fullPage: true });
  await phone.screenshot({ path: path.join(output, "pawstory-mobile-hero.png") });
  await phone.getByRole("button", { name: /Read a sample/ }).click();
  await phone.getByRole("dialog").getByText(/tiny squeak/).waitFor();
  await phone.getByRole("button", { name: "Close book" }).click();

  const wizard = await phone.goto(`${origin}/en/create?theme=christmas&style=watercolor`);
  assert.equal(wizard?.ok(), true);
  assert.match(await phone.locator('meta[name="robots"]').getAttribute("content") ?? "", /noindex/);
  await phone.getByRole("heading", { name: "Start with a photo" }).waitFor();
  await phone.getByRole("checkbox").check();
  await phone.getByRole("button", { name: "Continue" }).click();
  await phone.getByRole("alert").getByText("Add at least one photo for each pet.").waitFor();
  const file = phone.locator("input[type=file][multiple]");
  await file.setInputFiles({ name: "invalid.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not an image") });
  await phone.getByRole("alert").getByText(/Use a clear JPG/).waitFor();
  await file.setInputFiles(path.join(root, "public", "art", "real-pet.webp"));
  await phone.getByRole("img", { name: "Photos 1" }).waitFor();
  await phone.getByRole("button", { name: "Continue" }).click();
  await phone.getByRole("textbox", { name: "Pet name" }).fill("Milo");
  await phone.getByRole("button", { name: "Playful" }).click();
  await phone.getByRole("button", { name: "Continue" }).click();
  assert.equal(await phone.getByRole("radio", { name: /my pet is a superhero/i }).isChecked(), true);
  assert.equal(await phone.getByRole("radio").count(), 2);
  await phone.getByRole("radio", { name: /the secret life of my pet/i }).check();
  await checkFit(phone);
  await phone.screenshot({ path: path.join(output, "pawstory-adventures.png") });
  await phone.getByRole("button", { name: "Continue" }).click();
  assert.equal(await phone.getByRole("radio").count(), 3);
  assert.equal(await phone.getByRole("radio", { name: /watercolor storybook/i }).isChecked(), true);
  assert.equal(await phone.getByRole("button", { name: "Create my free preview" }).isDisabled(), true);
  await checkFit(phone);
  await phone.screenshot({ path: path.join(output, "pawstory-wizard.png") });

  const projectId = "2a1fec55-8dd9-4fc4-a47c-8b691700598c";
  const previewUrl = `${origin}/en/create?preview=${projectId}`;
  const snapshot = {
    status: "completed", title: "Jolly’s Secret Side Hustle", petCount: 1, theme: "secret-life", style: "watercolor",
    cover: `/api/preview/${projectId}?cover`, intro: "When the house gets quiet, Jolly’s everyday habits start to look like clues to a very busy double life.",
    available: { basic: true, premium: true, ultimate: false }, adminTest: true,
  };
  const { renderArtwork, coverLayout } = await tsImport("../lib/generation/compose.ts", import.meta.url);
  const testCover = await renderArtwork(coverLayout(snapshot.title, "", "en", true), await readFile("public/art/watercolor.webp"), 900);
  for (const target of [phone, page]) {
    await target.route(`**/api/preview/${projectId}`, (route) => route.fulfill({ json: snapshot }));
    await target.route(origin + snapshot.cover, (route) => route.fulfill({ body: testCover, contentType: "image/jpeg" }));
  }
  await page.goto(previewUrl);
  await page.getByRole("button", { name: /Open preview/ }).waitFor();
  await page.locator(".studio-book img").evaluate((image) => image.decode());
  await page.screenshot({ path: path.join(output, "pawstory-cover.png") });
  await page.getByRole("button", { name: /Open preview/ }).click();
  await page.getByRole("dialog").getByText(snapshot.intro).waitFor();
  await page.getByRole("dialog").locator("img").evaluate((image) => image.decode());
  await page.keyboard.press("Escape");
  await phone.route("**/api/admin/comics", (route) => route.fulfill({ status: 429, json: { error: "adminBudget" } }));
  await phone.goto(previewUrl);
  const generate = phone.getByRole("button", { name: "Generate test comic" });
  await generate.waitFor();
  await phone.getByRole("button", { name: /Open preview/ }).click();
  await phone.getByRole("dialog", { name: snapshot.title }).getByText(snapshot.intro).waitFor();
  await phone.getByRole("button", { name: "Close book" }).click();
  assert.equal(await phone.locator('main .studio-price, main input[type=email], main input[type=checkbox]').count(), 0);
  assert.doesNotMatch(await phone.locator("main").innerText(), /\$|Currently unavailable|secure checkout/);
  await checkFit(phone);
  await phone.getByRole("radio", { name: /Basic/ }).check();
  const testRequest = phone.waitForRequest("**/api/admin/comics");
  await generate.click();
  assert.deepEqual((await testRequest).postDataJSON(), { projectId, tier: "basic", dedication: "" });
  await phone.getByRole("alert").getByText(/AI budget/).waitFor();
  snapshot.adminOrderId = "02546306-20b1-4a63-b90a-44ab806ea133";
  await phone.reload();
  const reopen = phone.getByRole("link", { name: "Open test comic" });
  await reopen.waitFor();
  assert.equal(await reopen.getAttribute("href"), `/en/orders/${snapshot.adminOrderId}`);
  assert.equal(await generate.count(), 0);

  delete snapshot.adminOrderId;
  snapshot.adminTest = false;
  await phone.reload();
  await phone.getByRole("button", { name: "Continue to secure checkout" }).waitFor();
  assert.equal(await generate.count(), 0);
  assert.match(await phone.locator("main").innerText(), /\$19\.99/);
  assert.equal(await phone.locator('main input[type=email][required], main input[type=checkbox][required]').count(), 2);
  assert.deepEqual(browserErrors, []);
  console.log("Passed offline storefront, locale, book previews, slider, mobile wizard, admin test and customer checkout checks.");
} finally {
  await browser.close();
}
