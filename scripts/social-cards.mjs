// Render only from checked-in artwork and fonts. Nothing is posted to a social platform.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PawPrint } from "lucide-react";
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import { tsImport } from "tsx/esm/api";
const { brandName } = await tsImport("../lib/brand.ts", import.meta.url);
const { landingArt } = await tsImport("../lib/marketing/landings.ts", import.meta.url);
const { videoCopy } = await tsImport("../lib/marketing/video-copy.ts",import.meta.url);
const browser = await chromium.launch({executablePath:process.env.PAWSTORY_BROWSER_PATH || undefined,headless:true});
const inline = async (path,type)=>"data:"+type+";base64,"+(await readFile(path)).toString("base64");
try {
  const page = await browser.newPage({viewport:{width:1200,height:630}});
  await page.route("**/*",r=>r.abort());
  const art = name=>inline("public/art/"+name+".webp","image/webp");
  const font = weight=>inline("node_modules/@fontsource/dm-sans/files/dm-sans-latin-"+weight+"-normal.woff2","font/woff2");
  await page.setContent(`<html><style>
  @font-face{font-family:DM;src:url(${await font(700)});font-weight:700}
  @font-face{font-family:Serif;src:url(${await inline("node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2","font/woff2")})}
  body{margin:0;color:#fff8e6;background:radial-gradient(ellipse at 78% 50%,#9f404a 0%,transparent 50%),#401f2d;font:700 26px/1 DM;display:flex;align-items:center}
  section{width:508px;margin-left:66px}
  header{font:58px/1 Serif;letter-spacing:-2px;color:#ffcf95;}
  h1{font:700 73px/1.025 DM;letter-spacing:-3px;margin:36px 0 49px;text-wrap:balance}
  p{display:flex;align-items:center;width:max-content;gap:16px;color:#401f2d;background:#fff8e6;padding:19px 27px;border-radius:14px;margin:0;}
  i{width:0;height:0;border:12px solid transparent;border-left:19px solid #ae3434;border-right:0;}
  img,video{position:absolute;box-shadow:6px 18px 29px #26081358}
  .side{width:220px;border:10px solid #fff8ee;border-bottom-width:39px}
  .one{left:609px;transform:rotate(-14deg)}.two{left:916px;transform:rotate(14deg)}
  .main{left:728px;width:284px;height:505px;object-fit:cover;border-radius:30px;border:6px solid #271a1e;}
  </style><body><section><header>${brandName}</header><h1></h1><p><i></i><span></span></p></section>
  <img class="side one" src="${await art("real-pet")}"/><img class="side two" src="${await art("milo-coast")}"/><video class="main" muted playsinline src="${await inline("public/video/milo-30.mp4","video/mp4")}"></video></body></html>`);
  await page.evaluate(async () => {
    const sample=document.querySelector('video');
    await new Promise(res=>{sample.onseeked=res;sample.currentTime=2.15;});
  });
  for(const [locale,copy] of Object.entries(videoCopy)){
    await page.evaluate(async ({headline,cta})=>{
      const h = document.querySelector("h1");
      h.innerText=headline;
      document.querySelector("p span").innerText=cta;
      h.style.fontSize="70px";
      await document.fonts.ready;
      while(h.offsetHeight>240) h.style.fontSize=parseInt(h.style.fontSize)-1+"px";
    },copy);
    await page.screenshot({path:"public/art/video-"+locale+".jpg",type:"jpeg",quality:88});
  }

  // Keep all the existing artwork visible, including the whole book or portrait.
  const paw = renderToStaticMarkup(createElement(PawPrint, { size: 68, strokeWidth: 2.1 }));
  const family = await inline("node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2","font/woff2");
  await page.setContent(`<style>
    @font-face {font-family:Display;src:url(${family})}
    body{display:flex;margin:0;background:#fffcf5;height:100vh;color:#29221e}
    header{display:flex;align-items:center;justify-content:center;gap:26px;flex:1;font:106px/1 Display;letter-spacing:-3px}
    span{width:104px;height:104px;display:grid;place-items:center;transform:rotate(-8deg);
      background:#b83a25;color:white;border-radius:30px 30px 33px 20px}
    img{height:100%;max-width:54%;object-fit:contain}
    body.wide {background:#fff8eb}
    body.wide img{height:auto;border-radius:18px;align-self:center;margin-right:42px;max-width:50%}
    body.wide header{font-size:94px}
  </style><header><span>${paw}</span>${brandName}</header><img alt="">`);
  await page.evaluate(() => document.fonts.ready);
  const covers = { home: { image: "/art/pet-comic-hero.webp" }, legal: { image: "/art/hero-book.webp" }, ...landingArt };
  for (const [name, { image }] of Object.entries(covers)) {
    await page.evaluate(async src => {
      const photo = document.querySelector("img");
      photo.src = src;
      await photo.decode();
      document.body.classList.toggle("wide", photo.naturalWidth > photo.naturalHeight);
    }, await inline("public"+image,"image/webp"));
    await page.screenshot({ path: "public/art/social-" + name + ".jpg", type: "jpeg", quality: 90 });
  }
  await page.setViewportSize({width:256, height:256});
  await page.addStyleTag({content:"header {font-size:0!important;gap:0} img{display:none} span{scale:2} body{background:#fffcf5!important}"});
  await page.screenshot({path:"public/art/publisher.png"});
} finally {
  await browser.close();
}
