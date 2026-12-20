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

export async function compressPhoto(file: File) {
  if (file.size > 25_000_000) throw new Error("photoLarge");
  const heic = /^image\/hei[cf]$/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
  if (!heic && !photoTypes.includes(file.type)) throw new Error("photoInvalid");
  // Use the OS decoder where available. Only the re-encoded JPEG can leave the device.
  const source = await browserImage(file).catch(() => { throw new Error(heic ? "heicHelp" : "photoInvalid"); });
  try {
    if (source.width * source.height > 65_000_000) throw new Error("photoLarge");
    if (Math.min(source.width, source.height) < 128) throw new Error("photoInvalid");
    const scale = Math.min(1, 1440 / Math.max(source.width, source.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(source.width * scale);
    canvas.height = Math.round(source.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("photoInvalid");
    context.fillStyle = "#fff9ef";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source.image, 0, 0, canvas.width, canvas.height);
    const encode = (quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    let blob = await encode(.86);
    if (blob && blob.size > 1_150_000) blob = await encode(.70);
    if (!blob || blob.size > 1_150_000) throw new Error("photoInvalid");
    return new File([blob], "pet.jpg", { type: "image/jpeg" });
  } finally {
    source.close();
  }
}
