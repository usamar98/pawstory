// node scripts/render-occasion-previews.mjs <folder of licensed ID.mp4 files> [story IDs]
// See public/licenses/story-footage.md. Only FFmpeg, the original footage and
// the existing scores are needed. The stills and localized voice tracks are
// independent editorial assets and are deliberately preserved on a re-cut.
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { ALL_FORMATS, FilePathSource, Input } from "mediabunny";
import { tsImport } from "tsx/esm/api";

const { films } = await tsImport("../lib/occasion-films.ts", import.meta.url);
const [root, ...only] = process.argv.slice(2);
if (!root) throw new Error("Provide the folder containing the licensed source footage.");

// Score, music in-point, dog timeline, cat timeline. Every cut is in frames
// to avoid accumulating fractional seconds against the five spoken beats.
const frames = [90, 54, 84, 60, 108, 72, 72, 72, 108];
const edits = {
  cake: ["playful", 0, [41691000, 5111, 41691000, 5101, 41691000, 5108, 41691000, 5111, 41691000], [4013641, 5111, 4013641, 5101, 4013641, 5108, 4013641, 5111, 4013641]],
  balloon: ["disco", 24, [5729496, 5101, 5101, 5729496, 5108, 5101, 5101, 5729496, 5111], [37063870, 5101, 37063870, 5108, 37063870, 5101, 5101, 37063870, 5111]],
  gift: ["lofi", 51, [6543228, 6274630, 8997513, 6543228, 6274630, 10862133, 6274630, 6543228, 5101], [36575139, 6274630, 8997513, 5495527, 6274630, 10862133, 36575139, 6274630, 36575139]],
  candle: ["gentle", 6, [5102, 1551, 1187, 5102, 1551, 4108, 1551, 5101, 5111], [5102, 1538, 1187, 5102, 1545, 4108, 1538, 5101, 5111]],
  hat: ["playful", 36, [5729473, 5101, 5108, 5729473, 5102, 5729473, 5108, 5101, 5729473], [4103, 5101, 5108, 4103, 5102, 4103, 5108, 5101, 4103]],
  confetti: ["disco", 78, [5101, 1211, 5108, 1211, 4408, 1211, 5101, 4408, 1211], [17558945, 5108, 5101, 17558945, 4408, 17558945, 5101, 5101, 17558945]],
  butterfly: ["gentle", 0, [1560, 1187, 4276, 1552, 4088, 1560, 4276, 1187, 1560], [31973912, 1187, 4276, 31973912, 4088, 31973912, 4276, 1187, 31973912]],
  stars: ["lullaby", 24, [576, 1704, 576, 1610, 4081, 576, 1610, 1704, 576], [29959063, 1704, 29959063, 1610, 4081, 29959063, 1610, 1704, 29959063]],
  flower: ["gentle", 51, [1187, 8115120, 4088, 8115120, 1187, 8115120, 1187, 10862133, 8115120], [1187, 5478165, 4088, 5478165, 1187, 5478165, 1187, 10862133, 1187]],
  rainbow: ["gentle", 6, [1494, 12963736, 12671132, 1494, 20218494, 12671132, 1494, 12963736, 1494], [35378358, 12963736, 12671132, 35378358, 20218494, 12671132, 35378358, 12963736, 35378358]],
  sunset: ["lullaby", 36, [18227692, 1187, 18227692, 4081, 1704, 18227692, 1610, 1704, 18227692], [10002045, 1187, 10002045, 4081, 1704, 10002045, 1610, 1704, 10002045]],
  heart: ["gentle", 78, [1478, 1187, 1478, 8997513, 1478, 10862133, 1187, 1478, 1187], [1778, 1187, 1778, 8997513, 1778, 10862133, 1187, 1778, 1778]],
  home: ["gentle", 0, [10361, 14163974, 10365, 1187, 10361, 10365, 10361, 1187, 10361], [13825391, 1187, 13825391, 14163974, 13825391, 1187, 10862133, 13825391, 13825391]],
  key: ["playful", 24, [550, 10862133, 4108, 550, 10862133, 550, 1187, 1704, 550], [7691946, 10862133, 4108, 7691946, 10862133, 5495527, 7691946, 1704, 7691946]],
  ball: ["playful", 51, [853747, 1210, 853747, 1210, 853747, 4408, 853747, 1210, 853747], [1779, 10436522, 1779, 10436522, 1779, 4408, 1779, 10436522, 1779]],
  map: ["lofi", 6, [14163974, 1668, 10862133, 14163974, 1668, 1187, 14163974, 1668, 4108], [14163974, 15800326, 10862133, 14163974, 15800326, 1187, 14163974, 15800326, 4108]],
  ribbon: ["gentle", 36, [1496, 6274630, 10862133, 1496, 6274630, 1496, 1187, 6274630, 1496], [1535, 6274630, 10862133, 1535, 6274630, 1535, 1187, 6274630, 1535]],
  sun: ["lofi", 78, [1476, 1187, 1476, 14163974, 1476, 1187, 1476, 1704, 1478], [1187, 15267625, 1187, 15267625, 4088, 15267625, 1187, 1704, 15267625]],
  letter: ["lofi", 0, [1552, 8997513, 1559, 10862133, 1552, 8997513, 1559, 8997513, 1552], [4807146, 8997513, 4807146, 10862133, 4807146, 8997513, 4807146, 8997513, 4807146]],
  duck: ["adventure", 24, [1551, 10396194, 4958921, 1551, 3300, 1551, 10396194, 3300, 1551], [22732, 10396194, 4958921, 22732, 3300, 22732, 10396194, 3300, 4958921]],
  kite: ["adventure", 51, [856975, 1552, 30091872, 1550, 856975, 1557, 1556, 856975, 1552], [30091872, 1779, 856975, 1779, 856975, 30091872, 1779, 856975, 1779]],
  bubble: ["playful", 6, [1665, 16573216, 178, 1665, 20218494, 1665, 16573216, 178, 1665], [16573216, 15024232, 178, 15267625, 20218494, 15024232, 16573216, 20218494, 15267625]],
  leaf: ["playful", 36, [14163974, 10361, 10365, 1187, 14163974, 10361, 1187, 14163974, 10361], [14163974, 3116737, 1187, 3116737, 14163974, 3116737, 1187, 14163974, 3116737]],
  bone: ["lofi", 78, [1479, 10862133, 1479, 14163974, 1479, 10862133, 1479, 4408, 1479], [10436522, 10862133, 10436522, 5495527, 10436522, 10862133, 10436522, 4408, 10436522]],
  pumpkin: ["playful", 0, [7516660, 33884, 3147, 7516660, 33882, 7516660, 6256312, 33884, 7516660], [5693809, 33884, 3147, 5693809, 33882, 5693809, 6256312, 33884, 5693809]],
  ghost: ["lullaby", 24, [4433, 1209, 6256312, 1209, 3147, 1209, 4433, 4108, 1209], [4433, 13925467, 6256312, 13925467, 3147, 13925467, 4433, 4108, 13925467]],
  witch: ["playful", 51, [1212, 33882, 4408, 33884, 20218494, 1212, 33882, 4408, 1212], [34373763, 33882, 4408, 34373763, 20218494, 33882, 34373763, 4408, 34373763]],
  bat: ["adventure", 6, [4148339, 1548, 4081, 1548, 8294047, 1548, 4148339, 4433, 1548], [4148339, 1537, 4081, 1546, 8294047, 1537, 4148339, 4433, 1546]],
  moon: ["adventure", 36, [1555, 3147, 6256312, 1549, 4305, 1555, 4108, 33884, 1555], [1546, 3147, 6256312, 1537, 4305, 1539, 4108, 33884, 1546]],
  lantern: ["gentle", 78, [6256312, 550, 33882, 550, 33884, 6256312, 550, 4108, 550], [6256312, 1541, 33882, 1546, 33884, 6256312, 1541, 4108, 1540]],
  rocket: ["adventure", 0, [1549, 1610, 4038, 1555, 4081, 4408, 1549, 4038, 1610], [6131504, 1610, 4038, 6131504, 4081, 4408, 6131504, 4038, 1610]],
  treasure: ["playful", 24, [10355, 10862133, 10355, 14163974, 6274630, 10355, 4408, 6274630, 10355], [3116737, 10862133, 3116737, 14163974, 6274630, 3116737, 4408, 6274630, 3116737]],
  cape: ["adventure", 51, [1556, 14163974, 4408, 1553, 1559, 1556, 1553, 1187, 1559], [5544179, 14163974, 4408, 5544179, 16573216, 5544179, 4408, 1187, 5544179]],
  crown: ["playful", 6, [1550, 4108, 1550, 5108, 4108, 1550, 1556, 4108, 1550], [4103, 4108, 4103, 5108, 4108, 4103, 4408, 4108, 4102]],
  boat: ["adventure", 36, [8928511, 10665038, 15011671, 18914444, 15011671, 8928511, 15011671, 18914444, 10665038], [8928511, 35378358, 15011671, 35378358, 15011671, 8928511, 35378358, 15011671, 35378358]],
  snow: ["playful", 78, [3352, 6424140, 10752690, 6424140, 3352, 6424140, 10752690, 3352, 10752690], [3352, 30546879, 14886038, 30546879, 3352, 14886038, 3352, 30546879, 14886038]],
};

