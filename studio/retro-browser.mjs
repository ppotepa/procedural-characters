import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {existsSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {inBrowser} from "./browser-test.mjs";

const referenceDirectory=process.env.RETRO_REFERENCE_DIR||join(tmpdir(),"retro-baseline");
const referencePath=join(referenceDirectory,"frames.json");
const reference=existsSync(referencePath)?JSON.parse(readFileSync(referencePath,"utf8")):null;
const expectedKeys=2*6*3*2;
if(reference)assert.equal(Object.keys(reference).length,expectedKeys,"K0 reference has 72 frame digests");

const profiles=["vga","amiga","psx","neon","lcd","ink"];
const times=[0,375,1250];
const actors=[10,13];
const expectedSizes=[128,96,192,128,64,128];

async function captureFrames({send,evaluate,until},url) {
  const frames={};
  for(const actor of actors) {
    const pageUrl=new URL(url.href);
    pageUrl.hash=`tab=portrait&seed=2s6ur5&actor=${actor}&view=both&color=1&extras=1&hair=1&yaw=0&pitch=0&body=0&fx=vga`;
    const navigation=await send("Page.navigate",{url:pageUrl.href});
    assert.equal(navigation.errorText,undefined,`actor ${actor} page navigation`);
    await until(()=>evaluate("Boolean(document.querySelector('#fxVector canvas')&&document.querySelector('#fxMesh canvas'))"),
      `actor ${actor} paired portrait`,300);
    assert.equal(await evaluate("location.protocol"),"file:","studio runs offline from file://");
    assert.equal(await evaluate("document.querySelector('#hair').checked && document.querySelector('#extras').checked"),true,
      "reference hair and extras are enabled");
    await evaluate(`{const fps=document.getElementById("fps");fps.value="8";fps.dispatchEvent(new Event("change",{bubbles:true}));}`);

    // Keep the six legacy looks usable as the standalone control check, even when K0 is unavailable.
    const looks=await evaluate(`(()=>[...document.querySelectorAll("#fxProfiles [data-profile]")].map(button=>({
      id:button.dataset.profile,size:button.firstElementChild?.width??button.firstElementChild?.querySelector("canvas")?.width??0
    })))()`);
    assert.deepEqual(looks.map(item=>item.id),profiles,"the six classic PostFX looks remain available");

    const data=await evaluate(`(async()=>{
      const get=id=>document.getElementById(id),tiles=()=>["fxVector","fxMesh"].map(id=>get(id).firstChild);
      const raf=()=>new Promise(requestAnimationFrame);
      const wait=async old=>{for(let i=0;i<240;i++){await raf();const pair=tiles();if(pair.every((c,j)=>c&&c!==old[j]))return pair;}throw Error("frame timeout")};
      const set=(id,value,event)=>{get(id).value=value;get(id).dispatchEvent(new Event(event,{bubbles:true}));};
      const sizes=[],out={};
      for(const id of ${JSON.stringify(profiles)}) {
        const old=tiles();document.querySelector('[data-profile='+id+']').click();
        const pair=await wait(old);sizes.push(pair[0].width);
        for(const time of ${JSON.stringify(times)}) {
          const previous=tiles();set("time",time,"input");const current=await wait(previous);
          for(const [index,canvas] of current.entries()) {
            const bytes=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
            let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
            out[[id,time,index].join("/")]=btoa(binary);
          }
        }
      }
      return {sizes,fps:get("fps").value,frames:out};
    })()`,120000);
    assert.deepEqual(data.sizes,expectedSizes,`actor ${actor} six look sizes`);
    assert.equal(data.fps,"8",`actor ${actor} looks preserve FPS`);
    for(const [suffix,base64] of Object.entries(data.frames)) {
      const key=`${actor}/${suffix}`;
      frames[key]=createHash("sha256").update(Buffer.from(base64,"base64")).digest("hex");
    }
  }
  return frames;
}

await inBrowser(async context=>{
  const currentUrl=new URL("index.html",import.meta.url);
  const current=await captureFrames(context,currentUrl);
  assert.equal(Object.keys(current).length,expectedKeys,"captured 72 clean RGBA tiles");

  if(reference) {
    const mismatches=[];
    for(const [key,digest] of Object.entries(current))if(reference[key]!==digest)mismatches.push(key);
    assert.equal(mismatches.length,0,
      `K0 clean tile comparison: ${expectedKeys-mismatches.length}/${expectedKeys} identical; first mismatches: ${mismatches.slice(0,4).join(", ")}`);
    console.log(`K0 clean tiles: ${expectedKeys}/${expectedKeys} RGBA digests identical (${referencePath}).`);
  } else {
    console.log(`Historical comparison unavailable: no K0 archive at ${referenceDirectory}. Current controls ran as a standalone suite.`);
  }

  // Verify target-selector availability, forced PSX settings, and restoration of the stored dither on exit.
  await context.evaluate(`(()=>{
    const set=(id,value,event="change")=>{const el=document.getElementById(id);el.value=value;el.dispatchEvent(new Event(event,{bubbles:true}));};
    const dither=document.getElementById("fxDither");
    const method=[...dither.options].find(option=>option.value==="atkinson");
    if(!method)throw Error("Atkinson option is unavailable");
    document.getElementById("fxOn").checked=true;
    document.getElementById("fxOn").dispatchEvent(new Event("change",{bubbles:true}));
    set("fxDither","atkinson");
    set("fxPalette","psx");
    const palette=document.getElementById("fxPalette"),levels=document.getElementById("fxLevels");
    if(palette.disabled)throw Error("PSX incorrectly locks the color target");
    if(!dither.disabled||dither.value!=="psx")throw Error("PSX matrix is not forced");
    if(!levels.disabled||levels.value!=="32")throw Error("PSX does not force 32 levels");
    set("fxPalette","vga");
    if(dither.disabled||dither.value!=="atkinson")throw Error("Leaving PSX did not restore the chosen dither method");
    if(levels.value!=="0")throw Error("Leaving PSX did not restore palette levels");
    return true;
  })()`);
  console.log("PSX keeps the palette selector available, forces its matrix and 32 levels, and restores the stored dither on exit.");
});

const digestPixels=({width,height,rgba})=>createHash("sha256")
  .update(Buffer.from(rgba,"base64")).update(`${width}x${height}`).digest("hex");

await inBrowser(async({send,evaluate,until})=>{
  const load=async href=>{
    await send("Page.navigate",{url:"about:blank"});
    await send("Page.navigate",{url:href});
    await until(()=>evaluate("document.readyState==='complete' && Boolean(document.querySelector('#portrait'))"),"retro E2 portrait",300);
    await until(()=>evaluate("Boolean(document.querySelector('#fxVector canvas')&&document.querySelector('#fxMesh canvas'))"),"retro E2 paired preview",300);
  };
  const base=new URL("index.html#tab=portrait&seed=2s6ur5&actor=13&view=both&color=1&extras=1&hair=1&yaw=0&pitch=0&body=0&fx=portrait96",import.meta.url);
  await load(base.href);
  const initial=await evaluate(`(()=>({actor:document.getElementById("actor").value,time:document.getElementById("time").value,
    idle:document.getElementById("idlePreset").value,fps:document.getElementById("fps").value}))()`);
  assert.equal(await evaluate("document.getElementById('fxPalette').value"),"vga");
  await evaluate(`(()=>{
    const set=(id,value,event="change")=>{const el=document.getElementById(id);el.value=value;el.dispatchEvent(new Event(event,{bubbles:true}));};
    document.getElementById("retroScreen").open=true;
    set("fxPalette","tri3");
    document.querySelector('[data-screen-preset="off"]').click();
    if(document.querySelector('[data-screen-preset="off"]').getAttribute("aria-pressed")!=="true")throw Error("clean screen preset did not apply");
    document.querySelector('[data-retro-reset="screen"]').click();
    if(document.querySelector('[data-screen-preset="retro"]').getAttribute("aria-pressed")!=="true")throw Error("screen reset did not restore the preset CRT");
    document.getElementById("fxOn").checked=false;document.getElementById("fxOn").dispatchEvent(new Event("change",{bubbles:true}));
    if(document.getElementById("fxPalette").value!=="tri3")throw Error("disabling FX lost the palette edit");
    document.getElementById("fxOn").checked=true;document.getElementById("fxOn").dispatchEvent(new Event("change",{bubbles:true}));
    if(document.getElementById("fxPalette").value!=="tri3")throw Error("restoring FX lost the palette edit");
  })()`);
  assert.deepEqual(await evaluate(`(()=>({actor:document.getElementById("actor").value,time:document.getElementById("time").value,
    idle:document.getElementById("idlePreset").value,fps:document.getElementById("fps").value}))()`),initial,
    "palette and screen edits preserve actor, pose time, idle profile, and FPS");
  assert.equal(await evaluate("document.getElementById('fxSize').value"),"96","Portret 96 keeps its grid size");
  await until(()=>evaluate("location.hash.includes('fxv1=')"),"retro link update",80);
  const savedLink=await evaluate("location.href");
  assert(new URL(savedLink).hash.includes("fxv1="),"edited retro state is encoded in the address");
  await evaluate("document.getElementById('tab-styles').click()");
  await evaluate("document.getElementById('tab-portrait').click()");
  assert(new URL(await evaluate("location.href")).hash.includes("fxv1="),"changing tabs retains the full retro address state");
  await load(savedLink);
  assert.equal(await evaluate("document.getElementById('fxPalette').value"),"tri3","full retro state reloads from the link");
  assert.equal(await evaluate("document.getElementById('fxOn').checked"),true,"enabled state reloads from the link");
  assert.equal(await evaluate("document.querySelector('[data-screen-preset=retro]').getAttribute('aria-pressed')"),"true",
    "screen reset result reloads from the link");
  assert.deepEqual(await evaluate(`(()=>({actor:document.getElementById("actor").value,time:document.getElementById("time").value,
    idle:document.getElementById("idlePreset").value,fps:document.getElementById("fps").value}))()`),initial,
    "link reload preserves actor, pose time, idle profile, and FPS");
  const legacy=new URL("index.html#tab=portrait&seed=2s6ur5&actor=13&view=both&fx=vga",import.meta.url);
  await load(legacy.href);
  assert.equal(await evaluate("document.querySelector('#fxProfiles [aria-pressed=true]').dataset.profile"),"vga",
    "legacy profile links continue to load");
  await load(savedLink);

  // Compare exact PNG pixels and JSON snapshots with the preview screen enabled and disabled.
  await evaluate(`(()=>{
    window.__retroDownload=null;
    const click=HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click=function(){if(this.download)window.__retroDownload={name:this.download,href:this.href};return click.call(this);};
    window.__retroPixels=async href=>{
      const bitmap=await createImageBitmap(await(await fetch(href)).blob());
      const canvas=document.createElement("canvas");canvas.width=bitmap.width;canvas.height=bitmap.height;
      const ctx=canvas.getContext("2d");ctx.drawImage(bitmap,0,0);bitmap.close();
      const bytes=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
      return {width:canvas.width,height:canvas.height,rgba:btoa(binary)};
    };
    const t=document.getElementById("time");t.value="0";t.dispatchEvent(new Event("input",{bubbles:true}));
  })()`);
  await until(()=>evaluate("window.__retroDownload===null"),"download interceptor",10);
  const exportSnapshot=async screenMode=>{
    await evaluate(`(()=>{
      document.getElementById("retroScreen").open=true;
      document.querySelector('[data-screen-preset="${screenMode}"]').click();
      window.__retroDownload=null;
    })()`);
    const expectedMode=screenMode==="off"?"off":"crt";
    const exports={};
    for(const [button,key] of [["save","png"],["angles","angles"]]) {
      await evaluate(`document.getElementById(${JSON.stringify(button)}).click()`);
      await until(()=>evaluate("Boolean(window.__retroDownload?.href)"),`${key} export download`,120);
      const file=await evaluate("window.__retroDownload");
      assert(file?.href,`${key} export produced a download`);
      exports[key]=await evaluate(`window.__retroPixels(${JSON.stringify(file.href)})`);
      await evaluate("window.__retroDownload=null");
    }
    await evaluate("document.getElementById('data').click()");
    const frameFile=await evaluate("window.__retroDownload");
    const frame=await evaluate(`fetch(${JSON.stringify(frameFile.href)}).then(r=>r.json())`);
    assert.equal(frame.retro.color.target,"tri3","frame JSON contains the frozen retro state");
    assert.equal(frame.retro.screen.mode,expectedMode,"frame JSON contains the frozen screen choice");
    for(const source of ["webgl","svg"]) {
      await evaluate(`{const select=document.getElementById("fxSource");select.value=${JSON.stringify(source)};select.dispatchEvent(new Event("change",{bubbles:true}));}`);
      await evaluate("document.getElementById('fxBake').click()");
      await until(()=>evaluate("!document.getElementById('sheetResult').hidden"),`${source} spritesheet export`,300);
      const sheet=await evaluate(`(async()=>{
        const png=document.getElementById("sheetPNG").href,json=document.getElementById("sheetJSON").href;
        return {pixels:await window.__retroPixels(png),meta:await fetch(json).then(r=>r.json())};
      })()`,120000);
      assert.equal(sheet.meta.retro.color.target,"tri3",`${source} spritesheet JSON contains the frozen retro state`);
      assert.equal(sheet.meta.retro.screen.mode,expectedMode,`${source} spritesheet JSON contains the frozen screen choice`);
      assert.equal(sheet.meta.renderer,source,`${source} spritesheet records its renderer`);
      exports[`sheet-${source}`]=sheet.pixels;
      await evaluate("document.getElementById('sheetClose').click()");
      await until(()=>evaluate("!document.getElementById('sheet').open"),`${source} spritesheet dialog close`,50);
    }
    return exports;
  };
  const screenLooks=await evaluate(`(async()=>{
    const pane=document.getElementById("fxMesh"), results=[];
    for(const name of ["off","short","retro","terminal","pc","arcade"]) {
      document.querySelector('[data-screen-preset="'+name+'"]').click();
      for(let i=0;i<8;i++)await new Promise(requestAnimationFrame);
      results.push({
        beam:Boolean(pane.querySelector(".crt-beam")),
        glow:Boolean(pane.querySelector(".crt-glow")),
        mask:Number(pane.querySelector(".crt-mask")?.style.opacity||0),
        tint:getComputedStyle(pane.firstChild).filter
      });
    }
    return results;
  })()`);
  assert.deepEqual(screenLooks.map(look=>look.beam),[false,true,true,true,true,true]);
  assert.deepEqual(screenLooks.map(look=>look.glow),[false,true,true,true,true,true]);
  assert(screenLooks[1].mask<screenLooks[2].mask&&screenLooks[2].mask<screenLooks[5].mask);
  assert.equal(screenLooks[3].mask,0,"The monochrome terminal has no RGB mask");
  assert.notEqual(screenLooks[3].tint,"none","Terminal colors a paused portrait");
  const withCrt=await exportSnapshot("retro");
  const withoutCrt=await exportSnapshot("off");
  for(const key of ["png","angles","sheet-webgl","sheet-svg"]) {
    assert.deepEqual([withCrt[key].width,withCrt[key].height],[withoutCrt[key].width,withoutCrt[key].height],`${key} dimensions are stable`);
    assert.equal(digestPixels(withCrt[key]),digestPixels(withoutCrt[key]),`${key} pixels are independent of CRT presentation`);
  }
  const screenPlayback=await evaluate(`(async()=>{
    const get=id=>document.getElementById(id);
    const hash=()=>get("fxMesh").firstChild.toDataURL();
    const raf=()=>new Promise(requestAnimationFrame);
    const results=[];
    get("retroScreen").open=true;
    for(const fps of [4,8,24]) {
      document.querySelector('[data-screen-preset="retro"]').click();
      get("retroScreenStrength").value="100";
      get("retroScreenStrength").dispatchEvent(new Event("input",{bubbles:true}));
      get("fps").value=String(fps);get("fps").dispatchEvent(new Event("change",{bubbles:true}));
      get("rest").click();
      get("time").value="0";get("time").dispatchEvent(new Event("input",{bubbles:true}));
      const before=hash();
      get("motion").click();
      let sameTickDecay=false,lastSample=null,modelChanged=false;
      const started=performance.now();
      while(performance.now()-started<Math.max(500,3500/fps)) {
        const canvas=get("fxMesh").firstChild,time=get("time").value,image=canvas.toDataURL();
        if(image!==before)modelChanged=true;
        if(lastSample&&lastSample.time===time&&lastSample.canvas===canvas&&lastSample.image!==image)sameTickDecay=true;
        lastSample={time,canvas,image};
        await new Promise(resolve=>setTimeout(resolve,20));
      }
      if(get("motion").textContent!=="Pauza")throw Error(fps+" FPS did not start playback");
      if(fps<24&&!sameTickDecay)throw Error(fps+" FPS showed no CRT decay between identical playhead frames");
      if(!modelChanged)throw Error(fps+" FPS playback did not change the preview");
      get("motion").click();
      for(let i=0;i<4;i++)await raf();
      const paused=hash();
      await new Promise(resolve=>setTimeout(resolve,220));
      const held=hash();
      if(paused!==held)throw Error(fps+" FPS CRT preview did not freeze on pause");
      if(fps===4) {
        // Seeking invalidates the trail. Compare its on-screen output with the clean tile at the same pose.
        const playhead=+get("time").value;
        get("time").value=String(playhead+1);get("time").dispatchEvent(new Event("input",{bubbles:true}));
        for(let i=0;i<4;i++)await raf();
        const traceCanvas=get("fxMesh").firstChild;
        const afterSeek=hash();
        document.querySelector('[data-screen-preset="off"]').click();
        for(let i=0;i<60&&get("fxMesh").firstChild===traceCanvas;i++)await raf();
        if(afterSeek!==hash())throw Error("seeking left a CRT trail on the clean frame");
      }
      results.push({fps,sameTickDecay,modelChanged,pausedStable:paused===held});
    }
    return results;
  })()`,60000);
  assert(screenPlayback.every(result=>result.modelChanged&&result.pausedStable),
    "CRT presentation advances at 4/8/24 FPS and freezes when playback pauses");
  assert(screenPlayback.filter(result=>result.fps<24).every(result=>result.sameTickDecay),
    "4/8 FPS screen pixels age while the playhead and canvas identity stay unchanged");
  console.log("E2 CRT ages at the same 4/8 FPS pose, clears after seek, runs at 24 FPS, and freezes on pause.");
  await evaluate("document.getElementById('retroGallery').open=true");
  for(const width of [320,375,1366]) {
    await send("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:width<600});
    assert(await evaluate("document.documentElement.scrollWidth<=innerWidth"),`${width}px PostFX panel has no horizontal page overflow`);
    assert(await evaluate("[...document.querySelectorAll('#fxProfiles button')].every(button=>button.offsetWidth>60)"),
      `${width}px legacy gallery buttons remain reachable`);
  }
  assert(await evaluate("performance.getEntriesByType('resource').every(entry=>!/^https?:/i.test(entry.name))"),
    "the portrait editor makes no network requests");
  await send("Emulation.setDeviceMetricsOverride",{width:1366,height:900,deviceScaleFactor:1,mobile:false});
  console.log("E2 PostFX panel has no horizontal overflow at 320/375/1366 px and makes no network requests.");
  console.log("E2 composition/link reload and exact 2D+3D PNG, angle strip, and spritesheet exports passed with CRT on/off.");
});
