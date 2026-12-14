import { baselineCommit, withBaselineHtml } from "./baseline-html.mjs";
import {inBrowser} from "../studio/browser-test.mjs";
import {createHash} from "node:crypto";
import {writeFileSync,readFileSync,mkdirSync} from "node:fs";
import {resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";

const directory=process.argv[2];
if(!directory && process.argv.includes("--record")) throw Error("Recording requires a reference directory");
const record=process.argv.includes("--record");
if(record)mkdirSync(directory,{recursive:true});
const hash=data=>createHash("sha256").update(data).digest("hex");
const url=pathToFileURL(resolve("studio/index.html"));
url.hash="tab=portrait&seed=2s6ur5&actor=13&view=both&color=1&extras=1&hair=1&yaw=0&pitch=0&body=0&fx=lcd";

async function sample(){
  const api=window.ProceduralCharacters;
  if (api.sampleScene) {
    const actor=api.castFor("2s6ur5")[13];
    const settings={mode:"speech",text:"Mamo, bądź tu.",reaction:"Zaskoczenie"};
    const fromWasm=api.sampleScene(actor,settings,450,{stepMs:125});
    const fromJS=api.sampleFrame(actor,api.createScene(settings),450,{stepMs:125});
    if (Math.abs(fromWasm.pose.open-fromJS.pose.open)>1e-10 ||
        Math.abs(fromWasm.pose.followYaw-fromJS.pose.followYaw)>1e-10) {
      throw Error("WASM scene differs in the offline bundle");
    }
  }
  if (api.prepareScene) {
    const host=document.createElement("div");
    document.body.append(host);
    const player=api.createPortrait(host,{renderer:"svg"});
    try {
      const first={mode:"speech",text:"Mamo, bądź tu."};
      const next={mode:"speech",text:"Wow! To działa."};
      const plan={duration:600,size:64,frames:6};
      player.setScene(first);
      const baseline=await player.bake(plan);
      const during=await player.bake({...plan,progress:frame=>{
        if(frame===1) player.setScene(next);
      }});
      const a=new Uint8Array(await baseline.png.arrayBuffer());
      const b=new Uint8Array(await during.png.arrayBuffer());
      if(a.length!==b.length || a.some((byte,i)=>byte!==b[i])) throw Error("Live scene update changed an export in progress");
    } finally {player.destroy();host.remove();}
  }
  const get=id=>document.getElementById(id);
  const set=(id,value,event="input")=>{
    get(id).value=value;
    get(id).dispatchEvent(new Event(event,{bubbles:true}));
  };
  const rgba=canvas=>canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height);
  function encode(data){
    let binary="";
    for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192));
    return btoa(binary);
  }
  const snapshots={},timings={};
  const cast=api.castFor("2s6ur5");
  for(const actor of [10,13]){
    set("actor",actor,"change");
    for(const fps of [4,8,24]){
      set("fps",fps,"change");
      for(const mode of ["idle","speech","typing"]){
        const scene=api.createScene({mode,text:"Mówię po polsku."});
        const plan=api.sheetPlan({duration:1000,size:96,fps});
        snapshots[[actor,mode,fps]]=JSON.stringify([plan,plan.frames.map(cell=>
          api.sampleFrame(cast[actor],scene,cell.time,{stepMs:plan.interval}).pose)]);
      }
    }
    set("fps",8,"change");
    for(const size of [64,96,128,256,512]){
      for(const palette of ["none","handheld"]){
        document.querySelector("[data-profile=lcd]").click();
        set("fxSize",size);
        if(palette==="none"){
          set("fxPalette","none");set("fxDither","none");set("fxLevels",0);
          for(const field of ["saturation","contrast","edges","alpha","features","stability"])set("fx-"+field,0);
        }
        const old=get("fxVector").firstChild;
        set("time",375);
        for(let i=0;i<300&&get("fxVector").firstChild===old;i++)await new Promise(requestAnimationFrame);
        for(const view of ["fxVector","fxMesh"]){
          const tile=get(view).firstChild;
          if(!tile||tile===old||tile.width!==size)throw Error("Missing "+size+" px tile");
          const pixels=rgba(tile);
          snapshots[[actor,size,palette,view]]=encode(pixels.data);
          if(actor!==13||palette!=="none"||view!=="fxMesh")continue;
          const values=[],input=pixels.data.slice();
          const options={palette:"handheld",dither:"bayer",amount:72};
          for(let i=0;i<35;i++){
            pixels.data.set(input);
            const start=performance.now();
            api.processPixels(pixels,options);
            if(i>=5)values.push(performance.now()-start);
          }
          values.sort((a,b)=>a-b);
          timings[size]=[values[15],values[28]];
          if(size===96)snapshots.expected=encode(pixels.data);
        }
      }
    }
  }
  return {snapshots,timings};
}
async function capture({send,until,evaluate},page,recordFiles=false) {
  await send("Page.navigate",{url:page.href});
  await until(()=>evaluate("!!document.querySelector('#fxVector canvas')"),"first frame");
  const {snapshots,timings}=await evaluate("("+sample+")()",180000);
  const hashes={};
  for(const [key,value] of Object.entries(snapshots)){
    const bytes=Buffer.from(value,value.startsWith("[")?"utf8":"base64");
    hashes[key]=hash(bytes);
    if(recordFiles)writeFileSync(join(directory,key+".bin"),bytes,{flag:"wx"});
  }
  return {hashes,timings};
}

await inBrowser(async context=>{
  if (!directory) {
    await withBaselineHtml(async baseline=>{
      baseline.hash=url.hash;
      const before=await capture(context,baseline);
      const after=await capture(context,url);
      assert.deepEqual(after.hashes,before.hashes);
      console.log(Object.keys(after.hashes).length,"samples matched",baselineCommit);
      console.log("LCD Bayer ms [median,p95]",{before:before.timings,after:after.timings});
    });
    return;
  }
  const {hashes,timings}=await capture(context,url,record);
  const manifest=join(directory,"sha256.json");
  if(record)writeFileSync(manifest,JSON.stringify(hashes,null,2),{flag:"wx"});
  else assert.deepEqual(hashes,JSON.parse(readFileSync(manifest,"utf8")));
  console.log(Object.keys(hashes).length,"samples",record?"recorded":"matched","LCD Bayer ms [median,p95]",timings);
});
