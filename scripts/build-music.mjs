// Render two original instrumental scores once, offline. Visitors only need MP4 playback.
// The full scores resolve every 30 seconds so each supported duration ends on a cadence.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";

async function render({ gentle, seconds }) {
  const { AudioBufferSource, BufferTarget, Mp4OutputFormat, Output } = await import("/mediabunny.mjs");
  const rate = 48000;
  const buffer = new AudioBuffer({ numberOfChannels: 2, length: seconds * rate, sampleRate: rate });
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  const tau = Math.PI * 2;
  let seed = gentle ? 8821 : 5613;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;

  // A plucked bass, soft felt keys, mallets and a quiet sustained bed.
  function play(kind, time, key, length, velocity, pan = 0) {
    const at = Math.round(time * rate);
    const count = Math.min(left.length - at, Math.round(length * rate));
    const step = tau * 440 * 2 ** ((key - 69) / 12) / rate;
    const attack = (kind === "pad" ? .32 : kind === "keys" ? .012 : .004) * rate;
    const decay = Math.exp(-(kind === "pad" ? .45 : kind === "keys" ? 3.7 : 5.4) / count);
    const l = velocity * Math.sqrt(1 - pan), r = velocity * Math.sqrt(1 + pan);
    let amp = 1;
    for (let i = 0; i < count; i++) {
      const phase = step * i;
      const env = amp * Math.min(1, i / attack, (count - i) / (.085 * rate));
      let wave = Math.sin(phase);
      if (kind === "pad") wave = .62 * wave + .38 * Math.sin(phase * 1.005);
      else if (kind === "bell") wave += .3 * amp * Math.sin(phase * 3.005) + .16 * amp * amp * Math.sin(phase * 5.08);
      else if (kind === "bass") wave += .22 * Math.sin(phase * 2);
      else wave += .28 * amp * Math.sin(phase * 2.002) + .11 * amp * Math.sin(phase * 3.006);
      left[at+i] += env * l * wave;
      right[at+i] += env * r * wave;
      amp *= decay;
    }
  }
  function beat(time, type, gain) {
    const at = Math.round(rate * time);
    let previous = 0;
    for (let i = 0; i < rate * .22 && i + at < left.length; i++) {
      const t = i / rate;
      const noise = random() * 2 - 1;
      const sample = type === "kick"
        ? Math.sin(tau * (56 * t + 1.5 * (1 - Math.exp(-52 * t)))) * Math.exp(-24 * t)
        : (noise - previous) * Math.exp(-(type === "snap" ? 40 : 87) * t);
      previous = noise;
      const v = gain * Math.min(1, i / 90) * sample;
      left[at+i] += v;
      right[at+i] += .9 * v;
    }
  }
  const chords = [
    [48, 60, 64, 67, 74], [43, 59, 62, 67, 69], [45, 60, 64, 69, 72],
    [41, 57, 60, 65, 67], [38, 57, 62, 65, 69], [40, 59, 64, 67, 71],
  ];
  const phrases = [
    [0, 1, 2, 3, 0, 4, 1, 0], [3, 0, 4, 1, 2, 3, 1, 0], [2, 5, 3, 0, 4, 2, 1, 0],
    [0, 5, 3, 1, 4, 3, 1, 0], [3, 2, 4, 1, 0, 3, 1, 0], [0, 1, 2, 5, 3, 4, 1, 0],
  ];
  const melody = [[2,3,4,3,2], [3,2,1,2,3], [1,2,3,4,2], [3,4,2,1,3], [4,3,1,3,2], [2,1,3,2,4]];
  for (let section = 0; section < seconds / 30; section++) {
    const short = seconds === 5;
    const step = short ? .625 : .46875;
    const pattern = short ? [3, 1, 0, 0] : phrases[section];
    const bars = short ? 4 : 16;
    const transpose = gentle ? 2 : 0;
    for (let bar = 0; bar < bars; bar++) {
      const start = section * 30 + bar * step * (short ? 2 : 4);
      const barTime = step * (short ? 2 : 4);
      const ending = bar === bars - 1;
      const chord = chords[pattern[short ? bar : Math.floor(bar / 2)]].map(k => k + transpose);
      const motif = melody[(section + Math.floor(bar / 2)) % melody.length];
      play("bass", start, chord[0] - 12, barTime, .105);
      for (let k = 1; k <= 3; k++) {
        play("pad", start, chord[k] - 12, barTime * 1.15, .021, .45 * (k - 2));
        play("keys", start + .035 * k, chord[k], barTime * .96, .048, .32 * (k - 2));
      }
      if (ending) {
        play("bell", start + .14, chord[1] + 12, barTime * .86, .083, .15);
        continue;
      }
      if (gentle) {
        [0, 1.5, 2.5].forEach((when,k) => {
          if (short && k === 2) return;
          play("keys", start + when * step, chord[motif[(k + bar) % 5]] + (k === 0 ? 12 : 0), 1.6, .063, .22 - k * .18);
        });
        if (bar % 4 === 2) play("bell", start + step, chord[4] + 12, 1.55, .034, -.22);
      } else {
        const rhythm = bar % 2 ? [0, .75, 1.5, 3] : [0, 1, 1.5, 2.5, 3.5];
        rhythm.forEach((when,k) => {
          if (short && when >= 2) return;
          play(k === 0 || k === 3 ? "bell" : "keys", start + when * step, chord[motif[k]] + (k % 3 === 0 ? 12 : 0),
            k === 0 ? .79 : .51, k === 0 ? .074 : .053, k % 2 ? -.21 : .18);
        });
        if (!short) {
          play("bass", start + 2.5 * step, chord[0] - 5, .57, .073);
          beat(start, "kick", .07);
          beat(start + 2 * step, "snap", .035);
          for (let i = 1; i <= 7; i += 2) beat(start + step * i / 2, "brush", .016);
        }
      }
    }
  }
  // Short cross-channel reflections. Fade the last notes before each possible edit.
  for (let i = 0; i < left.length; i++) {
    if (i > 6401) {
      left[i] += right[i - 6401] * .135;
      right[i] += left[i - 4939] * .145;
    }
    const within = (i / rate) % Math.min(30, seconds);
    const fade = Math.min(1, within * 18, (Math.min(30, seconds) - within) * 2.6);
    left[i] = Math.tanh(left[i] * 2.35) * fade * .88;
    right[i] = Math.tanh(right[i] * 2.35) * fade * .88;
  }
  const target = new BufferTarget();
  const out = new Output({ target, format: new Mp4OutputFormat({ fastStart: "in-memory" }) });
  const audio = new AudioBufferSource({ codec: "aac", bitrate: 128000 });
  out.addAudioTrack(audio);
  await out.start();
  await audio.add(buffer);
  audio.close();
  await out.finalize();
  const blob = new Blob([target.buffer], { type: "audio/mp4" });
  return new Promise((resolve,reject)=>{
    const file = new FileReader();
    file.onload = () => resolve(file.result.split(",")[1]);
    file.onerror = reject;
    file.readAsDataURL(blob);
  });
}

const browser = await chromium.launch({executablePath:process.env.PAWSTORY_BROWSER_PATH || undefined, headless:true});
try {
  const page = await browser.newPage();
  await page.route("**/*", async route => new URL(route.request().url()).pathname === "/mediabunny.mjs"
    ? route.fulfill({ contentType:"text/javascript", body:await readFile("node_modules/mediabunny/dist/bundles/mediabunny.mjs") })
    : route.fulfill({contentType:"text/html",body:"<body></body>"}));
  await page.goto("https://score.test");
  await mkdir("public/music", { recursive:true });
  for (const style of ["playful", "gentle"]) for (const seconds of [5, 180]) {
    const audio = await page.evaluate(render, { gentle:style === "gentle", seconds });
    const file = "public/music/" + style + (seconds === 5 ? "-short" : "") + ".m4a";
    await writeFile(file, Buffer.from(audio, "base64"));
    console.log(file, seconds);
  }
} finally { await browser.close(); }
