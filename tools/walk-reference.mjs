import { baselineCommit, withBaselineHtml } from "./baseline-html.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { inBrowser } from "../studio/browser-test.mjs";

function installClock(){
  let now=0,id=0;
  Object.defineProperty(performance,"now",{value:()=>now});
  let frames=new Map();
  window.requestAnimationFrame=callback=>{frames.set(++id,callback);return id;};
  window.cancelAnimationFrame=key=>frames.delete(key);
  window.advanceWalk=step=>{
    now+=step;
    const pending=frames;
    frames=new Map();
    for(const fn of pending.values()) fn(now);
  };
}

function collect() {
  const values=[];
  const card=document.querySelector("#cast article[data-selected]");
  const canvas=card.querySelector(":scope > canvas");
  const controls=[...document.querySelector("#directions").querySelectorAll("button")];
  const fpsSelect=document.querySelector("#fps");
  const walking=document.querySelector("#walking");
  walking.checked=true;
  walking.dispatchEvent(new Event("change",{bubbles:true}));
  for(const fps of [4,8,24]) {
    fpsSelect.value=fps;
    if(fpsSelect.value!==String(fps)) throw Error("Missing FPS option");
    fpsSelect.dispatchEvent(new Event("change",{bubbles:true}));
    for(const control of controls) {
      control.click();
      const direction=[];
      for(let i=0;i<16;i++){
        window.advanceWalk(1000/fps);
        direction.push(canvas.toDataURL());
      }
      if(new Set(direction).size<2) throw Error("Walk did not animate");
      values.push(...direction);
    }
  }
  const atlas=()=>{
    const [png,json]=card.querySelectorAll("footer a");
    if(!png.href.startsWith("data:image/png;")) throw Error("Missing walking atlas PNG");
    const meta=JSON.parse(decodeURIComponent(json.href.split(",")[1]));
    if(Object.values(meta.rects).some(row=>row.length!==9)) throw Error("Incomplete walking atlas");
    return [png.href,meta];
  };
  const native=atlas();
  document.querySelector("#walkSize").value="96";
  const palette=document.querySelector("#walkPalette");
  palette.value="vga";
  document.querySelector("#walkDither").value="bayer";
  palette.dispatchEvent(new Event("change",{bubbles:true}));
  return {values,atlases:[native,atlas()]};
}

await withBaselineHtml(async original=>{
  await inBrowser(async({send,until,evaluate})=>{
    await send("Page.addScriptToEvaluateOnNewDocument",{source:"("+installClock+")()"});
    const frames=async(path,actor)=>{
      const url=new URL(path);
      url.hash=new URLSearchParams({tab:"walkers",seed:"2s6ur5",actor});
      await send("Page.navigate",{url:url.href});
      await until(()=>evaluate("document.querySelectorAll('#directions button').length===4"),"walking controls");
      const data=await evaluate("("+collect+")()");
      const digest=value=>createHash("sha256").update(value).digest("hex");
      return {walk:data.values.map(digest),atlases:data.atlases.map(([png,meta])=>[digest(png),meta])};
    };
    let count=0;
    for(const actor of [10,13]){
      const baseline=await frames(original,actor);
      const current=await frames(pathToFileURL(resolve("studio/index.html")),actor);
      assert.equal(current.walk.length,baseline.walk.length);
      const mismatch=current.walk.findIndex((hash,i)=>hash!==baseline.walk[i]);
      assert.equal(mismatch,-1,"first differing walk frame for actor "+actor);
      assert.deepEqual(current.atlases,baseline.atlases,"walking atlas PNG and JSON for actor "+actor);
      count+=baseline.walk.length;
    }
    console.log(count,"walk frames identical to",baselineCommit);
    console.log("4 walking atlases and their JSON metadata identical to",baselineCommit);
  });
});
