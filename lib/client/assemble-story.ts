import { AudioBufferSource, BlobSource, CanvasSource, Input, MP4, Mp4OutputFormat, Output,
  VideoSampleSink, canEncodeAudio } from "mediabunny";
import { brandName } from "../brand";
import type { Screenplay } from "../movie";
import { movieWord } from "../movie-copy";
import { movieFile } from "./assemble-video";

const seconds = 10;
const sampleRate = 48_000;
const fps = 25;
type Read = (index: number) => Promise<Blob>;

// Render one chapter at a time so long movies never need a full-film PCM
// mix in memory. Narration and the caption share the same in/out points.
async function mix(index: number, last: boolean, score: AudioBuffer | undefined, narration: Blob | undefined) {
  const ctx = new OfflineAudioContext(2, seconds * sampleRate, sampleRate);
  const start = .65;
  let end = 9.4;
  if (narration) {
    const speech = ctx.createBufferSource();
    speech.buffer = await ctx.decodeAudioData(await narration.arrayBuffer());
    if (!speech.buffer.duration || speech.buffer.duration > 16) throw new Error("Invalid narration");
    speech.playbackRate.value = Math.max(1, speech.buffer.duration / (end - start));
    end = start + speech.buffer.duration / speech.playbackRate.value;
    const volume = ctx.createGain();
    volume.gain.value = .9;
    speech.connect(volume).connect(ctx.destination);
    speech.start(start);
  }
  if (score) {
    const source = ctx.createBufferSource();
    source.buffer = score;
    source.loop = true;
    const level = ctx.createGain();
    const base = narration ? .48 : .88;
    level.gain.setValueAtTime(index ? base : 0, 0).linearRampToValueAtTime(base, .32);
    if (narration) {
      level.gain.linearRampToValueAtTime(.15, start).setValueAtTime(.15, end).linearRampToValueAtTime(base, end + .35);
    }
    if (last) level.gain.linearRampToValueAtTime(0, seconds);
    source.connect(level).connect(ctx.destination);
    source.start(0, index * seconds % score.duration);
    // A soft two-note cue opens and closes the score. Keep silent films silent.
    if (!index || last) {
      for (const [i, hz] of (last ? [660, 440] : [440, 660]).entries()) {
        const tone = ctx.createOscillator();
        const gain = ctx.createGain();
        const when = (last ? 9.35 : .05) + i * .14;
        tone.frequency.value = hz;
        gain.gain.setValueAtTime(0, when).linearRampToValueAtTime(.033, when + .02).exponentialRampToValueAtTime(.0001, when + .42);
        tone.connect(gain).connect(ctx.destination);
        tone.start(when);
        tone.stop(when + .45);
      }
    }
  }
  return { audio: await ctx.startRendering(), start, end };
}

function label(ctx: CanvasRenderingContext2D, text: string, y: number, heading = false) {
  const { width, height } = ctx.canvas;
  const size = Math.round(Math.min(width, height) * (heading ? .055 : .042));
  const lineHeight = size * 1.25;
  const max = width * .84;
  ctx.font = (heading ? "bold " : "600 ") + size + "px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const rows: string[] = [];
  let row = "";
  for (const word of text.split(/\s+/u)) {
    const next = row ? row + " " + word : word;
    if (row && ctx.measureText(next).width > max) { rows.push(row); row = word; }
    else row = next;
  }
  rows.push(row);
  const w = Math.min(max, Math.max(...rows.map(line => ctx.measureText(line).width))) + size;
  const h = (rows.length + .5) * lineHeight;
  const center = Math.max(h / 2 + 25, Math.min(y * height, height - h / 2 - 25));
  ctx.fillStyle = "rgba(22,13,22,.81)";
  ctx.beginPath();
  ctx.roundRect((width - w) / 2, center - h / 2, w, h, size * .28);
  ctx.fill();
  ctx.fillStyle = heading ? "#ffe6ae" : "#fff";
  rows.forEach((line, i) => ctx.fillText(line, width / 2, center + (i - (rows.length - 1) / 2) * lineHeight, max));
}

function open(blob: Blob) {
  return new Input({ formats: [MP4], source: new BlobSource(blob) });
}

