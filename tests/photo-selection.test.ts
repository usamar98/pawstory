import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { analyzePhoto, sampleSize, selectComicPhotos } from "../lib/client/photo-selection";
import { comicJpegBytes, maxComicPhotos } from "../lib/photo-limits";
import { prepareComicReferences } from "../lib/server/comic-references";
import { maxSubmitBytes, parseUpload } from "../lib/server/input";
import type { ProjectInput } from "../lib/core";

async function sample(name: string, blur = 0, brightness = 1, resolution = 720) {
  const image = sharp(`public/art/${name}.webp`).resize(sampleSize, sampleSize, { fit: "fill" }).modulate({ brightness });
  if (blur) image.blur(blur);
  const pixels = await image.ensureAlpha().raw().toBuffer();
  return { name, quality: analyzePhoto(new Uint8ClampedArray(pixels), resolution, resolution) };
}

test("prefers sharp, well-lit originals over blurry, dark, smaller and near-duplicate shots", async () => {
  const original = await sample("real-pet");
  const dim = await sample("real-pet", 0, .15);
  const blurry = await sample("real-pet", 5);
  const small = await sample("real-pet", 0, 1, 150);
  for (const other of [dim, blurry, small]) assert.ok(original.quality.score > other.quality.score);
  const burst = await sample("real-pet", 0, .98, 540);
  const picks = selectComicPhotos([[small, burst, original, original]]);
  assert.deepEqual(picks, [[original]]);
  assert.deepEqual(selectComicPhotos([[], [dim]]), [[], [dim]]);
});

test("selects three, four or five useful views, accounts for both pets and respects a manual choice", async () => {
  const photos = await Promise.all(["real-pet", "milo-coast", "milo-run", "milo-movie", "birthday", "cinematic", "classic", "superhero"].map(name => sample(name)));
  const poor = [await sample("secret-life", 5, .15), await sample("watercolor", 6, .12)];
  for (const count of [3, 4, 5, 8]) {
    const pool = [...poor, ...photos.slice(0, count)];
    const original = [...pool];
    const [picks] = selectComicPhotos([pool]);
    assert.equal(picks.length, Math.min(count, 5));
    assert.ok(picks.every(photo => photos.includes(photo)));
    assert.deepEqual(pool, original);
    assert.deepEqual(selectComicPhotos([pool]), [picks]);
  }
  const pinned = { ...poor[1], pinned: true };
  const picks = selectComicPhotos([[...photos, pinned], [photos[0]]]);
  assert.equal(picks[0][0], pinned);
  assert.equal(picks[1][0], photos[0]);
  assert.equal(picks.flat().length, 5);
  assert.deepEqual(selectComicPhotos([[photos[0]], [photos[0]]]), [[photos[0]], [photos[0]]]);
});

function project(counts: number[]): ProjectInput {
  return { locale: "en", style: "classic", theme: "superhero",
    pets: counts.map((photoCount, i) => ({ name: "Pet " + i, species: "dog", traits: [], photoCount })) };
}

async function upload(counts: number[]) {
  const form = new FormData();
  for (const [pet, count] of counts.entries()) {
    for (let i = 0; i < count; i++) {
      const level = 25 + pet * 125 + i * 22;
      const bytes = await sharp({ create: { width: 144, height: 160, channels: 3,
        background: { r: level, g: level, b: level } } }).png().toBuffer();
      form.append(`photo-${pet}-${i}`, new File([new Uint8Array(bytes)], "private.png", { type: "image/png" }));
    }
  }
  return form;
}

test("retains every selected view in order, grouped by pet within three private storage slots", async () => {
  for (const counts of [[1], [1, 2], [3], [4], [5], [2, 2], [1, 4], [4, 1], [2, 3], [3, 2]]) {
    const { input, images } = await prepareComicReferences(await upload(counts), project(counts), "project");
    assert.equal(images.length, Math.min(3, counts.reduce((a, b) => a + b)));
    for (const [pet, count] of counts.entries()) {
      const refs = images.filter(ref => ref.pet_index === pet);
      assert.equal(input.pets[pet].photoCount, refs.length);
      let i = 0;
      for (const [pos, ref] of refs.entries()) {
        assert.equal(ref.object_path, `project/photos/${pet}-${pos}.jpg`);
        const { data, info } = await sharp(ref.data).greyscale().raw().toBuffer({ resolveWithObject: true });
        if (pos === 0 && refs.length > 1) assert.equal(info.width, 144);
        for (let x = 72; x < info.width; x += 152) {
          assert.ok(Math.abs(data[80 * info.width + x] - (25 + pet * 125 + i * 22)) <= 2);
          i++;
        }
      }
      assert.equal(i, count);
    }
  }
});

test("rejects undeclared, duplicate and missing fields and tracks changes to the fifth view on retry", async () => {
  const form = await upload([5]);
  const prepare = () => prepareComicReferences(form, project([5]), "project");
  const initial = await prepare();
  assert.equal((await prepare()).requestHash, initial.requestHash);
  const file = form.get("photo-0-0") as File;
  form.set("photo-0-4", file);
  assert.notEqual((await prepare()).requestHash, initial.requestHash);
  form.append("photo-0-5", file);
  await assert.rejects(prepare(), { message: "photoInvalid" });
  form.delete("photo-0-5");
  form.append("photo-0-4", file);
  await assert.rejects(prepare(), { message: "photoInvalid" });
  form.delete("photo-0-4");
  await assert.rejects(prepare(), { message: "photoInvalid" });
});

test("five maximum-size comic JPEGs fit the bounded multipart request", async () => {
  const form = new FormData();
  form.append("project", "x".repeat(5000));
  form.append("attribution", "x".repeat(5000));
  for (let i = 0; i < maxComicPhotos; i++) form.append(`photo-0-${i}`, new File([new Uint8Array(comicJpegBytes)], "pet.jpg"));
  const req = () => new Request("https://example.invalid/preview", { method: "POST", body: form });
  assert.ok((await req().arrayBuffer()).byteLength < maxSubmitBytes);
  assert.equal((await parseUpload(req())).getAll("photo-0-4").length, 1);
  form.append("extra", new File([new Uint8Array(220_000)], "large.jpg"));
  await assert.rejects(parseUpload(req()), { message: "photoInvalid" });
});
