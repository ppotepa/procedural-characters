// Run from the repository root after npm run build.
// No changes to the production bundle. The research page is temporary.
import {inBrowser} from "../browser-test.mjs";
import {build} from "esbuild";
import {writeFileSync,readFileSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {pathToFileURL} from "node:url";
import {castFor} from "../portrait-player.js";
import {idleAt} from "../core/animation/portrait-identity.js";
import {closedBlink} from "../core/animation/human-expression.js";
import {steppedBlink} from "./idle-motion.js";

async function bundle(entry) {
  const result=await build({entryPoints:["studio/research/"+entry],bundle:true,format:"iife",write:false,
    charset:"utf8",minify:true,legalComments:"inline"});
  return result.outputFiles[0].text;
}

const file=join(tmpdir(),"PC-idle-study.html");
if(process.argv.includes("--preview")) {
  const source=await bundle("idle-preview.js");
  const license=readFileSync(new URL("../facesjs.LICENSE",import.meta.url),"utf8");
  writeFileSync(file,'<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ruch spoczynkowy · Próba</title><body><!--'+license+'--><script>'+source+'</script></body></html>');
  console.log(file);
} else {
  const people=castFor("2s6ur5");
  for(const fps of [4,8,12,24,1000]) {
    let events=0,steps=0,closed=0;
    for(const person of people) {
      let high=false,shut=false;
      for(let i=0;i<60*fps;i++){
        const t=i*1000/fps;
        const blink=idleAt(person.identity,t).blink;
        const strong=blink>=.8;
        if(blink>=closedBlink && !shut)closed++;
        shut=blink>=closedBlink;
        if(!high && strong)events++;
        high=strong;
        if(fps<=12)steps+=steppedBlink(person.identity,t,fps);
      }
    }
    console.log("blink",{fps,events,closed,steps:fps<=12?steps:null});
  }
  const script=await bundle("idle-measure.js");
  await inBrowser(async ({evaluate})=>{
    await evaluate(script);
    const rows=[];
    const more=process.argv.includes("--more"),breath=process.argv.includes("--breath");
    const tests=breath?[[13,"lcd",true],[1,"lcd",true]]:more?[[10,"lcd",true],[1,"lcd",true]]:[[13,"lcd",true],[13,"lcd",false],[13,"vga",true]];
    for(const [slot,profile,stable] of tests) {
      const keys=breath?["turns",0,.15,.3,.5,1]:more?["full","noBreath","retro"]:["full","noBreath","retro","eyes","still","turns"];
      for(const key of keys) {
        const pair=await evaluate("measure("+JSON.stringify({slot,profile,stable,key})+")",120000);
        if(pair.length!==2)throw Error("WebGL 2 unavailable");
        console.log(slot+1,profile,stable,key,JSON.stringify(pair));
        rows.push({slot,profile,stable,key,pair});
      }
      writeFileSync(join(tmpdir(),breath?"PC-idle-breath.json":more?"PC-idle-more.json":"PC-idle-measurements.json"),JSON.stringify(rows,null,2));
    }
  });
}
