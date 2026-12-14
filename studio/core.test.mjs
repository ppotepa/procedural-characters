import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { build } from "esbuild";
import { processPixels } from "procedural-characters/core";
import { processPixels as js } from "procedural-characters/pixels";
import { withLcdBackend } from "./render/lcd-backend.js";
import { frameClock } from "./core/animation/frame-clock.js";
import { portraitTransport } from "./editor/portrait-transport.js";
import { materials } from "./core/pixel/material-ids.js";
import { conversationTransport } from "./editor/conversation-transport.js";

test("dialogue playhead wraps at its own duration and holds on pause", () => {
  let requested;
  let resets=0;
  const painted=[];
  const transport=conversationTransport({
    clock:{advance:now=>now,reset:()=>resets++},
    request:callback=>{requested=callback;},
    cancel:()=>{requested=null;},
  },()=>painted.push(transport.time));
  transport.setDuration(1000);
  transport.setTime(940);
  transport.play(true);
  requested(125);
  assert.equal(transport.time,65);
  transport.play(false);
  assert.equal(requested,null);
  assert.equal(resets,2);
  assert.deepEqual(painted,[940,65,65]);
});

test("material positions remain compatible with existing PCGE records", () => {
  assert.deepEqual(materials, [
    "skin","sclera","iris","pupil","brow","crease","wet","fabric","trim",
    "upper","lower","mouth","teeth","tongue","hair","frame","hat","nostril",
  ]);
});

test("portrait display time is counted once while continuous poses skip callbacks", () => {
  const transport=portraitTransport();
  transport.play(true);
  assert.equal(transport.screenDelta(100),0);
  assert.equal(transport.advance(100,0).time,0);
  assert.equal(transport.screenDelta(116),16);
  assert.equal(transport.advance(116,0),null);
  assert.equal(transport.screenDelta(132),16);
  assert.equal(transport.advance(132,0).time,32);
  transport.play(false);
  assert.equal(transport.screenDelta(200),0);
  transport.seek(375);
  assert.equal(transport.advance(200,8).time,375);
  transport.spin(true,38);
  assert.equal(transport.screenDelta(216),0);
  assert.equal(Math.round(transport.advance(216,0).yaw),38);
});

test("frame clock preserves sampling phase, minimum delay and reset", () => {
  const clock = frameClock();
  clock.reset(10);
  assert.equal(clock.advance(134, 8), null);
  assert.equal(clock.advance(170, 8), 125);
  assert.equal(clock.advance(260, 8), 125);
  assert.equal(clock.advance(500, 8), 125);
  clock.reset(500);
  assert.equal(clock.advance(515, 0, 20), null);
  assert.equal(clock.advance(520, 0, 20), 20);
  assert.equal(clock.advance(520, 0), null);
});

