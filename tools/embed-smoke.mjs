import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, rmdirSync, unlinkSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { inBrowser } from "../studio/browser-test.mjs";

const directory=mkdtempSync(join(tmpdir(),"pc-embed-"));
const html=join(directory,"index.html");
const bundle=join(directory,"player.js");
try {
  copyFileSync("studio/portrait-player.bundle.js",bundle);
  writeFileSync(html,'<!doctype html><meta charset="utf-8"><div id="npc"></div><script src="player.js"></script>');
  await inBrowser(async({send,until,evaluate})=>{
    await send("Page.navigate",{url:pathToFileURL(html).href});
    await until(()=>evaluate("typeof globalThis.ProceduralCharacters?.createPortrait === 'function'"),"standalone player");
    const result=await evaluate(`(async()=>{
      const api=ProceduralCharacters;
      const player=api.createPortrait(document.querySelector("#npc"),{renderer:"svg"});
      try {
        const duration=player.setScene({mode:"speech",text:"Mamo, bądź tu."});
        const frame=player.render(125,false,{stepMs:125});
        const atlas=await player.bake({duration:251,size:64,fps:8});
        return {duration,time:frame.timeMs,svg:player.snapshot().includes("<svg"),frames:atlas.meta.frames.length,bytes:atlas.png.size};
      } finally {player.destroy();}
    })()`);
    assert.equal(result.time,125);
    assert.ok(result.duration>0 && result.svg && result.frames===3 && result.bytes>0);
    console.log("Standalone player renders a scene and exports a transparent atlas");
  });
} finally {
  for(const file of [html,bundle]) if(existsSync(file)) unlinkSync(file);
  rmdirSync(directory);
}
