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
import { checkReference } from "./check-reference.mjs";
import { checkStoryMovie } from "./check-story-movie.mjs";
import { checkAdminVideo } from "./check-admin-video.mjs";
import { checkAdminBundle } from "./check-admin-bundle.mjs";
import { checkGuided } from "./check-guided.mjs";
import { checkMovieProgress } from "./check-movie-progress.mjs";
import { checkBundle } from "./check-bundle.mjs";
import { checkReel } from "./check-reel.mjs";

const origin = "https://pawstory.test";
const root = process.cwd();
const artifacts = path.join(root, ".next", "server", "app");
const output = path.join(root, "test-results");
const languages = { en: "en", de: "de-DE", fr: "fr-FR", "pt-br": "pt-BR", es: "es-MX", "es-es": "es-ES" };
const mediaLocale = locale => locale === "es-es" ? "es" : locale;
const adventures = ["superhero", "secret-life", "birthday", "space-explorer", "pirate-treasure", "the-day-i-found-you"];
const types = {
  ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".css": "text/css",
  ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff",
  ".rsc": "text/x-component", ".ico": "image/x-icon", ".xml": "application/xml", ".mp4": "video/mp4", ".m4a": "audio/mp4", ".vtt": "text/vtt",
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
  } else if (pathname.startsWith("/cinema/") || pathname.startsWith("/art/") || pathname.startsWith("/teasers/") || pathname.startsWith("/video/") || pathname.startsWith("/music/") ||
    ["/icon.png", "/favicon.ico", "/favicon.svg", "/apple-touch-icon.png"].includes(pathname)) {
    candidates = [path.join(root, "public", pathname.substring(1))];
  } else if (pathname === "/_next/image") {
    const asset = url.searchParams.get("url") ?? "";
    candidates = (asset.startsWith("/art/") || asset.startsWith("/cinema/")) ? [path.join(root, "public", asset.substring(1))] : [];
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
  const section = page.locator("#video.film-feature");
  assert.equal(await section.locator(".movie-stage video").getAttribute("src"), "/cinema/pond.mp4");
  assert.equal(await section.locator("a.front-start").getAttribute("href"), `/${locale}/pet-video-maker?offer=video`);
  assert.ok(await section.locator("a, button").evaluateAll(els => els.every(el => {
    const b = el.getBoundingClientRect();
    return b.x >= 0 && b.right <= innerWidth + 1 && b.height >= 44;
  })), "Movie controls at " + locale + " " + width);
}

