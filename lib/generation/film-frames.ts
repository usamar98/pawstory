import "server-only";
import { Worker } from "node:worker_threads";
import { join } from "node:path";
import { BufferSource, Input, Mp4InputFormat } from "mediabunny";
import sharp from "sharp";

// Reject invalid, truncated and low-resolution clips before spending a vision call.
export async function validEdit(bytes: Uint8Array) {
  const input = new Input({ formats:[new Mp4InputFormat()], source:new BufferSource(bytes) });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || track.codec !== "avc") return false;
    const [width,height,end,start] = await Promise.all([
      track.getDisplayWidth(), track.getDisplayHeight(), track.computeDuration(), track.getFirstTimestamp(),
    ]);
    return Math.min(width,height) >= 720 && Math.max(width,height) <= 3840 && Math.abs(end-start-10) < .45;
  } catch { return false; }
  finally { input.dispose(); }
}

export async function decodeStrips(clips: Uint8Array[]) {
  if (clips.length !== 3 || clips.some(clip => clip.length > 48 * 1024 * 1024)) throw new Error("Invalid review batch");
  const raw = await new Promise<Uint8Array[]>((resolve,reject) => {
    const worker = new Worker(join(process.cwd(),"lib/generation/film-decoder.mjs"), {
      workerData:clips, execArgv:[], env:{}, resourceLimits:{maxOldGenerationSizeMb:96},
    });
    const images: Uint8Array[] = [];
    const timer = setTimeout(() => { void worker.terminate(); reject(new Error("Video review timeout")); }, 45_000);
    worker.on("message", ({ i, data }) => { images[i] = data ?? new Uint8Array(); });
    worker.once("error", reject);
    worker.once("exit", code => {
      clearTimeout(timer);
      if (code || images.filter(Boolean).length !== 3) reject(new Error("Decoder interrupted"));
      else resolve(images);
    });
  });
  return Promise.all(raw.map(pixels => pixels.length ? sharp(pixels,{raw:{width:1800,height:720,channels:3}})
    .jpeg({quality:88}).toBuffer() : undefined));
}
