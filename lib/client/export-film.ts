import { AudioBufferSource, BufferTarget, CanvasSource, canEncodeAudio, canEncodeVideo, Mp4OutputFormat, Output, WebMOutputFormat } from "mediabunny";
import { dimensions, drawFrame, secondsFor, type Film } from "./film";

const fps = 24;
const sampleRate = 48000;

// An original, locally synthesized score. Each 3-second phrase follows a photo change.
function soundtrack(style: Film["music"], duration: number) {
  const buffer = new AudioBuffer({ numberOfChannels: 1, length: sampleRate * duration, sampleRate });
  const pcm = buffer.getChannelData(0);
  const gentle = style === "gentle";
  const chords = [[60, 64, 67, 74], [57, 60, 64, 72], [53, 57, 60, 67], [55, 59, 62, 69]];
  const tune = gentle ? [2, 1, 0, 3, 2, 1] : [0, 2, 1, 2, 3, 2, 1, 2, 0, 1, 2, 1];
  function note(start: number, midi: number, seconds: number, gain: number) {
    const step = Math.PI * 2 * 440 * Math.pow(2, (midi - 69) / 12) / sampleRate;
    const first = Math.round(start * sampleRate);
    const length = Math.min(pcm.length - first, Math.round(seconds * sampleRate));
    for (let i = 0; i < length; i++) {
      const phase = step * i;
      const wave = Math.sin(phase) + .22 * Math.sin(phase * 2.002) + .09 * Math.sin(phase * 3);
      const envelope = Math.min(1, i / (gentle ? 2200 : 400), (length - i) / 1600) * Math.exp(-4 * i / length);
      pcm[first + i] += gain * envelope * wave;
    }
  }
  for (let start = 0; start < duration; start += 3) {
    const chord = chords[start + 3 === duration ? 0 : (start / 3) % chords.length];
    note(start, chord[0] - 12, 2.8, .19);
    chord.slice(0, 3).forEach((pitch, i) => note(start + i * .052, pitch, 2.7, .065));
    tune.forEach((index, i) => {
      const time = start + i * (3 / tune.length);
      if (time > duration - 1) return;
      note(time, time === duration - 1 ? 72 : chord[index] + 12, gentle ? 1.7 : .84, i % 2 ? .09 : .15);
    });
  }
  return buffer;
}

export async function exportFilm(film: Film, signal: AbortSignal, progress: (percent: number) => void) {
  const canvas = document.createElement("canvas");
  const size = dimensions(film.format);
  Object.assign(canvas, size);
  const duration = secondsFor(film.photos.length);
  const music = film.music !== "silent";
  const config = { sampleRate, numberOfChannels: 1 };
  const mp4 = await canEncodeVideo("avc", size) && (!music || await canEncodeAudio("aac", config));
  if (!mp4 && (!await canEncodeVideo("vp8", size) || (music && !await canEncodeAudio("opus", config)))) {
    throw new Error("unsupported");
  }
  signal.throwIfAborted();
  const target = new BufferTarget();
  const output = new Output({ format: mp4 ? new Mp4OutputFormat({ fastStart: "in-memory" }) : new WebMOutputFormat(), target });
  const video = new CanvasSource(canvas, { codec: mp4 ? "avc" : "vp8", bitrate: 3_500_000, keyFrameInterval: 1 });
  output.addVideoTrack(video, { frameRate: fps });
  const audio = music ? new AudioBufferSource({ codec: mp4 ? "aac" : "opus", bitrate: 96000 }) : null;
  if (audio) output.addAudioTrack(audio);
  try {
    await document.fonts.ready;
    await output.start();
    if (audio) {
      await audio.add(soundtrack(film.music, duration));
      audio.close();
    }
    for (let frame = 0; frame < duration * fps; frame++) {
      signal.throwIfAborted();
      drawFrame(canvas, film, frame / fps);
      await video.add(frame / fps, 1 / fps);
      if (frame % 6 === 0) {
        progress(Math.floor(100 * frame / (fps * duration)));
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
    video.close();
    await output.finalize();
    signal.throwIfAborted();
    if (!target.buffer?.byteLength) throw new Error("empty");
    const extension = mp4 ? "mp4" : "webm";
    return { blob: new Blob([target.buffer], { type: "video/" + extension }), extension };
  } catch (error) {
    if (output.state === "started") await output.cancel().catch(() => undefined);
    throw error;
  } finally {
    canvas.width = canvas.height = 0;
  }
}
