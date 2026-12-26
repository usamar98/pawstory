import assert from "node:assert/strict";
import { tsImport } from "tsx/esm/api";

export async function checkReel(browser, dispatch, origin) {
  const { homeCopy } = await tsImport("../lib/marketing/home-copy.ts", import.meta.url);
  for (const [locale, width] of [["en", 1366], ["de", 390], ["fr", 320], ["pt-br", 1920], ["es", 768], ["es-es", 360]]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 1366 ? 768 : 900 }, hasTouch: width < 650, isMobile: width < 650, reducedMotion: "no-preference",
    });
    try {
      await context.route("**/*", dispatch);
      await context.addCookies([{ name: "pawstory_consent", value: "essential", url: origin },
        { name: "pawstory_locale", value: locale, url: origin }]);
      const page = await context.newPage();
      page.setDefaultTimeout(12000);
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.goto(origin + "/" + locale);
      await page.evaluate(() => document.fonts.ready);
      const reel = page.locator(".front-reel");
      const cards = reel.locator(".reel-tile");
      const toggle = reel.locator(".reel-motion");
      const film = reel.locator(".reel-film");
      const position = () => cards.nth(2).evaluate(card => card.getBoundingClientRect().x);
      const waitForMotion = async () => {
        const x = await position();
        await page.waitForFunction(x => document.querySelectorAll(".reel-tile")[2].getBoundingClientRect().x > x + 4, x);
      };
      assert.equal(await cards.count(), 8);
      assert.equal(await toggle.getAttribute("aria-label"), homeCopy[locale].pauseReel);
      await waitForMotion();
      if (locale === "en") {
        const box = await cards.nth(1).boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.waitForFunction(() => getComputedStyle(document.querySelector(".reel-tile")).animationPlayState === "paused");
        await page.mouse.move(5, 5);
        await waitForMotion();
      }
      await toggle.click();
      await page.getByRole("button", { name: homeCopy[locale].resumeReel }).waitFor();
      const stopped = await position();
      await page.waitForTimeout(250);
      assert.ok(Math.abs(await position() - stopped) < 1);
      await toggle.click();
      await waitForMotion();
      assert.ok(await cards.evaluateAll(links => links.every(a => a.href.includes("/pet-video-maker?offer=video&"))));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

      await film.click();
      await reel.locator("dialog[open]").waitFor();
      assert.ok(await cards.evaluateAll(links => links.every(a => getComputedStyle(a).animationPlayState === "paused")));
      await page.keyboard.press("Escape");
      await reel.locator("dialog").waitFor({ state: "hidden" });
      await waitForMotion();
      if (locale === "en") {
        await page.locator(".front-lead .front-start").focus();
        for (let i = 0; i < 9; i++) {
          await page.keyboard.press("Tab");
          assert.ok(await page.evaluate(() => {
            const el = document.activeElement;
            const box = el.getBoundingClientRect();
            return el.matches(".reel-tile, .reel-film") && box.left >= -1 && box.right <= innerWidth + 1;
          }), "A keyboard user must be able to see every preview");
        }
      }
      await page.emulateMedia({ reducedMotion: "reduce" });
      assert.ok(await toggle.isHidden());
      assert.equal(await reel.evaluate(node => node.getAnimations({subtree:true}).filter(a => a.animationName?.startsWith("reel-")).length), 0);
      assert.ok(await film.isVisible());
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  }
  console.log("All six hero reels passed direction, pause, trailer, keyboard and reduced-motion checks.");
}
