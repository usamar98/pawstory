import {
  BlobSource, EncodedAudioPacketSource, EncodedPacketSink, EncodedVideoPacketSource, Input,
  MP4, Mp4OutputFormat, Output, StreamTarget, type StreamTargetChunk,
} from "mediabunny";
import { sceneSeconds } from "../video";

function mp4(blob: Blob) {
  return new Input({ formats: [MP4], source: new BlobSource(blob) });
}

// Write bounded chunks to immutable storage. The muxer revisits the reserved
// header when finalizing. Avoid holding the entire film in an ArrayBuffer.
export function movieFile() {
  let file = new Blob();
  const target = new StreamTarget(new WritableStream<StreamTargetChunk>({
    write({ position, data }) {
      const gap = Math.max(0, position - file.size);
      file = new Blob([file.slice(0, position), new Uint8Array(gap), data, file.slice(position + data.byteLength)],
        { type: "video/mp4" });
    },
  }), { chunked: true, chunkSize: 2 * 1024 * 1024 });
  return { target, result: () => file };
}

async function addMusic(source: EncodedAudioPacketSource, music: Blob, seconds: number, signal?: AbortSignal) {
  const input = mp4(music);
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track || await track.getCodec() !== "aac") throw new Error("Expected AAC music");
    const decoderConfig = await track.getDecoderConfig();
    if (!decoderConfig || await track.computeDuration() + .025 < seconds) throw new Error("Incomplete music");
    let first = true;
    for await (const packet of new EncodedPacketSink(track).packets()) {
      signal?.throwIfAborted();
      if (packet.timestamp < 0) continue;
      const remaining = seconds - packet.timestamp;
      if (remaining <= 0) break;
      await source.add(packet.clone({ duration: Math.min(packet.duration, remaining) }), first ? { decoderConfig } : undefined);
      first = false;
    }
  } finally {
    input.dispose();
    source.close();
  }
}

// Keep the original H.264 packets in decode order (including B-frames).
// fal can return slightly different frame counts and rates for each shot.
async function addScenes(source: EncodedVideoPacketSource, count: number,
  read: (index: number) => Promise<Blob>, sceneSeconds: number, signal?: AbortSignal) {
  let format: string | undefined;
  for (let index = 0; index < count; index++) {
    signal?.throwIfAborted();
    const input = mp4(await read(index));
    try {
      const track = await input.getPrimaryVideoTrack();
      if (!track || await track.getCodec() !== "avc") throw new Error("Expected AVC video");
      const decoderConfig = await track.getDecoderConfig();
      if (!decoderConfig) throw new Error("Missing video configuration");
      const size = [decoderConfig.codedWidth, decoderConfig.codedHeight, decoderConfig.codec].join("-");
      if (format && size !== format) throw new Error("Inconsistent scene dimensions");
      format = size;
      const firstTime = await track.getFirstTimestamp();
      const length = await track.computeDuration() - firstTime;
      if (sceneSeconds === 20 && Math.min(decoderConfig.codedWidth ?? 0, decoderConfig.codedHeight ?? 0) < 1080) {
        throw new Error("Expected Full HD video");
      }
      if (Math.abs(length - sceneSeconds) > 1) throw new Error("Unexpected scene length");
      const scale = sceneSeconds / length;
      let first = true;
      for await (const packet of new EncodedPacketSink(track).packets()) {
        signal?.throwIfAborted();
        if (first && packet.type !== "key") throw new Error("Missing keyframe");
        await source.add(packet.clone({
          timestamp: index * sceneSeconds + (packet.timestamp - firstTime) * scale,
          duration: packet.duration * scale,
        }), first && !index ? { decoderConfig } : undefined);
        first = false;
      }
      if (first) throw new Error("Missing scene");
    } finally {
      input.dispose();
    }
  }
  source.close();
}

export async function assembleVideo(count: number, read: (index: number) => Promise<Blob>, music: Blob | null, signal?: AbortSignal, seconds: number = sceneSeconds) {
  if ((seconds !== 5 && seconds !== 20) || (seconds === 20 && count > 6) || !Number.isInteger(count) || count < 1 || count > 36) throw new Error("Invalid scene count");
  const file = movieFile();
  const output = new Output({ target: file.target, format: new Mp4OutputFormat({ fastStart: "reserve" }) });
  const video = new EncodedVideoPacketSource("avc");
  const audio = music && new EncodedAudioPacketSource("aac");
  output.addVideoTrack(video, { maximumPacketCount: count * seconds * 72 });
  if (audio) output.addAudioTrack(audio, { maximumPacketCount: count * seconds * 50 });
  await output.start();
  try {
    await Promise.all([
      addScenes(video, count, read, seconds, signal),
      audio && addMusic(audio, music, count * seconds, signal),
    ]);
    await output.finalize();
    return file.result();
  } catch (error) {
    await output.cancel();
    throw error;
  }
}
