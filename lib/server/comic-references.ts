import "server-only";
import { createHash } from "node:crypto";
import sharp from "sharp";
import type { ProjectInput } from "@/lib/core";
import { normalizePhoto } from "./input";
import { RequestError } from "./security";

// The private store and generator accept three reference files per project.
// Preserve the primary photo alone wherever possible. Group only views of the
// same pet and never crop faces or identifying marks out of the source.
const referenceSlots = 3;
async function makeReference(views: Buffer[]) {
  if (views.length === 1) return views[0];
  const tiles = await Promise.all(views.map(view => sharp(view)
    .resize(800, 800, { fit: "inside", withoutEnlargement: true })
    .png().toBuffer({ resolveWithObject: true })));
  const widths = tiles.map(tile => tile.info.width);
  const heights = tiles.map(tile => tile.info.height);
  const total = (values: number[]) => values.reduce((sum, value) => sum + value + 8, -8);
  const stack = total(widths) > total(heights);
  const width = stack ? Math.max(...widths) : total(widths);
  const height = stack ? total(heights) : Math.max(...heights);
  let offset = 0;
  const layers = tiles.map(({ data, info }) => {
    const left = stack ? Math.floor((width - info.width) / 2) : offset;
    const top = stack ? offset : Math.floor((height - info.height) / 2);
    offset += (stack ? info.height : info.width) + 8;
    return { input: data, left, top };
  });
  return sharp({ create: { width, height, channels: 3, background: "#fff9ef" } })
    .composite(layers).jpeg({ quality: 88 }).toBuffer();
}

export async function prepareComicReferences(form: FormData, project: ProjectInput, id: string) {
  const counts = project.pets.map(pet => pet.photoCount);
  const expected = new Set(counts.flatMap((count, pet) => Array.from({ length: count }, (_, i) => `photo-${pet}-${i}`)));
  for (const [key, value] of form) {
    if (typeof value === "string" && !key.startsWith("photo-")) continue;
    if (!(value instanceof File) || !expected.delete(key)) throw new RequestError("photoInvalid", 422);
  }
  if (expected.size) throw new RequestError("photoInvalid", 422);

  // Reserve one slot per pet, then give any remaining slots to the pet
  // with the most ungrouped views. Up to three photos pass through unchanged.
  const slots = counts.map(() => 1);
  for (let i = counts.length; i < referenceSlots; i++) {
    const extra = counts.map((count, pet) => count - slots[pet]);
    const largest = Math.max(...extra);
    if (!largest) break;
    slots[extra.indexOf(largest)]++;
  }

  const hash = createHash("sha256").update(JSON.stringify(project));
  const images = [];
  for (let pet = 0; pet < counts.length; pet++) {
    const views = [];
    // Limit peak memory by decoding one untrusted upload at a time.
    for (let i = 0; i < counts[pet]; i++) {
      const view = await normalizePhoto(form.get(`photo-${pet}-${i}`) as File);
      hash.update(String(view.length)).update(":").update(view);
      views.push(view);
    }
    for (let position = 0; position < slots[pet]; position++) {
      const remaining = slots[pet] - position;
      const size = position === 0 && remaining > 1 ? 1 : Math.floor(views.length / remaining);
      const data = await makeReference(views.splice(0, size));
      images.push({ pet_index: pet, position, object_path: `${id}/photos/${pet}-${position}.jpg`, data });
    }
  }
  const input = { ...project, pets: project.pets.map((pet, i) => ({ ...pet, photoCount: slots[i] })) };
  return { input, images, requestHash: hash.digest("hex") };
}
