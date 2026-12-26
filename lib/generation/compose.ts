import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as fontkit from "fontkit";
import { PDFDocument, rgb, type PDFPage, type PDFFont } from "pdf-lib";
import sharp, { type OverlayOptions } from "sharp";
import { brandName, type Locale } from "../core";
import { type ArtQuality, GenerationError } from "./config";
import type { Panel, StorySpec } from "./schemas";

const paper = "#fff7e8";
const ink = "#27221d";
const accent = "#ab3c28";
const gold = "#f6dfa7";
const white = "#fffdfa";

const localeCopy: Record<Locale, { preview: string; dedication: string; page: string }> = {
  en: { preview: "PREVIEW", dedication: "Dedication", page: "PAGE" },
  de: { preview: "VORSCHAU", dedication: "Widmung", page: "SEITE" },
  fr: { preview: "APERÇU", dedication: "Dédicace", page: "PAGE" },
  "pt-br": { preview: "PRÉVIA", dedication: "Dedicatória", page: "PÁGINA" },
  es: { preview: "VISTA PREVIA", dedication: "Dedicatoria", page: "PÁGINA" },
  "es-es": { preview: "VISTA PREVIA", dedication: "Dedicatoria", page: "PÁGINA" },
};

type Face = "body" | "display";
const features = { kern: false, liga: false };
let faces: Record<Face, { bytes: Buffer<ArrayBuffer>; font: fontkit.Font }> | undefined;

function fontFaces() {
  if (faces) return faces;
  const body = readFileSync(join(process.cwd(), "lib", "generation", "fonts", "DMSans.ttf"));
  const display = readFileSync(join(process.cwd(), "lib", "generation", "fonts", "InstrumentSerif.ttf"));
  faces = { body: { bytes: body, font: fontkit.create(body) }, display: { bytes: display, font: fontkit.create(display) } };
  return faces;
}

type Bounds = { x: number; y: number; w: number; h: number };
type Shape = Bounds & { fill: string; border?: string };
type Label = { text: string; x: number; y: number; face: Face; size: number; fill: string };
type Layout = {
  w: number;
  h: number;
  art?: Bounds;
  shapes: Shape[];
  tail?: { x: number; y: number };
  labels: Label[];
};

function plainText(value: string, face: Face) {
  const font = fontFaces()[face].font;
  return Array.from(value.normalize("NFC").replace(/\s+/gu, " ").trim(), (char) => (
    font.hasGlyphForCodePoint(char.codePointAt(0)!) ? char : "?"
  )).join("");
}

function width(text: string, face: Face, size: number) {
  const font = fontFaces()[face].font;
  return font.layout(text, features).advanceWidth * size / font.unitsPerEm;
}

function wrap(text: string, face: Face, size: number, maxWidth: number) {
  if (!text) return [];
  const lines: string[] = [];
  let pending = "";
  for (const word of text.split(" ")) {
    const candidate = pending ? `${pending} ${word}` : word;
    if (width(candidate, face, size) <= maxWidth) {
      pending = candidate;
      continue;
    }
    if (pending) lines.push(pending);
    pending = "";
    for (const character of word) {
      if (pending && width(pending + character, face, size) > maxWidth) {
        lines.push(pending);
        pending = "";
      }
      pending += character;
    }
  }
  if (pending) lines.push(pending);
  return lines;
}

function labels(value: string, face: Face, box: Bounds, options: { size: number; min: number; fill?: string; center?: boolean }) {
  const text = plainText(value, face);
  for (let size = options.size; size >= options.min; size -= 1) {
    const lines = wrap(text, face, size, box.w);
    const leading = size * 1.19;
    if (lines.length * leading > box.h) continue;
    const firstBaseline = box.y + (box.h - lines.length * leading) / 2 + size * 0.9;
    return lines.map((line, index) => ({
      text: line,
      x: box.x + (options.center ? (box.w - width(line, face, size)) / 2 : 0),
      y: firstBaseline + index * leading,
      face,
      size,
      fill: options.fill ?? ink,
    }));
  }
  // Validated content limits should fit the minimum. Do not silently crop ordered text.
  throw new GenerationError("comic_text_overflow", false);
}