test("core is acyclic and independent of browser, renderers and editor", async () => {
  assert.equal(processPixels, js);
  const files = readdirSync("studio/core", {recursive:true}).filter(p => p.endsWith(".js"));
  const {metafile:{inputs}} = await build({
    entryPoints:files.map(p => "studio/core/"+p), outdir:"out", bundle:true,
    write:false, metafile:true, platform:"neutral", format:"esm"
  });
  const done = new Set();
  function visit(path, stack) {
    if (done.has(path)) return;
    assert.match(path, /^(studio\/core\/|rust\/(material-ids|dither\/(bayer2|bayer4|psx))\.json$)/);
    assert.ok(!stack.includes(path), [...stack,path].join(" -> "));
    assert.doesNotMatch(readFileSync(path,"utf8"), /\b(document|window|localStorage|OffscreenCanvas|WebGLRenderingContext)\b/);
    for (const dep of inputs[path].imports) {
      if (path.startsWith("studio/core/character/")) assert.match(dep.path,/^studio\/core\/character\//);
      visit(dep.path,[...stack,path]);
    }
    done.add(path);
  }
  for (const path in inputs) visit(path,[]);
});

const bytes = name => readFileSync(new URL(name,import.meta.url));
const options = {palette:"handheld", dither:"bayer", amount:72};
test("NPC 14 matches the baseline with JS, embedded WASM and blocked WASM", () => {
  const wasm = bytes("./render/lcd.wasm");
  const expected = bytes("../fixtures/lcd96/expected.rgba");
  for (const run of [js, withLcdBackend(() => wasm), withLcdBackend(() => {throw Error("CSP");})]) {
    const image = {width:96,height:96,data:new Uint8ClampedArray(bytes("../fixtures/lcd96/input.rgba"))};
    assert.equal(run(image,options),image);
    assert.ok(expected.equals(Buffer.from(image.data)));
  }
});

test("WASM matches JS across strength, transparent pixels, stride and buffer growth", () => {
  const wasm = bytes("./render/lcd.wasm");
  const {reserve,apply,memory} = new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports;
  for (const width of [1,97,512,3]) {
    const height=73;
    const input=Uint8ClampedArray.from({length:width*height*4},(_,i)=>(i*31+(i>>5))&255);
    for (const amount of [0,1,50,72,100]) {
      const ptr=reserve(input.length);
      const tile=new Uint8Array(memory.buffer,ptr,input.length);
      tile.set(input);
      assert.equal(apply(width,amount),1);
      const expected=js({width,height,data:input.slice()},{...options,amount});
      assert.ok(Buffer.from(tile).equals(Buffer.from(expected.data)));
    }
  }
  let loads=0;
  const run=withLcdBackend(()=>{loads++;return wasm;});
  for (const extra of [{edges:150},{alpha:256},{saturation:115},{amount:0.5},{contrast:103}])
    run({width:1,height:1,data:new Uint8ClampedArray(4)},{...options,...extra});
  assert.equal(loads,0);
});

import { viewRoute } from "./editor/route.js";
import { embedSnippet } from "./editor/embed.js";

test("routes keep style A/B and isolate private text", () => {
  const views=new Map([["styles",{options:new URLSearchParams("style=2&ref=1&text=private")}],
    ["portrait",{options:new URLSearchParams("view=webgl")}]]);
  assert.equal(String(viewRoute("expressions",13,"A","x",views)), "tab=expressions&seed=x&actor=13&style=2&ref=1&side=A");
  assert.equal(String(viewRoute("conversation",0,"B","",views)), "tab=conversation&cast=base&actor=0&renderer=webgl");
  assert.equal(embedSnippet({}, {text:"</script>"},8).match(/<\/script>/g).length,2);
});

import { createScene, saveScene, sceneVersion } from "procedural-characters/core";

test("scene records round trip authored settings and rebuild cues", () => {
  const legacy = { mode:"speech", text:"Dzień dobry", aim:[25,-30], activityAt:100, energy:44 };
  const saved = JSON.parse(JSON.stringify(saveScene(legacy)));
  assert.equal(saved.version, sceneVersion);
  assert.equal(saved.scene.text, legacy.text);
  assert.equal(Object.hasOwn(saved.scene, "timeline"), false);
  assert.deepEqual(createScene(saved), createScene(legacy));
  assert.deepEqual(saveScene(saved), saved);
  assert.throws(() => createScene({...saved, version:999}), RangeError);
  assert.throws(() => createScene({version:sceneVersion}), TypeError);
});

import { loadFrame, saveFrame } from "procedural-characters/core";

test("frame records preserve replay data and accept earlier exports", () => {
  const frame = {person:{id:"npc"}, timeMs:150, pose:{open:12}};
  assert.equal(loadFrame(frame), frame);
  const saved = JSON.parse(JSON.stringify(saveFrame(frame,{view:{yaw:15},stepMs:125})));
  assert.deepEqual(loadFrame(saved),{version:1,...frame,view:{yaw:15},stepMs:125});
  assert.throws(() => loadFrame({...saved, version:99}), RangeError);
  assert.throws(() => loadFrame({...saved, pose:null}), TypeError);
});

test("PSX WASM matches JS for every channel value and integer strength", () => {
  const wasm = bytes("./render/lcd.wasm");
  let loaded = false;
  const process = withLcdBackend(() => { loaded = true; return wasm; });
  const width = 64, height = 68;
  const data = Uint8ClampedArray.from({length:width*height*4}, (_, i) => {
    const pixel = i >> 2, channel = i & 3;
    return channel === 3 ? (pixel % 17 === 0 ? 0 : 151) :
      (((pixel >> 2) % 16) + 16 * (pixel >> 8) + channel * 31) & 255;
  });
  for (let amount=0; amount<=100; amount++) {
    const fx = { dither:"psx", amount };
    const image = { width,height,data:data.slice() };
    process(image, fx);
    assert.deepEqual(image, js({width,height,data:data.slice()},fx));
  }
  assert.ok(loaded);
});

test("PSX tonal adjustments and alpha cutoff match JS", () => {
  const wasm=bytes("./render/lcd.wasm");
  const width=96,height=96;
  const data=new Uint8ClampedArray(bytes("../fixtures/lcd96/input.rgba"));
  for (let i=3;i<data.length;i+=4) if (data[i]) data[i]=(i>>2)&255;
  for (const [contrast,saturation,alpha] of [[12,14,128],[-43.5,91,0],[100,-100,255],[-100,100,1]]) {
    const { memory, reserve, apply_psx }=new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports;
    const ptr=reserve(data.length);
    const tile=new Uint8Array(memory.buffer,ptr,data.length);
    tile.set(data);
    assert.equal(apply_psx(width,72,contrast,saturation,alpha,0,0,0),1);
    const expected=js({width,height,data:data.slice()},{dither:"psx",amount:72,contrast,saturation,alpha});
    assert.ok(Buffer.from(tile).equals(Buffer.from(expected.data)));
  }
});

test("guided PSX matches JS with Z discontinuities and feature masks", () => {
  const wasm=bytes("./render/lcd.wasm");
  let loaded=false;
  const process=withLcdBackend(()=>{loaded=true;return wasm;});
  const width=96,height=96;
  const data=new Uint8ClampedArray(bytes("../fixtures/lcd96/input.rgba"));
  const depth=Float32Array.from({length:width*height},(_,i)=>i%width<48 ? 650 : 700);
  const ink=Float32Array.from(depth,(_,i)=>(i%7)/8);
  const lift=Float32Array.from(depth,(_,i)=>(i%11)/12);
  for (const z of [undefined,depth]) {
    const fx={dither:"psx",amount:100,contrast:12,saturation:14,alpha:128,edges:28,depth:true,features:25};
    const image={width,height,data:data.slice()};
    process(image,fx,z,{ink,lift});
    const expected=js({width,height,data:data.slice()},fx,z,{ink,lift});
    assert.ok(Buffer.from(image.data).equals(Buffer.from(expected.data)));
  }
  assert.ok(loaded);
});

test("Rust monochrome palettes preserve JS brightness and Bayer thresholds", () => {
  const wasm=bytes("./render/lcd.wasm");
  let loaded=false;
  const process=withLcdBackend(()=>{loaded=true;return wasm;});
  const width=96,height=96;
  const data=new Uint8ClampedArray(bytes("../fixtures/lcd96/input.rgba"));
  for (const palette of ["handheld","ink","mono","tri3"]) {
    for (const dither of ["none","bayer2","bayer","blue","floyd","atkinson"]) {
      for (const amount of [0,1,72,100]) {
        const fx={palette,dither,amount};
        const image={width,height,data:data.slice()};
        process(image,fx);
        const expected=js({width,height,data:data.slice()},fx);
        assert.ok(Buffer.from(image.data).equals(Buffer.from(expected.data)),JSON.stringify(fx));
      }
    }
  }
  assert.ok(loaded);
});

test("guided monochrome presets preserve contour, coverage and alpha output", () => {
  const wasm=bytes("./render/lcd.wasm");
  const width=96,height=96;
  const data=new Uint8ClampedArray(bytes("../fixtures/lcd96/input.rgba"));
  const depth=Float32Array.from({length:width*height},(_,i)=>i%width<48 ? 650 : 700);
  const ink=Float32Array.from(depth,(_,i)=>(i%7)/8);
  const lift=Float32Array.from(depth,(_,i)=>(i%11)/12);
  for(const palette of ["handheld","ink","mono","tri3"]){
    let loaded=false;
    const run=withLcdBackend(()=>{loaded=true;return wasm;});
    const fx={palette,dither:"bayer",amount:77,contrast:13,saturation:-21,alpha:128,edges:80,depth:true,features:75};
    const image={width,height,data:data.slice()};
    run(image,fx,depth,{ink,lift});
    assert.ok(loaded);
    const expected=js({width,height,data:data.slice()},fx,depth,{ink,lift});
    assert.ok(Buffer.from(image.data).equals(Buffer.from(expected.data)),palette);
  }
});

test("guided color presets match JS across palette switches", () => {
  const wasm=bytes("./render/lcd.wasm");
  const width=96,height=96;
  const data=new Uint8ClampedArray(bytes("../fixtures/lcd96/input.rgba"));
  const depth=Float32Array.from({length:width*height},(_,i)=>i%width<48 ? 650 : 700);
  const ink=Float32Array.from(depth,(_,i)=>(i%7)/8);
  const lift=Float32Array.from(depth,(_,i)=>(i%11)/12);
  let loaded=false;
  const run=withLcdBackend(()=>{loaded=true;return wasm;});
  for (const palette of ["vga","amiga","neon","dusk","retro","cga4","vga"]) {
    for(const dither of ["none","bayer2","bayer","blue","floyd","atkinson"]){
      const fx={palette,dither,amount:77,contrast:13,saturation:21,alpha:128,edges:80,depth:true,features:75};
      const image={width,height,data:data.slice()};
      run(image,fx,depth,{ink,lift});
      const expected=js({width,height,data:data.slice()},fx,depth,{ink,lift});
      assert.ok(Buffer.from(image.data).equals(Buffer.from(expected.data)),JSON.stringify(fx));
    }
  }
  assert.ok(loaded);
});

test("channel quantization without a palette matches JS with all dithers", () => {
  const wasm=bytes("./render/lcd.wasm");
  const width=96,height=96;
  const data=new Uint8ClampedArray(bytes("../fixtures/lcd96/input.rgba"));
  const depth=Float32Array.from({length:width*height},(_,i)=>i%width<48 ? 650 : 700);
  const ink=Float32Array.from(depth,(_,i)=>(i%7)/8);
  const lift=Float32Array.from(depth,(_,i)=>(i%11)/12);
  for(const dither of ["none","bayer2","bayer","blue","floyd","atkinson"]){
    for(const levels of [undefined,2,7,32,256]){
      let loaded=false;
      const run=withLcdBackend(()=>{loaded=true;return wasm;});
      const fx={palette:"none",dither,levels,amount:77,contrast:13,saturation:-21,alpha:128,edges:80,depth:true,features:75};
      const image={width,height,data:data.slice()};
      run(image,fx,depth,{ink,lift});
      const expected=js({width,height,data:data.slice()},fx,depth,{ink,lift});
      assert.ok(loaded && Buffer.from(image.data).equals(Buffer.from(expected.data)),JSON.stringify(fx));
    }
  }
});

test("the optional WASM backend preserves explicit null dither", () => {
  const run=withLcdBackend(()=>bytes("./render/lcd.wasm"));
  const sample=()=>({width:1,height:1,data:Uint8ClampedArray.of(89,127,162,255)});
  const fx={dither:null,contrast:13};
  const expected=js(sample(),fx);
  assert.notDeepEqual(expected.data,js(sample(),{contrast:13}).data);
  assert.deepEqual(run(sample(),fx).data,expected.data);
});

import { featureMap } from "procedural-characters/core";
import { ids } from "./core/pixel/material-ids.js";

test("WASM feature maps match JS for all resolutions and supersampling grids", () => {
  const wasm=bytes("./render/lcd.wasm");
  let loaded=false;
  const process=withLcdBackend(()=>{loaded=true;return wasm;});
  for(const [size,samples] of [[43,7],[64,5],[96,5],[192,3],[384,1]]){
    const len=(size*samples)**2;
    const kinds=Uint8Array.from({length:len},(_,i)=>
      (i%43 < 2 ? ids.frame : i%91 < 5 ? ids.upper : i%47 === 0 ? ids.sclera : (i*13+(i>>7))%18));
    assert.deepEqual(process.featureMap(kinds,size,samples),featureMap(kinds,size,samples));
  }
  assert.ok(loaded);
});

import { stabilize } from "procedural-characters/core";

test("WASM stabilization matches JS across regions, cloth gradients and alpha breaks", () => {
  const wasm=bytes("./render/lcd.wasm");
  let loaded=false;
  const process=withLcdBackend(()=>{loaded=true;return wasm;});
  const width=96,height=96;
  const raw=new Uint8ClampedArray(bytes("../fixtures/lcd96/input.rgba"));
  const printed=new Uint8ClampedArray(bytes("../fixtures/lcd96/expected.rgba"));
  const parts=Uint8Array.from({length:width*height},(_,i)=>(i%width<50?2:i%5));
  const regions=parts.map((n,i)=>i%17===0 ? (n+1)%5 : n);
  const source=raw.map((n,i)=>i%4===3 ? n : n+(i%67)-33);
  for (const strength of [0,20,45.5,92,100]) {
    const initial=printed.map((n,i)=>i%4===3 ? (i%43===0 ? 0 : n) : n^(i%63));
    const actual=initial.slice();
    process.stabilize(source,actual,regions,{raw,printed,parts},strength,width);
    stabilize(source,initial,regions,{raw,printed,parts},strength,width);
    assert.deepEqual(actual,initial);
  }
  assert.ok(loaded);
});

import { sampleFrame } from "procedural-characters/core";
test("WASM scene matches native JS poses for legacy or v1 settings", () => {
  let loaded=false;
  const process=withLcdBackend(()=>{loaded=true;return bytes("./render/lcd.wasm");});
  const person={actorIndex:3,identity:{phase:.23991,smile:7,lids:-4,brow:6,asym:2,corner:3}};
  for (const mode of ["idle","speech","typing"]) {
    const settings={mode,mood:"Ciepło",reaction:"Zaskoczenie",reactionAt:460,
      activityAt:850,text:"Mamo, bądź tu.\nDruga linia.",loop:true};
    const scene=createScene(settings);
    for(let i=0;i<80;i++){
      const time=i*1250/3;
      const frame=process.sampleScene(person,i%2 ? saveScene(settings) : settings,time,{stepMs:125});
      const expected=sampleFrame(person,scene,time,{stepMs:125});
      assert.equal(frame.person,person);
      assert.deepEqual(Object.keys(frame.pose),Object.keys(expected.pose));
      for(const [key,value] of Object.entries(frame.pose)){
        if (key==="hairSwing") value.forEach((v,j)=>assert.ok(Math.abs(v-expected.pose[key][j])<1e-10));
        else assert.ok(Math.abs(value-(expected.pose[key]??0))<1e-10,[mode,time,key].join(" "));
      }
    }
  }
  assert.ok(loaded);
});

test("prepared WASM scenes can be sampled independently and disposed", () => {
  const process=withLcdBackend(()=>bytes("./render/lcd.wasm"));
  const person={actorIndex:3,identity:{phase:.23991,smile:7,lids:-4,brow:6,asym:2,corner:3}};
  const a=process.prepareScene(person,{mode:"speech",text:"Mamo, bądź tu."});
  const b=process.prepareScene(person,{mode:"typing",text:"Piszę powoli."});
  const first=a.sample(110);
  assert.notEqual(first.pose.jaw,b.sample(110).pose.jaw);
  assert.deepEqual(a.sample(110),first);
  b.dispose();
  b.dispose();
  const c=process.prepareScene(person,{});
  assert.throws(()=>b.sample(110),/disposed/);
  assert.deepEqual(a.sample(110),first);
  c.dispose();
  a.dispose();
});

test("render and display stay independent of the app, and SVG and WebGL share neutral modules", async () => {
  const roots=["render","display","editor"];
  const files=roots.flatMap(root=>readdirSync("studio/"+root,{recursive:true})
    .filter(p=>p.endsWith(".js")).map(p=>"studio/"+root+"/"+p));
  const {metafile:{inputs}}=await build({entryPoints:files,outdir:"out",bundle:true,write:false,
    metafile:true,platform:"neutral",format:"esm"});
  const allowed={
    render:/^studio\/(?:render\/|core\/|facesjs\.generated\.js$|pixel-rig\.generated\.js$)/,
    display:/^studio\/(?:display\/|core\/)/,
  };
  const pathStack=new Set(), visited=new Set();
  function visit(path){
    assert.ok(!pathStack.has(path),"Import cycle at "+[...pathStack,path].join(" -> "));
    if(visited.has(path)) return;
    pathStack.add(path);
    for(const dep of inputs[path].imports){
      const layer=path.split("/")[1];
      if(allowed[layer]) assert.match(dep.path,allowed[layer],path+" -> "+dep.path);
      if(path.startsWith("studio/render/webgl/")) assert.ok(!dep.path.startsWith("studio/render/svg/"),path+" -> "+dep.path);
      if(path.startsWith("studio/render/svg/")) assert.ok(!dep.path.startsWith("studio/render/webgl/"),path+" -> "+dep.path);
      if(inputs[dep.path]) visit(dep.path);
    }
    pathStack.delete(path);
    visited.add(path);
  }
  for(const path in inputs) visit(path);
});

import { expressionSessions } from "./editor/expression-session.js";
test("expression settings follow actor and context, with relationships independent of context",()=>{
  const load=expressionSessions(), actor={id:"marek",name:"Marek"};
  const morning=load(actor,"Marta","morning",0);
  morning.settings.energy=41;
  morning.relation.trust=23;
  const evening=load(actor,"Marta","evening",2);
  assert.equal(evening.settings.energy,78);
  assert.equal(evening.relation.trust,23);
  assert.equal(load(actor,"Robert","morning",0).settings.energy,41);
  assert.notEqual(load(actor,"Robert","morning",0).relation.trust,23);
  const reset=load(actor,"Marta","morning",0,true);
  assert.equal(reset.settings.energy,65);
  assert.equal(reset.relation.trust,78);
});

import { castSession } from "./editor/cast-session.js";
test("cast session remembers separate slots and clears them for a fresh link",()=>{
  const models=[{}, {}, {}];
  const session=castSession(()=>models);
  assert.equal(session.set("seed",2),true);
  assert.equal(session.set("seed",1),false);
  session.set("",0);
  assert.deepEqual(session.selection("npc",()=> "new"),[1,"seed"]);
  assert.deepEqual(session.selection("base",()=> "new"),[0,""]);
  session.reset();
  assert.deepEqual(session.selection("npc",()=> "new"),[0,"new"]);
  assert.equal(session.set("new",99),true);
  assert.equal(session.index,2);
});

import { viewFrames } from "./editor/view-frames.js";
test("view frames retain suspended callbacks and ignore stale animation requests",()=>{
  const a={},b={},scheduled=new Map(),painted=[];
  let active=a,hidden=false,id=0;
  const frames=viewFrames({active:()=>active,hidden:()=>hidden,
    request(fn){scheduled.set(++id,fn);return id;},cancel(key){scheduled.delete(key);}});
  frames.request(a,time=>painted.push(["A",time]));
  const stale=scheduled.get(1);
  frames.suspend();
  active=b;
  frames.request(b,time=>painted.push(["B",time]));
  stale(10);
  scheduled.get(2)(20);
  assert.deepEqual(painted,[["B",20]]);
  active=a;
  hidden=true;
  frames.schedule();
  assert.equal(id,2);
  hidden=false;
  frames.schedule();
  scheduled.get(3)(30);
  assert.deepEqual(painted,[["B",20],["A",30]]);
});

import { walkerAtlasPlan, FACINGS } from "./core/pixel/walker-atlas.js";
test("walker atlas plan preserves facing rows and frame origins without Canvas",()=>{
  const frames=Object.fromEntries(FACINGS.map((name,i)=>[name,Array.from({length:3},(_,j)=>
    ({width:20,height:30,origin:{x:i,y:j}}))]));
  const plan=walkerAtlasPlan(frames);
  assert.deepEqual([plan.width,plan.height],[60,120]);
  assert.deepEqual(plan.rects.right[2],{x:40,y:90,width:20,height:30,origin:{x:3,y:2}});
});
