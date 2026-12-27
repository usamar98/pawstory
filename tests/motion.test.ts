import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { Input, Mp4InputFormat, BufferSource } from "mediabunny";
import { locales } from "../lib/core";
import { filmTitle, premieres } from "../lib/occasion-films";
import { newProfile, occasions } from "../lib/movie";
import { storyCaptions } from "../lib/story-captions";
import { cinema } from "../lib/cinema-copy";
import { blocking } from "../lib/generation/blocking";
import { corrections, editRequest, lockedScript, motionFilm } from "../lib/generation/motion";
import { validEdit } from "../lib/generation/film-frames";
import { fixes } from "../lib/generation/film-review";
import { movieBudget } from "../lib/server/video-budget";

test("48 movies × six languages preserve the selected lead, camera action, timeline and localized story", () => {
  const pet = Buffer.from("only this user's photo");
  assert.equal(premieres.length,48);
  assert.equal(Object.keys(blocking).length,48);
  for (const species of ["dog","cat"]) for (const day of occasions) {
    assert.equal(premieres.filter(f => f.species === species && f.occasion === day).length,4);
  }
  for (const locale of locales) {
    assert.ok(cinema(locale,"qualityHold"));
    for (const film of premieres) {
      const profile = {...newProfile(locale), concept:film.id, adventure:film.adventure, species:film.species,
        name:"Pepita", idea:"Private instructions should not override a selected film."};
      assert.equal(motionFilm(profile,"30"),film);
      assert.equal(motionFilm(profile,"60"),undefined);
      assert.equal(motionFilm({...profile,concept:undefined},"30"),undefined);
      assert.equal(motionFilm({...profile,species:film.species === "dog" ? "cat" : "dog"},"30"),undefined);
      const script = lockedScript(film,profile);
      assert.equal(script.locale,locale);
      assert.equal(script.title,filmTitle(locale,film));
      assert.equal(script.shots.length,3);
      const words = script.shots.map(shot=>shot.line).join(" ");
      assert.doesNotMatch(words,/\b(Finn|Nori)\b|\{pet\}|Private instructions/);
      if (["catch-sun","room-for-two"].includes(film.id)) assert.match(words,/Pepita/);
      else assert.equal(words,storyCaptions(locale,film.id).map(c=>c.text).join(" "));
      for (const [i,shot] of script.shots.entries()) {
        assert.ok(shot.line.trim().length > 0 && shot.line.length <= 150,film.id+" "+locale+" "+shot.line);
        assert.equal(shot.action,blocking[film.id][i+1]);
        const edit = editRequest(film.id,i,pet);
        assert.ok(edit.prompt.includes(shot.action) && edit.prompt.includes(shot.scene));
        assert.ok(edit.prompt.includes("@Video1") && edit.prompt.includes("@Image1"));
        assert.doesNotMatch(edit.prompt,/Private instructions/);
        assert.equal(edit.video_url,"https://www.mypawstory.app/motion/v1/"+film.id+"-"+(i+1)+".mp4");
        assert.deepEqual(edit.image_urls,["data:image/jpeg;base64,"+pet.toString("base64")]);
        assert.equal(edit.keep_audio,false);
        assert.equal(edit.enable_safety_checker,true);
        for (const reason of Object.keys(corrections) as (keyof typeof corrections)[]) {
          const retry = editRequest(film.id,i,pet,reason,{size:"large",build:"slim",tail:"curled",curl:"tight"});
          assert.match(retry.prompt,/tightly curled tail/);
          assert.ok(retry.prompt.length < 2500);
        }
      }
    }
  }
  assert.throws(()=>editRequest("red-stage",3,pet));
  assert.throws(()=>editRequest("../escape" as "red-stage",0,pet));
  assert.ok(movieBudget("30","reference-voice").units * 10 >= 518);
  assert.ok(movieBudget("30","reference").units * 10 >= 512);
});

test("every motion segment is a distinct 10-second silent HD MP4 with ten source samples", async () => {
  const seen = new Set<string>();
  for (const film of premieres) for (let i = 1; i <= 3; i++) {
    const key = film.id + "-" + i;
    const bytes = await readFile("public/motion/v1/" + key + ".mp4");
    assert.ok(await validEdit(bytes),key);
    const input = new Input({formats:[new Mp4InputFormat()],source:new BufferSource(bytes)});
    try {
      assert.equal(await input.getPrimaryAudioTrack(),null);
      assert.ok(Math.abs((await input.computeDuration()) - 10) < .05,key);
    } finally {input.dispose();}
    const sheet = await sharp("lib/generation/motion-frames/" + key + ".jpg").metadata();
    assert.deepEqual([sheet.width,sheet.height],[1800,720]);
    seen.add(createHash("sha256").update(bytes).digest("hex"));
  }
  assert.equal(seen.size,144);
  assert.equal(await validEdit(new Uint8Array(100)),false);
});

test("all five failure categories require a repair on the affected segment, and missing checks never pass", () => {
  const ok = {action:true,identity:true,visibility:true,continuity:true,realism:true};
  const accepted = {opening:ok,middle:ok,ending:ok};
  assert.deepEqual(fixes(accepted),[]);
  for (const [reason, correction] of Object.entries(corrections)) {
    const faults = fixes({...accepted,middle:{...ok,[reason]:false}});
    assert.deepEqual(faults,[{index:1,reason}]);
    assert.ok(editRequest("red-stage",1,Buffer.from("pet"),faults[0].reason).prompt.includes(correction));
  }
  assert.throws(()=>fixes({...accepted,ending:{}}));
  assert.throws(()=>fixes(null));
});