export function coverLayout(title: string, subtitle: string, locale: Locale, preview = false): Layout {
  const layout: Layout = {
    w: 900,
    h: 1200,
    art: { x: 25, y: 25, w: 850, h: 875 },
    shapes: [
      { x: 24, y: 24, w: 852, h: 877, fill: "none", border: ink },
      { x: 364, y: 1170, w: 172, h: 5, fill: accent },
    ],
    labels: [
      ...labels(title, "display", { x: 58, y: 918, w: 784, h: subtitle ? 151 : 220 }, { size: 96, min: 44, center: true }),
      ...labels(subtitle, "body", { x: 68, y: 1072, w: 764, h: 80 }, { size: 32, min: 18, center: true, fill: accent }),
    ],
  };
  if (preview) {
    layout.shapes.push({ x: 46, y: 48, w: 310, h: 58, fill: paper, border: ink });
    layout.labels.push(...labels(`${brandName} · ${localeCopy[locale].preview}`, "body", { x: 55, y: 53, w: 292, h: 47 }, { size: 25, min: 14, fill: accent, center: true }));
    // A visible mark inside the art prevents a simple border crop from removing all branding.
    layout.shapes.push({ x: 556, y: 809, w: 286, h: 58, fill: paper, border: ink });
    layout.labels.push(...labels(localeCopy[locale].preview, "body", { x: 567, y: 816, w: 264, h: 43 }, { size: 24, min: 14, fill: accent, center: true }));
  }
  return layout;
}

export function panelLayout(panel: Panel, locale: Locale, page: number): Layout {
  const dialogue = panel.dialogue.trim();
  const pageLabel = `${localeCopy[locale].page} ${new Intl.NumberFormat(locale).format(page)}`;
  return {
    w: 900,
    h: 1200,
    art: { x: 35, y: 35, w: 830, h: 622 },
    shapes: [
      { x: 34, y: 34, w: 832, h: 624, fill: "none", border: ink },
      { x: 56, y: 686, w: 788, h: dialogue ? 166 : 256, fill: gold, border: ink },
      ...(dialogue ? [{ x: 100, y: 910, w: 700, h: 175, fill: white, border: ink }] : []),
      { x: 54, y: 1134, w: 792, h: 2, fill: accent },
    ],
    ...(dialogue ? { tail: { x: 160, y: 912 } } : {}),
    labels: [
      ...labels(panel.text, "body", { x: 87, y: 698, w: 726, h: dialogue ? 141 : 226 }, { size: 39, min: 23 }),
      ...labels(dialogue, "display", { x: 122, y: 922, w: 656, h: 148 }, { size: 55, min: 32, center: true }),
      ...labels(pageLabel, "body", { x: 54, y: 1146, w: 792, h: 39 }, { size: 23, min: 19, fill: accent, center: true }),
    ],
  };
}

function dedicationLayout(dedication: string, locale: Locale): Layout {
  return {
    w: 900, h: 1200,
    shapes: [
      { x: 36, y: 36, w: 828, h: 1128, fill: "none", border: gold },
      { x: 396, y: 418, w: 108, h: 5, fill: accent },
    ],
    labels: [
      ...labels(localeCopy[locale].dedication, "display", { x: 96, y: 326, w: 708, h: 72 }, { size: 54, min: 30, center: true, fill: accent }),
      ...labels(dedication, "body", { x: 96, y: 465, w: 708, h: 375 }, { size: 43, min: 26, center: true }),
    ],
  };
}

function shareLayout(title: string, storyAspect: boolean): Layout {
  const h = storyAspect ? 1600 : 900;
  const artEnd = storyAspect ? 1210 : 648;
  return {
    w: 900, h,
    art: { x: 24, y: 24, w: 852, h: artEnd - 24 },
    shapes: [{ x: 24, y: 24, w: 852, h: artEnd - 24, fill: "none", border: ink }],
    labels: [
      ...labels(title, "display", { x: 58, y: artEnd + 23, w: 784, h: h - artEnd - 92 }, { size: 86, min: 39, center: true }),
      ...labels(brandName, "body", { x: 58, y: h - 59, w: 784, h: 32 }, { size: 22, min: 15, fill: accent, center: true }),
    ],
  };
}

function svgLabel(label: Label) {
  const font = fontFaces()[label.face].font;
  const run = font.layout(label.text, features);
  const scale = label.size / font.unitsPerEm;
  let advance = 0;
  const paths = run.glyphs.map((glyph, index) => {
    const { xAdvance, xOffset, yOffset } = run.positions[index];
    const path = `<path d="${glyph.path.toSVG()}" transform="translate(${advance + xOffset},${yOffset})"/>`;
    advance += xAdvance;
    return path;
  }).join("");
  return `<g fill="${label.fill}" transform="translate(${label.x},${label.y}) scale(${scale},${-scale})">${paths}</g>`;
}

function overlay(layout: Layout, w: number, h: number) {
  const shapes = layout.shapes.map(({ x, y, w, h, fill, border }) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${border ? ` stroke="${border}" stroke-width="3"` : ""}/>`);
  const tail = layout.tail
    ? `<path d="M ${layout.tail.x},${layout.tail.y} l 8,-38 l 42,38" fill="${white}" stroke="${ink}" stroke-width="3"/>`
    : "";
  // All dynamic text is turned into font outlines. No user text is interpolated into SVG markup.
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${layout.w} ${layout.h}">${shapes.join("")}${tail}${layout.labels.map(svgLabel).join("")}</svg>`);
}

