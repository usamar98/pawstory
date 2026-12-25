import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";
import { ALL_FORMATS, FilePathSource, Input } from "mediabunny";
import { tsImport } from "tsx/esm/api";
import { checkFunnel } from "./check-funnel.mjs";
import { checkPixel } from "./check-pixel.mjs";
import { checkPhotoSelection } from "./check-photo-selection.mjs";
import { checkPayments } from "./check-payments.mjs";
import { checkBookDownloads } from "./check-book-downloads.mjs";
import { hdFixture } from "./hd-fixture.mjs";
import { checkStoryMovie } from "./check-story-movie.mjs";
import { checkAdminVideo } from "./check-admin-video.mjs";
import { checkAdminBundle } from "./check-admin-bundle.mjs";
import { checkGuided } from "./check-guided.mjs";
import { checkBundle } from "./check-bundle.mjs";

const origin = "https://pawstory.test";
const root = process.cwd();
const artifacts = path.join(root, ".next", "server", "app");
const output = path.join(root, "test-results");
const languages = { en: "en", de: "de-DE", fr: "fr-FR", "pt-br": "pt-BR", es: "es-MX" };
const adventures = ["superhero", "secret-life", "birthday", "space-explorer", "pirate-treasure", "the-day-i-found-you"];
const types = {
  ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".css": "text/css",
  ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff",
  ".rsc": "text/x-component", ".ico": "image/x-icon", ".xml": "application/xml", ".mp4": "video/mp4", ".m4a": "audio/mp4",
};

const dispatch = route => serveBuild(route, origin);

async function serveBuild(route, allowedOrigin) {
  const url = new URL(route.request().url());
  if (url.origin !== allowedOrigin) { await route.abort(); return; }
  const pathname = decodeURIComponent(url.pathname);
  if (pathname === "/api/admin/video") return route.fulfill({ json: { tests: [] } });
  if (pathname === "/api/video/capacity") return route.fulfill({ json: { remaining: 10, reserved: 0 } });
  if (pathname.startsWith("/api/")) { await route.fulfill({ status: 404, json: { error: "notFound" } }); return; }
  let candidates;
  if (pathname.startsWith("/_next/static/")) {
    candidates = [path.join(root, ".next", pathname.slice("/_next/".length))];
  } else if (pathname.startsWith("/art/") || pathname.startsWith("/video/") || pathname.startsWith("/music/") ||
    ["/icon.png", "/favicon.ico", "/favicon.svg", "/apple-touch-icon.png"].includes(pathname)) {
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
      // Chrome needs range responses to seek through the MP4 as it would on the CDN.
      const range = path.extname(file) === ".mp4" && route.request().headers().range?.match(/^bytes=(\d+)-(\d*)$/);
      if (range) {
        const start = Number(range[1]);
        const end = Math.min(range[2] ? Number(range[2]) : body.length - 1, body.length - 1);
        if (start > end) return route.fulfill({ status: 416, headers: { "Content-Range": `bytes */${body.length}` } });
        return route.fulfill({ status: 206, contentType: "video/mp4", body: body.subarray(start, end + 1),
          headers: { "Accept-Ranges": "bytes", "Content-Range": `bytes ${start}-${end}/${body.length}` } });
      }
      await route.fulfill({ status: 200, body, contentType: types[path.extname(file)] ?? "application/octet-stream" });
      return;
    } catch (error) {
      if (error?.code !== "ENOENT" && error?.code !== "EISDIR") throw error;
    }
  }
  await route.fulfill({ status: 404, body: "No built artifact for this request." });
}

async function checkShowcase(page, locale, width) {
  const section = page.locator("#video");
  const [movie, comic] = await section.locator("section").evaluateAll(cards => cards.map(card => {
    const box = card.getBoundingClientRect();
    const link = card.querySelector(".ps-button");
    const controls = card.querySelectorAll("button:not(dialog button), a");
    return {
      x: box.x, y: box.y, right: box.right, bottom: box.bottom, width: box.width,
      link: link.getAttribute("href"), linkTop: link.getBoundingClientRect().top,
      fits: [...controls].every(el => {
        const b = el.getBoundingClientRect();
        return b.x >= box.x - 1 && b.right <= box.right + 1 && b.height >= 44;
      }),
    };
  }));
  const at = `${locale} at ${width}px`;
  assert.equal(movie.link, `/${locale}/pet-video-maker`);
  assert.equal(await section.locator(".movie-example video").getAttribute("src"), `/video/milo-story-${locale}.mp4`);
  assert.equal(comic.link, `/${locale}/create`);
  assert.ok(movie.fits && comic.fits && Math.abs(movie.width - comic.width) <= 1, at);
  if (width > 880) {
    assert.ok(movie.right < comic.x && movie.y === comic.y && movie.bottom === comic.bottom, at);
    assert.ok(Math.abs(movie.linkTop - comic.linkTop) < 1, at);
  } else {
    assert.ok(movie.bottom < comic.y && movie.x === comic.x, at);
  }
  assert.deepEqual(await section.locator(".book-leaf img").evaluateAll(imgs => imgs.map(i => i.getAttribute("src"))),
    [1, 2].map(n => `/art/super-milo/${locale}-${n}.webp`));
}

async function checkPricingLayout(page, locale, width) {
  const at = locale + " at " + width;
  assert.ok(await page.locator(".ps-plan .ps-price, .ps-plan .ps-button, .ps-contents h4").evaluateAll(items =>
    items.every(item => item.scrollWidth <= item.clientWidth + 1)), "Pricing overflows in " + at);
  const strips = await page.locator(".ps-filmstrip").evaluateAll(rows =>
    rows.map(row => ({ y: row.getBoundingClientRect().top, width: row.offsetWidth, height: row.offsetHeight })));
  assert.ok(strips.length === 4 && strips.every(strip => strip.height > 45), "Missing filmstrips in " + at);
  const columns = strips.filter(strip => strip.y === strips[0].y).length;
  assert.ok([1, 2, 4].includes(columns));
  if (width <= 540) assert.equal(columns, 1);
  if (width >= 1200) assert.equal(columns, 4);
  for (const [i, strip] of strips.entries()) {
    assert.equal(strip.y, strips[i - i % columns].y, "Misaligned filmstrips in " + at);
    if (i >= columns) assert.ok(strip.y > strips[i - columns].y + strips[i - columns].height, "Overlapping plans in " + at);
    assert.ok(Math.abs(strip.width - strips[0].width) <= 1 && Math.abs(strip.height - strips[0].height) <= 1, "Uneven frames in " + at);
  }
}