async function checkPricingLayout(page, locale, width) {
  const plans = await page.locator(".film-plans article").evaluateAll(cards => cards.map(card => {
    const box = card.getBoundingClientRect();
    return { tier: card.dataset.tier, top: box.top, bottom: box.bottom,
      left: box.left, right: box.right, fits: [...card.querySelectorAll("a, p, h3, strong")].every(el =>
        el.scrollWidth <= el.clientWidth + 1 && (el.tagName !== "A" || el.getBoundingClientRect().height >= 44)) };
  }));
  assert.deepEqual(plans.map(p => p.tier), ["short"]);
  assert.ok(plans.every(p => p.left >= 0 && p.right <= width + 1 && p.fits), "Movie pricing at " + locale + " " + width);
  for (const [i, plan] of plans.entries()) {
    if (!i) continue;
    const prev = plans[i - 1];
    if (width > 900) assert.ok(prev.right < plan.left && Math.abs(prev.top - plan.top) < 1 && Math.abs(prev.bottom - plan.bottom) < 1);
    else assert.ok(prev.bottom < plan.top);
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
      await page.locator(".ps-front, .movie-page").count() ? [`/${locale}/pet-video-maker`] : [`/${locale}/pet-video-maker`, `/${locale}/create`]);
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
  const { formatUSD } = await tsImport("../lib/core.ts", import.meta.url);
  if (process.env.PAWSTORY_BROWSER_SUITE === "reference") {
    await checkReference(browser, dispatch, origin);
  } else if (process.env.PAWSTORY_BROWSER_SUITE === "reel") {
    await checkReel(browser, dispatch, origin);
  } else if (process.env.PAWSTORY_BROWSER_SUITE === "progress") {
    await checkMovieProgress(browser, dispatch, origin);
  } else if (process.env.PAWSTORY_BROWSER_SUITE === "guided") {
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
      await checkMovieProgress(browser, dispatch, origin);
      await checkPhotoSelection(browser, dispatch, origin);
      await checkPayments(browser, dispatch, origin);
      await checkBookDownloads(browser, dispatch, origin);
      await checkAdminVideo(browser, dispatch, origin);
      await checkStoryMovie(browser, dispatch, origin);
      await checkAdminBundle(browser, dispatch, origin);
      await checkBundle(browser, dispatch, origin);
      await checkFunnel(browser, dispatch, origin);
    }
  await checkReel(browser, dispatch, origin);
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 980 } });
  desktop.setDefaultTimeout(30_000);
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
    assert.equal(await page.locator('link[rel="alternate"][hreflang]').count(), Object.keys(languages).length + 1);
    assert.doesNotMatch(await page.locator("main").innerHTML(), /christmas|weihnacht|no[eë]l|\bnatal\b|navid/i);
    assert.equal(await page.locator('a[href*="/create"], a[href*="comic"], a[href*="offer=bundle"]').count(), 0);
    assert.doesNotMatch(await page.locator(".ps-front").textContent(), /c[oó]mic|gibi|\bBD\b|PDF|29[.,]99/i);
    const stories = ["found-me", "golden-butterfly", "human-birthday", "favorite-person", "first-adventure", "talk", "my-eyes", "by-your-side"];
    assert.deepEqual(await page.locator(".story-links a").evaluateAll(links => links.map(link => link.getAttribute("href"))),
      stories.map(id => "/" + locale + "/pet-video-maker?offer=video&story=" + id));
    await checkShowcase(page, locale, 1440);
    const prices = page.locator("#pricing");
    const filmLinks = await prices.locator('.film-plans a').evaluateAll(links => links.map(link => link.href));
    const products = await page.locator('script[type="application/ld+json"]').evaluateAll(nodes =>
      nodes.map(node => JSON.parse(node.textContent)).filter(data => data["@type"] === "Product"));
    const offers = products.flatMap(product => product.offers);
    assert.deepEqual(filmLinks.map(href => new URL(href).search), offers.map(offer => new URL(offer.url).search));
    if (filmLinks.length) {
      assert.deepEqual(offers.map(o => [o.priceCurrency, o.price]), [["USD","49.00"]]);
      assert.deepEqual(filmLinks.map(s => new URL(s).search), ["?offer=video&tier=short"]);
    }
    for (const [i, cents] of [4900].entries()) {
      const plan = prices.locator("article").nth(i);
      assert.equal(await plan.locator(".movie-rate strong").textContent(), formatUSD(locale, cents));
      assert.match(await plan.textContent(), /1080p.*MP4/);
      assert.ok(await plan.locator(".movie-strip img").count() >= 3);
    }
    assert.equal(await page.locator(".front-lead a").getAttribute("href"), "/" + locale + "/pet-video-maker?offer=video");
    const trailer = page.locator(".reel-film");
    const modal = page.locator(".reel-dialog");
    assert.equal(await modal.locator("video").count(), 0);
    await trailer.click();
    await modal.locator("video").waitFor();
    assert.equal(await modal.locator("video").getAttribute("src"), "/cinema/pond.mp4");
    await page.waitForFunction(() => document.querySelector(".reel-dialog video")?.currentTime > 0);
    await page.keyboard.press("Escape");
    await modal.locator("video").waitFor({ state: "detached" });
    assert.ok(await trailer.evaluate(el => el === document.activeElement));
    const movieAnswers = page.locator("#faq details");
    await movieAnswers.nth(1).locator("summary").click();
    const answer = movieAnswers.nth(1).locator("p");
    assert.ok(await answer.isVisible());
    assert.match(await answer.innerText(), /two|zwei|deux|duas|dos/i);
    await checkFit(page);

    // A homepage choice should be visible immediately and retained through the gift questions.
    const tile = page.locator('.story-links a[href$="story=golden-butterfly"]');
    const picked = await tile.locator("h3").innerText();
    await tile.click();
    await page.click("[data-species=dog]");
    await page.locator('[data-question="photo"] .story-picked').waitFor();
    assert.equal(await page.locator(".story-picked").innerText(), picked);
    await page.locator(".studio-drop input").setInputFiles("public/art/real-pet.webp");
    await page.locator(".studio-photo").waitFor();
    await page.check(".studio-checkbox input");
    await page.locator(".cinema-next").click();
    await page.locator('[data-question="occasion"] .story-answers button').first().click();
    assert.equal(await page.locator('.cinema .studio-chip[aria-pressed="true"]').getAttribute("data-adventure"), "golden-butterfly");
    await page.locator('[data-save="savedHere"]').waitFor();
    await page.goto(`${origin}/${locale}/pet-video-maker`);
    assert.equal(await page.locator("html").getAttribute("lang"), lang);
    assert.equal(await page.locator("h1").count(), 1);
    assert.deepEqual(await page.locator(".site-wordmark").allTextContents(), ["MyPawStory", "MyPawStory"]);
    for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
      assert.ok((await page.locator(selector).getAttribute("content")).endsWith(`/art/video-${mediaLocale(locale)}.jpg`));
    }
    assert.match(await page.locator('link[rel="canonical"]').getAttribute("href") ?? "", new RegExp(`/${locale}/pet-video-maker$`));
    assert.equal(await page.locator('link[rel="alternate"][hreflang]').count(), Object.keys(languages).length + 1);
    const schemas = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) => nodes.map((node) => JSON.parse(node.textContent)));
    const webApp = schemas.find((schema) => schema["@type"] === "WebApplication");
    assert.equal(webApp.inLanguage, lang);
    assert.equal(webApp.video.duration, "PT20S");
    assert.deepEqual([webApp.video.width, webApp.video.height], [480, 854]);
    assert.equal(await page.locator('.movie-ideas img[src*="cinema"]').count(), 3);
    assert.equal(webApp.video.inLanguage, lang);
    const localizedMovie = "/cinema/pond.mp4";
    assert.ok(webApp.video.contentUrl.endsWith(localizedMovie));
    assert.equal(await page.locator(".movie-example video, .story-example").count(), 0);
    assert.ok(webApp.video.thumbnailUrl.endsWith("/cinema/pond.webp"));
    assert.equal(webApp.isAccessibleForFree, false);
    assert.equal(webApp.offers.length, filmLinks.length);
    assert.ok(webApp.offers.every(offer => Number(offer.price) > 0));
    // The generic creator link must reopen the same draft as the homepage story link.
    await page.locator('[data-question="story"]').waitFor();
    assert.equal(await page.locator('.cinema .studio-chip[aria-pressed="true"]').getAttribute("data-adventure"), "golden-butterfly");
    page.once("dialog", dialog => dialog.accept());
    await page.click(".cinema-save button");
    await page.locator(".cinema .cinema-stars").waitFor();
    assert.equal(await page.locator(".story-classic, .movie-starter").count(), 0);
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
      assert.equal(await page.locator(".story-grid label").count(), 17);
      assert.equal(await page.locator('[name=movie-adventure][value=royal]').count(), 0);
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
  await page.goto(origin + "/de/pet-video-maker?offer=video&tier=premium&story=golden-butterfly");
  const language = page.locator(".site-language select");
  for (const [code, label] of [["es-es", "Español (España)"], ["es", "Español (México)"]]) {
    await language.selectOption({ label });
    await page.waitForURL(origin + "/" + code + "/pet-video-maker?offer=video&tier=premium&story=golden-butterfly");
    await page.locator('[data-question="species"]').waitFor();
    assert.equal(await language.inputValue(), code);
    assert.equal(await page.locator(".site-language-code").innerText(), languages[code].toUpperCase());
    assert.equal(await page.locator("html").getAttribute("lang"), languages[code]);
    assert.ok((await desktop.cookies()).some(c => c.name === "pawstory_locale" && c.value === code));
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
  await showcase.getByRole("button", { name: "Play music" }).click();
  await showcase.getByRole("button", { name: "Mute sound" }).click();
  await page.locator("#pricing").scrollIntoViewIfNeeded();
  await page.locator("#pricing .movie-strip img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
  await page.locator("#pricing").screenshot({ path: path.join(output, "pawstory-pricing.png") });
  assert.deepEqual(browserErrors, []);

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  mobile.setDefaultTimeout(30_000);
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
        await phone.locator('[data-question="species"]').waitFor();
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
  const previewsAvailable = await phone.locator('#pricing a[href*="offer=video"]').count() > 0;
  await phone.evaluate(() => document.fonts.ready);
  // Keep the previews stationary while Playwright scrolls to and decodes each image.
  await phone.getByRole("button", { name: "Pause moving previews" }).tap();
  for (const image of await phone.locator("main img:visible").all()) {
    await image.scrollIntoViewIfNeeded();
    await image.evaluate((element) => element.decode());
  }
  await phone.getByRole("button", { name: "Resume moving previews" }).tap();
  await phone.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await checkFit(phone);
  await phone.screenshot({ path: path.join(output, "pawstory-mobile.png"), fullPage: true });
  await phone.screenshot({ path: path.join(output, "pawstory-mobile-hero.png") });
  await phone.locator(".reel-film").tap();
  await phone.getByRole("button", { name: "Close movie" }).tap();
  await phone.locator(".reel-dialog").waitFor({ state: "hidden" });
  await phone.locator("#pricing").scrollIntoViewIfNeeded();
  await phone.locator("#pricing .movie-strip img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
  await phone.locator("#pricing").screenshot({ path: path.join(output, "pawstory-pricing-mobile.png") });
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
  assert.equal(await phone.getByRole("radio").count(), 17);
  assert.equal(await phone.locator(".studio-option .book-jacket").count(), 17);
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
  await checkMovie(path.join(root, "public/cinema/pond.mp4"), 480, 854, 20, true);
  await page.goto(`${origin}/en/pet-video-maker`);
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator(".movie-example video").count(), 0);
  const example = page.locator(".movie-example video");
  const oneMinuteOrder = crypto.randomUUID();
  videoOrders.set(oneMinuteOrder, "basic");
  await page.evaluate(id => sessionStorage.setItem("pawstory_video_order", id), oneMinuteOrder);
  await page.reload();
  await page.locator(".movie-options select").first().waitFor();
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
  await page.getByRole("button", { name: "Play music" }).click();
  await page.getByRole("button", { name: "Mute sound" }).waitFor();
  assert.equal(await example.evaluate(v => v.muted), false);
  assert.ok(await example.evaluate(v => v.currentTime < 3));
  await page.getByRole("button", { name: "Mute sound" }).click();
  assert.ok(await seekSample(18) >= 18);
  await page.getByRole("button", { name: "Play music" }).click();
  assert.ok(await example.evaluate(v => !v.muted && v.currentTime >= 18));
  await example.evaluate(v => v.pause());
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
  await groupPage.route(groupPath, route => route.fulfill({ json: { tier: "premium", groupSize: 5, book: true, bookReady: true, started: false } }));
  await groupPage.route(groupPath + "?art", route => route.fulfill({ body: testCover, contentType: "image/jpeg" }));
  await groupPage.route("**/api/video", route => route.fulfill({ status: 429, json: { error: "capacity" } }));
  await groupPage.goto(origin + "/en/pet-video-maker#order=" + groupId);
  await groupPage.locator(".movie-view img").evaluate(img => img.decode());
  await groupPage.locator(".story-modes button").last().click();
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
