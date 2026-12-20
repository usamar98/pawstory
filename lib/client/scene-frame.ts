// Decode a single frame as a private input to the next generation. The original
// video packets are kept intact for export.
export async function sceneFrame(clip: Blob, first = false): Promise<File> {
  const video = document.createElement("video");
  const url = URL.createObjectURL(clip);
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      const fail = () => reject(new Error("frame unavailable"));
      timer = setTimeout(fail, 20_000);
      video.onerror = fail;
      video.onloadeddata = () => {
        if (first) resolve();
        else video.currentTime = Math.max(0, video.duration - .012);
      };
      video.onseeked = () => resolve();
      video.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("frame unavailable");
    context.drawImage(video, 0, 0);
    const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", .93));
    if (!jpeg || jpeg.size > 1_200_000) throw new Error("frame unavailable");
    return new File([jpeg], "frame.jpg", { type: "image/jpeg" });
  } finally {
    clearTimeout(timer);
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}
