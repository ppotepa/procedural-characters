import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fxProfiles, processPixels } from "procedural-characters/core";
import { withLcdBackend } from "../studio/render/lcd-backend.js";

const source = readFileSync("fixtures/lcd96/input.rgba");
const binary = readFileSync("studio/render/lcd.wasm");
const wasm = withLcdBackend(() => binary);
for (const size of [64,96,192,256,512]) {
  const count = size*size;
  const input = new Uint8ClampedArray(count*4);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const original = 4*(Math.floor(y*96/size)*96+Math.floor(x*96/size));
    input.set(source.subarray(original,original+4),4*(y*size+x));
  }
  const depth = Float32Array.from({length:count},(_,i) => i%size<size/2 ? 600 : 650);
  const ink = Float32Array.from(depth,(_,i) => i%7/8);
  const lift = Float32Array.from(depth,(_,i) => i%11/12);
  const masks = {ink,lift};
  const image = {width:size,height:size,data:input.slice()};
  const expected = processPixels({...image,data:input.slice()},fxProfiles.psx.fx,depth,masks);
  const timed = run => {
    image.data.set(input);
    const start = performance.now();
    run(image,fxProfiles.psx.fx,depth,masks);
    return performance.now()-start;
  };
  const warm = run => {
    for(let i=0;i<20;i++) timed(run);
    assert.ok(Buffer.from(expected.data).equals(Buffer.from(image.data)));
  };
  warm(processPixels);
  warm(wasm);
  const jsTimes=[], wasmTimes=[];
  for(let i=0;i<60;i++) {
    if(i%2 === 0) {jsTimes.push(timed(processPixels));wasmTimes.push(timed(wasm));}
    else {wasmTimes.push(timed(wasm));jsTimes.push(timed(processPixels));}
  }
  const summary = samples => {
    samples.sort((a,b)=>a-b);
    return [samples[29],samples[56]].map(n=>Number(n.toFixed(3)));
  };
  console.log(size, "ms [median,p95]", {js:summary(jsTimes),wasm:summary(wasmTimes)});
}
