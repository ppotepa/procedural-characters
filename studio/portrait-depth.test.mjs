import test from "node:test";
import assert from "node:assert/strict";
import { buildHeight } from "./render/svg/portrait-height.js";
import { shadeHeight } from "./render/svg/portrait-radiance.js";
import { PRESETS } from "./render/portrait-styles.js";

const size = 128;
const eyes = [{x:140,y:310}, {x:260,y:310}];
const nose = {x:200,y:370};
const frame = {size, style:PRESETS.natural, eyes, nose, mouth:{x:200,y:425}};
const at = (x,y) => Math.round((y-60)*size/480)*size + Math.round((x+40)*size/480);
const relief = (anatomy,pose) => buildHeight({...frame,person:{anatomy}},pose);

test("shared facial proportions change corresponding SVG planes at playback resolution", () => {
  for (const [trait,low,high,x,y,direction] of [
    ["orbitalDepth", 8, 13, 140, 300, -1],
    ["bridgeSpan", 14, 20, 218, 340, 1],
    ["noseProjection", .78, 1, 200, 370, 1],
    ["cheekHeight", 5, 9, 116, 353, 1],
    ["chinProjection", 3, 7.5, 200, 480, 1],
  ]) {
    const i = at(x,y);
    const delta = relief({[trait]:high})[i] - relief({[trait]:low})[i];
    assert.ok(direction * delta > 1, trait);
  }
});

test("the chin follows jaw opening independently of lip closure", () => {
  const chinPeak = pose => {
    const shallow = relief({chinProjection:3},pose);
    const deep = relief({chinProjection:7.5},pose);
    let peak = 0;
    for (let i=0; i<deep.length; i++) {
      if (deep[i]-shallow[i] > deep[peak]-shallow[peak]) peak = i;
    }
    return Math.floor(peak/size);
  };
  const drop = (chinPeak({jaw:100,seal:100}) - chinPeak({jaw:0})) * 480/size;
  assert.ok(Math.abs(drop-22) <= 480/size);
});

test("explicit light depth controls the SVG key and defaults to the studio depth", () => {
  const height = relief({});
  const render = rayDepth => shadeHeight({height,size,eyes,nose,skin:"#c49376",
    light:{...frame.style.light,rayDepth},cast:true},new Uint8ClampedArray(size*size*4));
  const baseline = render();
  assert.deepEqual(baseline, render(.6));
  const farTemple = at(334,300)*4;
  assert.ok(render(1.4)[farTemple] > baseline[farTemple]);
});

test("a one-sided cheek raise moves the corresponding relief only",()=>{
  const base=relief({},{});
  for(const sign of [-1,1]) {
    const raised=relief({},{[sign<0?"cheekL":"cheekR"]:100});
    const diff=s=>raised[at(200+78*s,355)]-base[at(200+78*s,355)];
    assert.ok(diff(sign)>2);
    assert.ok(Math.abs(diff(-sign))<.01);
  }
});
