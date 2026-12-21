// Regenerate the blank frames only when the book design changes. The order
// handler places the original PDF pages inside them without running a browser.
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PawPrint } from "lucide-react";
import { tsImport } from "tsx/esm/api";

const { BookSpread, Hardcover } = await tsImport("../components/book.tsx", import.meta.url);
const { brandName } = await tsImport("../lib/brand.ts", import.meta.url);
const target = "lib/generation/book-frames";
await mkdir(target, { recursive: true });
const font = await readFile("node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2", "base64");
const style = `
  @font-face { font-family:"Instrument Serif"; src:url(data:font/woff2;base64,${font}); }
  ${await readFile("app/base.css", "utf8")}
  ${await readFile("app/book.css", "utf8")}
  body { width:1152px; height:816px; overflow:hidden; display:grid; place-items:center;
    background:radial-gradient(ellipse at 50% 25%,var(--paper),var(--cream) 72%,#f6e6d0); }
  .site-wordmark { position:absolute; top:74px }
  .book-case { position:absolute; width:462px; left:352.508px; top:173.535px }
  .book-volume { transform:rotate(-4deg); transform-origin:6.6cqw calc(100% - .75cqw) }
  .book-jacket { width:414px; height:552px; border-radius:0 }
  .studio-sheets { width:1080px }
  .book-leaf { height:708px; background:#fff7e8; justify-items:center; color:#e8d7bc }
  .paper .book-spread::before, .paper .book-leaf::after, .overlay .book-leaf svg { display:none }
  .overlay, .overlay .book-spread, .overlay .book-leaf { background:transparent; box-shadow:none }
`;
const wordmark = h("div", { className: "site-wordmark" },
  h("span", { className: "site-wordmark-icon" }, h(PawPrint, { size: 19 })), brandName);
const blank = h(PawPrint, { size: 54, strokeWidth: 1.5 });
const spread = h("div", { className: "studio-sheets" }, h(BookSpread, { left: blank, right: blank }));
const browser = await chromium.launch({ executablePath: process.env.PAWSTORY_BROWSER_PATH || undefined, headless: true });
try {
  for (const name of ["cover", "paper", "overlay"]) {
    const overlay = name === "overlay";
    const page = await browser.newPage({ offline: true, viewport: { width: 1152, height: 816 },
      deviceScaleFactor: overlay ? 1 : 2, reducedMotion: "reduce" });
    const content = name === "cover" ? [wordmark, h(Hardcover)] : [spread];
    await page.setContent(`<!doctype html><style>${style}</style><body class="${name}">${content.map(node => renderToStaticMarkup(node)).join("")}</body>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot(overlay ? { path: target + "/overlay.png", omitBackground: true } :
      { path: target + "/" + name + ".jpg", quality: 94 });
    await page.close();
  }
} finally { await browser.close(); }
