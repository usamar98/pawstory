// Run with node scripts/build-icons.mjs when the header mark changes.
import { writeFile } from "node:fs/promises";
import { PawPrint } from "lucide-react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";

function mark(apple = false) {
  // Match .site-wordmark-icon. Enlarge the paw for small tabs and let iOS mask its own corners.
  const size = apple ? 68 : 74;
  const paw = renderToStaticMarkup(createElement(PawPrint, {
    size, x: (100 - size) / 2, y: (100 - size) / 2, color: "#fff", strokeWidth: apple ? 2.1 : 2.35,
  }));
  const tile = apple
    ? '<rect width="100" height="100" fill="#b83a25"/>'
    : '<path fill="#b83a25" transform="rotate(-8 50 50)" d="M31 4H69A27 27 0 0 1 96 31V66A30 30 0 0 1 66 96H22A18 18 0 0 1 4 78V31A27 27 0 0 1 31 4Z"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
  ${tile}
  <g transform="rotate(-8 50 50)">${paw}</g>
</svg>
`;
}

const svg = mark();
const raster = (size, source = svg) => sharp(Buffer.from(source), { density: 288 })
  .resize(size, size).png().toBuffer();

await writeFile("public/favicon.svg", svg);
await writeFile("public/icon.png", await raster(96));
await writeFile("public/apple-touch-icon.png", await raster(180, mark(true)));

// ICO directory entries point to independent PNGs for standard and high-DPI browser tabs.
const sizes = [16, 32, 48];
const frames = await Promise.all(sizes.map(size => raster(size)));
const directory = Buffer.alloc(6 + 16 * frames.length);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(frames.length, 4);
let offset = directory.length;
frames.forEach((frame, i) => {
  const entry = 6 + 16 * i;
  directory[entry] = directory[entry + 1] = sizes[i];
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(frame.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += frame.length;
});
await writeFile("public/favicon.ico", Buffer.concat([directory, ...frames]));
