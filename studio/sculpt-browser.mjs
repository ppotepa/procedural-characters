import assert from "node:assert/strict";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import {smartCheck} from "./smart-fx-browser.mjs";
import {inBrowser} from "./browser-test.mjs";

await inBrowser(async ({send,evaluate,until,downloads}) => {
  const url = new URL("index.html#seed=2s6ur5&actor=2", import.meta.url);
  const navigation = await send("Page.navigate", { url: url.href });
  assert.equal(navigation.errorText, undefined);
  await until(() => evaluate(`document.readyState === "complete" && Boolean(document.querySelector("#portrait")) && document.querySelector("#badge")?.textContent.trim().length > 0`), "the sculpt canvas and first portrait", 300);
  assert.equal(await evaluate(`location.protocol`), "file:", "page opens from file://");
  assert.equal(await evaluate(`location.hash`), "#tab=portrait&seed=2s6ur5&actor=2", "initial seed and actor survive URL normalization");
  assert.equal(await evaluate(`document.querySelector("#error").hidden`), true, "WebGL renderer starts without a page error");
  assert.equal(await evaluate(`document.querySelectorAll("#actor option").length`), 20, "twenty actor choices are available");

  const pixelHash = async () => evaluate(`(() => {
    const canvas=document.querySelector("#portrait"), gl=canvas.getContext("webgl2");
    const pixels=new Uint8Array(canvas.width*canvas.height*4);
    gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    let hash=2166136261, opaque=0;
    for(let i=0;i<pixels.length;i+=4){
      if(pixels[i+3]>200) opaque++;
      if((i/4)%4===0){ hash=Math.imul(hash^pixels[i],16777619); hash=Math.imul(hash^pixels[i+1],16777619); hash=Math.imul(hash^pixels[i+2],16777619); hash=Math.imul(hash^pixels[i+3],16777619); }
    }
    return {hash:hash>>>0,opaque};
  })()`, 60000);
  const render = async label => {
    await evaluate(`new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))`, 60000);
    return pixelHash();
  };
  const first = await render("initial frame");
  assert(first.opaque > 20000, `canvas is blank (${first.opaque} opaque pixels)`);

  const actorHashes = new Set([first.hash]);
  for (const actor of [0, 5, 19]) {
    await evaluate(`{const s=document.querySelector("#actor");s.value=${JSON.stringify(String(actor))};s.dispatchEvent(new Event("change"));}`);
    const frame = await render(`actor ${actor}`);
    assert(frame.opaque > 20000, `actor ${actor} canvas is blank`);
    actorHashes.add(frame.hash);
  }
  assert.equal(actorHashes.size, 4, "at least three alternate actors change the rendered portrait");

  const changeInput = async (id, value) => {
    await evaluate(`{const e=document.querySelector(${JSON.stringify(`#${id}`)});e.value=${JSON.stringify(String(value))};e.dispatchEvent(new Event("input",{bubbles:true}));}`);
  };
  assert.equal(await evaluate("document.getElementById('distance').valueAsNumber"),2900);
  const originalCamera=await pixelHash();
  await changeInput("distance",1700);
  assert.notEqual((await render("near camera")).hash,originalCamera.hash);
  assert.ok(await evaluate("location.hash.includes('distance=1700')"));
  await changeInput("distance",2900);
  assert.equal((await render("restored camera")).hash,originalCamera.hash);

  await evaluate("document.getElementById('autoLook').click()");
  await changeInput("lookX",-80);
  const lookingLeft=await render("left gaze");
  await changeInput("lookX",80);
  assert.notEqual((await render("right gaze")).hash,lookingLeft.hash);
  assert.ok(await evaluate("location.hash.includes('aim=1')"));
  await evaluate("document.getElementById('autoLook').click()");
  assert.equal((await render("automatic gaze")).hash,originalCamera.hash);

  await evaluate("document.getElementById('contact').click()");
  assert.notEqual((await render("camera contact")).hash,originalCamera.hash);
  assert.ok(await evaluate("location.hash.includes('contact=1')"));
  await evaluate("document.getElementById('contact').click()");
  assert.equal((await render("natural gaze")).hash,originalCamera.hash);

  let before = await pixelHash();
  await changeInput("yaw", 78);
  let after = await render("yaw change");
  assert.notEqual(after.hash, before.hash, "yaw changes rendered pixels");

  before = after;
  await evaluate(`{const e=document.querySelector("#shadows");e.checked=!e.checked;e.dispatchEvent(new Event("change",{bubbles:true}));}`);
  after = await render("shadow change");
  assert.notEqual(after.hash, before.hash, "shadow toggle changes rendered pixels");

  before = after;
  await changeInput("azimuth", 90);
  after = await render("light change");
  assert.notEqual(after.hash, before.hash, "light direction changes rendered pixels");

  before = after;
  await evaluate(`document.querySelector("#color").click()`);
  after = await render("color mode");
  assert.notEqual(after.hash, before.hash, "clay/color toggle changes rendered pixels");
  assert(await evaluate(`document.querySelector("#portrait").toDataURL("image/png").startsWith("data:image/png;base64,")`), "canvas exports a PNG data URL");

  // The contact sheet renders one WebGL portrait per animation frame.
  const beforeGallery = await pixelHash();
  await evaluate(`document.querySelector("#show").click()`);
  await until(() => evaluate(`document.querySelectorAll("#thumbnails button").length===20 && [...document.querySelectorAll("#thumbnails button")].every(button=>button.querySelector("canvas"))`),
    "all twenty cast thumbnails", 600);
  assert.equal(await evaluate(`document.querySelector("#gallery").open`), true, "thumbnail gallery opens as a dialog");
  await evaluate(`document.querySelectorAll("#thumbnails button")[1].click()`);
  await until(() => evaluate(`!document.querySelector("#gallery").open && document.querySelector("#badge").textContent.startsWith("NPC 02")`),
    "second thumbnail selection", 100);
  assert.equal(await evaluate(`document.querySelector("#actor").value`), "1", "thumbnail selects actor index one");
  assert.equal(await evaluate(`document.querySelector("#hair").checked`), true, "thumbnail selection enables hair");
  assert.equal(await evaluate(`document.querySelector("#extras").checked`), true, "thumbnail selection enables extras");
  assert.equal(await evaluate(`document.querySelector("#color").getAttribute("aria-pressed")`), "true", "thumbnail selection switches to color");
  let selectedFrame = await render("thumbnail actor selection");
  assert.notEqual(selectedFrame.hash, beforeGallery.hash, "thumbnail selection updates the live portrait");

  // Hair and extra headwear/eyewear each affect this selected curly, hatted actor.
  const setChecked = async (id, value) => evaluate(`{const e=document.querySelector(${JSON.stringify(`#${id}`)});e.checked=${value};e.dispatchEvent(new Event("change",{bubbles:true}));}`);
  before = selectedFrame;
  await setChecked("hair", false);
  after = await render("hair off");
  assert.notEqual(after.hash, before.hash, "hair checkbox changes rendered pixels");
  await setChecked("hair", true);
  selectedFrame = await render("hair on");
  assert.notEqual(selectedFrame.hash, after.hash, "hair checkbox restores hair geometry");
  await setChecked("extras", false);
  after = await render("extras off");
  assert.notEqual(after.hash, selectedFrame.hash, "extras checkbox changes rendered pixels");
  await setChecked("extras", true);
  selectedFrame = await render("extras on");
  assert.notEqual(selectedFrame.hash, after.hash, "extras checkbox restores accessories");

  const selectValue=async(id,value)=>evaluate(`{const e=document.getElementById(${JSON.stringify(id)});e.value=${JSON.stringify(String(value))};e.dispatchEvent(new Event('change'));}`);
  await evaluate("document.getElementById('next').click()");
  assert.equal(await evaluate("document.getElementById('actor').value"),"2");
  await evaluate("document.getElementById('prev').click()");
  assert.equal(await evaluate("document.getElementById('actor').value"),"1");
  await evaluate("document.getElementById('styleTab').click()");
  assert.ok(await evaluate("document.getElementById('beard').offsetWidth>0"));
  await evaluate("document.getElementById('faceTab').click()");
  await selectValue("actor",13);
  assert.equal(await evaluate("new URLSearchParams(document.getElementById('tab-expressions').hash.slice(1)).get('actor')"),"13");
  await render("long hair");
  const swing=()=>evaluate(`(()=>{
    const gl=document.getElementById('portrait').getContext('webgl2');
    const p=gl.getParameter(gl.CURRENT_PROGRAM);
    return [...gl.getUniform(p,gl.getUniformLocation(p,"hairSwing"))];
  })()`);
  assert.deepEqual(await swing(),[0,0]);
  await changeInput("yaw",-24);
  await until(async()=>Math.abs((await swing())[0])>.001,"inertia on manual turn",25);
  const displaced=await pixelHash();
  await until(async()=>(await swing()).every(x=>x===0),"end of hair response",60);
  const settled=await pixelHash();
  assert.notEqual(displaced.hash,settled.hash,"tip movement affects the rendered pose");
  await changeInput("cornerL",68);
  assert.notEqual((await render("corner")).hash,settled.hash);
  await changeInput("cornerL",0);
  assert.equal((await render("return to rest")).hash,settled.hash);
  await selectValue("beard","beard");
  assert.notEqual((await render("beard")).hash,settled.hash);
  await selectValue("beard","auto");
  assert.equal((await render("remove beard")).hash,settled.hash);
  await selectValue("actor",1);
  await render("return to hat");

  const pngFiles = () => readdirSync(downloads).filter(file => file.endsWith(".png"));
  const newPng = async (previous, label) => {
    let file;
    await until(() => {
      file = pngFiles().find(candidate => !previous.has(candidate));
      return Boolean(file);
    }, label, 120);
    const bytes = readFileSync(join(downloads, file));
    assert.equal(bytes.toString("ascii", 1, 4), "PNG", `${label} is a PNG file`);
    return { file, width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  };

  const liveBeforeAngles = await pixelHash();
  const filesBeforeAngles = new Set(pngFiles());
  await evaluate(`document.querySelector("#angles").click()`);
  const anglePng = await newPng(filesBeforeAngles, "three-angle PNG");
  assert.equal(anglePng.width, 2400, "three-angle export is 2400 pixels wide");
  assert.equal(anglePng.height, 800, "three-angle export is 800 pixels high");
  const restoredLive = await pixelHash();
  assert.equal(restoredLive.hash, liveBeforeAngles.hash, "angle export restores the live canvas");

  const filesBeforeSave = new Set(pngFiles());
  await evaluate(`document.querySelector("#save").click()`);
  const livePng = await newPng(filesBeforeSave, "live portrait PNG");
  assert.equal(livePng.width, 800, "live portrait export retains original canvas width");
  assert.equal(livePng.height, 800, "live portrait export retains original canvas height");

  await evaluate(`document.querySelector("#motion").click()`);
  const movingStart = await pixelHash();
  await sleep(550);
  const movingEnd = await pixelHash();
  assert.notEqual(movingEnd.hash, movingStart.hash, "animation changes rendered pixels");
  await evaluate(`document.querySelector("#motion").click()`);
  await render("pause settle");
  const paused = await pixelHash();
  await sleep(300);
  const pausedAgain = await pixelHash();
  assert.equal(pausedAgain.hash, paused.hash, "pause freezes the rendered frame");

  // Speech begins playback and disables manual mouth opening; pause stops it.
  const setAction = async mode => evaluate(`{const e=document.querySelector("#action");e.value=${JSON.stringify(mode)};e.dispatchEvent(new Event("change",{bubbles:true}));}`);
  await setAction("speech");
  await until(() => evaluate(`document.querySelector("#motion").textContent==="Pauza" && document.querySelector("#open").disabled`),
    "speech playback controls", 80);
  assert.equal(await evaluate(`document.querySelector("#phraseRow").hidden`), false, "speech mode shows the phrase field");
  const speechStart = await pixelHash();
  await until(async () => (await pixelHash()).hash !== speechStart.hash, "speech animation to change the portrait", 80);
  await evaluate(`document.querySelector("#motion").click()`);
  await until(() => evaluate(`document.querySelector("#motion").textContent==="Animuj"`), "speech pause", 50);
  await render("speech pause settle");
  const speechPaused = await pixelHash();
  await sleep(250);
  assert.equal((await pixelHash()).hash, speechPaused.hash, "speech pause freezes the portrait");

  await changeInput("time",731);
  const targetFrame=await render("seek to speech cue");
  await changeInput("time",167);
  const alternateFrame=await render("other speech cue");
  assert.notEqual(alternateFrame.hash,targetFrame.hash);
  await changeInput("time",731);
  assert.equal((await render("repeat seek")).hash,targetFrame.hash,"same timestamp reproduces speech");
  assert.equal(await evaluate("document.getElementById('motion').textContent"),"Animuj");

  // Typing mode rebuilds its timeline when the text changes and remains playable.
  await setAction("typing");
  await evaluate(`{const e=document.querySelector("#phrase");e.value="Dzien dobry, chcialem zapytac o jutro.";e.dispatchEvent(new Event("change",{bubbles:true}));}`);
  await until(() => evaluate(`document.querySelector("#action").value==="typing" && document.querySelector("#motion").textContent==="Pauza" && !document.querySelector("#open").disabled`),
    "typing playback controls", 80);
  assert.equal(await evaluate(`document.querySelector("#phraseRow").hidden`), false, "typing mode keeps the phrase field visible");
  const typingStart = await pixelHash();
  await until(async () => (await pixelHash()).hash !== typingStart.hash, "typing animation to change the portrait", 80);
  await evaluate(`document.querySelector("#motion").click()`);
  await until(() => evaluate(`document.querySelector("#motion").textContent==="Animuj"`), "typing pause", 50);
  await evaluate("document.getElementById('rest').click()");
  await render("return to rest");
  assert.equal(await evaluate("document.getElementById('action').value"),"idle");
  assert.equal(await evaluate("document.getElementById('time').valueAsNumber"),0);
  assert.equal(await evaluate("document.getElementById('portrait').getContext('webgl2').getError()"),0);
  // A single frozen dialogue frame drives both UI targets and survives
  // a JSON handoff into the standalone embedded player on another page.
  await evaluate("document.querySelector('button[data-view=both]').click();document.getElementById('front').click()");
  await setAction("speech");
  await changeInput("time",150);
  const shared=await render("paired view");
  assert.ok(await evaluate("document.querySelector('#vector svg [data-layer=lip-seam]')?.getAttribute('d')?.length>0"));
  const mouth=()=>evaluate("document.querySelector('#vector [data-layer=lip-seam]').getAttribute('d')");
  const sharedMouth=await mouth();
  const tile=()=>evaluate("document.querySelector('#vector image[data-layer=skin-relief]').getAttribute('href')");
  const initialTile=await tile();
  await evaluate("document.getElementById('viewTab').click()");
  assert.ok(await evaluate("document.getElementById('flip').offsetWidth>0"));
  const flip=()=>evaluate("document.getElementById('flip').click()");
  await flip();
  assert.notEqual((await render("paired light flip")).hash,shared.hash);
  assert.notEqual(await tile(),initialTile);
  assert.equal(await mouth(),sharedMouth);
  await flip();
  assert.equal((await render("paired light restored")).hash,shared.hash);
  assert.equal(await tile(),initialTile);
  await changeInput("time",25);
  await render("closed pair");
  assert.notEqual(await mouth(),sharedMouth);
  await changeInput("time",150);
  assert.equal((await render("paired seek")).hash,shared.hash);
  assert.equal(await mouth(),sharedMouth);
  const previousFiles=new Set(pngFiles());
  await evaluate("document.getElementById('save').click()");
  const pair=await newPng(previousFiles,"paired PNG");
  assert.deepEqual([pair.width,pair.height],[1600,800]);
  await evaluate("document.getElementById('data').click()");
  let json;
  await until(()=>Boolean(json=readdirSync(downloads).find(f=>f.endsWith(".json"))),"export JSON");
  const frameData=JSON.parse(readFileSync(join(downloads,json),"utf8"));
  assert.equal(frameData.version,1);
  assert.equal(frameData.timeMs,150);
  assert.ok(frameData.person.id && frameData.person.appearance && frameData.person.anatomy);
  assert.doesNotMatch(JSON.stringify(frameData),/Mamo|trust|reactionAt|timeline|stress/);
  await evaluate("document.querySelector('button[data-view=svg]').click()");
  await render("SVG only");
  assert.ok(await evaluate("document.getElementById('light').offsetWidth>0"));
  assert.equal(await tile(),initialTile);
  assert.ok(await evaluate("location.hash.includes('view=svg') && !document.getElementById('portrait').offsetWidth"));
  assert.equal(await mouth(),sharedMouth);
  await send("Page.navigate",{url:new URL("index.html#tab=conversation",import.meta.url).href});
  await until(()=>evaluate("!!document.querySelector('#friend svg') && typeof ProceduralCharacters!=='undefined'"),"embedded player");
  await changeInput("seek",1210);
  const dialogueTime=await evaluate("document.getElementById('seek').valueAsNumber");
  await selectValue("renderer","webgl");
  assert.equal(await evaluate("document.querySelectorAll('.face canvas').length"),2);
  assert.equal(await evaluate("document.getElementById('seek').valueAsNumber"),dialogueTime);
  await selectValue("renderer","svg");
  assert.equal(await evaluate("document.querySelectorAll('.face svg').length"),2);
  assert.equal(await evaluate("document.getElementById('seek').valueAsNumber"),dialogueTime);
  const probe=async (frame)=>{
    const api=ProceduralCharacters;
    const hosts=[document.createElement("div"),document.createElement("div")];
    document.body.append(...hosts);
    const players=["svg","webgl"].map((renderer,i)=>api.createPortrait(hosts[i],{renderer,person:frame.person,view:frame.view}));
    players.forEach(p=>p.renderFrame(frame));
    const [svg,mesh]=players;
    const photo=mesh.snapshot();
    const seam=hosts[0].querySelector("[data-layer=lip-seam]").getAttribute("d");
    const canvas=hosts[1].querySelector("canvas");
    const gl=canvas.getContext("webgl2");
    const bytes=new Uint8Array(800*800*4);
    gl.readPixels(0,0,800,800,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
    let hash=2166136261;
    for(let i=0;i<bytes.length;i+=16) for(let j=0;j<4;j++) hash=Math.imul(hash^bytes[i+j],16777619);
    const scene={mode:"speech",language:"EN",text:"Papa!",reaction:"Śmiech"};
    const timeline=api.createScene(scene);
    const a=api.sampleFrame(frame.person,timeline,25);
    const b=api.sampleFrame(frame.person,timeline,150);
    mesh.renderFrame(a);svg.renderFrame(a);
    const closed=!hosts[0].querySelector("[data-layer=mouth-interior]").getAttribute("d");
    const first=mesh.snapshot();
    svg.renderFrame(b);mesh.renderFrame(b);
    const changed=mesh.snapshot()!==first && !!hosts[0].querySelector("[data-layer=mouth-interior]").getAttribute("d");
    for(const p of players) p.setScene(scene);
    const baked=[];
    for(const p of players) {
      const {png,meta}=await p.bake({duration:500,size:64,frames:4});
      const bitmap=await createImageBitmap(png);
      const sampler=document.createElement("canvas");
      sampler.width=bitmap.width;sampler.height=bitmap.height;
      const ctx=sampler.getContext("2d");
      ctx.drawImage(bitmap,0,0);
      bitmap.close();
      const colors=meta.frames.map(({x,y})=>ctx.getImageData(x,y,64,64).data.reduce((sum,v)=>sum+v,0));
      const lcd=await p.bake({duration:250,fps:8,size:64,fx:api.fxProfiles.lcd.fx});
      const smart=await createImageBitmap(lcd.png);
      ctx.clearRect(0,0,sampler.width,sampler.height);
      ctx.drawImage(smart,0,0);
      smart.close();
      const palette=new Set();
      const pixels=ctx.getImageData(0,0,128,64).data;
      for(let i=0;i<pixels.length;i+=4)if(pixels[i+3])palette.add(pixels[i]);
      baked.push({meta,animated:new Set(colors).size>1,visible:colors.every(v=>v>0),
        lcd:lcd.meta.fx.stability>0&&palette.size===4});
    }
    mesh.renderFrame(frame);
    const same=photo===mesh.snapshot();
    for(const p of players) p.destroy();
    return {seam,hash:hash>>>0,closed,changed,same,baked};
  };
  const result=await evaluate("("+probe.toString()+")("+JSON.stringify(frameData)+")",90000);
  assert.equal(result.seam,sharedMouth);
  assert.equal(result.hash,shared.hash);
  assert.ok(result.closed && result.changed && result.same);
  assert.ok(result.baked.every(b=>b.animated && b.visible && b.lcd));
  assert.deepEqual(result.baked[0].meta,result.baked[1].meta);
  // A changed hash cannot establish direction. Compare mirrored cheek
  // patches on a fixed frontal crop, with face accessories removed.
  const lightProbe=async()=>{
    const api=ProceduralCharacters,actors=api.castFor("2s6ur5");
    const out={};
    for(const kind of ["svg","webgl"]) {
      const host=document.createElement("div"),canvas=document.createElement("canvas");
      canvas.width=canvas.height=400;
      host.style.cssText="width:400px;position:fixed;left:-600px";document.body.append(host);
      const c=canvas.getContext("2d",{willReadFrequently:true});
      const gpu=document.createElement("canvas");
      gpu.width=gpu.height=400;
      const draw=kind==="svg"?api.svgTarget(host):api.webglTarget(gpu);
      const measures=[];
      for(const person of actors) {
        const frame=api.sampleFrame(person,api.createScene({idle:false}),0);
        const values=[];
        for(const azimuth of [-48,48]) {
          const view={azimuth,elevation:27,fill:.38,hair:false,extras:false,beard:"none",shadows:true};
          const svg=draw(frame,view);
          if(kind==="svg") {
            svg.setAttribute("viewBox","-148 42 696 696");
            const img=new Image();
            img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(draw.snapshot(400));
            await img.decode();c.clearRect(0,0,400,400);c.drawImage(img,0,0);
          } else {c.clearRect(0,0,400,400);c.drawImage(gpu,0,0);}
          function luma(x) {
            const d=c.getImageData(x-9,175,18,18).data;
            let s=0;for(let i=0;i<d.length;i+=4)s+=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];return s/324;
          }
          values.push(luma(154)-luma(246));
        }
        measures.push(values);
      }
      draw.dispose?.();host.remove();
      out[kind]={flips:measures.filter(([l,r])=>l>0&&r<0).length,changes:measures.filter(([l,r])=>l>r).length,avgChange:measures.reduce((s,[l,r])=>s+l-r,0)/20};
    }
    return out;
    };
  const lighting=await evaluate("("+lightProbe.toString()+")()",90000);
  for(const kind of ["svg","webgl"]) assert.equal(lighting[kind].flips,20,kind+" cheek lighting");
  console.log("Directional cheek contrast",lighting);
  await send("Page.navigate",{url:new URL("index.html#seed=2s6ur5&actor=10&view=both&color=1&extras=1&hair=1&yaw=0&pitch=0&body=0&fx=vga",import.meta.url).href});
  await until(()=>evaluate("!!document.querySelector('#fxVector canvas')"),"PostFX profile link");
  assert.equal(await evaluate("document.querySelector('#fxProfiles [aria-pressed=true]').dataset.profile"),"vga");
  const screenshot=await send("Page.captureScreenshot",{format:"png"});
  writeFileSync(join(tmpdir(),"portrait-fx-studio.png"),Buffer.from(screenshot.data,"base64"));
  const profileProbe=async()=>{
    const get=id=>document.getElementById(id);
    const pair=()=>["fxVector","fxMesh"].map(id=>get(id).firstChild);
    const update=async button=>{
      const old=pair()[0];
      button.click();
      while(pair()[0]===old)await new Promise(resolve=>requestAnimationFrame(resolve));
      return pair();
    };
    const fps=get("fps").value;
    const card=document.createElement("canvas");
    card.width=1584;card.height=648;
    const c=card.getContext("2d");
    c.imageSmoothingEnabled=false;
    c.fillStyle="#10151d";c.fillRect(0,0,card.width,card.height);
    const samples=[];
    for(const [index,button] of [...get("fxProfiles").children].entries()) {
      const tiles=await update(button);
      const x=8+(index%3)*524,y=8+Math.floor(index/3)*320;
      c.fillStyle="#1a242e";c.fillRect(x,y,520,316);
      c.fillStyle="#f4d28c";c.font="bold 19px Tahoma";
      c.fillText(button.textContent,x+16,y+34);
      c.font="15px Tahoma";c.fillStyle="#c1ced2";c.textAlign="right";
      c.fillText(tiles[0].width+" px   /   "+get("fxDither").selectedOptions[0].textContent,x+504,y+33);
      c.textAlign="left";
      const pixels=tiles.map((tile,i)=>{
        const left=x+4+256*i;
        const bg=c.createRadialGradient(left+115,y+155,10,left+115,y+155,212);
        bg.addColorStop(0,"#50616b");bg.addColorStop(1,"#24313b");
        c.fillStyle=bg;c.fillRect(left,y+54,256,256);
        c.drawImage(tile,left,y+54,256,256);
        c.fillStyle="#dbe4e9";c.font="bold 14px Consolas";
        c.fillText(i?"3D":"2D",left+11,y+76);
        return tile.toDataURL();
      });
      samples.push({key:button.dataset.profile,size:tiles[0].width,fps:get("fps").value,
        valid:tiles.every(t=>t.width===+get("fxSize").value)&&pixels[0]!==pixels[1],
        paletteAvailable:!get("fxPalette").disabled,
        ditherLocked:get("fxDither").disabled,
        levelsLocked:get("fxLevels").disabled,
        dither:get("fxDither").value,levels:+get("fxLevels").value});
      if(button.dataset.profile==="vga") {
        const flat=await update(get("fxDepth"));
        if(flat[0].toDataURL()!==pixels[0]||flat[1].toDataURL()===pixels[1])throw Error("Unexpected depth mask");
        const restored=await update(button);
        if(restored.some((t,i)=>t.toDataURL()!==pixels[i]))throw Error("Profile is not repeatable");
      }
    }
    return {fps,samples,png:card.toDataURL().split(",")[1],gl:get("portrait").getContext("webgl2").getError()};
  };
  const profiles=await evaluate("("+profileProbe.toString()+")()",60000);
  assert.equal(profiles.gl,0);
  assert.deepEqual(profiles.samples.map(s=>s.size),[128,96,192,128,64,128]);
  assert(profiles.samples.every(s=>s.valid&&s.fps===profiles.fps));
  const psxSample=profiles.samples.find(s=>s.key==="psx");
  assert.deepEqual({paletteAvailable:psxSample.paletteAvailable,ditherLocked:psxSample.ditherLocked,
    levelsLocked:psxSample.levelsLocked,dither:psxSample.dither,levels:psxSample.levels},
    {paletteAvailable:true,ditherLocked:true,levelsLocked:true,dither:"psx",levels:32},
    "PSX keeps the target selector available and forces its matrix and 32 levels");
  const vgaSample=profiles.samples.find(s=>s.key==="vga");
  assert.equal(vgaSample.ditherLocked,false,"the regular dither selector unlocks after PSX");
  assert.equal(vgaSample.levelsLocked,true,"palette profiles keep custom RGB levels locked after PSX");
  const preview=join(tmpdir(),"portrait-fx-profiles.png");
  writeFileSync(preview,Buffer.from(profiles.png,"base64"));
  await selectValue("actor",3);
  await render("second actor for PostFX");
  const alternate=await evaluate("("+profileProbe.toString()+")()",60000);
  assert.notEqual(alternate.png,profiles.png);
  assert.equal(alternate.gl,0);
  writeFileSync(join(tmpdir(),"portrait-fx-alternate.png"),Buffer.from(alternate.png,"base64"));
  for(const [button,columns] of [["save",2],["angles",3]]) {
    const before=new Set(pngFiles());
    await evaluate("document.getElementById('"+button+"').click()");
    const exported=await newPng(before,"processed "+button);
    assert.deepEqual([exported.width,exported.height],[128*columns,128]);
  }
  await evaluate("document.getElementById('retroGallery').open=true");
  await send("Emulation.setDeviceMetricsOverride",{width:375,height:812,deviceScaleFactor:1,mobile:true});
  assert(await evaluate("document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('#fxProfiles button')].every(b=>b.offsetWidth>60)"));
  await send("Emulation.setDeviceMetricsOverride",{width:1366,height:900,deviceScaleFactor:1,mobile:false});
  console.log("Six looks, VGA replay, depth toggle and shared FPS passed.",preview);
  await smartCheck(evaluate);
  // Decode the exported PNG and compare the first sprite with the live FX preview.
  const fxProbe=async(profile)=>{
   const get=id=>document.getElementById(id);
   const wait=ms=>new Promise(r=>setTimeout(r,ms));
   get("actor").value="0";get("actor").dispatchEvent(new Event("change"));
   get("fxTab").click();get("fxPixel").click();
   if(profile) {
     document.querySelector('[data-profile="'+profile+'"]').click();
     get("fxDuration").value="0.5";
     get("fxDuration").dispatchEvent(new Event("input",{bubbles:true}));
   }
   const side=+get("fxSize").value;
   get("action").value="speech";get("action").dispatchEvent(new Event("change"));
   await wait(180);
   const old=get("fxVector").firstChild;
   get("time").value=0;get("time").dispatchEvent(new Event("input"));
   for(let n=0;n<80&&get("fxVector").firstChild===old;n++)await wait(80);
   await wait(250);
   const data=[];
   for(const renderer of ['svg','webgl']){
    get('fxSource').value=renderer;
    get('fxBake').click();
    for(let i=0;i<200 && get("sheetResult").hidden && !get("sheetProgress").hidden;i++)await wait(80);
    if(get('sheetResult').hidden)throw Error(get("sheetStatus").textContent);
    const c=get("sheetGrid").firstChild;
    const meta=await (await fetch(get('sheetJSON').href)).json();
    const tile=get(renderer==="svg"?"fxVector":"fxMesh").firstChild;
    if(!tile) throw Error(renderer+' '+get('error').textContent+' '+get('stage').dataset.view);
    const pixels=tile.getContext('2d').getImageData(0,0,side,side).data;
    const png=await (await fetch(get("sheetPNG").href)).blob();
    const img=await createImageBitmap(png);
    const test=document.createElement('canvas');test.width=img.width;test.height=img.height;
    test.getContext("2d").drawImage(img,0,0);
    const first=test.getContext("2d").getImageData(0,0,side,side).data;
    const err=pixels.filter((v,i)=>v!==first[i]).length;
    const decoded=test.getContext("2d").getImageData(0,0,img.width,img.height).data;
    const palette=new Set();let transparent=0;
    for(let j=0;j<decoded.length;j+=4){
      if(!decoded[j+3])transparent++;else palette.add(decoded.slice(j,j+3).join(","));
    }
    await wait(160);
    const moving=new Set(meta.frames.map(({x,y})=>c.getContext('2d').getImageData(x,y,side,side).data.join(','))).size;
    data.push({meta,err,transparent,colors:palette.size,moving,width:img.width});
    get('sheetClose').click();await wait(150);
   }
   return data;
  };

  const sheets=await evaluate("("+fxProbe.toString()+")()",90000);
  for(const {meta,err,transparent,colors,moving,width} of sheets) {
    assert.deepEqual([meta.fps,meta.size,meta.frames.length,width],[8,64,16,256]);
    assert.equal(err,0,"preview and sheet must match");
    assert.ok(transparent>0&&colors>=3&&colors<=16&&moving>1);
  }
  assert.deepEqual(sheets[0].meta.frames,sheets[1].meta.frames);
  const vga=await evaluate("("+fxProbe.toString()+")('vga')",60000);
  for(const {meta,err,transparent,colors,moving,width} of vga) {
    assert.deepEqual([meta.fps,meta.size,meta.frames.length,width],[8,128,4,256]);
    assert.equal(meta.fx.depth,true);
    assert.equal(meta.fx.palette,"vga");
    assert.equal(err,0,"VGA preview and sheet must match");
    assert.ok(transparent>0&&colors>=3&&colors<=32&&moving>1);
  }
  console.log("8 FPS Pixel and VGA previews match both sprite sheets.");
  console.log("Browser checks passed for SVG, WebGL, paired PNG, controls, three angles, shared frame replay and both sprite sheets.");
});
