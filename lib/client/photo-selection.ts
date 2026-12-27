import { maxComicPhotos } from "@/lib/photo-limits";

export const sampleSize = 128;
const bins = 16;
export const signatureSize = bins * bins * 3;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

export type PhotoQuality = {
  score: number;
  signature: Float32Array;
  centerDetail: number;
  aspect: number;
};

// Work on a fixed-size sample so camera resolution doesn't dominate the ranking.
// Center-weighted edges favor an in-focus subject over a busy background.
export function analyzePhoto(rgba: Uint8ClampedArray, width: number, height: number): PhotoQuality {
  const n = sampleSize;
  const signature = new Float32Array(signatureSize);
  const gray = new Float32Array(n * n);
  let sum = 0, squares = 0, clipped = 0;
  for (let i = 0; i < gray.length; i++) {
    const x = i % n, y = Math.floor(i / n);
    const bin = (Math.floor(y * bins / n) * bins + Math.floor(x * bins / n)) * 3;
    for (let c = 0; c < 3; c++) signature[bin + c] += rgba[i * 4 + c] / ((n / bins) ** 2);
    const light = .299 * rgba[i * 4] + .587 * rgba[i * 4 + 1] + .114 * rgba[i * 4 + 2];
    gray[i] = light;
    sum += light;
    squares += light * light;
    if (light < 10 || light > 245) clipped++;
  }

  let detail = 0, inner = 0;
  for (let y = 1; y < n - 1; y++) {
    for (let x = 1; x < n - 1; x++) {
      const i = y * n + x;
      // Cap strong edges so isolated lines can't outweigh consistently sharp detail.
      const edge = Math.min(70, Math.abs(4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - n] - gray[i + n]));
      detail += edge;
      if (x >= n / 4 && x < n * .75 && y >= n / 4 && y < n * .75) inner += edge;
    }
  }
  const mean = sum / gray.length;
  const contrast = Math.sqrt(Math.max(0, squares / gray.length - mean ** 2));
  const exposure = clamp(Math.min(mean, 255 - mean) / 75) * (1 - clipped / gray.length);
  const centerDetail = inner / Math.max(1, detail);
  const focus = 1 - Math.exp(-(detail + 2 * inner) / (gray.length * 17));
  const resolution = clamp(Math.min(width, height) / 720);
  const score = .5 * focus + .2 * exposure + .14 * clamp(contrast / 48)
    + .08 * resolution + .08 * clamp(centerDetail / .4);
  return { score, signature, centerDetail, aspect: width / height };
}

function distance(a: PhotoQuality, b: PhotoQuality) {
  let difference = 0, offset = 0;
  for (let i = 0; i < a.signature.length; i++) offset += a.signature[i] - b.signature[i];
  // Discount small global changes in exposure between shots in the same burst.
  const shift = Math.max(-15, Math.min(15, offset / a.signature.length));
  for (let i = 0; i < a.signature.length; i++) difference += Math.abs(a.signature[i] - b.signature[i] - shift);
  return difference / a.signature.length;
}

type Candidate = { quality: PhotoQuality; pinned?: boolean };

// Rank independently per pet. Never discard the only view of a second animal.
export function selectComicPhotos<T extends Candidate>(groups: T[][]): T[][] {
  const pools = groups.map(photos => {
    const ranked = [...photos].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.quality.score - a.quality.score);
    const distinct: T[] = [];
    for (const photo of ranked) {
      if (distinct.every(other => distance(photo.quality, other.quality) >= 8)) distinct.push(photo);
    }
    return distinct;
  });
  const selected = pools.map(pool => pool.splice(0, 1));
  let count = selected.flat().length;
  while (count < maxComicPhotos) {
    let best: { pet: number; photo: T; rank: number } | undefined;
    pools.forEach((pool, pet) => {
      const chosen = selected[pet];
      for (const photo of pool) {
        const q = photo.quality;
        // Keep up to three distinct views even in low light. Additional views
        // should bring useful detail compared to this pet's strongest image.
        if (count >= 3 && q.score < Math.max(.52, chosen[0].quality.score * .72)) continue;
        const variety = Math.min(...chosen.map(({ quality: other }) =>
          .6 * clamp(distance(q, other) / 54)
          + .2 * clamp(Math.abs(q.centerDetail - other.centerDetail) / .2)
          + .2 * clamp(Math.abs(Math.log(q.aspect / other.aspect)))));
        const rank = q.score + .2 * variety - .12 * chosen.length;
        if (!best || rank > best.rank) best = { pet, photo, rank };
      }
    });
    if (!best) break;
    selected[best.pet].push(best.photo);
    const pool = pools[best.pet];
    pool.splice(pool.indexOf(best.photo), 1);
    count++;
  }
  return selected;
}
