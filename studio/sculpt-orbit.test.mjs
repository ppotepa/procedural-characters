import test from "node:test";
import assert from "node:assert/strict";
import faces from "./core/character/npc-faces.json" with {type:"json"};
import { variants } from "./core/character/portrait-cast.js";
import { reactions } from "./core/animation/portrait-performance.js";
import { perform } from "./core/animation/portrait-identity.js";
import { makeHead } from "./render/webgl/sculpt-head.js";
import { addEyes } from "./render/webgl/sculpt-eyes.js";
import { orbitFrame } from "./render/webgl/eye-geometry.js";

const presets=faces.map((face,i)=>({face,gender:i%2?"female":"male"}));
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const mean=xs=>xs.reduce((a,b)=>a+b)/xs.length;
function surfaces(head,person,pose) {
  const sheets=[];
  addEyes({grid(name,n,m,point){sheets.push({name,n,m,point});}},head,person,pose);
  return name=>sheets.filter(s=>s.name===name);
}

for(const seed of ["2s6ur5","Wierzbin"]) {
  const cast=variants(presets,seed);
  test(seed+" neutral canthi, lid coverage and lateral profile",()=>{
    const gaps=[],fissures=[],depths=[],coverage=[];
    for(const person of cast) {
      const pose=perform({},person.identity);
      const head=makeHead(person,pose);
      const [right,left]=surfaces(head,person,pose)("sclera");
      const span=distance(right.point(1,0),left.point(1,0));
      gaps.push(distance(right.point(0,0),left.point(0,0))/span);
      for(const {point} of [right,left]) {
        const inner=point(0,0),outer=point(1,0);
        const anchor=head.eyes.find(a=>a.sign===Math.sign(outer[0]-200));
        assert.ok(distance(inner,point(0,1))<1e-6);
        assert.ok(distance(outer,point(1,1))<1e-6);
        fissures.push(distance(inner,outer)/span);
        depths.push(inner[2]-outer[2]);
        coverage.push((point(.5,0)[1]-(anchor.y-1.6-12.4))/24.8);
      }
    }
    assert.ok(Math.abs(mean(gaps)-.36)<.017 && Math.max(...gaps)-Math.min(...gaps)>.025);
    assert.ok(Math.abs(mean(fissures)-.33)<.012);
    assert.ok(depths.every(depth=>depth>0 && depth<28));
    assert.ok(coverage.every(f=>f>-.08 && f<.32));
    if(process.env.SCULPT_STATS==="1") {
      for(const [name,xs] of Object.entries({gaps,fissures,depths,coverage}))
        console.log(seed,name,[Math.min(...xs),mean(xs),Math.max(...xs)].map(x=>x.toFixed(4)).join("/"));
    }
  });

  test(seed+" laughing raises the lid arc and a blink seals both margins",()=>{
    for(const person of cast) {
      const pose=perform({...reactions["Śmiech"]},person.identity);
      const head=makeHead(person,pose);
      const lids=surfaces(head,person,{...pose,blink:.987})("skin");
      for(const [i,anchor] of head.eyes.entries()) {
        const {bounds}=orbitFrame(head,anchor,person,pose);
        const mid=t=>mean(bounds(t));
        assert.ok(mid(0)<mean([mid(-1),mid(1)]),"laughing eyes arch above the corners");
        for(let j=0;j<=48;j++) {
          const u=j/48;
          const [upper,lower]=bounds(2*u-1);
          assert.ok(lower>=upper);
          assert.deepEqual(lids[2*i].point(u,0),lids[2*i+1].point(u,0));
        }
      }
    }
  });

  test(seed+" eyelids stay seated and cover the eye in extreme poses",()=>{
    for(const person of cast) {
      for(const pose of [
        {blink:1},{blink:.99,gaze:100},{blink:.98,gaze:100,vertical:-100,lids:65},
        {blink:.66,gaze:-100,vertical:100,lids:-85,smile:95},
        {blink:0,gaze:100,vertical:100,lids:72,worry:-85,asym:48},
        {blink:.25,gaze:-100,vertical:-100,lids:-35,smile:80},
      ]) {
        const head=makeHead(person,pose),grids=surfaces(head,person,pose);
        if(pose.blink>=.987) {
          for(const tag of ["sclera","iris","pupil","wet"]) assert.equal(grids(tag).length,0);
          continue;
        }
        const frames=head.eyes.map(a=>orbitFrame(head,a,person,pose));
        for(const [i,eye] of grids("sclera").entries()) {
          const lids=grids("skin").slice(i*2,i*2+2);
          for(let j=0;j<=eye.n;j++) for(const side of [0,1]) {
            const u=j/eye.n,edge=eye.point(u,side),lid=lids[side].point(u,0);
            assert.ok(distance(edge,lid)<1.1 && lid[2]>edge[2],"lid margin covers globe");
            const [x,y,z]=lids[side].point(u,1);
            assert.ok(z<head.depth(x,y),"outer margin blends into skull");
          }
        }
        for(const tag of ["iris","pupil","wet"]) for(const grid of grids(tag)) {
          for(let j=0;j<=grid.n;j++) for(const v of [0,.5,1]) {
            const [x,y,z]=grid.point(j/grid.n,v);
            const i=x>200?1:0,a=head.eyes[i],frame=frames[i];
            const t=(x-a.x)*a.sign/frame.width;
            const [upper,lower]=frame.bounds(t);
            assert.ok(Math.abs(t)<=1 && y>=upper-1e-6 && y<=lower+1e-6,tag+" inside aperture");
            assert.ok(z>frame.sphere(x,y) && z-frame.sphere(x,y)<.65);
          }
        }
      }
    }
  });
}