// Portrait framing, as a fraction of the available pan along each axis.
const x = {550:.64,576:.69,1187:.43,1209:.34,1478:.44,1496:.32,1535:.32,1537:.62,1540:.76,1541:.51,1546:.36,1551:.43,1552:.46,1556:.58,1557:.32,1560:.51,1779:.25,4108:.25,4839:.2,10355:.25,10361:.39,33884:.5,4013641:.44,5693809:.1,6256312:.34,8115120:.28,4807146:.49,13825391:.38,10436522:.52,14886038:.44,35378358:.5,36575139:.45,37063870:.52,1549:.48,1550:.61,856975:.4,4088:.42,4103:.48,1538:.55,1539:.36,1778:.52,1210:.24,1212:.61,853747:.70,22732:.4,10365:.43,1545:.57};
const y = {41691000:.70,5729496:.54,5729473:.10,6543228:.62,5693809:.4,15024232:.64,29959063:.52,15800326:.63,10665038:.6,7516660:.53,6131504:.67,5544179:.58,36575139:.63,17558945:.66,14886038:.57,1548:.32,34373763:.98,1211:1,37063870:.81};
const usable = { 1212:.46, 1211:.61, 22732:.68, 1539:.56, 1557:.8 };
const solo = { 1491:.7, 1549:.57, 1557:.38, 30091872:.67, 10752690:.6, 18914444:.24, 4108:.35 };
const lengths = new Map();
async function duration(id, file) {
  if (!lengths.has(id)) {
    const input = new Input({ formats: ALL_FORMATS, source: new FilePathSource(file) });
    try { lengths.set(id, (await input.computeDuration() - .13) * (usable[id] ?? 1)); }
    finally { input.dispose(); }
  }
  return lengths.get(id);
}