function crop(art: Uint8Array, w: number, h: number) {
  return sharp(art, { limitInputPixels: 16_000_000 })
    .rotate()
    .resize(w, h, { fit: "cover", position: "centre" })
    .flatten({ background: paper })
    .jpeg({ quality: 89, mozjpeg: true })
    .toBuffer();
}

export async function normalizeArtwork(art: Uint8Array, quality: ArtQuality) {
  const image = sharp(art, { limitInputPixels: 16_000_000, failOn: "warning" });
  const meta = await image.metadata();
  const min = quality === "premium" ? 1450 : 640;
  if (!meta.width || !meta.height || Math.min(meta.width, meta.height) < min) {
    throw new GenerationError("image_resolution_insufficient", false);
  }
  const max = quality === "premium" ? 2400 : 1280;
  return image.rotate().resize({ width: max, height: max, fit: "inside", withoutEnlargement: true })
    .flatten({ background: paper }).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
}

export async function renderArtwork(layout: Layout, art: Uint8Array, width: number) {
  const scale = width / layout.w;
  const height = Math.round(layout.h * scale);
  const layers: OverlayOptions[] = [];
  if (layout.art) {
    const { x, y, w, h } = layout.art;
    layers.push({ input: await crop(art, Math.round(w * scale), Math.round(h * scale)), left: Math.round(x * scale), top: Math.round(y * scale) });
  }
  layers.push({ input: overlay(layout, width, height), top: 0, left: 0 });
  return sharp({ create: { width, height, channels: 3, background: paper } })
    .composite(layers).jpeg({ quality: 89, mozjpeg: true }).toBuffer();
}

export function renderShare(title: string, art: Uint8Array, storyAspect: boolean) {
  return renderArtwork(shareLayout(title, storyAspect), art, 1080);
}

function color(hex: string) {
  return rgb(...([1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255) as [number, number, number]));
}

async function pdfPage(doc: PDFDocument, layout: Layout, fonts: Record<Face, PDFFont>, edge: number, art?: Uint8Array) {
  const scale = 0.6;
  const page: PDFPage = doc.addPage([layout.w * scale, layout.h * scale]);
  const baseY = (y: number) => (layout.h - y) * scale;
  page.drawRectangle({ x: 0, y: 0, width: layout.w * scale, height: layout.h * scale, color: color(paper) });
  if (layout.art && art) {
    const { x, y, w, h } = layout.art;
    const bytes = await crop(art, Math.round(w * edge / layout.w), Math.round(h * edge / layout.w));
    const image = await doc.embedJpg(bytes);
    page.drawImage(image, { x: x * scale, y: baseY(y + h), width: w * scale, height: h * scale });
  }
  for (const shape of layout.shapes) {
    page.drawRectangle({
      x: shape.x * scale, y: baseY(shape.y + shape.h), width: shape.w * scale, height: shape.h * scale,
      color: shape.fill === "none" ? undefined : color(shape.fill),
      ...(shape.border ? { borderColor: color(shape.border), borderWidth: 3 * scale } : {}),
    });
  }
  if (layout.tail) {
    page.drawSvgPath("M 0,0 l 8,-38 l 42,38", {
      x: layout.tail.x * scale, y: baseY(layout.tail.y), scale, color: color(white), borderColor: color(ink), borderWidth: 3,
    });
  }
  for (const label of layout.labels) {
    page.drawText(label.text, { x: label.x * scale, y: baseY(label.y), size: label.size * scale, font: fonts[label.face], color: color(label.fill) });
  }
}

export async function renderPdf(info: StorySpec, locale: Locale, quality: ArtQuality, readArt: (page: number) => Promise<Uint8Array>) {
  const doc = await PDFDocument.create();
  doc.setTitle(info.title);
  doc.setLanguage(locale);
  doc.setCreator(brandName);
  const faces = fontFaces();
  // The PDF adapter needs only fontkit.create with a TrueType font because full fonts are embedded.
  doc.registerFontkit(fontkit as unknown as Parameters<PDFDocument["registerFontkit"]>[0]);
  const fonts = {
    body: await doc.embedFont(faces.body.bytes, { features }),
    display: await doc.embedFont(faces.display.bytes, { features }),
  };
  const edge = quality === "premium" ? 1536 : 960;
  await pdfPage(doc, coverLayout(info.title, info.subtitle, locale), fonts, edge, await readArt(0));
  if (info.dedication.trim()) await pdfPage(doc, dedicationLayout(info.dedication, locale), fonts, edge);
  for (const [index, panel] of info.pages.entries()) {
    await pdfPage(doc, panelLayout(panel, locale, index + 1), fonts, edge, await readArt(index + 1));
  }
  return doc.save({ objectsPerTick: 25 });
}
