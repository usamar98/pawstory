// Editorial source files stay outside the application. See public/licenses/story-footage.md.
// Run with node scripts/render-occasion-previews.mjs <folder-with-licensed-ID.mp4-files> [story IDs].
// FFmpeg with x264, WebP and AAC is only needed for re-editing these static files.
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { tsImport } from "tsx/esm/api";

const { films } = await tsImport("../lib/occasion-films.ts", import.meta.url);
const [root, ...only] = process.argv.slice(2);
if (!root) throw new Error("Provide the folder containing the licensed source footage.");
const ff = (...args) => execFileSync(process.env.FFMPEG_PATH || "ffmpeg", [
  "-nostdin", "-loglevel", "error", "-y", "-filter_complex_threads", "2", ...args.map(String)
], { stdio: "inherit" });

// The first and last shots share a pet. Cutaways give the story context.
// Clip tuples are [source ID, in-point in seconds, subject X, subject Y, zoom, end X].
// The last number in each row selects the pet frame to use as the card cover.
const cuts = {
  //                          Dog                     Cat                   Cutaway           Score          Poster
  cake:      [[41691000,3,.5,.74,1.23], [4013641,2],                      [5111,5],          "playful", .55],
  balloon:   [[5729496,2.5,.5,.65],     [37063870,0,.46,.82,1.63],                     [5101,5],          "disco", [3.8,.12]],
  gift:      [[6543228,.5],             [36575139,0,.38],                 [6274630,1],       "playful", .55],
  candle:    [[1551,3,.49],             [1538,5,.60],                     [5102,4],          "lullaby", 3.25],
  hat:       [[5729473,1],              [4103,3,.38,.55,1.36],            [5108,1],          "playful", 1],
  confetti:  [[1211,9,.45,.46,1.12],    [17558945,1.6],                   [5101,10],         "disco", .6],
  butterfly: [[1560,4,.5],              [31973912,7,.51,.46,1.15],        [4276,5.5],        "gentle", .4],
  stars:     [[576,1,.64],              [29959063,1],                     [1610,6],          "lullaby", .42],
  flower:    [[8115120,.2,.22],         [5478165,10,.4,.55,1.07],                  [1187,7],          "gentle", 1.1],
  rainbow:   [[1494,0,.44,.5,1,.5],             [35378358,3],                      [12671132,3,.45],      "lullaby", [.12,1]],
  sunset:    [[18227692,4,.5,.57],      [10002045,.5,.47],               [1704,3],          "gentle", 4.2],
  heart:     [[1478,5,.51],             [1778,3,.61],                     [1187,14],         "gentle", .7],
  home:      [[10361,.7,.48],           [13825391,5,.55],                 [1187,1.3],        "gentle", 1],
  key:       [[550,2.5,.67,.53,1.25,.6],     [7691946,9.3,.5,.47,1.45],                      [10862133,1],      "adventure", 1],
  ball:      [[853747,5,.68,.56,1.4],   [1779,1,.35],                     [4408,1],          "playful", 1.3],
  map:       [[1668,12,.58],             [15800326,2.6,.60],               [14163974,5],      "adventure", [4.5,3.9]],
  ribbon:    [[1496,3,.32],             [1535,1,.30],                     [6274630,2],       "lofi", .5],
  sun:       [[1476,.2,.46,.5,1,.36],   [15267625,3,.50],                 [1187,3],          "gentle", 1.5],
  letter:    [[1552,1,.42],             [4807146,7.5,.60],                  [8997513,1],       "gentle", .65],
  duck:      [[1551,7.55,.52],   [22732,.5,.42],                  [10396194,.1],     "playful", [.95,.7]],
  kite:      [[1557,2.6,.24,.51,1,.47],   [1779,10,.36,.5,1,.49],                     [856975,2],        "adventure", 3.55],
  bubble:    [[1665,1,.5],              [15024232,1,.48],                      [16573216,2],      "disco", 1.12],
  leaf:      [[10365,2.5,.94,.77,1.4,.07],[3116737,17,.29],               [14163974,2],      "playful", [3.06,1.35]],
  bone:      [[1479,5,.49,.54,1.15],    [10436522,6,.58,.55,1.3],         [4408,3],          "lofi", .7],
  pumpkin:   [[7516660,1,.5,.56],       [5693809,1,.23],                  [33884,.7],        "adventure", .52],
  ghost:     [[1209,1,.47],             [13925467,10,.50],                [4433,11],         "lullaby", .85],
  witch:     [[1212,4.5,.62,.44,1,.46],           [34373763,.1,.5,.59],              [33882,2],         "playful", 1],
  bat:       [[1548,1],                 [1537,0,.5],                      [4148339,1],       "adventure", 1.4],
  moon:      [[1555,4],                 [1539,.15,.56],                    [3147,3.5],        "lofi", .5],
  lantern:   [[550,8,.50],              [1541,3,.5,.47],                  [6256312,2],       "adventure", 1.27],
  rocket:    [[1549,6,.45,.47,1,.51],   [6131504,2,.48,.9,1.45],               [4038,.5],         "adventure", [3.9,.76]],
  treasure:  [[10355,4,.30],             [3116737,3,.52,.5,1.18],                    [6274630,.2],      "playful", .5],
  cape:      [[1556,5,.64],             [5544179,1.5,.5,.6],             [4408,.1],         "adventure", [.55,.21]],
  crown:     [[1550,5,.6],              [4103,9,.45,.51,1.4],             [4108,3],          "lofi", 1.04],
  boat:      [[10665038,0,.5,.67],      [35378358,8],                      [15011671,1],      "adventure", .6],
  snow:      [[6424140,4,.46,.58,1.14,.5], [30546879,1],                     [3352,1],          "lullaby", [4.38,3.85]],
};

