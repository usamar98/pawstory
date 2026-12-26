// Run once with PAWSTORY_BROWSER_PATH pointing to Chrome. No HTTP server or paid inference.
import { chromium } from "playwright-core";
import { mkdir, writeFile } from "node:fs/promises";
import { BufferTarget, EncodedPacket, EncodedVideoPacketSource, Mp4OutputFormat, Output } from "mediabunny";
import { tsImport } from "tsx/esm/api";

const { films } = await tsImport("../lib/occasion-films.ts", import.meta.url);
const beats = {
  cake: "🎂", balloon: "🎈", gift: "🎁", candle: "🕯️", hat: "🥳", confetti: "🎉",
  butterfly: "🦋", stars: "🌠", flower: "🌻", rainbow: "🌈", sunset: "🌅", heart: "❤️",
  home: "🏡", key: "🔑", ball: "🎾", map: "🗺️", ribbon: "🎀", sun: "☀️",
  letter: "💌", duck: "🐥", kite: "🪁", bubble: "🫧", leaf: "🍁", bone: "🦴",
  pumpkin: "🎃", ghost: "👻", witch: "🪄", bat: "🦇", moon: "🌙", lantern: "🏮",
  rocket: "🚀", treasure: "💎", cape: "⚡", crown: "👑", boat: "⛵", snow: "❄️",
};
const browser = await chromium.launch({ executablePath: process.env.PAWSTORY_BROWSER_PATH, headless: true });
try {
  await mkdir("public/teasers", { recursive: true });
  const page = await browser.newPage();
  await page.route("**/*", route => route.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
  await page.goto("https://teaser.test/");
  for (const [n, { id, occasion }] of films.entries()) {
    const result = await page.evaluate(async ({ n, id, icon, occasion }) => {
      const canvas = document.createElement("canvas");
      canvas.width = 480; canvas.height = 384;
      const c = canvas.getContext("2d", { alpha: false });
      const { PI, sin, cos, abs } = Math;
      const night = occasion === "halloween" || ["stars", "rocket", "candle"].includes(id);
      const snow = id === "snow", party = occasion === "celebration", cat = n % 3 === 1;
      const skies = [["#538fc4","#ffdfa8","#59988e","#206863"],["#d86574","#ffd791","#aa535c","#613858"],
        ["#559bb4","#ffedbe","#639874","#286350"],["#8765ad","#ffc7ab","#956992","#523f72"]];
      const [top,bottom,back,front] = night ? ["#1c1848","#c45b87","#593568","#27193f"] :
        snow ? ["#3f7caf","#fee7db","#7294b7","#d8e5f7"] : skies[id === "sunset" ? 1 : n % 4];
      function dot(x,y,r,h,color) {
        c.fillStyle=color; c.beginPath(); c.ellipse(x,y,r,h,0,0,2*PI); c.fill();
      }
      function draw(color,d) { c.fillStyle=color; c.fill(new Path2D(d)); }
      const cream="#fff3d9", ink="#391f2b";
      const [fur,gold] = cat ? (n%2===1?["#68738b","#9aa5b8"]:["#b86842","#f99a5a"]) :
        (n%2===0?["#df732e","#ffb049"]:["#733c2e","#a85b3a"]);
      const chunks=[];
      let description, poster, failure;
      const encoder = new VideoEncoder({output(packet,meta){
        const bytes = new Uint8Array(packet.byteLength); packet.copyTo(bytes);
        chunks.push({ data:Array.from(bytes), type:packet.type, time:packet.timestamp/1e6 });
        if (meta?.decoderConfig?.description) description = Array.from(new Uint8Array(meta.decoderConfig.description));
      },error:e=>{ failure=e.message; }});
      encoder.configure({codec:"avc1.42001f",width:480,height:384,framerate:20,bitrate:480000,
        hardwareAcceleration:"prefer-software",latencyMode:"realtime",avc:{format:"avc"}});
      for(let frame=0;frame<80;frame++){
        const t=frame*PI/40, run=sin(4*t), leap=(1-cos(t))*.5, bob=abs(run)*10;
        const bg=c.createLinearGradient(0,0,0,284);
        bg.addColorStop(0,top); bg.addColorStop(1,bottom);
        c.fillStyle=bg; c.fillRect(0,0,480,384);
        c.shadowBlur=45; c.shadowColor="#ffcd78";
        dot(90,105+18*cos(t),47,47,"#fff1c7"); c.shadowBlur=0;
        for(let j=0;j<36;j++){
          const x=(j*217+3*n+sin(t)*14)%500, y=(j*67+9)%215;
          if(night)dot(x,y,1.5+sin(t+j),1.5+sin(t+j),cream);
          else if(j<7)dot(x,y,60,6,"#ffffff38");
        }
        for(let j=0;j<3;j++){
          const col=[back,back,front][j];
          c.globalAlpha=.54+.23*j;
          for(let i=-2;i<12;i++) {
            const x=i*58+cos(t)*(4+j*6), y=236+j*36+35*sin(i*.66+j*8+n);
            dot(x,y+73,120,113,col);
            for(let k=0;k<3;k++){
              const h=35+25*sin(i*9+j+k*.9);
              const u=x+17*k;
              draw(col,"M"+(u-16)+" "+(y-23)+"h32l-16 "+(-h-18)+"Z");
            }
          }
        }
        c.globalAlpha=1;
        dot(233,406,465,125,front);
        draw("#ffe6aa4a","M55 384 Q500 294 208 284 Q560 291 400 384Z");
        if(party)for(let i=0;i<12;i++){
          const y=28*sin(i/11*PI);
          draw([cream,"#ea5168","#ffc648"][i%3],"M"+i*42+" "+(y-3)+"l38 2 -20 38Z");
        }
        // Stage the background for this particular story.
        if (occasion === "adoption" || ["bone","letter","sunset"].includes(id)) {
          c.save();c.translate(82,192);c.rotate(-.04);
          c.fillStyle="#ffe2b0";c.fillRect(-52,-15,103,91);
          c.fillStyle="#763545";c.fillRect(20,-75,15,45);
          draw("#bf4c3f","M-72 -13L0 -77L70 -13Z");
          c.fillStyle="#6f3b41";c.fillRect(-12,18,30,57);
          for (const side of [-1,1]) {
            c.fillStyle="#ffb448";c.fillRect(32*side-9,0,18,24);
            c.fillStyle="#fff9ce";c.fillRect(32*side-9,10,18,3);
          }
          c.restore();
        }
        if (occasion === "halloween" || id === "crown") {
          for(const [u,h] of [[24,145],[80,103],[114,159]]){
            c.fillStyle=front;c.fillRect(u-22,h,48,145);
            draw(front,"M"+(u-32)+" "+h+"h68l-36 -73Z");
            for(const w of [20,47])dot(u,h+w,5,10,"#ffe5a0");
          }
          for (let j=0;j<4;j++){
            c.save();c.translate(472-125*j-31*cos(t),50+sin(2*t+j*2)*12+j*4);c.scale(.6,.68+.5*sin(t*9+j));
            draw(front,"M-26 -4 Q-7 -9 0 9 Q6 -9 27 -6 Q11 -2 10 8 Q4 6 0 14 Q-3 8 -11 9 Q-11 -2 -26 -4");c.restore();
          }
        }
        if (["duck","boat","rainbow","bubble"].includes(id)) {
          dot(456,280,148,39,"#6cc9cf");
          for (let j=0;j<13;j++)dot(339+7*j,284+14*sin(j*9),12+6*cos(2*t+j),1.6,"#fffedd99");
        }
        if (id==="rainbow") {
          for(const [i,col] of ["#f98b89","#fac37b","#ffe58a","#99dbab","#88d9ed","#da9ef1"].entries()){
            c.strokeStyle=col; c.lineWidth=9;
            c.beginPath();c.arc(242,254,226-i*9,PI,2*PI);c.stroke();
          }
        }
        if(id==="rocket") {
          dot(92,105+18*cos(t),47,47,"#f19263");
          c.save();c.translate(92,105+18*cos(t)); c.rotate(-.45);
          c.lineWidth=9;c.strokeStyle="#ffc693";c.beginPath();c.ellipse(0,0,80,12,0,0,PI*2);c.stroke();c.restore();
        }
        const tender = occasion === "memorial";
        const seated = tender && id!=="flower" || ["crown","hat","ribbon","candle","sun","home","treasure"].includes(id);
        const speed = ["cape","pumpkin","ball"].includes(id)?1.5:1;
        const lift=seated?0:(night?20:6)*leap;
        const x=seated ? 185+8*sin(t) : 160+69*leap, y=seated?209+4*sin(t):196-bob*speed-14*leap-lift, size=seated?.93+.04*sin(t):.83+.24*leap;
        dot(x,326,100-16*leap,13,"#2114304d");
        c.save(); c.translate(x,y); c.scale(size,size);
        c.save();c.translate(-50,84);c.rotate(sin(3*t)*.53);
        draw(fur,"M20 12 Q-82 20 -53 -76 Q-34 -34 8 -40Z");
        draw(cream,"M-51 -29 Q-63 -50 -53 -76 Q-43 -47 -23 -44Z");c.restore();
        dot(0,67,67,65,fur);dot(0,70,46,60,cream);
        for(const s of [-1,1]){
          c.save(); c.translate(s*38,75); c.rotate(-s*.2+(seated ? sin(t)*.1 : run*.4));
          dot(0,14,21,35,fur);dot(0,43+(seated ? 0 : run*s*16),23,19,cream);
          if(!seated && s*run<-.3)dot(0,49+run*s*16,11,8,"#ecaa95");c.restore();
        }
        const scarf=night?"#ffa138":"#cd3247";
        draw(scarf,"M-60 49L0 97L65 45L-55 26Z");
        c.translate(0,seated?0:3*run); c.rotate(seated?.2*sin(t)+.12:-.09+.12*sin(2*t));
        for(const s of [-1,1]){
          c.save(); c.scale(s,1); c.translate(52,-38); c.rotate(.15*run);
          draw(fur,"M-33 -10 Q36 -107 45 -72 Q58 -7 30 45Z");
          draw("#f38f81","M-5 -9 Q31 -70 36 -54 Q42 -12 28 13Z");c.restore();
        }
        dot(0,3,95,77,fur); dot(0,-5,89,66,gold);
        draw(cream,"M-91 17 Q-41 41 -18 -8 L-5 -68 Q10 -81 16 -26 Q24 38 91 17 Q72 77 0 82 Q-73 76 -91 17");
        for(const s of [-1,1]){
          const eye=37*s;
          if(frame===31||frame===32||frame===64) dot(eye,0,13,2,ink);
          else {dot(eye,0,16,20,ink);dot(eye+4,-7,6,6,"white");dot(eye-4,9,3,3,"#b47853");}
          dot(55*s,24,13,6,"#e962626c");dot(eye,-31,10,4,cream);
          if(cat) for(let k=0;k<3;k++)dot(s*(66+k*4),26+k*6,28,1,ink);
        }
        dot(0,37,20,20,ink); dot(0,52,13,13+run*4,"#f76676");
        for(const s of [-1,1])dot(s*15,26,25,17,cream);
        draw(ink,"M-16 14 Q-16 4 0 6 Q28 6 10 21 Q0 34 -16 14");dot(-6,11,5,2,"#ffffff66");
        c.restore();
        // The pet reacts to a different object in each adventure.
        const rolling=["ball","pumpkin","duck","boat","treasure","bone","cake","gift","home"].includes(id);
        let itemX=360+sin(t)*40-16*leap, itemY=140+62*cos(t+n);
        let angle=.22*sin(t*2), scale=1;
        if(rolling){
          itemX=413-85*leap;itemY=249-abs(sin(3*t))*12;
          if(id==="ball"||id==="pumpkin"){angle=-t;itemY-=abs(sin(3*t))*(id==="ball"?131:42);}
          if(id==="duck"||id==="boat")dot(itemX,itemY+35,48,4,"#dbffffb3");
        }
        if (["hat","crown","flower","ribbon"].includes(id)){
          itemX=380-196*leap;itemY=117-(id==="ribbon"?-140:39)*leap;
          angle=.13*sin(t*3);
        }
        if(id==="butterfly"||id==="ghost"||id==="bat"){
          itemX=329+74*cos(t); itemY=125+64*sin(2*t)+8*cos(13*t);
          scale=.92+.13*sin(10*t);
        }
        if(id==="rocket"){itemY=245-204*leap;itemX=363+35*sin(2*t);angle=-.77+.18*sin(t*5);}
        if(id==="letter"||id==="heart"||id==="key"){
          itemX=380-166*leap;itemY=248+13*sin(t);scale=.87+.16*cos(t*5);
        }
        if(id==="balloon"||id==="kite"){
          itemY=120+46*cos(t);
          c.beginPath();c.moveTo(itemX,itemY);c.quadraticCurveTo(377,179+30*sin(t),x+67,y+64);
          c.lineWidth=2.5;c.strokeStyle=cream;c.stroke();
        }
        const mark=(symbol,u,v,rotation,s)=>{
          c.save();c.translate(u,v);c.rotate(rotation);c.scale(s,s);
          c.font='80px "Segoe UI Emoji"'; c.textAlign="center"; c.textBaseline="middle";
          c.fillStyle=cream;c.shadowBlur=14;c.shadowColor="#38152a59";c.shadowOffsetY=6;
          c.fillText(symbol,0,0);c.restore();
        };
        for(let j=1;j<14;j++)dot(itemX+4*j,itemY+18*sin(t*2+j*.28),5-j/3,5-j/3,"#fff2b380");
        if(id==="witch") {
          c.save(); c.translate(x,y-70);c.rotate(.08*sin(2*t));
          draw("#331c3f","M-70 0 L-13 -108 L39 -123 L7 -91 L57 0Z");dot(0,0,86,14,"#321838");
          draw("#e28545","M-55 -25L44 -25L55 -5L-65 -5Z");c.restore();
        }
        if(id==="bubble"||id==="snow"||id==="leaf"||id==="stars"||id==="flower"||id==="confetti"){
          for(let j=0;j<6;j++)mark(id==="stars"?"⭐":icon,30+j*82+16*cos(t+j),50+39*sin(t*2+j),sin(t+j)*.8,.35);
        }
        if(id==="cape")draw("#d61d38","M"+(x-43)+" "+(y+39)+"Q60 "+(y+run*65)+" 8 "+(y+8)+"L13 "+(y+77)+"Q63 "+(y+53+run*67)+" "+(x-46)+" "+(y+52));
        mark(icon,itemX,itemY,angle,scale);
        const reveal={cake:"🐾",balloon:"🎁",gift:"🎀",candle:"✨",hat:"👑",confetti:"🎺",heart:"🐾",
          duck:"🦆",key:"🏡",home:"❤️",bat:"🌙",ghost:"👻",pumpkin:"🦔",witch:"✨",ribbon:"💛",
          rocket:"⭐",treasure:"🎾",boat:"🌊",snow:"🐾",moon:"🎃",lantern:"🎃",sun:"🏡",bone:"🔎"};
        if(reveal[id])mark(reveal[id],411,80+8*sin(3*t),.16*sin(t),.62*leap*leap);
        for(let j=0;j<48;j++){
          const px=(191*j+30*sin(j+t))%510;
          const py=party||snow?(j*149+frame*5)%400:294+(j*17)%96+sin(t+j)*8;
          const r=3+sin(j*1.2)*2;
          dot(px,py,r,r*.78,snow?cream:[cream,"#face72",night?"#d08afb":"#ff9687"][j%3]);
        }
        if(frame===12)poster=canvas.toDataURL("image/webp",.9).split(",")[1];
        const input=new VideoFrame(canvas,{timestamp:frame*50000,duration:50000});
        encoder.encode(input,{keyFrame:frame%40===0});input.close();
        if(encoder.encodeQueueSize>10)await encoder.flush();
      }
      await encoder.flush(); encoder.close();
      if(failure||chunks.length!==80)throw new Error(failure??"Incomplete preview");
      return { chunks, description, poster };
    }, { n, id, occasion, icon:beats[id] });
    const output = new Output({format:new Mp4OutputFormat(),target:new BufferTarget()});
    const source = new EncodedVideoPacketSource("avc");
    output.addVideoTrack(source);await output.start();
    const decoderConfig={codec:"avc1.42001f",codedWidth:480,codedHeight:384,description:new Uint8Array(result.description)};
    for(const chunk of result.chunks) await source.add(new EncodedPacket(new Uint8Array(chunk.data),chunk.type,chunk.time,1/20),!chunk.time?{decoderConfig}:undefined);
    source.close();await output.finalize();
    await writeFile("public/teasers/"+id+".mp4",new Uint8Array(output.target.buffer));
    await writeFile("public/teasers/"+id+".webp",Buffer.from(result.poster,"base64"));
    console.log(id);
  }
} finally { await browser.close(); }
