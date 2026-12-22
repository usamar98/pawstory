import { comicJpegBytes } from "@/lib/photo-limits";
import { analyzePhoto, sampleSize, type PhotoQuality } from "./photo-selection";

export const photoTypes = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", ".heic", ".heif"];

async function browserImage(file: File) {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      return { image, width: image.naturalWidth, height: image.naturalHeight, close: () => URL.revokeObjectURL(url) };
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    }
  }
}

function measure(canvas: HTMLCanvasElement): PhotoQuality {
  const sample = document.createElement("canvas");
  sample.width = sample.height = sampleSize;
  const context = sample.getContext("2d");
  if (!context) throw new Error("photoInvalid");
  context.imageSmoothingQuality = "high";
  context.drawImage(canvas, 0, 0, sampleSize, sampleSize);
  return analyzePhoto(context.getImageData(0, 0, sampleSize, sampleSize).data, canvas.width, canvas.height);
}

async function preparePhoto<T>(file: File, limit: number, inspect: (canvas: HTMLCanvasElement) => T, edge = 1440) {
  if (file.size > 25_000_000) throw new Error("photoLarge");
  const heic = /^image\/hei[cf]$/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
  if (!heic && !photoTypes.includes(file.type)) throw new Error("photoInvalid");
  // Use the OS decoder where available. Only the re-encoded JPEG can leave the device.
  const source = await browserImage(file).catch(() => { throw new Error(heic ? "heicHelp" : "photoInvalid"); });
  const canvas = document.createElement("canvas");
  try {
    if (source.width * source.height > 65_000_000) throw new Error("photoLarge");
    if (Math.min(source.width, source.height) < 128) throw new Error("photoInvalid");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("photoInvalid");
    function draw(edge: number, ctx: CanvasRenderingContext2D) {
      const scale = Math.min(1, edge / Math.max(source.width, source.height));
      canvas.width = Math.round(source.width * scale);
      canvas.height = Math.round(source.height * scale);
      if (Math.min(canvas.width, canvas.height) < 128) throw new Error("photoInvalid");
      ctx.fillStyle = "#fff9ef";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(source.image, 0, 0, canvas.width, canvas.height);
    }
    draw(edge, context);
    const quality = inspect(canvas);
    const encode = (quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    let blob = await encode(.86);
    if (blob && blob.size > limit) blob = await encode(.70);
    if (blob && blob.size > limit) {
      draw(960, context);
      blob = await encode(.66);
    }
    if (!blob || blob.size > limit) throw new Error("photoInvalid");
    return { file: new File([blob], "pet.jpg", { type: "image/jpeg" }), quality };
  } finally {
    canvas.width = 0;
    source.close();
  }
}

export function prepareComicPhoto(file: File) {
  return preparePhoto(file, comicJpegBytes, measure);
}

export async function compressPhoto(file: File, hd = false) {
  return (await preparePhoto(file, 1_150_000, () => undefined, hd ? 1920 : 1440)).file;
}
