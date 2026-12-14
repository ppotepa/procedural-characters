import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { inBrowser } from "../studio/browser-test.mjs";
import { baselineCommit } from "./baseline-html.mjs";

async function profile(createOptics) {
  const host=document.createElement("div");
  host.style.cssText="width:350px;height:350px;position:relative";
  const tile=document.createElement("canvas");
  tile.width=tile.height=96;
  const context=tile.getContext("2d");
  context.fillStyle="#be8b67";
  context.fillRect(15,9,66,87);
  const pixels=context.getImageData(0,0,96,96).data;
  const screen={mode:"crt",lines:35,glow:28,mask:34};
  document.body.append(host);
  const proto=CanvasRenderingContext2D.prototype;
  const methods=["getImageData","createImageData","putImageData"];
  const original=Object.fromEntries(methods.map(name=>[name,proto[name]]));
  const counts=Object.fromEntries(methods.map(name=>[name,0]));
  for(const name of methods) proto[name]=function(...args) {
    counts[name]++;
    return original[name].apply(this,args);
  };
  const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const optics=createOptics();
  try {
    optics.draw(host,tile,screen,pixels);
    await paint();
    const startup={...counts};
    for(let i=0;i<5;i++) optics.draw(host,tile,screen,pixels);
    for(const name of methods) counts[name]=0;
    const frame=[];
    for(let i=0;i<30;i++) {
      const start=performance.now();
      optics.draw(host,tile,screen,pixels);
      frame.push(performance.now()-start);
    }
    frame.sort((a,b)=>a-b);
    const steady={...counts,median:frame[14],p95:frame[28]};
    for(const name of methods) counts[name]=0;
    host.style.width="320px";
    await paint();
    const mask=host.querySelector(".crt-mask");
    return {startup,steady,pausedResize:{...counts,mask:[mask.width,mask.height]}};
  } finally {
    optics.dispose();
    for(const name of methods) proto[name]=original[name];
    host.remove();
  }
}

const original=execFileSync("git",["show",baselineCommit+":studio/retro-optics.js"],{encoding:"utf8"});
const current=readFileSync(new URL("../studio/display/retro-optics.js",import.meta.url),"utf8");
await inBrowser(async({evaluate})=>{
  const run=source=>evaluate(`(async()=>{${source.replace("export function","function")}
    return (${profile})(createOptics);
  })()`);
  const before=await run(original);
  const after=await run(current);
  assert.equal(after.steady.getImageData,0,"settled frames reuse image data");
  assert.equal(after.steady.createImageData,0,"same-size frames reuse optical buffers");
  assert.equal(after.pausedResize.getImageData,0,"resize reuses settled image data");
  assert.deepEqual(after.pausedResize.mask,before.pausedResize.mask);
  console.log(JSON.stringify({before,after},null,2));
});
