import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { tsImport } from "tsx/esm/api";

// Compare the deployment with the intended public dataset, independently of
// the HTML under test. An override may be used for a planned dataset change.
export const expectedPixel = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() || "29475574262107860";

// Intercept every request, including Meta's script and the no-script fallback.
// The real SDK never executes and no test event can reach an ad account.
export async function checkPixel(browser, dispatch, origin, { live = false } = {}) {
  const { locales } = await tsImport("../lib/core.ts", import.meta.url);
  const { navigationEvents } = await tsImport("../lib/marketing/meta-events.ts", import.meta.url);
  const { landingPath } = await tsImport("../lib/marketing/landing-paths.ts", import.meta.url);
  const html = live ? "" : await readFile(".next/server/app/en.html", "utf8");
  const id = live ? expectedPixel : html.split("</head>")[0].match(/fbq\('init', '(\d+)'\)/)?.[1];
  for (const locale of locales) {
    try {
      await checkLocale(browser, dispatch, origin, id, locale, landingPath(locale, "cat"), navigationEvents);
    } catch (error) {
      throw new Error("Meta Pixel check failed on /" + locale, { cause: error });
    }
  }
  console.log(id ? (live ? "Live" : "Built") + " pages passed Meta Pixel " + id +
    " consent, revocation, navigation, offer deduplication and private URL checks in six locales. Meta requests were intercepted."
    : "Local build passed the six-locale check for no advertising requests with the Pixel omitted. Run npm run test:pixel:live for production.");
}

