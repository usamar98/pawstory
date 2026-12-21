import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  clip, degrees, endPath, PDFDocument, PDFName, popGraphicsState, pushGraphicsState, rectangle,
  type PDFEmbeddedPage, type PDFPage,
} from "pdf-lib";
import { brandName, languageTags, type Locale } from "../core";

// The artwork in scripts/build-book-frames.mjs uses a 1152 × 816 canvas.
// PDF coordinates start at the bottom left. Scale the whole design to 12 × 8.5 in.
const scale = 0.75;
const width = 1152 * scale, height = 816 * scale;
const frames = path.join(process.cwd(), "lib/generation/book-frames");

function placeLeaf(sheet: PDFPage, leaf: PDFEmbeddedPage, right: boolean) {
  const x = (right ? 576 : 45) * scale, y = 54 * scale;
  const w = 531 * scale, h = 708 * scale;
  // Leave the curved edges of the paper visible outside the printed margins.
  sheet.pushOperators(pushGraphicsState(), rectangle(x + 3, y + 6, w - 6, h - 12), clip(), endPath());
  sheet.drawPage(leaf, { x, y, width: w, height: h });
  sheet.pushOperators(popGraphicsState());
}

export async function renderBookPdf(bytes: Uint8Array, pageCount: number, locale: Locale, title: string) {
  const original = await PDFDocument.load(bytes, { updateMetadata: false });
  const count = original.getPageCount();
  // Print originals contain a cover, an optional dedication, then numbered pages.
  if (count !== pageCount + 1 && count !== pageCount + 2) throw new Error("Incomplete print PDF");
  const doc = await PDFDocument.create();
  doc.setTitle(title);
  doc.setCreator(brandName);
  doc.setLanguage(languageTags[locale]);
  doc.catalog.set(PDFName.of("PageLayout"), PDFName.of("SinglePage"));

  // Import the original pages once as PDF objects, preserving fonts, selectable
  // text and the full-resolution illustrations. No customer page is rasterized.
  const leaves = await doc.embedPages(original.getPages());
  const caseArt = await doc.embedJpg(await readFile(path.join(frames, "cover.jpg")));
  const paper = await doc.embedJpg(await readFile(path.join(frames, "paper.jpg")));
  const shadow = await doc.embedPng(await readFile(path.join(frames, "overlay.png")));
  const cover = doc.addPage([width, height]);
  doc.catalog.set(PDFName.of("OpenAction"), doc.context.obj([cover.ref, "Fit"]));
  cover.drawImage(caseArt, { width, height });
  cover.drawPage(leaves[0], { x: 383 * scale, y: 87 * scale, width: 414 * scale, height: 552 * scale, rotate: degrees(4) });

  function spread(left?: PDFEmbeddedPage, right?: PDFEmbeddedPage) {
    const sheet = doc.addPage([width, height]);
    sheet.drawImage(paper, { width, height });
    if (left) placeLeaf(sheet, left, false);
    if (right) placeLeaf(sheet, right, true);
    sheet.drawImage(shadow, { width, height });
  }
  const first = count - pageCount;
  if (first === 2) spread(undefined, leaves[1]);
  for (let i = first; i < count; i += 2) spread(leaves[i], leaves[i + 1]);
  return doc.save({ objectsPerTick: 25 });
}
