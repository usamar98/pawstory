import { VideoError } from "./pet-video";

export type CustomTrack = { file: File; seconds: number; start: number; volume: number };
const maxSeconds = 600;
const sampleRate = 48_000;
const bitrate = 128_000;

// Inspect the local file before decoding PCM. The original song never goes to a server.
export async function inspectMusic(file: File): Promise<CustomTrack> {
  if (!file.size || file.size > 25 * 1024 * 1024 || !/\.(mp3|m4a|wav)$/i.test(file.name)) throw new VideoError("badMusic");
  const url = URL.createObjectURL(file);
  const player = new Audio();
  try {
    const seconds = await new Promise<number>((resolve, reject) => {
      const timer = setTimeout(() => reject(new VideoError("badMusic")), 12_000);
      player.onloadedmetadata = () => { clearTimeout(timer); resolve(player.duration); };
      player.onerror = () => { clearTimeout(timer); reject(new VideoError("badMusic")); };
      player.preload = "metadata";
      player.src = url;
    });
    if (!Number.isFinite(seconds) || seconds < 1 || seconds > maxSeconds) throw new VideoError("badMusic");
    return { file, seconds, start: 0, volume: 80 };
  } finally {
    player.removeAttribute("src");
    player.load();
    URL.revokeObjectURL(url);
  }
}

// Encode before requesting the first scene. The draft stores only a trimmed soundtrack.
// Work in two-second chunks so a short song can loop without allocating a second full-length PCM buffer.
export async function prepareMusic(track: CustomTrack, duration: number, signal: AbortSignal) {
  const { AudioBufferSource, BufferTarget, Mp4OutputFormat, Output, canEncodeAudio } = await import("mediabunny");
  if (!await canEncodeAudio("aac", { sampleRate, numberOfChannels: 2, bitrate })) {
    const { registerAacEncoder } = await import("@mediabunny/aac-encoder");
    registerAacEncoder();
  }
  signal.throwIfAborted();
  const decoder = new OfflineAudioContext(2, 1, sampleRate);
  const decoded = await decoder.decodeAudioData(await track.file.arrayBuffer());
  const offset = Math.round(track.start * sampleRate);
  const loop = decoded.length - offset;
  if (decoded.duration > maxSeconds + .1 || loop < sampleRate / 2 || decoded.numberOfChannels > 2) {
    throw new VideoError("badMusic");
  }

  const target = new BufferTarget();
  const output = new Output({ target, format: new Mp4OutputFormat({ fastStart: "in-memory" }) });
  const audio = new AudioBufferSource({ codec: "aac", bitrate });
  output.addAudioTrack(audio);
  await output.start();
  const frames = sampleRate * duration;
  const gain = track.volume / 100;
  try {
    for (let from = 0; from < frames; from += sampleRate * 2) {
      signal.throwIfAborted();
      const length = Math.min(sampleRate * 2, frames - from);
      const chunk = new AudioBuffer({ length, numberOfChannels: 2, sampleRate });
      for (let ch = 0; ch < 2; ch++) {
        const input = decoded.getChannelData(ch % decoded.numberOfChannels);
        const data = chunk.getChannelData(ch);
        for (let i = 0; i < length; i++) {
          const pos = from + i;
          const n = pos % loop;
          const fade = Math.min(1, n / 480, (loop - n) / 480, pos / 2400, (frames - pos) / 24000);
          data[i] = input[offset + n] * gain * fade;
        }
      }
      await audio.add(chunk);
    }
    audio.close();
    await output.finalize();
    return new Blob([target.buffer!], { type: "audio/mp4" });
  } catch (error) {
    await output.cancel();
    throw error;
  }
}
