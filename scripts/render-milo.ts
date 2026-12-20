// Run with node --import tsx scripts/render-milo.ts when the story or page design changes.
import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { locales } from "../lib/core";
import { panelLayout, renderArtwork } from "../lib/generation/compose";
import { miloComic, miloPage } from "../lib/marketing/milo";

async function renderSample() {
  const strip = sharp("docs/art/super-milo.webp");
  await mkdir("public/art/super-milo", { recursive: true });
  // The wordless strip has two columns and three rows. Exclude the seams.
  for (let index = 0; index < 6; index++) {
    const art = await strip.clone().extract({
      left: (index % 2) * 591 + 2, top: [2, 445, 889][Math.floor(index / 2)], width: 587, height: 439,
    }).png().toBuffer();
    for (const locale of locales) {
      const [text, dialogue] = miloComic[locale].pages[index];
      const layout = panelLayout({ scene: "Super Milo!", text, dialogue }, locale, index + 1);
      const page = await renderArtwork(layout, art, 900);
      await sharp(page).webp({ quality: 79, effort: 5 }).toFile("public" + miloPage(locale, index + 1));
    }
  }
}

void renderSample();
