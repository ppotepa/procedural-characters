import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync,writeFileSync,unlinkSync,rmdirSync,existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inBrowser } from "../studio/browser-test.mjs";
import { castFor,createScene,sampleFrame,geometryRecord } from "procedural-characters";

const cases=[
  ...[[10,0],[10,38],[13,0],[13,38]].map(([actor,yaw])=>({actor,yaw,time:160,step:0,shadows:false})),
  ...[10,13].flatMap(actor=>[500,625,750,875,1000,1125,1250,1375].map((time,i)=>
    ({actor,yaw:i%2 ? 38 : 0,time,step:125,shadows:true}))),
];
const size=128;
const settings={mode:"speech",text:"Mamo, bądź tu.",idle:true,idleProfile:{preset:"full",snap:true}};
function capture({cases,size,settings}) {
  const api=window.ProceduralCharacters;
  const actors=api.castFor("2s6ur5");
  const scene=api.createScene(settings);
  const out=[];
  for(const {actor,yaw,time,step,shadows} of cases){
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=size;
    const target=api.webglTarget(canvas);
    try {
      target(api.sampleFrame(actors[actor],scene,time,{stepMs:step}),{yaw,shadows});
      const {depth,kinds}=target.readGuide(size,1);
      const copy=document.createElement("canvas");
      copy.width=copy.height=size;
      const ctx=copy.getContext("2d");
      ctx.drawImage(canvas,0,0);
      out.push({
        depth:Array.from(depth),kinds:Array.from(kinds),
        rgba:Array.from(ctx.getImageData(0,0,size,size).data),
      });
    } finally {target.dispose();}
  }
  return out;
}

const dir=mkdtempSync(join(tmpdir(),"pc-native-compare-"));
const path=join(dir,"frame.pcge");
try {
  execFileSync("cargo",["build","--quiet","--release","--manifest-path","rust/Cargo.toml","--example","compare_geometry"]);
  const actors=castFor("2s6ur5"), scene=createScene(settings);
  await inBrowser(async({send,until,evaluate})=>{
    const url=new URL("../studio/index.html",import.meta.url);
    url.hash="tab=conversation";
    await send("Page.navigate",{url:url.href});
    await until(()=>evaluate("!!document.querySelector('#friend svg')"),"studio initialized");
    const fixtures=await evaluate("("+capture+")("+JSON.stringify({cases,size,settings})+")");
    for(const [{actor,yaw,time,step,shadows},webgl] of cases.map((entry,i)=>[entry,fixtures[i]])){
      const frame=sampleFrame(actors[actor],scene,time,{stepMs:step});
      writeFileSync(path,geometryRecord(frame));
      const exe=join("rust","target","release","examples","compare_geometry"+(process.platform==="win32"?".exe":""));
      const p=frame.pose;
      const view=[Math.max(-90,Math.min(90,yaw+p.followYaw)),Math.max(-18,Math.min(18,p.followPitch)),
        -p.tilt*.075,p.nod??0,p.breath??0,...(p.hairSwing??[0,0])];
      const result=execFileSync(exe,[path,String(size),String(view[0]),Number(shadows).toString(),...view.slice(1).map(String)]);
      const count=size*size;
      assert.equal(result.length,count*9);
      let union=0,intersection=0,agree=0,rgb=0,depth=0;
      const depthErrors=[];
      for(let i=0;i<count;i++){
        const native=result[i*4+3]>0, browser=webgl.depth[i]!==null;
        if(native||browser) union++;
        if(!native||!browser) continue;
        intersection++;
        if(result[count*4+i]!==webgl.kinds[i]) continue;
        agree++;
        const delta=Math.abs(result.readFloatLE(count*5+i*4)-webgl.depth[i]);
        depth+=delta;
        depthErrors.push(delta);
        for(let c=0;c<3;c++) rgb+=Math.abs(result[i*4+c]-webgl.rgba[i*4+c]);
      }
      depthErrors.sort((a,b)=>a-b);
      const stats={actor:actor+1,yaw,time,shadows,silhouette:intersection/union,material:agree/intersection,
        depthMAE:depth/agree, depthP95:depthErrors[Math.ceil(agree*.95)-1], rgbMAE:rgb/(agree*3)};
      assert.ok(stats.silhouette>.995 && stats.material>.995 && stats.depthMAE<.15 && stats.depthP95<.08 && stats.rgbMAE<(shadows ? 8 : 5),JSON.stringify(stats));
      console.log(JSON.stringify(stats));
    }
  });
} finally {
  if(existsSync(path)) unlinkSync(path);
  rmdirSync(dir);
}
