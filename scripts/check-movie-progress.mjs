import assert from "node:assert/strict";
import { tsImport } from "tsx/esm/api";

export async function checkMovieProgress(browser, dispatch, origin) {
  const { miloComic, miloPage } = await tsImport("../lib/marketing/milo.ts",import.meta.url);
  const { locales, formatUSD } = await tsImport("../lib/core.ts",import.meta.url);
  const ctx = await browser.newContext({ reducedMotion:"reduce" });
  const errors = [], orders = [], trials = [];
  let admin = false;
  await ctx.addCookies([{ name:"pawstory_consent",value:"essential",url:origin }]);
  await ctx.route("**/*",dispatch);
  await ctx.route("**/api/admin/video",r => r.fulfill({json:{tests:admin ? [{ tier:"short",id:"z".repeat(43) }] : []}}));
  await ctx.route("**/api/checkout",async route => {
    const req=route.request();
    const body=await new Response(req.postDataBuffer(),{ headers:{"Content-Type":req.headers()["content-type"]} }).formData();
    orders.push({ ...JSON.parse(body.get("order")), size:body.get("photo").size });
    await route.fulfill({json:{url:origin+"/en/pet-video-maker?offer=video"}});
  });
  await ctx.route("**/api/admin/comics",async route => {
    const req=route.request();
    const body=await new Response(req.postDataBuffer(),{ headers:{"Content-Type":req.headers()["content-type"]} }).formData();
    trials.push(JSON.parse(body.get("order")));
    await route.fulfill({json:{url}});
  });
  ctx.on("request",r => {
    if (r.method()==="POST" && !r.url().endsWith("/api/checkout") && !(admin && r.url().endsWith("/api/admin/comics")) || /facebook\.com|fal\.run|stripe\.com/.test(r.url())) errors.push(r.url());
  });
  let page;
  let url;
  const open = async (width=390)=>{
    if (page) await page.close();
    page=await ctx.newPage();
    page.on("pageerror",e=>errors.push(e.message));
    page.setDefaultTimeout(12000);
    await page.setViewportSize({width,height:900});
    await page.goto(url,{waitUntil:"domcontentloaded"});
  };
  const step=async (name,number)=>{
    await page.locator('[data-question="'+name+'"]').waitFor();
    assert.equal(await page.locator(".story-progress progress").getAttribute("value"),String(number));
    assert.equal(page.url(),url);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  };
  const saved=()=>page.locator('[data-save="savedHere"]').waitFor();
  const click=s=>page.locator(s).click();
  const next=()=>click(".cinema-next");
  const back=()=>click(".cinema-back");
  const reload=async(name,n)=>{
    await saved(); await page.reload({waitUntil:"domcontentloaded"}); await step(name,n);
  };
  const startOver=async(accept=true)=>{
    page.once("dialog",d=>accept?d.accept():d.dismiss());
    await click(".cinema-save button");
    if(accept) await step("species",1);
  };
  const fingerprint=el=>fetch(el.src).then(r=>r.arrayBuffer()).then(async bytes=>
    [bytes.byteLength,Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))).join(".")]);
  const story=async()=>{
    await step("occasion",3); await click("[data-answer=everyday]");
    await step("story",4); await click(".cinema-feature [data-film]");
    await step("recipient",5); await click("[data-answer=partner]");
  };
  try {
    for(const [i,locale] of locales.entries()){
      url=origin+"/"+locale+"/pet-video-maker?offer=video";
      const species=i%2?"cat":"dog";
      const width=[390,320,1280,375,360,1440][i];
      await open(width); await step("species",1);
      await click("[data-species="+species+"]"); await step("photo",2);
      if(!i) await reload("photo",2);
      await page.locator(".studio-drop input").setInputFiles(["public/art/milo-run.webp","public/art/real-pet.webp"]);
      await page.locator(".studio-photo").nth(1).waitFor();
      await page.locator(".studio-photo-choice").last().click();
      await page.check(".studio-checkbox input");
      const photos=page.locator(".studio-photo img");
      const signature=[await photos.first().evaluate(fingerprint),await photos.last().evaluate(fingerprint)];
      await reload("photo",2);
      assert.deepEqual([await photos.first().evaluate(fingerprint),await photos.last().evaluate(fingerprint)],signature);
      assert.equal(await page.locator(".studio-photo-choice").last().getAttribute("aria-pressed"),"true");
      assert.ok(await page.isChecked(".studio-checkbox input"));
      await next(); await story(); await step("about",6);
      await page.fill("[name=pet-name]","Milo"); await click("[data-gender=boy]"); await page.fill("[name=birthday]","2020-10-17");
      await next(); await step("breed",7);
      const breed=species==="cat"?"Maine Coon":"Corgi";
      await page.fill("[name=breed]",breed); await saved();
      await open(width); await step("breed",7);
      assert.equal(await page.inputValue("[name=breed]"),breed);
      await back(); await step("about",6);
      assert.equal(await page.inputValue("[name=pet-name]"),"Milo");
      assert.equal(await page.inputValue("[name=birthday]"),"2020-10-17");
      assert.equal(await page.getAttribute("[data-gender=boy]","aria-pressed"),"true");
      await next(); await step("breed",7);
      await next(); await step("look",8);
      assert.equal(await page.locator(".pet-look").getAttribute("data-pet"),species);
      const look=species==="cat"?["small","slim","fluffy"]:["large","average","curled","loose"];
      for(const key of look) await click("[data-look="+key+"]");
      await reload("look",8);
      for(const key of look) assert.equal(await page.getAttribute("[data-look="+key+"]","aria-pressed"),"true");
      await next(); await step("personality",9);
      await page.fill("[name=memory]","Blue ball"); await page.fill("[name=message]","For Milo");
      await page.locator(".studio-chip").first().click();
      await reload("personality",9);
      assert.equal(await page.inputValue("[name=message]"),"For Milo");
      assert.equal(await page.inputValue("[name=memory]"),"Blue ball");
      assert.equal(await page.locator(".studio-chip").first().getAttribute("aria-pressed"),"true");
      await next(); await step("onSet",10);
      await saved(); await open(width); await step("onSet",10);
      assert.deepEqual(await page.locator(".cinema-print img").evaluate(fingerprint),signature[1]);
      await page.locator(".story-print a[download]").waitFor();
      if(i===0) {
        await click(".cinema-print button"); await step("photo",2); await saved(); await open(width);
        await step("photo",2); await next(); await step("onSet",10);
        await page.screenshot({path:"test-results/draft-resumed.png"});
      }
      await next(); await step("extras",11);
      const comic = page.locator(".cinema-option").nth(1).locator("[name=comic-book]");
      assert.equal(await comic.isChecked(),false);
      const sample=page.locator(".cinema-comic > .milo-reader");
      const spread=sample.locator(".milo-controls button");
      assert.equal(await sample.locator("img").first().getAttribute("src"),miloPage(locale,1));
      await spread.nth(1).click();
      assert.equal(await sample.locator("img").first().getAttribute("src"),miloPage(locale,3));
      await sample.locator(".milo-expand").click();
      const reader=page.locator(".milo-dialog[open]");
      await reader.waitFor();
      assert.equal(await reader.getAttribute("aria-label"),miloComic[locale].title);
      assert.equal(await reader.locator("img").count(),width<720?1:2);
      assert.equal(await reader.locator("img").first().getAttribute("src"),miloPage(locale,3));
      await page.keyboard.press("ArrowRight");
      assert.equal(await reader.locator("img").first().getAttribute("src"),miloPage(locale,width<720?4:5));
      await page.waitForFunction(()=>[...document.querySelectorAll(".milo-dialog img")].every(im=>im.naturalWidth>0));
      assert.ok(await reader.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      if(i<=2) await page.screenshot({path:"test-results/comic-reader-"+locale+".png"});
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("Escape");
      await reader.waitFor({ state:"hidden" });
      await spread.nth(1).click();
      assert.equal(await sample.locator("img").last().getAttribute("src"),miloPage(locale,6));
      assert.equal(await spread.nth(1).getAttribute("aria-disabled"),"true");
      await spread.first().click();
      await spread.first().click();
      assert.equal(await comic.isChecked(),false);
      assert.equal(await page.locator(".cinema-total b").innerText(),formatUSD(locale,4900));
      await comic.check();
      assert.equal(await page.locator(".cinema-total b").innerText(),formatUSD(locale,7800));
      await comic.uncheck();
      assert.equal(await page.locator(".cinema-total b").innerText(),formatUSD(locale,4900));
      await comic.check();
      await page.locator(".cinema-comic img").first().scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>[...document.querySelectorAll(".cinema-comic img")].every(im=>im.naturalWidth>0));
      await page.locator(".cinema-basket").screenshot({path:"test-results/comic-addon-"+locale+".png"});
      await page.check("[name=photo-pack]");
      await click(".cinema-option button[aria-expanded]");
      await page.locator("[name=extra-film]").first().check();
      await reload("extras",11);
      assert.ok(await comic.isChecked());
      assert.equal(await page.locator("[name=extra-film]:checked").count(),1);
      assert.ok(await page.isChecked("[name=photo-pack]"));
      await next(); await step("summary",12);
      await click(".movie-starter .story-drawer summary");
      await page.locator(".story-drawer select").first().selectOption("deep");
      await page.locator(".story-drawer select").last().selectOption("gentle");
      await page.locator(".story-drawer input[type=checkbox]").first().uncheck();
      await page.fill(".movie-starter input[type=email]","test@example.invalid");
      for(const check of await page.locator(".movie-permission input[required]").all())await check.check();
      await saved(); await open(width); await step("summary",12);
      assert.equal(await page.locator(".cinema-total b").innerText(),formatUSD(locale,11250));
      assert.equal(await page.inputValue(".movie-starter input[type=email]"),"test@example.invalid");
      assert.equal(await page.locator(".movie-permission input[required]:checked").count(),0);
      assert.equal(await page.locator(".story-drawer select").first().inputValue(),"deep");
      assert.equal(await page.locator(".story-drawer select").last().inputValue(),"gentle");
      assert.equal(await page.locator(".story-drawer input[type=checkbox]").first().isChecked(),false);
      assert.equal(orders.length,i===0?0:1);
      if(i===0){
        for(const check of await page.locator(".movie-permission input[required]").all())await check.check();
        await page.click(".movie-starter button[type=submit]");
        await step("species",1);
        assert.equal(orders.length,1);
        assert.equal(orders[0].size,signature[1][0]);
        assert.equal(orders[0].video.extras.comic,true);
        assert.equal(orders[0].video.story.profile.concept,"catch-sun");
        assert.equal(orders[0].video.story.profile.gift.message,"For Milo");
      } else {
        await startOver(false); await step("summary",12);
        if(i===5) {
          admin=true;await open();await step("species",1);
          await click("[data-species=cat]");await step("photo",2);await saved();await open();await step("photo",2);
          assert.equal(await page.locator(".studio-photo").count(),0);
          await startOver();admin=false;await open();await step("summary",12);
        }
        await startOver();
      }
      await open();await step("species",1);
      console.log(locale,"reloaded, reopened, both JPEGs, main pick, settings and cleanup passed");
    }
    // A signed-in creator may override the movie reference on the final test screen.
    url=origin+"/es-es/pet-video-maker?offer=video";
    admin=true; await open(); await step("species",1); await click("[data-species=dog]"); await step("photo",2);
    await page.locator(".studio-drop input").setInputFiles("public/art/milo-run.webp");
    await page.locator(".studio-photo").waitFor(); await page.check(".studio-checkbox input");
    await next(); await story(); await step("about",6); await page.fill("[name=pet-name]","Milo");
    for (const [i,name] of ["breed","look","personality","onSet","extras","summary"].entries()) {
      await next(); await step(name,i+7);
    }
    const adminPhoto=()=>page.locator(".movie-pick img");
    const oldPhoto=await adminPhoto().evaluate(fingerprint);
    await page.locator(".movie-upload input[type=file]").setInputFiles("public/art/real-pet.webp");
    await page.locator(".movie-options select").first().selectOption("16:9");
    const replacement=await adminPhoto().evaluate(fingerprint);
    assert.notDeepEqual(replacement,oldPhoto);
    await saved(); await open(); await step("summary",12);
    assert.deepEqual(await adminPhoto().evaluate(fingerprint),replacement);
    assert.equal(await page.locator(".movie-options select").first().inputValue(),"16:9");
    assert.equal(await page.locator(".movie-permission input[required]:checked").count(),0);
    await back(); await step("extras",11);
    await page.check("[name=comic-book]");
    assert.equal(await page.locator(".cinema-total").count(),0);
    await next(); await step("summary",12);
    assert.equal(await page.locator(".cinema-total, .movie-starter input[type=email]").count(),0);
    await page.check(".movie-permission input[required]");
    await page.click(".movie-starter button[type=submit]");
    await step("species",1);
    assert.equal(trials.length,1);
    assert.equal(trials[0].video.extras.comic,true);
    assert.equal(trials[0].email,undefined);
    assert.equal(trials[0].consent,undefined);
    assert.equal(orders.length,1);
    admin=false;
    console.log("Admin photo replacement and aspect ratio survived a tab close without starting a render.");

    url=origin+"/en/pet-video-maker?offer=video";
    await open(); await step("species",1); await click("[data-species=cat]"); await step("photo",2);
    await page.locator(".studio-drop input").setInputFiles("public/art/milo-run.webp");
    await page.locator(".studio-photo").waitFor(); await saved();
    const oldTab=page;
    page=undefined; await open(); await step("photo",2); await startOver();
    await oldTab.check(".studio-checkbox input");
    await oldTab.locator('[data-save="saveFailed"]').waitFor();
    await oldTab.close(); await open(); await step("species",1);
    console.log("A second tab cannot bring back a deleted photo.");

    await click("[data-species=dog]"); await step("photo",2);
    await page.locator(".studio-drop input").setInputFiles("public/art/real-pet.webp");
    await page.locator(".studio-photo").waitFor(); await saved();
    const expire=age=>page.evaluate(age=>new Promise((resolve,reject)=>{
      const request=indexedDB.open("pawstory.movie-progress");
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result;
        const tx=db.transaction("drafts","readwrite");
        const store=tx.objectStore("drafts");
        const all=store.getAll();
        all.onsuccess=()=>{
          if(age)for(const entry of all.result)store.put({...entry,updated:Date.now()-8*86400_000});
        };
        tx.oncomplete=()=>{db.close();resolve(all.result.length);};
        tx.onabort=()=>reject(tx.error);
      };
    }),age);
    assert.equal(await expire(true),1);
    await open(); await step("species",1);
    assert.equal(await expire(false),0);
    console.log("Expired drafts are deleted on return.");

    await page.addInitScript(()=>Object.defineProperty(window,"indexedDB",{get(){throw new DOMException("Blocked","SecurityError");}}));
    await page.reload({waitUntil:"domcontentloaded"});await step("species",1);
    await click("[data-species=dog]");
    await page.locator('[data-save="saveFailed"]').waitFor();
    await step("photo",2);
    console.log("Blocked storage shows a warning and leaves the form usable.");
    assert.deepEqual(errors,[]);
  } finally {await ctx.close();}
}
