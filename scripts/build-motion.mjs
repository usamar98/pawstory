// Run offline when replacing a premiere. The server sends only the silent,
// bounded movement of each shot to the video editor, never the preview music.
import { mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { premieres } from "../lib/live-films.ts";

// Run with node --experimental-strip-types scripts/build-motion.mjs
const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";
const transcode = (...args) => execFileSync(ffmpeg, ["-nostdin", "-loglevel", "error", "-y", ...args], { windowsHide:true });
const plates = "lib/generation/motion-frames";
mkdirSync(plates, { recursive:true });
mkdirSync("public/motion/v1", { recursive:true });
for (const {id, species} of premieres) {
  const source = "public/teasers/" + species + "/" + id + ".mp4";
  for (let i=0; i<3; i++) {
    const key = id + "-" + (i+1);
    const target = "public/motion/v1/" + key + ".mp4";
    const sheet = plates + "/" + key + ".jpg";
    if (process.argv.includes("--resume") && existsSync(target) && existsSync(sheet)) continue;
    const codec = process.env.MOTION_NVENC === "1"
      ? ["-c:v","h264_nvenc","-preset","p5","-rc","vbr","-cq","22","-b:v","1700k","-maxrate","2700k","-bufsize","3800k"]
      : ["-c:v","libx264","-threads","3","-preset","fast","-crf","21","-maxrate","2600k","-bufsize","3800k"];
    transcode("-ss",String(i*10),"-i",source,"-map","0:v:0","-an","-sn","-dn","-frames:v","240","-r","24",
      ...codec,"-pix_fmt","yuv420p","-map_metadata","-1","-movflags","+faststart",target);
    transcode("-i",target,"-vf","fps=1,scale=360:360:force_original_aspect_ratio=decrease,pad=360:360:(ow-iw)/2:(oh-ih)/2,tile=5x2",
      "-frames:v","1","-q:v","3",sheet);
  }
  console.log(id);
}