async function checkFit(page) {
  const brand = page.locator(".site-header .site-wordmark");
  if (await brand.count()) {
    assert.equal(await brand.innerText(), "MyPawStory");
    assert.ok(await brand.evaluate(mark => {
      const box = mark.lastElementChild.getBoundingClientRect();
      const nav = document.querySelector(".site-nav").getBoundingClientRect();
      const language = document.querySelector(".site-language").getBoundingClientRect();
      return box.right < (nav.width ? nav.left : language.left) && box.height > 0;
    }), "Header wordmark collides with controls");
    const locale = new URL(page.url()).pathname.split("/")[1];
    const mobileHome = await page.locator(".ps-sticky-create").isVisible();
    const actions = page.locator((mobileHome ? ".ps-sticky-create" : ".site-header") + " .site-creator-links a");
    assert.deepEqual(await actions.evaluateAll(links => links.map(link => link.getAttribute("href"))),
      [`/${locale}/pet-video-maker`, `/${locale}/create`]);
    assert.ok(await actions.evaluateAll(links => links.every(link => {
      const rect = link.getBoundingClientRect();
      return rect.height >= 44 && rect.height <= 48 && rect.width > 0 && rect.left >= 0 && rect.right <= innerWidth &&
        link.scrollWidth <= link.clientWidth + 1 && link.innerText.trim().length > 0;
    })), "Creator buttons do not fit on " + page.url());
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2), false, "layout overflows viewport");
}

async function checkFounderRecovery(browser, origin) {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const requests = [], issues = [];
  const token = "r".repeat(43);
  const password = "offline sample passphrase";
  const path = "/api/admin/password-reset";
  await context.addCookies([{ name: "pawstory_consent", value: "marketing", url: origin }]);
  await context.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin || request.url().includes(token) || request.headers().referer?.includes(token)) {
      issues.push("Unintended external request or token leak");
      return route.abort();
    }
    if (url.pathname !== path) return serveBuild(route, origin);
    if (request.headers().origin !== origin || request.method() !== "POST") issues.push("Unexpected origin or method");
    const body = request.postDataJSON();
    requests.push(body);
    if (body.action === "request") return route.fulfill({ status: 202, json: { ok: true } });
    if (body.token !== token) return route.fulfill({ status: 400, json: { error: "invalidLink" } });
    return route.fulfill({ json: { ok: true } });
  });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on("pageerror", error => issues.push(error.message));
    for (const locale of Object.keys(languages)) {
      await page.setViewportSize({ width: locale === "en" ? 1366 : 320, height: 820 });
      await page.goto(origin + "/" + locale + "/admin/reset");
      await page.getByLabel("Founder email").waitFor();
      await checkFit(page);
      assert.equal(await page.locator(".admin-entry-link").getAttribute("href"), "/" + locale + "/admin");
      assert.equal(await page.locator('meta[name="referrer"]').getAttribute("content"), "no-referrer");
      assert.match(await page.locator('meta[name="robots"]').getAttribute("content"), /noindex/);
    }
    const url = origin + "/en/admin/reset";
    await page.goto(url);
    await page.getByLabel("Founder email").fill("founder@example.test");
    await page.getByRole("button", { name: "Email me a reset link" }).click();
    await page.getByText("Check your email", { exact: true }).waitFor();
    assert.deepEqual(requests, [{ action: "request", email: "founder@example.test", locale: "en" }]);
    await page.getByRole("button", { name: "Request a new link" }).click();
    await page.getByLabel("Founder email").waitFor();
    for (const secret of ["x".repeat(43), token]) {
      await page.goto(url + "#" + secret);
      const first = page.getByLabel(/^New password/);
      const confirm = page.getByLabel("Confirm new password");
      const save = page.getByRole("button", { name: "Save new password" });
      await first.waitFor();
      assert.equal(page.url(), url);
      assert.equal(await page.evaluate(value => JSON.stringify([localStorage, sessionStorage, history.state]).includes(value), secret), false);
      assert.equal(await page.evaluate(() => typeof window.fbq), "undefined");
      assert.equal(requests.length, secret === token ? 2 : 1);
      await first.fill(password);
      await confirm.fill(password + "x");
      await save.click();
      await page.locator(".admin-recovery").getByRole("alert").waitFor();
      await confirm.fill(password);
      await save.click();
      await page.getByText(secret === token ? "Password updated" : "Link unavailable", { exact: true }).waitFor();
      assert.deepEqual(requests.at(-1), { action: "reset", token: secret, password, confirmPassword: password });
      await checkFit(page);
    }
    assert.equal(requests.length, 3);
    assert.deepEqual(issues, []);
  } finally {
    await context.close();
  }
}

