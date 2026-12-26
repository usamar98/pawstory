"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { brandName } from "@/lib/brand";
import type { Locale } from "@/lib/core";
import { guide } from "@/lib/guide-copy";
import { phrase } from "@/lib/messages";
import { giftStories, type Adventure } from "@/lib/movie";
import { adventureName } from "@/lib/movie-copy";

type Cast = { name: string; src: string }[];
const palettes = ["#522239", "#203553", "#8d2926", "#24544d", "#174159", "#773026", "#282442", "#523344"];

async function paint(canvas: HTMLCanvasElement, cast: Cast, locale: Locale, story: Adventure, customTitle?: string) {
  const images = await Promise.all(cast.map(async ({ src }) => {
    const picture = new Image();
    picture.src = src;
    await picture.decode();
    return picture;
  }));
  await document.fonts.load('96px "Instrument Serif"').catch(() => []);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("canvas");
  const ink = palettes[giftStories.findIndex(s => s === story)] ?? palettes[0];
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 1200, 1600);
  // Place the chosen photo of each pet in its own frame. Never include
  // the private message, photo metadata or other identifying order details.
  const rows = images.length > 2 ? 2 : 1;
  const first = Math.ceil(images.length / rows);
  const height = 1040 / rows;
  images.forEach((photo, index) => {
    const row = index >= first ? 1 : 0;
    const columns = row ? images.length - first : first;
    const width = 1200 / columns;
    const scale = Math.max(width / photo.width, height / photo.height);
    const w = width / scale;
    const h = height / scale;
    ctx.drawImage(photo, (photo.width - w) / 2, (photo.height - h) * .27, w, h,
      (index % first) * width, row * height, width - (index % first === columns - 1 ? 0 : 5), height - (row === rows - 1 ? 0 : 5));
  });
  const fade = ctx.createLinearGradient(0, 720, 0, 1040);
  fade.addColorStop(0, ink + "00");
  fade.addColorStop(1, ink);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 720, 1200, 320);
  ctx.strokeStyle = "#fbd89a";
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, 1140, 1540);
  ctx.fillStyle = "#ffebc3";
  ctx.textAlign = "center";
  ctx.font = 'bold 28px "DM Sans", sans-serif';
  ctx.fillText("✦   " + guide(locale, "starring").toLocaleUpperCase(locale) + "   ✦", 600, 966);
  ctx.fillStyle = "#fff9ec";
  const names = cast.map(p => p.name.trim());
  const lines: string[] = [];
  for (const name of names) {
    const last = lines.at(-1);
    if (last && last.length + name.length <= 28) lines[lines.length - 1] += "  ·  " + name;
    else lines.push(name);
  }
  const space = 142 / lines.length;
  ctx.font = 'bold ' + Math.min(68, space * .87) + 'px "DM Sans", sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, 600, 980 + space * (i + .82), 1050));
  const title = customTitle ?? adventureName(locale, story);
  ctx.font = '135px "Instrument Serif", Georgia, serif';
  const words = title.split(" ");
  let split = 1;
  for (let i = 2; i < words.length; i++) {
    if (Math.abs(words.slice(0, i).join(" ").length - title.length / 2) <
      Math.abs(words.slice(0, split).join(" ").length - title.length / 2)) split = i;
  }
  if (ctx.measureText(title).width > 1080 && words.length > 1) {
    ctx.fillText(words.slice(0, split).join(" "), 600, 1250, 1060);
    ctx.fillText(words.slice(split).join(" "), 600, 1400, 1060);
  } else ctx.fillText(title, 600, 1330, 1060);
  ctx.fillStyle = "#fbd89a";
  ctx.font = '52px "Instrument Serif", Georgia, serif';
  ctx.fillText("—   " + brandName + "   —", 600, 1510);
  return canvas.toDataURL("image/jpeg", .94);
}

export function PhotoPoster({ locale, cast, story, customTitle, downloadOnly }: { locale: Locale; cast: Cast; story: Adventure; customTitle?: string; downloadOnly?: boolean }) {
  const poster = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<string>();
  const [failed, fail] = useState(false);
  const data = JSON.stringify(cast);
  useEffect(() => {
    let active = true;
    void paint(poster.current!, JSON.parse(data), locale, story, customTitle)
      .then(value => { if (active) setImage(value); })
      .catch(() => { if (active) fail(true); });
    return () => { active = false; };
  }, [locale, data, story, customTitle]);
  return <div className="story-print">
    <canvas hidden={downloadOnly} width={1200} height={1600} ref={poster} aria-label={cast.map(p => p.name).join(", ") + " · " + (customTitle ?? adventureName(locale, story))} />
    {failed ? <p role="alert">{phrase(locale, "photoInvalid")}</p> : image ?
      <a className="site-button secondary" download="MyPawStory.jpg" href={image}><Download size={16}/>{guide(locale, "savePoster")}</a> :
      <span role="status">{phrase(locale, "busy")}</span>}
  </div>;
}