// Keep native motion and reframe around the subject. Don't use any source audio.
function input([id, start]) {
  return ["-ss", start, "-threads", "2", "-i", join(root, id+".mp4")];
}
function portrait([,,x=.5,y=.5,zoom=1,end=x]) {
  const focus = x + "+("+(end-x)+")*min(t/3.5,1)";
  return "fps=24,scale="+Math.round(432*zoom)+":"+Math.round(576*zoom)+
    ":force_original_aspect_ratio=increase:force_divisible_by=2,crop=432:576:'iw*("+focus+")-216':ih*"+y+
    "-288,setsar=1,format=yuv420p,eq=saturation=1.12:brightness=0.026:contrast=1.025";
}
function frame(src, time, output) {
  ff("-ss", time, "-i", src, "-frames:v", 1, "-an", "-c:v", "libwebp", "-quality", 88, output);
}

for (const [species, index] of [["dog",0],["cat",1]]) {
  const out = join("public","teasers",species);
  mkdirSync(out, { recursive:true });
  for (const [i,film] of films.entries()) {
    if (only.length && !only.includes(film.id)) continue;
    const edit = cuts[film.id], pet = edit[index], insert = edit[2];
    const file = join(out, film.id);
    const split = "[0:v]"+portrait(pet)+",trim=end_frame=84,split[a][b];"+
      "[a]trim=end_frame=42,setpts=PTS-STARTPTS[open];"+
      "[1:v]"+portrait(insert)+",trim=end_frame=36,setpts=PTS-STARTPTS[scene];"+
      "[b]trim=start_frame=42,setpts=PTS-STARTPTS[close];"+
      "[open][scene][close]concat=n=3:v=1:a=0[v];"+
      "[2:a]atrim=duration=5,asetpts=PTS-STARTPTS,volume=0.68,afade=t=in:d=0.18,afade=t=out:st=4.25:d=0.75[song]";
    ff(...input(pet), ...input(insert), "-ss", 2+i%6*3, "-i", "public/music/"+edit[3]+".m4a",
      "-filter_complex", split, "-map","[v]","-map","[song]","-map_metadata","-1","-c:v","libx264",
      "-preset","fast","-threads",3,"-crf",22,"-r",24,"-c:a","aac","-b:a","96k","-ar",48000,"-ac",2,
      "-movflags","+faststart", "-t",5, file+".mp4");
    frame(file+".mp4",Array.isArray(edit[4]) ? edit[4][index] : edit[4],file+".webp");
    if (film.id === (species==="dog" ? "letter" : "duck")) frame(file+".mp4",.45,join(out,"star.webp"));
    console.log(species,film.id);
  }
}