async function checkLocale(browser, dispatch, origin, id, locale, cat, navigationEvents) {
  const home = "/" + locale;
  const context = await browser.newContext({ reducedMotion: "reduce", serviceWorkers: "block",
    viewport: { width: ["en", "fr"].includes(locale) ? 1280 : 375, height: 820 } });
  const beacons = [];
  const issues = [];
  let scripts = 0;
  await context.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin) {
      // Keep this test out of first-party analytics and server-side conversions.
      if (url.pathname === "/api/analytics") {
        if (request.method() === "POST") {
          const data = request.postDataJSON();
          if (data.event === "pixel_navigation") {
            assert.doesNotMatch(JSON.stringify(data), /fixture|private|token|preview|utm_/);
            assert.equal(data.locale, locale);
            return route.fulfill({ json: { events: navigationEvents(locale, data.path, data.navigationId, data.properties.offer, data.properties.tier) } });
          }
        }
        return route.fulfill({ status: 204 });
      }
      if (url.pathname === "/api/recover" && request.method() === "POST" && request.postDataJSON().token === "fixture") {
        return route.fulfill({ status: 404, json: { error: "notFound" } });
      }
      if (url.pathname === "/api/admin/video") return route.fulfill({ json: { tests: [] } });
      if (url.pathname === "/api/video/capacity") return route.fulfill({ json: { remaining: 10, reserved: 0 } });
      if (url.pathname.startsWith("/api/") || !["GET", "HEAD"].includes(request.method())) {
        issues.push("Unexpected request " + request.method() + " " + url.pathname);
        return route.abort();
      }
      return dispatch(route);
    }
    if (request.headers().referer) issues.push("Leaked referrer");
    if (url.href === "https://connect.facebook.net/en_US/fbevents.js") {
      scripts++;
      return route.fulfill({ contentType: "application/javascript", body: "/* use the fbq queue */" });
    }
    if (url.origin + url.pathname === "https://www.facebook.com/tr/") {
      assert.match(url.searchParams.get("eid"), /^[a-f0-9-]{36}(-product)?$/);
      assert.doesNotMatch(url.href, /fixture|private|token|preview|utm_/);
      beacons.push({ id: url.searchParams.get("id"), ev: url.searchParams.get("ev"), dl: url.searchParams.get("dl") });
      return route.fulfill({ status: 204 });
    }
    issues.push(url.origin);
    return route.abort();
  });
  try {
    const page = await context.newPage();
    page.on("pageerror", error => issues.push(error.message));
    page.setDefaultTimeout(16000);
    const calls = () => page.evaluate(() => Array.from(window.fbq?.queue ?? [], args => Array.from(args)));
    const choose = async index => {
      await page.evaluate(() => window.dispatchEvent(new Event("pawstory:cookie-preferences")));
      await page.locator(".site-consent-actions button").nth(index).click();
    };
    await page.goto(origin + home);
    await page.locator(".site-consent").waitFor();
    assert.equal(await page.locator("head #mypawstory-meta-pixel").count(), id ? 1 : 0);
    await choose(0);
    await choose(1);
    assert.deepEqual(await calls(), []);
    assert.equal(scripts, 0);
    assert.deepEqual(beacons, []);
    await choose(2);
    if (!id) {
      await page.goto(origin + cat);
      await page.waitForLoadState();
      assert.equal(await page.locator("#mypawstory-meta-pixel").count(), 0);
      assert.deepEqual(await calls(), []);
      assert.equal(scripts, 0);
      assert.deepEqual(beacons, []);
      assert.deepEqual(issues, []);
      return;
    }
    await choose(2);
    await page.waitForFunction(() => window.fbq?.queue.some(args => args[1] === "PageView"));
    assert.equal(await page.locator('head script[src*="fbevents.js"]').count(), 1);
    assert.deepEqual((await calls()).filter(([cmd]) => ["init", "track"].includes(cmd)).map(args => args.slice(0, 2)),
      [["init", id], ["track", "PageView"]]);
    // Customers can still arrive directly on an indexed comic page.
    const firstView = (await calls()).find(args => args[1] === "PageView");
    await page.goto(origin + cat);
    await page.waitForFunction(() => window.fbq?.queue.some(args => args[1] === "ViewContent"));
    // The Pixel queue is created before the asynchronous script request.
    await page.waitForFunction(() => performance.getEntriesByType("resource").some(e => e.name.includes("fbevents.js")));
    assert.equal(scripts, 2);
    const tracked = [firstView, ...(await calls()).filter(([cmd]) => cmd === "track")];
    for (const args of tracked) assert.match(args[3].eventID, /^[a-f0-9-]{36}(-product)?$/);
    assert.equal(new Set(tracked.map(args => args[3].eventID)).size, 3);
    assert.deepEqual(tracked.map(args => args[1]),
      ["PageView", "PageView", "ViewContent"]);
    await page.evaluate(() => { document.cookie = "_fbc=fixture; Domain=mypawstory.app; Path=/; Secure"; });
    await choose(0);
    assert.deepEqual((await calls()).at(-1), ["consent", "revoke"]);
    assert.equal((await context.cookies()).some(c => ["_fbp", "_fbc"].includes(c.name)), false);
    await choose(2);
    await page.locator(".site-header .site-wordmark").click();
    await page.locator(".front-lead a").click();
    await page.waitForURL("**" + home + "/pet-video-maker?*");
    await page.waitForLoadState();
    assert.equal(await page.evaluate(() => typeof window.fbq), "undefined");
    const waitForBeacon = () => page.waitForFunction(() => performance.getEntriesByType("resource")
      .some(r => r.name.startsWith("https://www.facebook.com/tr/")));
    await waitForBeacon();
    for (const path of [home + "/create?preview=fixture", home + "/recover#fixture", home + "/pet-video-maker",
      cat + "?utm_source=meta&token=fixture"]) {
      await page.goto(origin + path);
      await waitForBeacon();
      assert.equal(await page.evaluate(() => typeof window.fbq), "undefined");
    }
    assert.equal(scripts, 2);
    const event = (path, ev = "PageView") => ({ id, ev, dl: origin + path });
    // A returning visitor can change the saved choice from the cookies page.
    await page.goto(origin + home + "/legal/cookies");
    await page.waitForFunction(() => window.fbq?.queue.some(args => args[1] === "PageView"));
    assert.deepEqual((await calls()).filter(([cmd]) => ["init", "track"].includes(cmd)).map(args => args.slice(0, 2)),
      [["init", id], ["track", "PageView"]]);
    const preferences = page.locator(".ps-legal article button.ps-button");
    await preferences.click();
    await page.locator(".site-consent-actions button").first().click();
    assert.deepEqual((await calls()).at(-1), ["consent", "revoke"]);
    await page.reload();
    await preferences.click();
    await page.locator(".site-consent").waitFor();
    assert.deepEqual(await calls(), []);
    assert.equal(scripts, 3);
    assert.deepEqual(beacons, [
      event(home + "/pet-video-maker"), event(home + "/pet-video-maker", "ViewContent"),
      event(home + "/create"), event(home + "/create", "ViewContent"), event(home + "/recover"),
      event(home + "/pet-video-maker"), event(home + "/pet-video-maker", "ViewContent"),
      event(cat), event(cat, "ViewContent"),
    ]);
    assert.deepEqual(issues, []);
  } finally {
    await context.close();
  }
}
