export const photoLimit = 6;
export const looks = ["album", "party", "night"] as const;
export const scores = ["playful", "gentle", "silent"] as const;
export const formats = ["portrait", "square"] as const;
export type Film = {
  photos: HTMLImageElement[];
  name: string;
  caption: string;
  look: typeof looks[number];
  music: typeof scores[number];
  format: typeof formats[number];
};

export const secondsFor = (count: number) => Math.max(2, count) * 3;
export const dimensions = (format: Film["format"]) => format === "portrait"
  ? { width: 720, height: 1280 } : { width: 960, height: 960 };

const palettes = {
  album: { base: "#ffddd1", shade: "#faba93", ink: "#7b2921", paper: "#fff8e6", accent: "#c8352e", gold: "#e98130" },
  party: { base: "#fff2b7", shade: "#ffd772", ink: "#172d49", paper: "#fffdf3", accent: "#e24350", gold: "#17958a" },
  night: { base: "#343569", shade: "#16172e", ink: "#fff5d4", paper: "#fff4d3", accent: "#ffc550", gold: "#c6b7ff" },
};

type Ctx = CanvasRenderingContext2D;
const unit = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => unit(v) ** 2 * (3 - 2 * unit(v));

function star(ctx: Ctx, x: number, y: number, radius: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - radius);
  for (const [dx, dy, ex, ey] of [[.14, -.14, .8, 0], [.14, .14, 0, 1], [-.14, .14, -.8, 0], [-.14, -.14, 0, -1]]) {
    ctx.quadraticCurveTo(x + radius * dx, y + radius * dy, x + radius * ex, y + radius * ey);
  }
  ctx.fill();
}

function heart(ctx: Ctx, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-.18);
  ctx.beginPath();
  ctx.moveTo(0, 23);
  ctx.bezierCurveTo(-60, -12, -12, -40, 0, -12);
  ctx.bezierCurveTo(24, -48, 53, -8, 0, 23);
  ctx.fill();
  ctx.restore();
}

function captionLines(ctx: Ctx, text: string) {
  const words = text.trim().split(/\s+/);
  if (ctx.measureText(text).width <= 630 || words.length < 2) return [text];
  let best = 1;
  let difference = Infinity;
  for (let i = 1; i < words.length; i++) {
    const diff = Math.abs(ctx.measureText(words.slice(0, i).join(" ")).width - ctx.measureText(words.slice(i).join(" ")).width);
    if (diff < difference) { best = i; difference = diff; }
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

function printPhoto(ctx: Ctx, film: Film, index: number, progress: number, height: number) {
  const photo = film.photos[index];
  const colors = palettes[film.look];
  const tall = height > 800;
  // Keep the entire original photograph in the mount, even for landscape uploads.
  const scale = Math.min((tall ? 586 : 543) / photo.naturalWidth, (tall ? 775 : 398) / photo.naturalHeight);
  const w = photo.naturalWidth * scale, h = photo.naturalHeight * scale;
  const tilt = index % 2 === 0 ? -1 : 1;
  ctx.save();
  ctx.translate(360, (tall ? 530 : 275) + 12 * (1 - progress));
  ctx.rotate(tilt * (.078 - .06 * progress));
  ctx.scale(.94 + .065 * progress, .94 + .065 * progress);
  ctx.shadowColor = "rgba(43,19,7,.28)";
  ctx.shadowOffsetY = 12;
  ctx.shadowBlur = 28;
  ctx.fillStyle = colors.paper;
  ctx.fillRect(-w / 2 - 17, -h / 2 - 17, w + 34, h + 65);
  ctx.shadowColor = "transparent";
  ctx.drawImage(photo, -w / 2, -h / 2, w, h);
  ctx.fillStyle = film.look === "night" ? "#e9b247" : colors.accent;
  heart(ctx, w / 2 - 10, h / 2 + 26);
  if (film.look === "album") {
    ctx.translate(0, -h / 2 - 18);
    ctx.rotate(tilt * -.085);
    ctx.fillStyle = "#ffedb8e0";
    ctx.fillRect(-94, -24, 188, 48);
    ctx.fillStyle = "#dd995933";
    for (let i = -90; i < 90; i += 10) ctx.fillRect(i, -24, 3, 48);
  }
  ctx.restore();
}

// Both the still preview and the video use this timeline. Positions use a 720-unit canvas.
export function drawFrame(canvas: HTMLCanvasElement, film: Film, seconds: number) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx || !film.photos.length) throw new Error("frame");
  const { look, photos } = film;
  const height = 720 * canvas.height / canvas.width;
  const colors = palettes[look];
  const duration = secondsFor(photos.length);
  const span = duration / photos.length;
  const idx = Math.min(photos.length - 1, Math.floor(seconds / span));
  const elapsed = seconds - idx * span;
  const t = elapsed / span;
  const tall = height > 800;
  ctx.setTransform(canvas.width / 720, 0, 0, canvas.width / 720, 0, 0);
  const bg = ctx.createLinearGradient(0, 0, 680, height);
  bg.addColorStop(0, colors.base);
  bg.addColorStop(1, colors.shade);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 720, height);

  for (let i = 0; i < (look === "party" ? 108 : 48); i++) {
    const x = (i * 137.35 + 23 + 12 * Math.sin(seconds * 2 + i)) % 720;
    const y = (i * 89.72 + (look === "party" ? 123 : 9) * seconds) % height;
    // Keep the title area clear, including the last two lines of a long message.
    if (x > 24 && x < 696 && y > (tall ? 976 : 534)) continue;
    ctx.fillStyle = [colors.accent, colors.gold, colors.paper][i % 3];
    if (look === "party") {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(i + seconds * 3);
      ctx.fillRect(-4, -7, 8, 14 * Math.cos(i + seconds));
      ctx.restore();
    } else {
      star(ctx, x, y, (i % 5 + 1) * (2.15 + 1.2 * Math.sin(3 * seconds + i)));
    }
  }
  if (idx > 0 && elapsed < .42) printPhoto(ctx, film, idx - 1, 1, height);
  ctx.save();
  ctx.globalAlpha = idx === 0 ? 1 : smooth(elapsed / .42);
  printPhoto(ctx, film, idx, smooth(t), height);
  ctx.restore();

  const labelY = tall ? 1080 : 596;
  const caption = film.caption.trim();
  const end = caption ? smooth((seconds - (duration - 2.9)) / .42) : 0;
  ctx.save();
  ctx.fillStyle = colors.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `italic ${tall ? 108 : 76}px "Instrument Serif", Georgia, serif`;
  ctx.fillText(film.name.trim(), 360, labelY + (tall ? 12 : 6) * (1 - end), 640);
  if (caption && end > 0) {
    ctx.globalAlpha = end;
    ctx.font = `600 ${tall ? 38 : 30}px "DM Sans", sans-serif`;
    const lines = captionLines(ctx, caption);
    lines.forEach((line, i) => ctx.fillText(line, 360, labelY + (tall ? 94 : 62) + 10 * (1 - end) + (tall ? 46 : 33) * i, 625));
  }
  ctx.restore();
}
