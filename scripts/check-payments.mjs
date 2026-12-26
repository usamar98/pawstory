import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { tsImport } from "tsx/esm/api";

export async function checkPayments(browser, dispatch, origin) {
  const { locales } = await tsImport("../lib/core.ts", import.meta.url);
  const { PaymentOptions } = await tsImport("../components/payment-options.tsx", import.meta.url);
  const { paymentMethods, marketMethods, methodNames } = await tsImport("../lib/payment-methods.ts", import.meta.url);
  const { phrase } = await tsImport("../lib/messages.ts", import.meta.url);
  const context = await browser.newContext({ reducedMotion: "reduce" });
  await context.route("**/*", dispatch);
  await context.addCookies([{ name: "pawstory_consent", value: "essential", url: origin }]);
  const page = await context.newPage();
  const errors = [];
  const requests = [];
  page.on("pageerror", error => errors.push(error.message));
  const projectId = "096f618e-9be5-4ac5-88d1-3886de52439b";
  await page.route("**/api/preview/" + projectId, route => route.fulfill({ json: {
    status: "completed", title: "Milo", petCount: 1, theme: "superhero", style: "classic", cover: "/art/superhero.webp",
    available: { basic: true, premium: true, ultimate: false },
  } }));
  await page.route("**/api/checkout", route => {
    requests.push(route.request().postDataJSON());
    return route.fulfill({ status: 409, json: { error: "checkoutActive" } });
  });

  try {
    for (const locale of locales) {
      const label = phrase(locale, "paymentHeading");
      const panel = page.locator(".payment-options");
      await page.goto(origin + "/" + locale);
      if (await page.locator("#pricing .film-plans a").count()) {
        assert.equal(await panel.getAttribute("aria-label"), label);
        assert.equal(await panel.locator("p").innerText(), phrase(locale, "paymentAvailability"));
      }
      await page.goto(origin + "/" + locale + "/create?preview=" + projectId + "&tier=basic");
      await panel.waitFor();
      assert.equal(await panel.locator("strong").innerText(), label);
      assert.equal(await panel.locator("p").innerText(), phrase(locale, "paymentAvailability"));
      await page.locator(".studio-card input[type=email]").fill("test@example.invalid");
      await page.locator(".studio-card input[type=checkbox]").check();
      await page.getByRole("button", { name: phrase(locale, "goCheckout") }).click();
      await page.locator(".studio-error").waitFor();
      assert.deepEqual(requests.at(-1), { projectId, offer: "comic", tier: "basic", email: "test@example.invalid", consent: true, dedication: "" });

      // The offline build can't see a merchant profile. Exercise the same
      // component with a complete fixture independently of the real form.
      const methods = marketMethods(locale, paymentMethods, "DE");
      const markup = renderToStaticMarkup(createElement(PaymentOptions, { locale, methods }));
      await page.evaluate(html => {
        const fixture = document.createElement("section");
        fixture.id = "payment-fixture";
        fixture.className = "studio-card";
        fixture.innerHTML = html;
        document.querySelector("main .studio-shell").appendChild(fixture);
      }, markup);
      const fixture = page.locator("#payment-fixture .payment-options");
      await fixture.scrollIntoViewIfNeeded();
      const logos = fixture.getByRole("img");
      const brands = methods.filter(key => key !== "card").map(key => methodNames[key]);
      assert.equal(await fixture.locator('[data-method="card"]').innerText(), phrase(locale, "cardMethod"));
      assert.deepEqual(await logos.evaluateAll(async images => Promise.all(images.map(async image => {
        await image.decode();
        return [image.alt, image.getAttribute("src"), image.naturalWidth, image.naturalHeight];
      }))), brands.map(name => [name, "/art/payments/" + name.toLowerCase().replaceAll(" ", "-") + ".svg", 150, 30]));
      assert.equal(await fixture.locator("button, a, input").count(), 0);
      for (const width of [320, 390, 540, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 860 });
        // Wait for the responsive card padding and container layout to settle.
        await fixture.scrollIntoViewIfNeeded();
        assert.ok(await fixture.evaluate(el => el.scrollWidth <= el.clientWidth + 1 &&
          [...el.querySelectorAll("img")].every(img => img.clientWidth <= img.parentElement.clientWidth && img.clientHeight >= 20) &&
          [...el.querySelectorAll("li")].every(item => item.getBoundingClientRect().right <= el.getBoundingClientRect().right + 1)),
        locale + " payment options at " + width);
      }
    }
    assert.equal(requests.length, locales.length);
    assert.deepEqual(errors, []);
    console.log("Passed localized payment guidance, hosted checkout handoff and payment logo checks in five languages.");
  } finally {
    await context.close();
  }
}
