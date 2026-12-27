import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { ALL_FORMATS, FilePathSource, Input } from "mediabunny";
import { tsImport } from "tsx/esm/api";

// Real silent reference takes substitute for private provider responses.
// No public visitor session, external requests, checkout or paid generation.
export async function checkReference(browser, dispatch, origin) {
  const {locales} = await tsImport("../lib/core.ts",import.meta.url);
  const {cinema} = await tsImport("../lib/cinema-copy.ts",import.meta.url);
  for (const locale of locales) {
    const context = await browser.newContext({reducedMotion:"reduce",viewport:{width:390,height:844}});
    try {
      await context.route("**/*",dispatch);
      await context.addCookies([{name:"pawstory_consent",value:"essential",url:origin}]);
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror",e=>errors.push(e.message));
      const order = randomUUID(), id = randomUUID();
      let held = true;
      const scenes = [];
      const story = locale === "en" ? "red-stage" : "room-for-two";
      const framing = locale === "en" ? "16:9" : "9:16";
      await page.route("**/api/orders/"+order+"/video",r=>r.fulfill({json:{tier:"short",started:true}}));
      await page.route("**/api/video/film",async route=>{
        const h = route.request().headers();
        assert.equal(h["x-pawstory-order"],order);
        if (held) return route.fulfill({status:422,json:{error:"qualityHold"}});
        if (h["x-pawstory-scene"] !== undefined) {
          const i = Number(h["x-pawstory-scene"]);
          assert.equal(h["x-pawstory-draft"],id);
          scenes.push(i);
          return route.fulfill({contentType:"video/mp4",body:await readFile("public/motion/v1/"+story+"-"+(1+i)+".mp4")});
        }
        return route.fulfill({json:{id, motion:"tilt",ratio:framing,duration:"30",startedAt:Date.now(),
          screenplay:{continuous:true,locale,star:"Luna",framing,title:"Luna",lines:["1","2","3"],voice:"off",subtitles:true},
          music:"gentle",ready:[0,1,2]}});
      });
      await page.goto(origin+"/"+locale+"/pet-video-maker#order="+order);
      await page.getByText(cinema(locale,"qualityHold"),{exact:true}).waitFor({timeout:25000});
      assert.equal(await page.locator(".movie-submit,.movie-result a[download]").count(),0);
      assert.equal(scenes.length,0);
      assert.equal(await page.locator(".movie-controls a").getAttribute("href"),"/"+locale+"/legal/contact");
      if (locale === "en" || locale === "es-es") {
        held = false;
        await page.reload();
        const button = page.locator(".movie-result a[download]");
        await button.or(page.locator(".movie-maker .studio-error")).first().waitFor({timeout:150000});
        assert.ok(await button.isVisible(),(await page.locator(".movie-maker").innerText()).slice(-280));
        const save = page.waitForEvent("download");
        await button.click();
        const src = await (await save).path();
        const result = new Input({formats:ALL_FORMATS,source:new FilePathSource(src)});
        try {
          const track = await result.getPrimaryVideoTrack();
          assert.equal(await track.getCodec(),"avc");
          assert.deepEqual([await track.getDisplayWidth(),await track.getDisplayHeight()],
            framing === "16:9" ? [1920,1080] : [1080,1920]);
          assert.equal(await (await result.getPrimaryAudioTrack()).getCodec(),"aac");
          assert.ok(Math.abs(await result.computeDuration()-30)<.1);
          assert.deepEqual(scenes.sort(),[0,1,2]);
        } finally { result.dispose(); }
        console.log("Verified browser MP4 export",story,framing);
      }
      assert.deepEqual(errors,[]);
      console.log("Verified private review hold",locale);
    } finally { await context.close(); }
  }
}