export async function assembleStory(script: Screenplay, count: number, read: Read, voice: Read, music: Blob | null, signal: AbortSignal) {
  if (count < 1 || count > script.lines.length || ![3, 6, 12].includes(script.lines.length)) throw new Error("Invalid chapters");
  const narrated = script.voice !== "off";
  const canvas = document.createElement("canvas");
  // Probing dimensions must not download a second copy of a private scene.
  let opening: Blob | undefined = await read(0);
  const first = open(opening);
  try {
    const track = await first.getPrimaryVideoTrack();
    if (!track) throw new Error("Missing video");
    const landscape = script.framing === "16:9" || (script.framing !== "9:16" &&
      await track.getDisplayWidth() >= await track.getDisplayHeight());
    canvas.width = landscape ? 1920 : 1080;
    canvas.height = landscape ? 1080 : 1920;
  } finally { first.dispose(); }
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas unavailable");
  const score = music ? await new OfflineAudioContext(2, 1, sampleRate).decodeAudioData(await music.arrayBuffer()) : undefined;
  const file = movieFile();
  const output = new Output({ target: file.target, format: new Mp4OutputFormat({ fastStart: "reserve" }) });
  const video = new CanvasSource(canvas, { codec: "avc", bitrate: 8_000_000, keyFrameInterval: 2 });
  output.addVideoTrack(video, { frameRate: fps, maximumPacketCount: count * seconds * fps + 1 });
  const audioOptions = { sampleRate, numberOfChannels: 2, bitrate: 160_000 };
  if ((score || narrated) && !await canEncodeAudio("aac", audioOptions)) {
    (await import("@mediabunny/aac-encoder")).registerAacEncoder();
  }
  const audio = score || narrated ? new AudioBufferSource({ codec: "aac", bitrate: audioOptions.bitrate }) : undefined;
  if (audio) output.addAudioTrack(audio, { maximumPacketCount: count * seconds * 50 });
  await output.start();
  try {
    for (let i = 0; i < count; i++) {
      signal.throwIfAborted();
      const final = i === script.lines.length - 1;
      const mixdown = audio ? await mix(i, final, score, narrated ? await voice(i) : undefined) : undefined;
      const input = open(opening ?? await read(i));
      opening = undefined;
      try {
        const track = await input.getPrimaryVideoTrack();
        if (!track) throw new Error("Missing scene");
        const start = await track.getFirstTimestamp();
        const length = await track.computeDuration() - start;
        if (Math.abs(length - seconds) > 1) throw new Error("Unexpected shot length");
        const times = Array.from({ length: seconds * fps }, (_, frame) => start + frame * length / (seconds * fps));
        let frame = 0;
        for await (const sample of new VideoSampleSink(track).samplesAtTimestamps(times)) {
          if (!sample) throw new Error("Missing frame");
          const time = frame++ / fps;
          try {
            signal.throwIfAborted();
            const scale = Math.min(canvas.width / sample.displayWidth, canvas.height / sample.displayHeight);
            const w = sample.displayWidth * scale;
            const h = sample.displayHeight * scale;
            ctx.fillStyle = "#170f19";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            sample.draw(ctx, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
          } finally { sample.close(); }
          const fade = Math.min(script.continuous && i > 0 ? seconds : time,
            script.continuous && !final ? seconds : seconds - time);
          if (fade < .25) {
            ctx.fillStyle = "rgba(20,12,22," + (1 - fade / .25) + ")";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          if (i === 0 && time > .15 && time < 3.5) label(ctx, script.star ? script.title + " · " + script.star : script.title, .16, true);
          if (script.subtitles && time >= (mixdown?.start ?? .65) - .1 && time <= Math.max(4.5, (mixdown?.end ?? 9.4) + .25))
            label(ctx, script.lines[i], .83);
          if (final && time >= 7.8) label(ctx, movieWord(script.locale, "end") + " · " + brandName +
            (narrated ? " · " + movieWord(script.locale, "credit") : ""), .16, true);
          await video.add(i * seconds + time, 1 / fps);
        }
        if (frame !== times.length) throw new Error("Incomplete scene");
        if (audio && mixdown) await audio.add(mixdown.audio);
      } finally { input.dispose(); }
    }
    video.close();
    audio?.close();
    await output.finalize();
    return file.result();
  } catch (error) {
    await output.cancel();
    throw error;
  } finally {
    canvas.width = canvas.height = 0;
  }
}
