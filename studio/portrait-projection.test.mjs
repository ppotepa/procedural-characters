import test from "node:test";
import assert from "node:assert/strict";
import { LIGHTS } from "./render/light-presets.js";
import { lightAngles, lightVector, encode, decode } from "./render/portrait-light.js";
import { projectedStyle } from "./render/svg/light-projection.js";
import {PRESETS} from "./render/portrait-styles.js";
import {spectacleFit} from "./core/character/portrait-input.js";

test("preset key rays agree with mesh and relief space",()=>{
  for(const light of Object.values(LIGHTS)) {
    const view=lightAngles(light);
    const ray=lightVector(view.azimuth,view.elevation);
    const norm=Math.hypot(light.direction,light.elevation,.6);
    [light.direction,-light.elevation,.6].forEach((v,i)=>assert.ok(Math.abs(v/norm-ray[i])<1e-12));
    const mapped=projectedStyle({...PRESETS.natural,light},view).light;
    assert.ok(Math.abs(mapped.direction-light.direction)<1e-12);
    assert.ok(Math.abs(mapped.elevation-light.elevation)<1e-12);
    assert.equal(mapped.fill,light.fill);
  }
});
test("camera controls preserve ray directions on the front and bound grazing rays",()=>{
  for(let azimuth=-110;azimuth<=110;azimuth+=5) for(let elevation=-60;elevation<=80;elevation+=5) {
    const v={azimuth,elevation,fill:.13,shadows:false};
    const s=projectedStyle(PRESETS.natural,v);
    assert.equal(s.relief,"surface");
    assert.equal(s.light.fill,v.fill);
    const [x,y,z]=lightVector(azimuth,elevation);
    const {direction:d,elevation:h,rayDepth:r}=s.light;
    assert.ok(r>=.05 && Math.abs(d)<=1 && Math.abs(h)<=1);
    if(z>.05) assert.ok(Math.hypot(x*r-z*d,y*r+z*h)<1e-12);
  }
  assert.equal(PRESETS.natural.relief,"cast");
});
test("sRGB palette transfer preserves byte channels below the highlight ceiling",()=>{
  for(let i=0;i<254;i++) assert.equal(Math.round(encode(decode(i/255))*255),i);
});
test("spectacles leave space at the bridge even for closely set eyes",()=>{
  for(const glasses of ["square","round","oval"]) {
    const anatomy={eyeHalfWidth:33,eyeHalfSpan:53};
    const fit=spectacleFit({glasses,anatomy});
    assert.ok(fit.rx+fit.stroke/2<anatomy.eyeHalfSpan);
    assert.deepEqual(fit,spectacleFit({glasses:{id:glasses},anatomy}));
  }
});

import { actors } from "./core/character/portrait-people.js";
import { variants } from "./core/character/portrait-cast.js";
import { makeHead } from "./render/webgl/sculpt-head.js";
import { addGlasses } from "./render/webgl/sculpt-glasses.js";

test("rigid spectacle rims clear the cheeks through a broad smile",()=>{
  for(const seed of ["2s6ur5","Wierzbin"]) for(const actor of variants(actors,seed)) {
    const person={...actor,glasses:actor.glasses??"square"};
    const rest=makeHead(person);
    const smile=makeHead(person,{smile:100,cheek:100,cornerL:100,cornerR:100});
    let min=Infinity,grids=0;
    addGlasses({grid(name,w,h,point){
      if(++grids>2) return;
      for(let i=0;i<w;i++) for(let j=0;j<h;j++) {
        const [x,y,z]=point(i/w,j/h);
        min=Math.min(min,z-rest.depth(x,y),z-smile.depth(x,y));
      }
    }},rest,person);
    assert.ok(grids>=2 && min>0,person.id+" clearance "+min);
  }
});
