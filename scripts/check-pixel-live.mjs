import { chromium } from "playwright-core";
import { tsImport } from "tsx/esm/api";
import { checkPixel } from "./check-pixel.mjs";

const { siteUrl } = await tsImport("../lib/brand.ts", import.meta.url);
const browser = await chromium.launch({
  executablePath: process.env.PAWSTORY_BROWSER_PATH || undefined,
  headless: true,
  args: ["--disable-background-networking", "--disable-logging"],
});
try {
  // checkPixel intercepts all external requests and API calls. Only public
  // MyPawStory documents, scripts and styles need the network.
  await checkPixel(browser, route => {
    const type = route.request().resourceType();
    if (["image", "media", "font"].includes(type)) return route.abort();
    return route.continue();
  }, siteUrl, { live: true });
} finally {
  await browser.close();
}
