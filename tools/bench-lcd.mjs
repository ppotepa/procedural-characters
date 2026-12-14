import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { processPixels } from "procedural-characters/pixels";
import { withLcdBackend } from "../studio/render/lcd-backend.js";

const input = readFileSync("fixtures/lcd96/input.rgba");
const expected = readFileSync("fixtures/lcd96/expected.rgba");
const binary = readFileSync("studio/render/lcd.wasm").toString("base64");
const options = { palette:"handheld", dither:"bayer", amount:72 };
const wasm = withLcdBackend(() => Uint8Array.from(atob(binary), c => c.charCodeAt(0)));
const image = { width:96, height:96, data:new Uint8ClampedArray(input.length) };

function measure(run) {
  image.data.set(input);
  const start = performance.now();
  run(image, options);
  const elapsed = performance.now() - start;
  assert.ok(expected.equals(Buffer.from(image.data)));
  return elapsed;
}
for (const [label,run] of [["JS",processPixels],["WASM",wasm]]) {
  const first = measure(run);
  for (let i=0;i<30;i++) measure(run);
  const samples = Array.from({length:300},()=>measure(run)).sort((a,b)=>a-b);
  console.log(label, "ms [first, median, p95]", [first,samples[149],samples[284]].map(t=>t.toFixed(3)));
}