const round = value => value.toFixed(5);
async function edit(story, species, clips, music, offset) {
  if (clips.length !== frames.length) throw new Error("Invalid timeline for " + story);
  const args = ["-nostdin", "-loglevel", "error", "-y", "-filter_complex_threads", "1"];
  const tracks = [];
  for (const [i, id] of clips.entries()) {
    const file = join(root, id + ".mp4");
    const length = await duration(id, file);
    // Split a recurring source into consecutive non-overlapping takes.
    // Spread cuts across longer originals and slow down shorter originals.
    const takes = clips.map((value, j) => value === id ? frames[j] / 24 : 0);
    const sum = (a, b) => a + b;
    const total = takes.reduce(sum, 0);
    const previous = takes.slice(0, i);
    const elapsed = previous.reduce(sum, 0);
    const speed = Math.min(1, length / total);
    const spare = Math.max(0, length - speed * total);
    const fraction = total === takes[i] ? (solo[id] ?? .4) : elapsed / (total - takes[i]);
    const pan = id === 10365 && story === "leaf";
    const start = pan ? 2.5 : .03 + elapsed * speed + spare * (id === 1211 ? .15 + .85 * fraction : fraction);
    args.push("-threads", "1", "-ss", round(start), "-t", round(takes[i] * speed + .021), "-i", file);

    const closer = previous.filter(Boolean).length % 2;
    const zoom = [6424140, 10752690].includes(id) ? 1.42 : id === 10365 ? 1.12 : closer ? 1.13 : 1;
    const cx = pan ? "(1-0.91*t/3.5)" : x[id] ?? .5;
    const cy = id === 10365 ? 1 : y[id] ?? (closer ? .43 : .5);
    const size = "trunc(min(iw\\,ih*0.75)/" + zoom + "/6)";
    const light = [5693809, 1539, 15024232].includes(id) ? ",eq=gamma=1.6:brightness=0.025" : "";
    tracks.push(`[${i}:v]setpts=(PTS-STARTPTS)/${round(speed)},fps=24,crop=${size}*6:${size}*8:(iw-ow)*${cx}:(ih-oh)*${cy}${light}` +
      `,scale=480:640:flags=bicubic,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop_duration=0.35,trim=end_frame=${frames[i]},setpts=N/(24*TB)[v${i}]`);
  }
  args.push("-ss", String(offset), "-t", "30.1", "-i", join("public", "music", music + ".m4a"));
  tracks.push(frames.map((_, i) => "[v" + i + "]").join("") +
    "concat=n=9:v=1:a=0,eq=contrast=1.022:saturation=1.055,fade=in:d=0.2,fade=out:st=29.33:d=0.67[out]");
  tracks.push("[9:a]volume=-10dB,afade=in:d=0.8,afade=out:st=28:d=2,apad,atrim=end=30[a]");
  const directory = join("public", "teasers", species);
  mkdirSync(directory, { recursive: true });
  execFileSync(process.env.FFMPEG_PATH || "ffmpeg", [
    ...args, "-filter_complex", tracks.join(";"), "-map", "[out]", "-map", "[a]", "-t", "30", "-r", "24",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-maxrate", "730k", "-bufsize", "1100k",
    "-profile:v", "high", "-level:v", "3.1", "-g", "48", "-pix_fmt", "yuv420p", "-threads", "2",
    "-movflags", "+faststart", "-c:a", "aac", "-b:a", "64k", "-ac", "2", "-ar", "44100", "-map_metadata", "-1",
    join(directory, story + ".mp4"),
  ], { stdio: "inherit" });
}

for (const { id } of films) {
  if (only.length && !only.includes(id)) continue;
  const [music, offset, dog, cat] = edits[id];
  await edit(id, "dog", dog, music, offset);
  await edit(id, "cat", cat, music, offset);
}