async function checkMovie(file, width, height, duration, audio) {
  const input = new Input({ source: new FilePathSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack();
    assert.ok(track);
    assert.equal(await track.getDisplayWidth(), width);
    assert.equal(await track.getDisplayHeight(), height);
    assert.equal(Boolean(await input.getPrimaryAudioTrack()), audio);
    assert.ok(Math.abs(await input.computeDuration() - duration) < .1);
  } finally {
    input.dispose();
  }
}

async function downloadMovie(page) {
  const link = page.getByRole("link", { name: /Download video/ });
  await link.waitFor({ timeout: 60000 });
  const download = page.waitForEvent("download");
  await link.click();
  const saved = await download;
  assert.equal(saved.suggestedFilename(), "MyPawStory.mp4");
  const target = path.join(output, saved.suggestedFilename());
  await saved.saveAs(target);
  return target;
}

await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.PAWSTORY_BROWSER_PATH || undefined,
  headless: true,
  args: ["--disable-background-networking", "--disable-logging"],
});
try {
  const { siteUrl } = await tsImport("../lib/brand.ts", import.meta.url);
  const { formatPrice } = await tsImport("../lib/core.ts", import.meta.url);
  const { comicFeatures } = await tsImport("../lib/messages.ts", import.meta.url);
  if (process.env.PAWSTORY_BROWSER_SUITE === "guided") {
    await checkGuided(browser, dispatch, origin);
  } else if (process.env.PAWSTORY_BROWSER_SUITE === "marketing") {
    await checkPixel(browser, route => serveBuild(route, siteUrl), siteUrl);
    await checkBundle(browser, route => serveBuild(route, siteUrl), siteUrl, true);
  } else if (process.env.PAWSTORY_BROWSER_SUITE === "editor") {
    await checkPhotoSelection(browser, dispatch, origin);
    await checkAdminBundle(browser, dispatch, origin);
    await checkBundle(browser, dispatch, origin);
    await checkFunnel(browser, dispatch, origin);
  } else if (process.env.PAWSTORY_BROWSER_SUITE === "delivery") {
    await checkFounderRecovery(browser, siteUrl);
    await checkPayments(browser, dispatch, origin);
    await checkBookDownloads(browser, dispatch, origin);
    await checkAdminVideo(browser, dispatch, origin);
  } else if (process.env.PAWSTORY_BROWSER_SUITE === "story") {
    await checkStoryMovie(browser, dispatch, origin);
  } else {
    if (process.env.PAWSTORY_BROWSER_SUITE !== "storefront") {
      await checkPixel(browser, route => serveBuild(route, siteUrl), siteUrl);
      await checkFounderRecovery(browser, siteUrl);
      await checkGuided(browser, dispatch, origin);
      await checkPhotoSelection(browser, dispatch, origin);
      await checkPayments(browser, dispatch, origin);
      await checkBookDownloads(browser, dispatch, origin);
      await checkAdminVideo(browser, dispatch, origin);
      await checkStoryMovie(browser, dispatch, origin);
      await checkAdminBundle(browser, dispatch, origin);
      await checkBundle(browser, dispatch, origin);
      await checkFunnel(browser, dispatch, origin);
    }
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 980 } });
  await desktop.route("**/*", dispatch);
  await desktop.addCookies([{ name: "pawstory_consent", value: "essential", url: origin }]);
  const page = await desktop.newPage();
  const basicOrder = crypto.randomUUID(), premiumOrder = crypto.randomUUID(), ultimateOrder = crypto.randomUUID();
  const videoOrders = new Map([[basicOrder, "basic"], [premiumOrder, "premium"], [ultimateOrder, "ultimate"]]);
  await page.route("**/api/orders/*/video", route => {
    const id = new URL(route.request().url()).pathname.split("/")[3];
    const tier = videoOrders.get(id);
    return route.fulfill(tier ? { json: { tier, legacy: id === ultimateOrder, started: false } } : { status: 403, json: { error: "orderRequired" } });
  });
  const browserErrors = [];
  page.on("pageerror", (error) => browserErrors.push(error.message));
  for (const [locale, lang] of Object.entries(languages)) {
    const response = await page.goto(`${origin}/${locale}`);
    assert.equal(response?.ok(), true);
    assert.equal(await page.locator("html").getAttribute("lang"), lang);
    const icons = page.locator('head link[rel="icon"], head link[rel="apple-touch-icon"]');
    assert.equal(await icons.count(), 4);
    if (locale === "en") {
      await icons.evaluateAll(links => Promise.all(links.map(async link => {
        const image = new Image();
        // Playwright skips routing the exact /favicon.ico URL. Only the offline probe needs a query.
        image.src = link.href + (link.href.endsWith("/favicon.ico") ? "?decode" : "");
        try {
          await image.decode();
        } catch {
          throw new Error("Cannot decode icon at " + link.href);
        }
      })));
    }
    assert.equal(await page.getByRole("heading", { level: 1 }).count(), 1);
    assert.match(await page.locator('link[rel="canonical"]').getAttribute("href") ?? "", new RegExp(`/${locale}$`));
    assert.equal(await page.locator('link[rel="alternate"][hreflang]').count(), 6);
    assert.doesNotMatch(await page.locator("main").innerHTML(), /christmas|weihnacht|no[eë]l|\bnatal\b|navid/i);
    assert.deepEqual(await page.locator(".ps-theme-grid a").evaluateAll((links) => links.map((link) => link.getAttribute("href"))),
      adventures.map((theme) => `/${locale}/create?theme=${theme}`));
    assert.equal(await page.locator(".ps-theme-grid .book-jacket").count(), 6);
    const stories = ["found-me", "golden-butterfly", "human-birthday", "favorite-person", "first-adventure", "talk", "my-eyes", "by-your-side"];
    assert.deepEqual(await page.locator(".story-links a").evaluateAll(links => links.map(link => link.getAttribute("href"))),
      stories.map(id => "/" + locale + "/create?story=" + id));
    await checkShowcase(page, locale, 1440);
    const prices = page.locator("#pricing");
    const comicLinks = await prices.locator('.ps-plan a[href*="offer="]').evaluateAll(links => links.map(link => link.href));
    const products = await page.locator('script[type="application/ld+json"]').evaluateAll(nodes =>
      nodes.map(node => JSON.parse(node.textContent)).filter(data => data["@type"] === "Product"));
    assert.deepEqual(comicLinks.map(href => new URL(href).search), products.flatMap(product =>
      product.offers.map(offer => new URL(offer.url).search)));
    if (comicLinks.length) {
      assert.deepEqual(products.flatMap(p => p.offers.map(o => [o.priceCurrency, o.price])),
        ["19.99", "19.99", "29.99", "39.99"].map(price => ["USD", price]));
    }
    const frames = { comic: 3, video: 3, bundle: 3, premium: 3 };
    for (const [tier, count] of Object.entries(frames)) {
      const plan = prices.locator(".ps-plan-" + tier);
      const features = comicFeatures(locale, tier === "premium" ? "premium" : "basic", tier);
      assert.equal(await plan.locator(".ps-price").textContent(), formatPrice(locale, tier));
      if (tier !== "video") assert.equal(await plan.locator("li").first().innerText(), features.pages + " · " + features.pets);
      const benefits = await plan.locator("ul").innerText();
      for (const extra of features.extras) assert.ok(benefits.includes(extra));
      assert.equal(await plan.locator(".ps-filmstrip img").count(), count);
      if (await plan.locator("a").count()) {
        assert.equal(await plan.locator("a").getAttribute("href"), `/${locale}/${tier === "video" ? "pet-video-maker" : "create"}?offer=${tier}`);
        assert.equal(await plan.locator(".ps-plan-tag").count(), tier === "bundle" ? 1 : 0);
      }
    }
    const shared = comicFeatures(locale, "basic");
    await prices.locator("details.more-art > summary").click();
    assert.ok(await prices.locator(".ps-contents").isVisible());
    assert.deepEqual(await prices.locator(".ps-contents h4").allTextContents(),
      [shared.video, shared.reader, shared.choices, shared.covers]);
    assert.equal(await prices.locator(".ps-contents .book-jacket").count(), 1);
    assert.equal(await prices.locator(".ps-perk-clip").getAttribute("href"), "#video");
    assert.equal(await prices.locator(".ps-plan-video").count(), 1);
    assert.equal(await prices.locator(".ps-included-video").count(), 3);
    assert.equal(await prices.locator(".ps-plan-comic .ps-included-video").count(), 0);
    assert.equal(await prices.locator(".ps-plan-bundle .ps-offer-saving").count(), 1);
    assert.match(await prices.locator(".ps-plan-video .ps-included-video").innerText(), /1 [mM]in.*1080p/);
    assert.match(await prices.locator(".ps-plan-bundle .ps-included-video").innerText(), /1 [mM]in.*1080p/);
    assert.match(await prices.locator(".ps-plan-premium .ps-included-video").innerText(), /2 [mM]in.*1080p/);
    assert.equal(await page.locator(".front-lead a").getAttribute("href"), "/" + locale + "/create");
    assert.equal(await page.locator(".site-header .site-video-cta").innerText(),
      await page.locator(".movie-spotlight .ps-button").innerText());
    const trailer = page.locator(".reel-film");
    const modal = page.locator(".reel-dialog");
    assert.equal(await modal.locator("video").count(), 0);
    await trailer.click();
    await modal.locator("video").waitFor();
    assert.equal(await modal.locator("video").getAttribute("src"), "/video/milo-story-" + locale + ".mp4");
    await page.waitForFunction(() => document.querySelector(".reel-dialog video")?.currentTime > 0);
    await page.keyboard.press("Escape");
    await modal.locator("video").waitFor({ state: "detached" });
    assert.ok(await trailer.evaluate(el => el === document.activeElement));
    const comicAnswers = page.locator("#faq details");
    await comicAnswers.nth(1).locator("summary").click();
    const answer = comicAnswers.nth(1).locator("p");
    assert.ok(await answer.isVisible());
    assert.match(await answer.innerText(), /18.+24.+PDF/);
    await checkFit(page);

    // A homepage choice should be visible immediately and retained through the gift questions.
    const tile = page.locator('.story-links a[href$="story=golden-butterfly"]');
    const picked = await tile.locator("h3").innerText();
    await tile.click();
    await page.locator('[data-question="recipient"] .story-picked').waitFor();
    assert.equal(await page.locator(".story-picked").innerText(), picked);
    for (const step of ["recipient", "occasion"]) {
      await page.locator('[data-question="' + step + '"] .story-answers button').first().click();
    }
    assert.equal(await page.locator('input[name="gift-story"]:checked').inputValue(), "golden-butterfly");
    await page.goto(`${origin}/${locale}/pet-video-maker`);
    assert.equal(await page.locator("html").getAttribute("lang"), lang);
    assert.equal(await page.locator("h1").count(), 1);
    assert.deepEqual(await page.locator(".site-wordmark").allTextContents(), ["MyPawStory", "MyPawStory"]);
    for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
      assert.ok((await page.locator(selector).getAttribute("content")).endsWith(`/art/video-${locale}.jpg`));
    }
    assert.match(await page.locator('link[rel="canonical"]').getAttribute("href") ?? "", new RegExp(`/${locale}/pet-video-maker$`));
    assert.equal(await page.locator('link[rel="alternate"][hreflang]').count(), 6);
    const schemas = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) => nodes.map((node) => JSON.parse(node.textContent)));
    const webApp = schemas.find((schema) => schema["@type"] === "WebApplication");
    assert.equal(webApp.inLanguage, lang);
    assert.equal(webApp.video.duration, "PT60S");
    assert.equal(webApp.video.inLanguage, lang);
    const localizedMovie = `/video/milo-story-${locale}.mp4`;
    assert.ok(webApp.video.contentUrl.endsWith(localizedMovie));
    assert.equal(await page.locator(".movie-example video").getAttribute("src"), localizedMovie);
    assert.equal(await page.locator("#sample-description").textContent(), webApp.video.transcript);
    assert.ok(webApp.video.thumbnailUrl.endsWith("/art/milo-story.webp"));
    assert.equal(webApp.isAccessibleForFree, false);
    assert.equal(webApp.offers.length, Math.max(0, comicLinks.length - 1));
    assert.ok(webApp.offers.every(offer => Number(offer.price) > 0));
    await page.locator(".story-classic").click();
    await page.locator('.movie-starter input[type="file"]').waitFor({ state: "attached" });
    assert.equal(await page.locator('.movie-starter .bundle-steps li').count(), 4);
    assert.equal(await page.locator('.movie-starter a[href*="/create"]').count(), 0);
    assert.equal(await page.locator(`.movie-starter a[href="/${locale}/recover"]`).count(), 1);
    await checkFit(page);
    const selectedOrder = locale === "fr" ? ultimateOrder : ["en", "es"].includes(locale) ? basicOrder : premiumOrder;
    await page.evaluate(id => sessionStorage.setItem("pawstory_video_order", id), selectedOrder);
    await page.reload();
    await page.locator(".movie-options select").first().waitFor();
    assert.equal(await page.locator(".movie-bundles").count(), 0);
    assert.equal(await page.locator(".movie-entitlement a").getAttribute("href"), `/${locale}/orders/${selectedOrder}`);
    assert.match(await page.locator(".movie-entitlement").innerText(), selectedOrder === basicOrder ? /1 [mM]in.*1080p/ : /2 [mM]in.*1080p/);
    assert.equal(await page.locator('input[type="file"][multiple]').count(), 0);
    if (selectedOrder !== ultimateOrder) {
      assert.equal(await page.locator(".story-grid label").count(), 18);
      await checkFit(page);
      await page.locator(".story-modes button").last().click();
    }
    assert.equal(await page.getByRole("radio").count(), 12);
    assert.equal(await page.getByRole("radio").last().getAttribute("value"), "custom");
    const lengths = selectedOrder === basicOrder ? ["60"] : selectedOrder === ultimateOrder ? ["60", "120"] : ["120"];
    assert.deepEqual(await page.locator(".movie-options select").last().locator("option").evaluateAll(options => options.map(option => option.value)), lengths);
    assert.deepEqual(await page.locator(".movie-music option").evaluateAll(options => options.map(option => option.value)),
      ["playful", "gentle", "disco", "lofi", "adventure", "lullaby", "silent", "upload"]);
    await checkFit(page);
    await page.evaluate(() => sessionStorage.removeItem("pawstory_video_order"));
  }
  await page.goto(`${origin}/en/personalized-dog-comic`);
  await page.locator(".site-language select").selectOption("de");
  await page.waitForURL(`${origin}/de/personalisierter-hunde-comic`);
  await page.locator(".ps-landing-question a").waitFor();
  assert.equal(await page.locator(".ps-landing-question a").getAttribute("href"), "#pricing");
  await page.locator(".site-language select").selectOption("en");
  await page.waitForURL(`${origin}/en/personalized-dog-comic`);
  await page.goto(`${origin}/de/legal/contact`);
  await page.getByRole("link", { name: "KI-Video erstellen", exact: true }).click();
  await page.waitForURL(`${origin}/de/pet-video-maker`);
  await page.locator(".site-language select").selectOption("fr");
  await page.waitForURL(`${origin}/fr/pet-video-maker`);
  await page.locator(".site-header").getByRole("link", { name: "Créer ma vidéo IA" }).waitFor();
  await page.goto(`${origin}/en`);
  await page.evaluate(() => document.fonts.ready);
  await page.locator(".front-hero img").evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
  await page.screenshot({ path: path.join(output, "pawstory-desktop.png"), fullPage: false });
  const showcase = page.locator("#video");
  await showcase.scrollIntoViewIfNeeded();
  await showcase.locator("img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
  await showcase.screenshot({ path: path.join(output, "pawstory-video-home.png") });
  await showcase.getByRole("button", { name: "Hear the story" }).click();
  await showcase.getByRole("button", { name: "Mute sound" }).click();
  const reader = showcase.locator(".comic-spotlight > .milo-reader");
  const zoom = showcase.locator(".milo-dialog");
  await reader.getByLabel("Next page").click();
  assert.match(await reader.getByRole("status").innerText(), /3–4/);
  await reader.getByRole("button", { name: "Enlarge" }).click();
  await zoom.getByLabel("Close book").waitFor();
  await page.keyboard.press("ArrowRight");
  await zoom.locator('img[src$="/en-6.webp"]').waitFor();
  assert.equal(await zoom.locator(".book-leaf").count(), 2);
  assert.equal(await zoom.getByLabel("Next page").getAttribute("aria-disabled"), "true");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Escape");
  await zoom.waitFor({ state: "hidden" });
  assert.ok(await reader.locator(".milo-expand").evaluate(el => el === document.activeElement));
  assert.match(await reader.getByRole("status").innerText(), /3–4/);
  await reader.getByLabel("Previous page").click();
  assert.match(await reader.getByRole("status").innerText(), /1–2/);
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
  await page.locator("details:has(.ps-theme-grid) > summary").click();
  const shelf = page.locator(".ps-theme-grid");
  await shelf.scrollIntoViewIfNeeded();
  await shelf.locator("img").evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
  await shelf.screenshot({ path: path.join(output, "pawstory-books.png") });
  const comparison = page.locator("#pricing");
  await comparison.locator("details.more-art > summary").click();
  await comparison.scrollIntoViewIfNeeded();
  await comparison.locator("img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
  await comparison.screenshot({ path: path.join(output, "pawstory-pricing.png") });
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
  for (const width of [320, 360, 650, 768, 951, 960, 1440, 390]) {
    await phone.setViewportSize({ width, height: 844 });
    for (const locale of Object.keys(languages)) {
      await phone.goto(`${origin}/${locale}`);
      await checkFit(phone);
      await checkShowcase(phone, locale, width);
      const stickyVideo = phone.locator(".ps-sticky-create .site-video-cta");
      assert.equal(await stickyVideo.isVisible(), width <= 650);
      const start = await phone.locator(".front-lead .front-start").boundingBox();
      assert.ok(start && start.x >= 0 && start.x + start.width <= width && start.y + start.height < 550, "Story starter should be visible on arrival");
      assert.ok(await phone.locator(".reel-film").isVisible());
      assert.ok(await phone.locator(".story-links a").evaluateAll(links =>
        links.every(el => el.scrollWidth <= el.clientWidth + 1)), "Story title overflows in " + locale + " at " + width);
      assert.equal(await stickyVideo.getAttribute("href"), `/${locale}/pet-video-maker`);
      await checkPricingLayout(phone, locale, width);
      if (width === 390) {
        await phone.locator(".front-lead .front-start").tap();
        await phone.locator('[data-question="recipient"]').waitFor();
        assert.equal(await phone.locator(".story-picked").count(), 0);
        await phone.goto(origin + "/" + locale);
        await stickyVideo.click();
        await phone.waitForURL(`${origin}/${locale}/pet-video-maker`);
      } else {
        await phone.goto(`${origin}/${locale}/pet-video-maker`);
      }
      await checkFit(phone);
    }
  }
  await phone.goto(`${origin}/en`);
  const previewsAvailable = await phone.locator('#pricing a[href^="/en/create"]').count() > 0;
  await phone.evaluate(() => document.fonts.ready);
  await phone.locator("main details.more-art").evaluateAll(nodes => nodes.forEach(n => n.open = true));
  for (const image of await phone.locator("main img:visible").all()) {
    await image.scrollIntoViewIfNeeded();
    await image.evaluate((element) => element.decode());
  }
  await phone.locator("main details.more-art").evaluateAll(nodes => nodes.forEach(n => n.open = false));
  await phone.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await checkFit(phone);
  await phone.screenshot({ path: path.join(output, "pawstory-mobile.png"), fullPage: true });
  await phone.screenshot({ path: path.join(output, "pawstory-mobile-hero.png") });
  await phone.locator(".reel-film").tap();
  await phone.getByRole("button", { name: "Close movie" }).tap();
  await phone.locator(".reel-dialog").waitFor({ state: "hidden" });
  await phone.getByRole("button", { name: /Read a sample/ }).click();
  await phone.getByRole("dialog").getByText(/tiny squeak/).waitFor();
  await phone.getByRole("button", { name: "Close book" }).click();

  const mobileSample = phone.locator(".comic-spotlight");
  await mobileSample.evaluate(el => el.scrollIntoView({ behavior: "instant", block: "center" }));
  await mobileSample.screenshot({ path: path.join(output, "pawstory-comic-mobile.png") });
  await mobileSample.locator(".milo-expand").tap();
  const mobileZoom = mobileSample.locator(".milo-dialog");
  await mobileZoom.locator('img[src$="/en-1.webp"]').waitFor();
  assert.equal(await mobileZoom.locator(".book-leaf").count(), 1);
  await mobileZoom.getByLabel("Next page").tap();
  await mobileZoom.locator('img[src$="/en-2.webp"]').waitFor();
  await mobileZoom.locator(".studio-sheets").evaluate(element => {
    const contact = clientX => new Touch({ identifier: 1, target: element, clientX, clientY: 160 });
    element.dispatchEvent(new TouchEvent("touchstart", { touches: [contact(260)], bubbles: true }));
    element.dispatchEvent(new TouchEvent("touchend", { changedTouches: [contact(60)], bubbles: true }));
  });
  await mobileZoom.locator('img[src$="/en-3.webp"]').waitFor();
  await mobileZoom.getByLabel("Close book").tap();
  await mobileZoom.waitFor({ state: "hidden" });
  assert.match(await mobileSample.getByRole("status").innerText(), /3–4/);

  const wizard = await phone.goto(`${origin}/en/create?theme=christmas&style=watercolor`);
  assert.equal(wizard?.ok(), true);
  assert.match(await phone.locator('meta[name="robots"]').getAttribute("content") ?? "", /noindex/);
  await phone.locator(".story-classic").click();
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
  assert.equal(await phone.locator('input[name="adventure"]:checked').count(), 0);
  await phone.locator('[name="story-idea"]').fill("A race to find the missing sock");
  assert.equal(await phone.locator('input[name="adventure"]:checked').inputValue(), "original");
  assert.ok(await phone.locator('[name="story-idea"]').evaluate(e => e.validity.valid));
  await phone.locator('[name="story-idea"]').fill("");
  assert.equal(await phone.getByRole("radio").count(), 18);
  assert.equal(await phone.locator(".studio-option .book-jacket").count(), 18);
  for (const theme of adventures) {
    await phone.locator(`input[name="adventure"][value="${theme}"]`).check();
  }
  await phone.locator(".ps-theme-image img").evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
  await checkFit(phone);
  await phone.locator(".studio-options").screenshot({ path: path.join(output, "pawstory-adventures.png") });
  await phone.getByRole("button", { name: "Continue" }).click();
  assert.equal(await phone.getByRole("radio").count(), 3);
  assert.equal(await phone.getByRole("radio", { name: /watercolor storybook/i }).isChecked(), true);
  assert.equal(await phone.getByRole("button", { name: "Create my free preview" }).isEnabled(), previewsAvailable);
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
  assert.equal(await phone.locator("main .payment-options").count(), 0);
  await checkFit(phone);
  await phone.getByRole("radio", { name: /Comic only/ }).check();
  const testRequest = phone.waitForRequest("**/api/admin/comics");
  await generate.click();
  assert.deepEqual((await testRequest).postDataJSON(), { projectId, offer: "comic", tier: "basic", dedication: "" });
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
  const basic = phone.locator(".plan").filter({ has: phone.locator('input[value="comic"]') });
  const premium = phone.locator(".plan").filter({ has: phone.locator('input[value="premium"]') });
  assert.match(await basic.innerText(), /18 illustrated pages · 1 pet/);
  assert.match(await premium.innerText(), /24 illustrated pages · Up to 5 pets/);
  assert.match(await basic.innerText(), /Square and vertical cover images/);
  assert.doesNotMatch(await basic.innerText(), /dedication/);
  assert.match(await premium.innerText(), /dedication/);
  await phone.goto(previewUrl + "&tier=basic");
  await phone.getByRole("button", { name: "Continue to secure checkout" }).waitFor();
  assert.equal(await basic.locator("input").isChecked(), true);
  assert.equal(await phone.getByLabel(/Gift dedication/).count(), 0);
  const bundle = phone.locator(".plan").filter({ has: phone.locator('input[value="bundle"]') });
  for (const count of [2, 3, 4, 5]) {
    snapshot.petCount = count;
    snapshot.pets = Array.from({ length: count }, (_, i) => ({ name: "Milo " + (i+1) }));
    await phone.goto(previewUrl + "&offer=bundle");
    await phone.reload();
    await basic.getByText("This option covers fewer pets.").waitFor();
    assert.equal(await basic.locator("input").isDisabled(), true);
    assert.equal(await bundle.locator("input").isDisabled(), count > 2);
    assert.equal(await (count === 2 ? bundle : premium).locator("input").isChecked(), true);
    await phone.locator(".bundle-editor details.story-drawer:not([open]) > summary").click();
    await phone.getByText(/Your movie follows the same adventure/).waitFor();
    const group = phone.locator(".bundle-pets figcaption");
    await group.waitFor();
    assert.match(await group.innerText(), new RegExp("Milo " + count));
    assert.equal(await phone.locator('[name="video-pet"]').count(), 0);
    assert.equal(await phone.locator(".bundle-editor .movie-options select").last().inputValue(), count === 2 ? "60" : "120");
    await checkFit(phone);
  }
  snapshot.petCount = 1;
  delete snapshot.pets;
  assert.deepEqual(browserErrors, []);
  const sampleClip = path.join(root, "public/video/milo.mp4");
  await checkMovie(sampleClip, 720, 1280, 5, false);
  for (const locale of Object.keys(languages)) {
    await checkMovie(path.join(root, `public/video/milo-story-${locale}.mp4`), 720, 1280, 60, true);
  }
  await page.goto(`${origin}/en/pet-video-maker`);
  await page.evaluate(() => document.fonts.ready);
  const example = page.locator(".movie-example video");
  await example.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector(".movie-example video")?.currentTime > .1);
  await page.screenshot({ path: path.join(output, "pawstory-video-desktop.png") });
  const seekSample = time => example.evaluate(async (v, target) => {
    await new Promise(resolve => {
      v.addEventListener("seeked", resolve, { once: true });
      v.currentTime = target;
    });
    return v.currentTime;
  }, time);
  assert.ok(await seekSample(12) >= 12);
  await page.getByRole("button", { name: "Hear the story" }).click();
  await page.getByRole("button", { name: "Mute sound" }).waitFor();
  assert.equal(await example.evaluate(v => v.muted), false);
  assert.ok(await example.evaluate(v => v.currentTime < 3));
  await page.getByRole("button", { name: "Mute sound" }).click();
  assert.ok(await seekSample(18) >= 18);
  await page.getByRole("button", { name: "Hear the story" }).click();
  assert.ok(await example.evaluate(v => !v.muted && v.currentTime >= 18));
  await example.evaluate(v => v.pause());
  const oneMinuteOrder = crypto.randomUUID();
  videoOrders.set(oneMinuteOrder, "basic");
  await page.evaluate(id => sessionStorage.setItem("pawstory_video_order", id), oneMinuteOrder);
  await page.reload();
  await page.locator(".movie-options select").first().waitFor();
  await page.locator(".story-modes button").last().click();
  const pic = path.join(root, "public/art/milo-run.webp");
  await page.locator('input[type="file"]').setInputFiles(pic);
  await page.getByRole("img", { name: "Starting photo" }).waitFor();
  await page.getByRole("checkbox", { name: /permission/ }).check();
  await page.route("**/api/video", (route) => route.fulfill({ status: 429, json: { error: "capacity" } }));
  await page.getByRole("button", { name: /Generate AI video/ }).click();
  await page.getByRole("alert").getByText(/00:00 UTC/).waitFor();
  await page.getByRole("button", { name: "Remove photo" }).click();
  assert.equal(await page.getByRole("checkbox", { name: /permission/ }).isChecked(), false);

  // Upload and remix locally using a recorded fal clip. The soundtrack never goes into FormData.
  await page.unroute("**/api/video");
  const hd = await hdFixture(browser);
  let customId, customPosts = 0;
  const movement = "My dog bows and then reaches with one paw.";
  await page.route("**/api/video", async route => {
    const request = route.request();
    if (request.method() === "GET") return route.fulfill({ body: await readFile(sampleClip), contentType: "video/mp4" });
    customPosts++;
    assert.equal(request.headers()["x-pawstory-order"], oneMinuteOrder);
    const data = await new Response(request.postDataBuffer(), { headers: { "content-type": request.headers()["content-type"] } }).formData();
    assert.equal(data.get("motion"), "custom");
    assert.equal(data.get("customMotion"), movement);
    assert.deepEqual([...data.values()].filter(v => v instanceof File).map(f => f.type), ["image/jpeg"]);
    assert.equal(data.get("music"), "upload");
    customId = data.get("id");
    return route.fulfill({ status: 202, json: { ticket: customId } });
  });
  await page.route("**/api/video/film", route => {
    const headers = route.request().headers();
    assert.equal(headers["x-pawstory-order"], oneMinuteOrder);
    assert.equal(headers["x-pawstory-draft"], customId);
    if (headers["x-pawstory-scene"]) return route.fulfill({ body: hd, contentType: "video/mp4" });
    return route.fulfill({ json: { id: customId, duration: "60", ready: [0, 1, 2], startedAt: Date.now() } });
  });
  await page.locator('.movie-upload input[type="file"]').setInputFiles(pic);
  await page.getByRole("img", { name: "Starting photo" }).waitFor();
  await page.getByRole("radio", { name: "Custom", exact: true }).check();
  assert.equal(await page.getByRole("combobox", { name: "Duration" }).inputValue(), "60");
  await page.getByRole("checkbox", { name: /permission/ }).check();
  const submit = page.getByRole("button", { name: /Generate AI video/ });
  assert.equal(await submit.isDisabled(), true);
  await page.getByRole("button", { name: "Use example" }).click();
  const action = page.getByLabel("Describe your pet’s movement");
  assert.ok((await action.inputValue()).length > 10);
  await action.fill(movement);
  const soundtrack = page.getByRole("combobox", { name: "Background music" });
  await soundtrack.selectOption("upload");
  assert.equal(await submit.isDisabled(), true);
  const audioFile = page.locator('.movie-upload-track input[type="file"]');
  await audioFile.setInputFiles({ name: "broken.mp3", mimeType: "audio/mpeg", buffer: Buffer.from("broken") });
  await page.getByRole("alert").getByText(/playable MP3/).waitFor();
  assert.equal(await submit.isDisabled(), true);
  await audioFile.setInputFiles(path.join(root, "public/music/disco-short.m4a"));
  await page.getByRole("slider", { name: /Start at/ }).fill("2");
  await page.getByRole("slider", { name: /Volume/ }).fill("55");
  await page.getByText(/repeat to fill/).waitFor();
  await soundtrack.selectOption("lofi");
  await soundtrack.selectOption("upload");
  assert.equal(await page.getByRole("slider", { name: /Volume/ }).inputValue(), "55");
  assert.equal(await page.getByRole("slider", { name: /Start at/ }).inputValue(), "2");
  await page.getByRole("button", { name: "Listen" }).click();
  await page.waitForFunction(() => document.querySelector(".movie-music audio")?.currentTime > 2.05);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.locator(".movie-maker").screenshot({ path: path.join(output, "pawstory-video-custom.png") });
  await submit.click();
  await checkMovie(await downloadMovie(page), 1920, 1080, 60, true);
  await page.reload();
  await checkMovie(await downloadMovie(page), 1920, 1080, 60, true);
  for (const track of ["silent", "adventure"]) {
    await page.getByRole("button", { name: "Change music" }).click();
    await soundtrack.selectOption(track);
    await page.getByRole("button", { name: "Apply music" }).click();
    await page.getByRole("button", { name: "Change music" }).waitFor();
    await checkMovie(await downloadMovie(page), 1920, 1080, 60, track !== "silent");
  }
  assert.equal(customPosts, 1);
  await page.evaluate(id => sessionStorage.setItem("pawstory_video_order", id), basicOrder);
  await page.reload();
  await page.getByRole("button", { name: /Choose one pet photo/ }).waitFor();
  assert.equal(await page.getByRole("link", { name: /Download video/ }).count(), 0);
  await page.evaluate(id => sessionStorage.setItem("pawstory_video_order", id), oneMinuteOrder);
  await page.reload();
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Delete saved video" }).click();
  await page.getByText(/saved scenes were deleted/).waitFor();

  // Exercise the real component against a recorded clip. No network or paid request.
  let posts = 0;
  let reads = 0;
  let movieId;
  let scene = 0;
  const fetched = new Set();
  let rendered = false;
  await phone.route("**/api/orders/*/video", route => route.fulfill({ json: { tier: "basic", legacy: true, started: posts > 0 } }));
  await phone.route("**/api/video", async (route) => {
    const req = route.request();
    if (req.method() === "POST") {
      posts++;
      assert.equal(req.headers()["x-pawstory-order"], basicOrder);
      const body = await new Response(req.postDataBuffer(), { headers: { "content-type": req.headers()["content-type"] } }).formData();
      assert.equal(body.getAll("photo").length, 1);
      assert.equal(body.get("photo").type, "image/jpeg");
      assert.equal(body.get("motion"), "run");
      assert.equal(body.get("ratio"), "9:16");
      assert.equal(body.get("permission"), "yes");
      assert.equal(body.get("duration"), "30");
      movieId ??= body.get("id");
      assert.equal(movieId, body.get("id"));
      assert.equal(body.get("index"), "0");
      assert.equal(req.headers()["x-pawstory-next"], undefined);
      return route.fulfill({ status: 202, json: { ticket: movieId, status: "queued" } });
    }
    throw new Error("Unexpected legacy request");
  });
  await phone.route("**/api/video/film", async route => {
    const headers = route.request().headers();
    assert.equal(headers["x-pawstory-order"], basicOrder);
    const shot = headers["x-pawstory-scene"];
    if (shot) {
      if (scene % 6 === 0) fetched.clear();
      assert.ok(!fetched.has(shot) && /^[0-5]$/.test(shot));
      fetched.add(shot);
      scene++;
      return route.fulfill({ body: await readFile(sampleClip), contentType: "video/mp4" });
    }
    reads++;
    const ready = rendered ? [0, 1, 2, 3, 4, 5] : [0, 1, 5];
    return route.fulfill({ json: { id: movieId, duration: "30", motion: "run", music: "gentle", ratio: "9:16",
      startedAt: Date.now() - 40000, ready } });
  });
  await phone.goto(`${origin}/en/pet-video-maker#order=${basicOrder}`);
  const picker = phone.locator('input[type="file"]');
  await picker.setInputFiles({ name: "broken.jpg", mimeType: "image/jpeg", buffer: Buffer.from("broken") });
  await phone.getByRole("alert").getByText(/Choose one clear/).waitFor();
  await picker.setInputFiles(pic);
  await phone.getByRole("img", { name: "Starting photo" }).waitFor();
  await phone.getByRole("radio", { name: "Playful run" }).check();
  await phone.getByRole("combobox", { name: "Video format" }).selectOption("9:16");
  assert.equal(await phone.getByRole("combobox", { name: "Duration" }).inputValue(), "30");
  await phone.getByRole("combobox", { name: "Background music" }).selectOption("gentle");
  await phone.getByRole("button", { name: "Listen" }).click();
  await phone.waitForFunction(() => document.querySelector(".movie-music audio")?.currentTime > .1);
  await phone.getByRole("button", { name: "Pause", exact: true }).click();
  const createVideo = phone.getByRole("button", { name: /Generate AI video/ });
  assert.equal(await createVideo.isDisabled(), true);
  await phone.getByRole("checkbox", { name: /permission/ }).check();
  assert.equal(posts, 0);
  await checkFit(phone);
  await phone.locator(".movie-maker").screenshot({ path: path.join(output, "pawstory-video-mobile.png") });
  await createVideo.click();
  await phone.getByText("AI is animating your pet").waitFor();
  await phone.getByText(/Time left/).waitFor();
  await phone.getByRole("button", { name: "Continue in background" }).click();
  await phone.getByRole("button", { name: "Resume video" }).waitFor();
  assert.equal(posts, 1);
  assert.equal(scene, 2);
  await phone.getByRole("button", { name: /View completed scenes/ }).click();
  await checkMovie(await downloadMovie(phone), 720, 1280, 10, true);
  rendered = true;
  await phone.reload();
  await phone.getByText("Your video is ready").waitFor();
  await phone.waitForFunction(() => document.querySelector(".movie-screen")?.videoWidth === 720);
  await checkFit(phone);
  await phone.locator(".movie-maker").screenshot({ path: path.join(output, "pawstory-video-result.png") });
  await checkMovie(await downloadMovie(phone), 720, 1280, 30, true);
  assert.equal(scene, 6);
  assert.equal(posts, 1);
  assert.ok(reads >= 2);
  phone.once("dialog", dialog => dialog.accept());
  await phone.getByRole("button", { name: "Delete saved video" }).click();
  await phone.getByText(/saved scenes were deleted/).waitFor();
  const readsBeforeRestore = reads;
  await phone.reload();
  await phone.getByText("Your video is ready").waitFor();
  assert.equal(scene, 12);
  assert.equal(posts, 1);
  assert.equal(await phone.locator('input[type="file"]').count(), 0);
  assert.equal(reads - readsBeforeRestore, 1);

  // Deferred group videos must only use artwork tied to this paid order.
  const groupId = crypto.randomUUID();
  const groupPath = origin + "/api/orders/" + groupId + "/video";
  const groupPage = await mobile.newPage();
  await groupPage.route(groupPath, route => route.fulfill({ json: { tier: "premium", groupSize: 5, started: false } }));
  await groupPage.route(groupPath + "?art", route => route.fulfill({ body: testCover, contentType: "image/jpeg" }));
  await groupPage.route("**/api/video", route => route.fulfill({ status: 429, json: { error: "capacity" } }));
  await groupPage.goto(origin + "/en/pet-video-maker#order=" + groupId);
  await groupPage.locator(".movie-view img").evaluate(img => img.decode());
  await groupPage.getByText(/animate all your pets together/).waitFor();
  assert.equal(await groupPage.locator(".movie-upload").count(), 0);
  assert.equal(await groupPage.locator(".movie-options select").last().inputValue(), "120");
  await groupPage.locator(".movie-permission input").check();
  const encounter = groupPage.waitForRequest(origin + "/api/video");
  await groupPage.locator(".movie-submit").click();
  const sent = await encounter;
  const fields = await new Response(sent.postDataBuffer(), { headers: { "Content-Type": sent.headers()["content-type"] } }).formData();
  assert.equal(sent.headers()["x-pawstory-order"], groupId);
  assert.equal(fields.has("photo"), false);
  assert.equal(fields.get("duration"), "120");
  await groupPage.close();
  assert.deepEqual(browserErrors, []);
  console.log("Passed offline storefront, books, locales, SEO, wizard, admin, checkout, AI video submission, resume, playback and download.");
  }
} finally {
  await browser.close();
}
