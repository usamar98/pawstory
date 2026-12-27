import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { tsImport } from "tsx/esm/api";
import { hdFixture } from "./hd-fixture.mjs";

export async function checkGuided(browser, dispatch, origin) {
  const { locales, formatPrice, formatUSD, bookOffers } = await tsImport("../lib/core.ts", import.meta.url);
  const { giftStories } = await tsImport("../lib/movie.ts", import.meta.url);
  const { adventureName } = await tsImport("../lib/movie-copy.ts", import.meta.url);
  const { guide } = await tsImport("../lib/guide-copy.ts", import.meta.url);
  const context = await browser.newContext({ reducedMotion: "reduce" });
  await context.route("**/*", dispatch);
  await context.addCookies([{ name: "pawstory_consent", value: "essential", url: origin }]);
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [], orders = [], previews = [];
  const played = new Set(), voices = [];
  let admin = false;
  const id = randomUUID(), token = "v".repeat(43);
  page.on("pageerror", e => errors.push(e.message));
  page.on("request", r => {
    if (r.url().includes("/teasers/voice/")) voices.push(new URL(r.url()).pathname);
    if (r.url().includes(token) || /facebook\.com|stripe\.com|fal\.run/.test(r.url())) errors.push("unsafe request");
  });
  async function payload(req) {
    return new Response(req.postDataBuffer(), { headers: { "Content-Type": req.headers()["content-type"] } }).formData();
  }
  await page.route("**/api/admin/video", r => r.fulfill({ json: { tests: admin ? [{ tier: "short", id: "w".repeat(43) }, { tier: "basic", id: "x".repeat(43) }, { tier: "premium", id: "y".repeat(43) }] : [] } }));
  await page.route("**/api/video/capacity", r => r.fulfill({ json: { remaining: 36, reserved: 0, falCents: 3000, sceneCents: 120 } }));
  await page.route("**/api/preview", async r => {
    const req = r.request(), body = await payload(req);
    previews.push({ data: JSON.parse(body.get("project")), admin: req.headers()["x-pawstory-admin-preview"], photo: body.get("photo-0-0").type });
    return r.fulfill({ status: 202, json: { projectId: id } });
  });
  await page.route("**/api/preview/*", r => {
    const { pets, style, theme } = previews.at(-1).data;
    return r.fulfill({ json: { status: "completed", title: "Milo", pets, style, theme, petCount: pets.length,
      cover: "/art/milo-story.webp", available: { basic: true, premium: true }, adminTest: admin, videoAvailable: true } });
  });
  await page.route("**/api/checkout", async r => {
    const req = r.request();
    const form = req.headers()["content-type"].includes("multipart") ? await payload(req) : undefined;
    orders.push(form ? { ...JSON.parse(form.get("order")), photos: form.getAll("photo").length } : req.postDataJSON());
    return r.fulfill({ status: 409, json: { error: "checkoutActive" } });
  });
  await page.route("**/api/admin/comics", r => {
    orders.push({ ...r.request().postDataJSON(), admin: true });
    return r.fulfill({ status: 409, json: { error: "checkoutActive" } });
  });
  const film = await hdFixture(browser, 10);
  const voice = await readFile("public/music/gentle-short.m4a");
  const media = [];
  await page.route("**/api/gift", r => {
    const data = r.request().postDataJSON();
    if (data.token !== token) return r.fulfill({ status: 404 });
    media.push(data.kind);
    if (data.kind === "page") return r.fulfill({ path: "public/art/superhero.webp", contentType: "image/webp" });
    if (data.kind === "scene") return r.fulfill({ body: film, contentType: "video/mp4" });
    if (data.kind === "voice") return r.fulfill({ body: voice, contentType: "audio/mp4" });
    return r.fulfill({ json: { message: "For you, Milo ♥", locale: "en",
      books: [{ title: "Milo", pages: [1, 2].map(number => ({ number, text: "Our walk", dialogue: "" })) }],
      film: { expires: Date.now() + 100000, duration: "60", music: "gentle",
        screenplay: { title: "Milo", lines: Array(6).fill("Milo sets off."), voice: "deep", subtitles: true, locale: "en" } } } });
  });

  const next = () => page.locator(".story-guide button[type=submit]").click();
  const at = async (name) => {
    await page.locator('[data-question="' + name + '"]').waitFor();
    assert.equal(await page.locator(".story-question").count(), 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name + " overflow");
  };
  const answer = i => page.locator(".story-answers button").nth(i).click();
  try {
    const { occasions } = await tsImport("../lib/movie.ts", import.meta.url);
    const { featuredFilms, filmTitle } = await tsImport("../lib/occasion-films.ts", import.meta.url);
    const { phrase } = await tsImport("../lib/messages.ts", import.meta.url);
    const { captionAt, storyCaptions } = await tsImport("../lib/story-captions.ts", import.meta.url);
    const { cinema } = await tsImport("../lib/cinema-copy.ts", import.meta.url);
    for (const [i,locale] of [...locales,...locales].entries()) {
      admin = i >= locales.length;
      // Shift the second pass by one to exercise all 12 combinations of pet and occasion.
      const selected = occasions[(i + Number(admin)) % occasions.length];
      const before = orders.length, covers = previews.length;
      const progress = async (name, number) => {
        await at(name);
        assert.equal(await page.locator(".story-progress progress").getAttribute("value"),String(number));
        assert.equal(await page.locator(".story-progress progress").getAttribute("max"),"12");
        assert.equal(await page.locator(".story-progress [role=status] b").textContent(),number+" / 12");
        assert.equal(await page.locator(".story-classic,.story-trailers,.story-example,[name=movie-tier]").count(),0);
      };
      const width = (admin ? [474,320,375,390,360,1200] : [1440,320,390,768,360,390])[i % locales.length];
      await page.setViewportSize({width,height:900});
      const moviePath = "/" + locale + "/pet-video-maker";
      const fromAdminMenu = admin && locale === "es-es";
      if (fromAdminMenu) {
        await page.goto(origin + moviePath);
        await page.locator('.movie-bundles a[href="'+moviePath+'?offer=video"]').click();
        await page.waitForURL(origin+moviePath+"?offer=video");
      } else await page.goto(origin + moviePath + "?offer=video&tier=premium");
      const species = i%2 ? "cat" : "dog";
      await progress("species",1);
      if(i < 2) await page.locator(".cinema").screenshot({path:"test-results/cinema-start-"+locale+".png"});
      await page.click("[data-species="+species+"]");
      await progress("photo",2);
      const pick = page.locator(".studio-drop input");
      const images = ["public/art/milo-run.webp","public/art/real-pet.webp"];
      await pick.setInputFiles([...images, "public/art/milo-coast.webp"]);
      await page.locator(".cinema [role=alert]").waitFor();
      assert.equal(await page.locator(".studio-photo").count(),0);
      await pick.setInputFiles(images);
      await page.locator(".studio-photo").nth(1).waitFor();
      assert.equal(await pick.count(),0);
      assert.equal(await page.locator('.studio-photo[data-selected="true"]').count(),1);
      assert.equal(await page.locator(".studio-actions button").count(),0);
      await page.locator(".studio-photo-choice").last().click();
      await page.locator(".studio-checkbox input").check(); await next();
      await progress("occasion",3); await page.locator("[data-answer="+selected+"]").click();
      const previousVoices = voices.length;
      await progress("story",4);
      assert.equal(await page.locator("[data-adventure=royal]").count(),0);
      assert.equal(await page.locator(".cinema-feature .cinema-category").count(),1);
      const cards = page.locator(".cinema-grid article");
      assert.equal(await cards.count(),4);
      assert.equal(await cards.locator(".cinema-category").count(),1);
      const positions = await cards.evaluateAll(items=>items.map(n=>n.offsetTop));
      assert.equal(new Set(positions).size,2);
      assert.equal(await page.locator(".cinema .story-drawer").evaluate(n=>n.open),true);
      const choices = featuredFilms(species, selected);
      assert.deepEqual(await cards.locator("h3").allTextContents(), choices.map(f => filmTitle(locale, f)));
      assert.ok(await cards.locator("img").evaluateAll(images => Promise.all(images.map(async img => {
        await img.decode();
        return img.naturalWidth >= 250 && img.naturalHeight >= 315;
      })).then(results => results.every(Boolean))));
      assert.deepEqual(await cards.locator("img").evaluateAll(v=>v.map(item=>item.getAttribute("src"))),
        choices.map(f=>"/teasers/"+species+"/"+f.id+".webp"));
      assert.deepEqual(await cards.locator(".preview-duration").allTextContents(), Array(4).fill("0:30"));
      assert.equal(voices.length, previousVoices, "Do not load narration until playback");
      await page.locator(".cinema-example").click();
      const example = page.locator(".reel-dialog[open] video");
      await page.waitForFunction(()=>document.querySelector(".reel-dialog[open] video")?.currentTime > 0);
      assert.equal(await example.getAttribute("src"),"/cinema/pond.mp4");
      assert.equal(await example.evaluate(v=>Math.round(v.duration)),20);
      assert.equal(await example.locator("track").getAttribute("src"),"/cinema/pond-"+locale+".vtt");
      await page.waitForFunction(()=>document.querySelector(".reel-dialog video")?.textTracks[0]?.cues?.length===6);
      await page.keyboard.press("Escape");
      await example.waitFor({ state:"detached" });
      assert.equal(await page.locator(".story-screen video[src]").count(),0);
      const viewer = page.locator(".story-screen[open]");
      const media = viewer.locator("video");
      const controls = viewer.locator(".story-transport button");
      const ready = () => page.waitForFunction(()=>{
        const video = document.querySelector(".story-screen[open] video");
        return video?.readyState >= 2 && video.dataset.voice === "ready" && video.currentTime > 0 && !video.paused;
      });
      await cards.first().locator(".cinema-preview").click();
      await ready();
      assert.equal(voices.at(-1), "/teasers/voice/"+locale+"/"+choices[0].id+".m4a");
      played.add(choices[0].id);
      if (i === 0) {
        for (const [w, h] of [[320,568],[740,360],[width,900]]) {
          await page.setViewportSize({width:w,height:h});
          assert.ok(await viewer.evaluate(n=>n.scrollWidth<=n.clientWidth+1 && n.scrollHeight<=n.clientHeight+1), w+"x"+h);
        }
      }
      assert.equal(await media.evaluate(v=>v.muted),false);
      assert.equal(await media.evaluate(v=>v.duration),30);
      assert.equal(await media.getAttribute("src"),"/teasers/"+species+"/"+choices[0].id+".mp4");
      assert.equal(await viewer.getAttribute("aria-label"),filmTitle(locale,choices[0]));
      await controls.first().click();
      assert.ok(await media.evaluate(v=>v.paused));
      await controls.last().click();
      assert.ok(await media.evaluate(v=>v.muted));
      await viewer.locator("[type=range]").fill("13");
      assert.equal(await viewer.locator(".story-caption").innerText(), captionAt(storyCaptions(locale,choices[0].id),13));
      assert.ok(await viewer.evaluate(n=>n.scrollWidth<=n.clientWidth+1 && n.scrollHeight<=n.clientHeight+1));
      if (i<3) await viewer.screenshot({path:"test-results/story-watch-"+locale+".png"});
      await controls.last().click();
      await controls.first().click();
      await ready();
      if (i===0) {
        await viewer.locator("[type=range]").fill("29.5");
        await page.waitForFunction(()=>document.querySelector(".story-screen video")?.ended);
        await viewer.getByRole("button", {name:cinema(locale,"replay")}).click();
        await ready();
        assert.ok(await media.evaluate(v=>v.currentTime < 3));
      }
      await page.keyboard.press("Escape");
      await page.waitForSelector(".story-screen video[src]",{state:"detached"});
      for (const [index, choice] of choices.entries()) {
        if (index === 0) continue;
        await cards.nth(index).locator(".cinema-preview").click();
        await ready();
        assert.equal(voices.at(-1), "/teasers/voice/"+locale+"/"+choice.id+".m4a");
        played.add(choice.id);
        assert.equal(await media.getAttribute("src"),"/teasers/"+species+"/"+choice.id+".mp4");
        assert.equal(await media.evaluate(v=>v.duration),30);
        assert.equal(await viewer.getAttribute("aria-label"),filmTitle(locale,choice));
        assert.equal(await viewer.locator(".story-caption").innerText(),captionAt(storyCaptions(locale,choice.id),0));
        await viewer.locator(".story-player-header button").click();
        await page.waitForSelector(".story-screen video[src]",{state:"detached"});
      }
      await page.locator(".story-drawer").scrollIntoViewIfNeeded();
      assert.ok(await page.locator(".story-progress").evaluate(n=>n.getBoundingClientRect().top>=-1 && n.getBoundingClientRect().bottom < innerHeight));
      if(i===0) {
        await page.goBack(); await progress("occasion",3);
        await page.goForward(); await progress("story",4);
      }
      const film = featuredFilms(species, selected)[1];
      if (i<2) await page.locator(".cinema").screenshot({path:"test-results/cinema-shelf-"+locale+".png"});
      if (admin) {
        await cards.nth(1).locator(".cinema-preview").click();
        await viewer.locator(".cinema-create").click();
      }
      else await page.locator("[data-film="+film.id+"]").click();
      await progress("recipient",5); await answer(1);
      await progress("about",6); await page.fill("[name=pet-name]","Bella"); await page.click("[data-gender=girl]"); await page.fill("[name=birthday]","2021-03-10"); await next();
      await progress("breed",7);
      const breed = species==="dog" ? "Corgi" : "Maine Coon";
      const field = page.locator("[name=breed]");
      await field.fill("a");
      const options = page.locator(".breed-picker [role=option]");
      const matches = await options.allTextContents();
      assert.ok(matches.length && matches.every(x=>x.normalize("NFD").toLowerCase().startsWith("a")));
      assert.ok(matches.includes(species==="dog"?"Akita":"American Curl"));
      assert.ok(!matches.includes(species==="dog"?"American Curl":"Akita"));
      assert.ok(await field.evaluate(el=>document.getElementById(el.getAttribute("aria-controls")).getBoundingClientRect().top >= el.getBoundingClientRect().bottom));
      assert.equal(await page.locator("datalist").count(),0);
      if (i<2) await page.locator(".cinema").screenshot({path:"test-results/cinema-breeds-"+locale+".png"});
      await field.press("ArrowDown"); await field.press("Enter");
      assert.equal(await field.inputValue(),matches[0]);
      if (fromAdminMenu) {
        // Move a list out of its expected parent to exercise step recovery independently
        // of the shortcut fix. Retrying should never submit a GET or replace the draft.
        await field.click();
        await page.locator(".breed-picker [role=listbox]").evaluate(list => {
          const wrapper = document.createElement("div");
          list.replaceWith(wrapper);
          wrapper.append(list);
        });
        await field.press("Escape");
        await page.getByRole("button", { name: cinema(locale,"retryStep") }).click();
        await progress("breed",7);
        assert.equal(await field.inputValue(), matches[0]);
        assert.equal(page.url(),origin+moviePath+"?offer=video");
      }

      // Browser translation may replace the original text node with a new font element.
      // Selecting either shortcut must leave that replacement intact.
      const shortcuts = page.locator(".breed-shortcuts button");
      if (admin || locale === "es-es") await shortcuts.evaluateAll(buttons => {
        for (const button of buttons) {
          const text = document.createTreeWalker(button, NodeFilter.SHOW_TEXT).nextNode();
          const translated = document.createElement("font");
          translated.textContent = button.dataset.breed === "mixed" ? "Mixed" : "None";
          text.replaceWith(translated);
        }
      });
      for (const choice of ["mixed","none"]) {
        const button = page.locator("[data-breed="+choice+"]");
        await button.click();
        assert.equal(await button.getAttribute("aria-pressed"),"true");
        assert.equal(await field.inputValue(),cinema(locale,choice));
        assert.equal(await button.locator("svg").isVisible(),true);
        if (admin || locale === "es-es") assert.equal(await button.locator("font").count(),1);
      }
      if (fromAdminMenu) {
        await next(); await progress("look",8);
        await page.click(".cinema-back"); await progress("breed",7);
        assert.equal(await field.inputValue(),cinema(locale,"none"));
        assert.equal(page.url(),origin+moviePath+"?offer=video");
      }
      await field.fill(breed.slice(0,3)); await page.getByRole("option",{name:breed,exact:true}).click();
      assert.equal(await field.inputValue(),breed);
      await next();
      await progress("look",8);
      const look = species==="cat" ? {size:"small",build:"average",tail:"fluffy"} : {size:"tiny",build:"slim",tail:"curled",curl:"tight"};
      assert.equal(await page.locator("[data-look="+(species==="cat"?"curled":"fluffy")+"]").count(),0);
      for (const choice of Object.values(look)) await page.click("[data-look="+choice+"]");
      if (i<4) await page.locator(".cinema").screenshot({path:"test-results/cinema-look-"+locale+".png"});
      if (species==="dog") {
        await page.click("[data-look=long]");
        assert.equal(await page.locator(".look-curl").count(),0);
        await page.click("[data-look=curled]");
        assert.equal(await page.locator(".look-curl [aria-pressed=true]").count(),0);
        await page.click("[data-look=tight]");
      }
      if (i===0) {
        // Alternate the form and browser controls, then switch pets twice.
        for (const changeTo of ["cat","dog"]) {
          const previous = ["breed","about","recipient","story","occasion","photo","species"];
          for (const [index,step] of previous.entries()) {
            if (index%2) await page.goBack();
            else await page.click(".cinema-back");
            await progress(step,7-index);
          }
          await page.click("[data-species="+changeTo+"]");
          await progress("photo",2); await next();
          await progress("occasion",3); await page.click("[data-answer="+selected+"]");
          await progress("story",4);
          const updated = featuredFilms(changeTo, selected);
          assert.deepEqual(await cards.locator("[data-film]").evaluateAll(nodes => nodes.map(n => n.dataset.film)),updated.map(f => f.id));
          await page.click("[data-film="+updated[1].id+"]");
          await progress("recipient",5); await answer(1);
          await progress("about",6); await next();
          await progress("breed",7);
          assert.equal(await field.inputValue(),"");
          await field.fill(changeTo==="dog" ? breed : "Maine Coon");
          await next(); await progress("look",8);
          assert.equal(await page.locator("[data-look][aria-pressed=true]").count(),0);
          if (changeTo==="cat") await page.click("[data-look=fluffy]");
          else for (const choice of Object.values(look)) await page.click("[data-look="+choice+"]");
        }
      }
      await next();
      await progress("personality",9); await page.fill("[name=memory]","The garden"); await page.fill("[name=message]","For you"); await next();
      await progress("onSet",10);
      const poster = page.locator(".story-print a[download]");
      await poster.waitFor();
      assert.deepEqual(await poster.evaluate(async a=>{const img=new Image();img.src=a.href;await img.decode();return [img.width,img.height];}),[1200,1600]);
      if (i===0) {
        await page.click(".cinema-print button"); await progress("photo",2); await next(); await progress("onSet",10);
        await page.click(".cinema-back"); await progress("personality",9);
        await page.goForward(); await progress("onSet",10);
      }
      const card = page.locator(".cinema-poster");
      await poster.waitFor();
      assert.equal(await card.locator("h3").textContent(),filmTitle(locale,film));
      assert.equal(await card.locator(".cinema-poster-price span").textContent(),phrase(locale,"payOnce"));
      assert.equal(await card.locator(".cinema-poster-price strong").textContent(),formatUSD(locale,4900));
      assert.equal(await card.locator(".cinema-admin-note").count(),admin ? 1 : 0);
      assert.equal(await card.locator("s,del").count(),0);
      assert.ok(await card.evaluate(el=>{
        const title=el.querySelector("h3"), price=el.querySelector(".cinema-poster-price");
        const button=el.querySelector("a[download]");
        return title.clientWidth >= price.clientWidth-1 && title.getBoundingClientRect().bottom <= price.getBoundingClientRect().top &&
          el.scrollWidth <= el.clientWidth+1 && button.clientHeight>=44 &&
          parseFloat(getComputedStyle(button).borderRadius)>=button.clientHeight/2;
      }),"poster title, price or download pill clipped in "+locale);
      if (admin && locale==="en") {
        assert.equal(await card.locator("h3").innerText(),filmTitle(locale,film));
        assert.ok(await card.locator("h3").evaluate(el=>el.clientHeight <= parseFloat(getComputedStyle(el).lineHeight)+1));
      }
      if (locale==="en" || locale==="de") {
        await page.setViewportSize({width,height:1300});
        await card.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
        await card.screenshot({path:"test-results/cinema-poster-"+(admin?"admin-":"")+locale+".png"});
        await page.setViewportSize({width,height:900});
      }
      if (locale==="en") {
        const [download]=await Promise.all([page.waitForEvent("download"), poster.click()]);
        assert.equal(download.suggestedFilename(),"MyPawStory.jpg");
        assert.equal(await download.failure(),null);
      }
      await next(); await progress("extras",11);
      assert.equal(await page.locator("input[name=photo-pack]").isChecked(),false);
      const films = [];
      if (i!==2) {
        await page.check("input[name=photo-pack]");
        await page.click(".cinema-option button[aria-expanded]");
        const items = page.locator("input[name=extra-film]");
        assert.equal(await items.count(),6);
        for(let j=0;j<3;j++) { await items.nth(j).check(); films.push(await items.nth(j).inputValue()); }
        assert.equal(await items.last().isDisabled(),true);
        await page.click(".cinema-option button[aria-expanded]");
      }
      if (i<2) await page.locator(".cinema").screenshot({path:"test-results/cinema-extras-"+locale+".png"});
      assert.equal(orders.length,before);
      await next(); await progress("summary",12);
      if (admin) {
        assert.equal(await page.locator("input[type=email]").count(),0);
        await page.route("**/api/video",r=>r.fulfill({status:422,json:{error:"invalid"}}));
        await page.locator(".movie-permission input").check();
        const sent=page.waitForRequest(req=>req.method()==="POST" && new URL(req.url()).pathname==="/api/video");
        await page.locator(".movie-submit").click();
        const req=await sent, body=await payload(req);
        assert.equal(req.headers()["x-pawstory-admin-video"],"w".repeat(43));
        assert.equal(body.get("duration"),"30");
        assert.deepEqual(JSON.parse(body.get("extras")),{photos:true,films});
        assert.deepEqual(JSON.parse(body.get("story")).profile.look,look);
        assert.equal(orders.length,before);
      } else {
        assert.equal(await page.locator(".cinema-total b").textContent(),formatUSD(locale,i===2?4900:13250));
        assert.equal(await page.locator(".cinema-summary dl div").count(),i===2?2:6);
        if (i<2) await page.locator(".cinema").screenshot({path:"test-results/cinema-summary-"+locale+".png"});
        await page.locator(".movie-starter input[type=email]").fill("buyer@example.invalid");
        for(const checkbox of await page.locator(".movie-permission input[required]").all())await checkbox.check();
        await page.locator(".movie-starter button[type=submit]").click();
        await page.locator(".movie-starter [role=alert]").waitFor();
        assert.equal(orders.length,before+1);
        const order=orders.at(-1);
        assert.deepEqual([order.offer,order.tier,order.photos,order.video.duration],["video","short",1,"30"]);
        const profile=order.video.story.profile;
        assert.deepEqual([profile.name,profile.gender,profile.birthDate,profile.breed,profile.concept,profile.gift.occasion],
          ["Bella","girl","2021-03-10",breed,film.id,selected]);
        assert.deepEqual(profile.look,look);
        assert.equal(profile.species,species);
        assert.equal(profile.style,"realistic");
        assert.deepEqual(order.video.extras,{photos:i!==2,films});
      }
      assert.equal(previews.length,covers);
      console.log("Movie checkout",locale,selected,admin?"admin":"customer");
    }
    assert.equal(played.size,48);
    console.log("Played all 48 live action previews with localized audio.");
    for (const [i,story] of giftStories.entries()) {
      const locale = locales[i % locales.length];
      admin = [5,7].includes(i);
      const count = [1,1,2,5,1,2,1,1][i];
      const offer = ["comic","bundle","bundle","premium","comic","bundle","comic","premium"][i];
      const entry = "create" + (admin ? "?test=bundle" : "");
      const base = origin + "/" + locale;
      const before = previews.length, sales = orders.length;
      const width = [1440,320,390,768,360,1280,414,390,390,1440,390,390,320,390,1280][i];
      await page.setViewportSize({ width, height: 900 });
      await page.goto(base + "/" + entry);
      await at("recipient");
      assert.equal(await page.locator(".story-question").innerText(), guide(locale, "recipient"));
      if (i === 0 || i === 1) await page.screenshot({ path: "test-results/guided-" + locale + ".png", fullPage: true });
      await answer(1); await at("occasion"); await answer(i === 4 ? 1 : 3);
      await at("story");
      assert.equal(await page.locator("[name=gift-story]").count(), 8);
      assert.equal(await page.locator('input[value="heaven"]').count(), 0);
      assert.equal(await page.locator('.story-shelf label:has(input[value="golden-butterfly"]) strong').innerText(), adventureName(locale, "golden-butterfly"));
      if (i === 4) await page.locator('.story-shelf label:has(input[value="by-your-side"]) small').waitFor();
      await page.locator('[name=gift-story][value="' + story + '"]').check();
      if (i < 2) await page.locator(".story-guide").screenshot({ path: "test-results/stories-" + locale + ".png" });
      await next(); await at("photo");
      for (let n = 0; n < count; n++) {
        if (n) await page.locator(".studio-actions button").click();
        await page.locator(".studio-drop input").last().setInputFiles("public/art/milo-run.webp");
        await page.locator(".studio-photo").nth(n).waitFor();
      }
      if (i === 1 && count === 1) {
        await page.locator(".studio-drop input").first().setInputFiles("public/art/real-pet.webp");
        await page.locator(".studio-photo").nth(1).waitFor();
        await page.locator(".studio-photo-choice").last().click();
        assert.equal(await page.locator('.studio-photo[data-selected="true"]').count(), 2);
        assert.equal(await page.locator(".studio-photo-choice").last().getAttribute("aria-pressed"), "true");
      }
      await page.locator(".studio-checkbox input").check();
      await next();
      for (let n = 0; n < count; n++) {
        await at("species"); await answer(n % 2); await at("name");
        await page.fill("[name=pet-name]", "Milo" + n); await next(); await at("personality");
        await page.fill("[name=habits]", "Loves cheese"); await next();
      }
      await at("memory");
      await page.fill("[name=memory]", "Walking along the beach"); await next();
      await at("message");
      await page.fill("[name=message]", "For you ♥"); await next();
      await at("free");
      const poster = page.locator(".story-print a[download]");
      await poster.waitFor();
      assert.deepEqual(await poster.evaluate(async a => {
        const image = new Image(); image.src = a.href; await image.decode();
        return [image.naturalWidth, image.naturalHeight, a.href.startsWith("data:image/jpeg")];
      }), [1200,1600,true]);
      assert.equal(previews.length, before);
      assert.equal(orders.length, sales);
      if (i < 4) await page.locator(".story-guide").screenshot({ path: "test-results/poster-" + locale + ".png" });
      await next(); await at("choices");
      for (const product of bookOffers) {
        const card = page.locator('.story-products label:has(input[value="' + product + '"])');
        assert.equal((await card.textContent()).includes(formatPrice(locale, product)), !admin);
      }
      if (count === 5) assert.ok(await page.locator('[value=bundle]').isDisabled());
      await page.locator('[name=story-product][value="' + offer + '"]').check();
      await next();
        await page.locator(".studio-book img").first().waitFor();
        const request = previews.at(-1);
        assert.equal(request.admin, admin ? "1" : undefined);
        assert.equal(request.data.adventure, story);
        assert.equal(request.data.gift.message, "For you ♥");
        assert.equal(request.data.gift.recipient, "partner");
        assert.equal(request.data.pets.length, count);
        assert.equal(request.data.pets[0].memory, "Walking along the beach");
        assert.equal(request.photo, "image/jpeg");
        assert.equal(await page.locator("[name=package]:checked").inputValue(), offer);
        if (offer !== "comic") await page.locator(".bundle-editor .studio-checkbox input").check();
        if (!admin) {
          await page.locator("input[type=email]").fill("buyer@example.invalid");
          await page.locator(".studio-card input[type=checkbox]").last().check();
        }
        await page.locator(".studio-card button[type=submit]").click();
        await page.locator(".studio-card [role=alert]").waitFor();
        const order = orders.at(-1);
        assert.equal(!!order.admin, admin);
        if (offer !== "comic") {
          assert.equal(order.video.duration, offer === "premium" ? "120" : "60");
          assert.deepEqual(order.video.story, { voice: "warm", subtitles: true });
        }
      assert.equal(orders.length, sales + 1);
      assert.equal(orders.at(-1).offer, offer);
      console.log(locale, story, count, offer, admin ? "admin" : "customer");
    }

    for (const locale of locales) {
      await page.goto(origin + "/" + locale + "/gift#" + token);
      await page.locator(".gift-letter button").click();
      assert.equal(await page.locator(".gift-letter blockquote").innerText(), "For you, Milo ♥");
      await page.locator(".studio-reader img").first().waitFor();
      assert.equal(await page.locator("input, a[href*=orders]").count(), 0);
      if (locale === "en") {
        await page.locator(".story-download button").first().click();
        const video = page.locator(".story-download video");
        await video.waitFor({ timeout: 120000 });
        await page.waitForFunction(() => document.querySelector(".story-download video")?.duration > 59);
        assert.equal(media.filter(k => k === "voice").length, 6);
        assert.equal(media.filter(k => k === "scene").length, 6);
      }
    }
    await page.goto(origin + "/en/gift#" + "f".repeat(43));
    await page.locator(".gift-letter button").click();
    await page.locator(".gift-letter [role=alert]").waitFor();
    assert.deepEqual(errors, []);
    console.log("Passed guided creation, posters, all 8 story choices, customer and admin flows, gift reading and movie assembly.");
  } catch (e) {
    console.error(page.url().split("#")[0], await page.locator("body").innerText().then(s => s.slice(-850)), errors);
    await page.screenshot({ path: "test-results/guided-error.png" });
    throw e;
  } finally { await context.close(); }
}
