// Run the local, single-threaded decoder outside the request's JS thread.
// No network access, remote codecs, source filenames or temporary files.
import { parentPort, workerData } from "node:worker_threads";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const load = createRequire(import.meta.url);
globalThis.self = { location: { href:import.meta.url } };
const create = load("@ffmpeg/core");
const ff = await create({ wasmBinary:readFileSync(load.resolve("@ffmpeg/core/wasm")) });
ff.setLogger(() => {});
for (const [i, bytes] of workerData.entries()) {
  try {
    ff.FS.writeFile("in.mp4", bytes);
    const rc = ff.exec("-v","error","-xerror","-protocol_whitelist","file","-f","mov","-i","in.mp4",
      "-map","0:v:0","-an","-sn","-dn","-t","10.2","-vf",
      "fps=1,scale=360:360:force_original_aspect_ratio=decrease,pad=360:360:(ow-iw)/2:(oh-ih)/2,tile=5x2",
      "-frames:v","1","-pix_fmt","rgb24","-f","rawvideo","sheet.rgb");
    if (rc !== 0) throw new Error("decode");
    const data = ff.FS.readFile("sheet.rgb");
    if (data.length !== 1800 * 720 * 3) throw new Error("size");
    parentPort.postMessage({i,data},[data.buffer]);
  } catch {
    parentPort.postMessage({i});
  } finally {
    for (const name of ["in.mp4", "sheet.rgb"]) {
      if (ff.FS.analyzePath(name).exists) ff.FS.unlink(name);
    }
    ff.reset();
  }
}
