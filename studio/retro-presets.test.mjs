import test from "node:test";
import assert from "node:assert/strict";
import {createRetro,patchRetro,resetSection,spriteSettings,presets} from "./retro-presets.js";
import {fxProfiles} from "./core/pixel/post-profiles.js";
import {palettes} from "./core/pixel/post-pixels.js";
import {processPixels} from "./core/pixel/post-pixels.js";

const pixels=(width,height,make)=>{
  const data=new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)data.set(make(x,y),4*(y*width+x));
  return {width,height,data};
};

test("the six legacy styles map to equivalent sprite settings and pixels",()=>{
  for(const [id,profile] of Object.entries(fxProfiles)) {
    const state=createRetro(id), result=spriteSettings(state,12);
    assert.equal(result.size,profile.size);
    assert.equal(result.fps,12);
    const expected={...profile.fx};
    if(expected.palette)expected.levels=0;
    if(expected.dither==="psx")expected.levels=32;
    assert.deepEqual(result.fx,expected,id);
    const source=pixels(17,13,(x,y)=>[(x*17+y*3)%256,(y*19+x*7)%256,(x*11+y*13)%256,255]);
    assert.deepEqual(processPixels(structuredClone(source),result.fx).data,
      processPixels(structuredClone(source),profile.fx).data,id);
  }
});

test("RGB to PSX to a palette preserves the ordinary dither choice",()=>{
  let state=createRetro("vga");
  state=patchRetro(state,{color:{target:"none",levels:0},dither:{method:"blue"}});
  assert.deepEqual(spriteSettings(state,8).fx,{palette:"none",dither:"blue",amount:70,levels:6,
    contrast:9,saturation:12,alpha:128,edges:75,depth:true,stability:80,features:62});
  state=patchRetro(state,{color:{target:"psx"}});
  assert.equal(spriteSettings(state,8).fx.dither,"psx");
  assert.equal(spriteSettings(state,8).fx.levels,32);
  state=patchRetro(state,{color:{target:"tri3"}});
  assert.equal(state.dither.method,"blue");
  assert.equal(spriteSettings(state,8).fx.dither,"blue");
  assert.equal(spriteSettings(state,8).fx.levels,0);
  const changed=patchRetro(state,{grid:{size:64}});
  const reset=resetSection(changed,"grid");
  assert.equal(reset.grid.size,128);
  assert.equal(reset.color.target,"tri3");
});

test("reset reads the selected base and preset instances have no shared state",()=>{
  const first=createRetro("cgaNight"), second=createRetro("cgaNight");
  const changed=patchRetro(first,{screen:{strength:99},smart:{edges:10}});
  assert.equal(second.screen.strength,14);
  assert.equal(second.smart.edges,95);
  const reset=resetSection(changed,"screen");
  assert.equal(reset.screen.strength,14);
  assert.equal(reset.smart.edges,10);
  assert.ok(Object.isFrozen(presets.cgaNight.state.smart));
  assert.deepEqual(spriteSettings(createRetro("off"),12),{size:128,fps:12,fx:{}});
});

test("the two new presets match their declared base recipes",()=>{
  const portrait=createRetro("portrait96"), night=createRetro("cgaNight"), ink=createRetro("threeInks");
  assert.deepEqual([portrait.grid.size,portrait.color.target,portrait.screen.mode,portrait.screen.strength,portrait.screen.halfLifeMs],
    [96,"vga","crt",28,55]);
  assert.deepEqual([night.grid.size,night.color.target,night.dither.method,night.dither.amount,
    night.smart.edges,night.smart.stability,night.smart.features,night.screen.strength,night.screen.halfLifeMs],
    [96,"cga4","bayer2",60,95,92,95,14,6]);
  assert.deepEqual([ink.grid.size,ink.color.target,ink.dither.method,ink.dither.amount,ink.screen.mode],
    [96,"tri3","bayer",45,"off"]);
});

test("palette output keeps RGBA validity and reaches every ink over a gradient",()=>{
  for(const [id,swatches] of [["cga4",palettes.cga4],["tri3",palettes.tri3]]) {
    const source=pixels(512,4,(x,y)=>{
      const v=x/511;
      return y%2?[255*v,255*(1-v),255*((x*37)%512)/511,255]:[255*v,255*v,255*v,x%17===0?0:255];
    });
    const frame=structuredClone(source);
    processPixels(frame,{palette:id,dither:"bayer",amount:70,alpha:128});
    const reached=new Set();
    for(let i=0;i<frame.data.length;i+=4) {
      assert.equal(frame.data[i+3],source.data[i+3]===0?0:255);
      if(frame.data[i+3]) {
        const hex="#"+Buffer.from(frame.data.subarray(i,i+3)).toString("hex").toUpperCase();
        assert.ok(swatches.includes(hex),id+" "+hex);
        reached.add(hex);
      }
    }
    for(const ink of swatches)assert.ok(reached.has(ink),id+" did not reach "+ink);
    for(let i=3;i<frame.data.length;i+=4)if(!frame.data[i])
      assert.deepEqual(frame.data.slice(i-3,i),source.data.slice(i-3,i));
  }
});

test("Bayer output is identical after a whole matrix scroll",()=>{
  const a=pixels(8,8,(x,y)=>[128+(x%4)*2,116+(y%4)*2,98+((x+y)%4)*2,255]);
  const b=pixels(8,8,(x,y)=>[128+((x+4)%8%4)*2,116+((y+4)%8%4)*2,98+(((x+4)+(y+4))%4)*2,255]);
  processPixels(a,{palette:"cga4",dither:"bayer",amount:70});
  processPixels(b,{palette:"cga4",dither:"bayer",amount:70});
  assert.deepEqual(a.data,b.data);
});

test("patches validate fields, types, slider ranges and panel sizes",()=>{
  const state=createRetro();
  for(const changes of [
    {unknown:{}},{grid:{size:80}},{tone:{contrast:101}},{screen:{halfLifeMs:0}},
    {smart:{depth:1}},{dither:{method:"psx"}},{color:{target:"missing"}},
  ])assert.throws(()=>patchRetro(state,changes));
});
