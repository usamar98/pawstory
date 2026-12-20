import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// Intercept every request, including Meta's script and the no-script fallback.
// The real SDK never executes and no test event can reach an ad account.
export async function checkPixel(browser, dispatch, origin) {
  const html = await readFile(".next/server/app/en.html", "utf8");
  const id = html.split("</head>")[0].match(/fbq\('init', '(\d+)'\)/)?.[1];
  if (!id) return;
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const beacons = [];
  const issues = [];
  let scripts = 0;
  await context.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin) return dispatch(route);
    if (request.headers().referer) issues.push("Leaked referrer");
    if (url.href === "https://connect.facebook.net/en_US/fbevents.js") {
      scripts++;
      return route.fulfill({ contentType: "application/javascript", body: "/* use the fbq queue */" });
    }
    if (url.origin + url.pathname === "https://www.facebook.com/tr/") {
      beacons.push(Object.fromEntries(url.searchParams));
      return route.fulfill({ status: 204 });
    }
    issues.push(url.origin);
    return route.abort();
  });
  try {
    const page = await context.newPage();
    page.on("pageerror", error => issues.push(error.message));
    page.setDefaultTimeout(8000);
    const calls = () => page.evaluate(() => Array.from(window.fbq?.queue ?? [], args => Array.from(args)));
    const choose = async index => {
      await page.evaluate(() => window.dispatchEvent(new Event("pawstory:cookie-preferences")));
      await page.locator(".site-consent-actions button").nth(index).click();
    };
    await page.goto(origin + "/en");
    await page.locator(".site-consent").waitFor();
    assert.equal(await page.locator("head #mypawstory-meta-pixel").count(), 1);
    await choose(0);
    await choose(1);
    assert.deepEqual(await calls(), []);
    assert.equal(scripts, 0);
    assert.deepEqual(beacons, []);
    await choose(2);
    await choose(2);
    assert.equal(await page.locator('head script[src*="fbevents.js"]').count(), 1);
    assert.deepEqual((await calls()).filter(([cmd]) => ["init","track"].includes(cmd)),
      [["init", id], ["track", "PageView"]]);
    await page.locator('a[href="/en/personalized-cat-comic"]').first().click();
    await page.waitForFunction(() => window.fbq?.queue.some(args => args[1] === "ViewContent"));
    assert.equal(scripts, 1);
    assert.deepEqual((await calls()).filter(([cmd]) => cmd === "track").map(args => args[1]),
      ["PageView", "PageView", "ViewContent"]);
    await page.evaluate(() => { document.cookie = "_fbc=fixture; Domain=mypawstory.app; Path=/; Secure"; });
    await choose(0);
    assert.deepEqual((await calls()).at(-1), ["consent", "revoke"]);
    assert.equal((await context.cookies()).some(c => ["_fbp", "_fbc"].includes(c.name)), false);
    await choose(2);
    await page.locator(".site-header .site-creator-links a").last().click();
    await page.waitForURL("**/en/create?*");
    await page.waitForLoadState();
    assert.equal(await page.evaluate(() => typeof window.fbq), "undefined");
    for (const path of ["/de/create?preview=sensitive", "/fr/recover#secret", "/es/pet-video-maker",
      "/pt-br/presente-para-quem-ama-gatos?token=secret"]) {
      await page.goto(origin + path);
      await page.waitForFunction(() => performance.getEntriesByType("resource")
        .some(r => r.name.startsWith("https://www.facebook.com/tr/")));
    }
    assert.equal(scripts, 1);
    const event = (path, ev = "PageView") => ({ id, ev, dl: origin + path, noscript: "1" });
    assert.deepEqual(beacons, [
      event("/en/create"), event("/de/create"), event("/fr/recover"), event("/es/pet-video-maker"),
      event("/pt-br/presente-para-quem-ama-gatos"), event("/pt-br/presente-para-quem-ama-gatos", "ViewContent"),
    ]);
    assert.deepEqual(issues, []);
    console.log("Passed offline Meta Pixel consent, revocation, navigation, offer deduplication and private URLs.");
  } finally {
    await context.close();
  }
}
