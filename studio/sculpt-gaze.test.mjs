import test from "node:test";
import assert from "node:assert/strict";
import faces from "./core/character/npc-faces.json" with {type:"json"};
import { variants } from "./core/character/portrait-cast.js";
import { makeHead } from "./render/webgl/sculpt-head.js";
import { addEyes } from "./render/webgl/sculpt-eyes.js";
import { attentionAt } from "./core/animation/human-attention.js";
import { eyeOffsets, orbitFrame } from "./render/webgl/eye-geometry.js";
import { cameraParameters } from "./render/webgl/sculpt-render.js";

const presets=faces.map((face,i)=>({face,gender:i%2?"female":"male"}));
const neutral={gaze:0,vertical:0,yaw:0,pitch:0};
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;

// Compare pupil-center projection on the fitted surface with the head fixed.
// The small follow rotation is deliberately excluded from this measurement.
function pupilX(head,person,pose,size) {
  const [,half,d]=cameraParameters(0,2900);
  return head.eyes.map(anchor=>{
    const f=orbitFrame(head,anchor,person,pose);
    const x=anchor.x+f.offset[0],y=anchor.y+f.offset[1];
    return size*.5*(1+(x-200)/(half*(1-(f.sphere(x,y)+.42)/d)));
  });
}

for(const seed of ["2s6ur5","Wierzbin"]) {
  const cast=variants(presets,seed);
  test(seed+" deterministic fixation, eye lead, head follow, return and projected excursion",()=>{
    const pixels=[];
    for(const person of cast) {
      const {identity}=person;
      assert.deepEqual(attentionAt(identity,null),neutral);
      const samples=Array.from({length:350},(_,i)=>attentionAt(identity,i*10));
      assert.ok(samples.every(p=>Math.abs(p.gaze)<=80 && Math.abs(p.vertical)<=80 &&
        Math.abs(p.yaw)<=3 && Math.abs(p.pitch)<=1.2));
      const first=samples.findIndex(p=>Math.abs(p.gaze)>1);
      const turn=samples.findIndex(p=>Math.abs(p.yaw)>.01);
      assert.ok(first>0 && turn-first>=9);
      assert.ok(Math.abs(samples[turn-1].gaze)>70 && Math.abs(samples[turn+10].yaw)>.3);
      assert.deepEqual(samples.at(-1),neutral);
      const fixation=samples[turn-1];
      assert.deepEqual(attentionAt(identity,(turn-1)*10),fixation);
      assert.deepEqual(attentionAt({...identity},(turn-1)*10),fixation);
      assert.ok(Array.from({length:150},(_,i)=>attentionAt(identity,3600+25*i))
        .some(p=>p.gaze*fixation.gaze<-1500));
      const head=makeHead(person);
      const excursion=size=>{
        const start=pupilX(head,person,neutral,size);
        return mean(pupilX(head,person,fixation,size).map((x,i)=>Math.abs(x-start[i])));
      };
      const small=excursion(64);
      pixels.push(small);
      assert.ok(small>.75 && small<1.6);
      assert.ok(Math.abs(excursion(128)-2*small)<1e-6);
    }
    if(process.env.SCULPT_STATS==="1")
      console.log(seed,"64px min/mean/max",[Math.min(...pixels),mean(pixels),Math.max(...pixels)].map(v=>v.toFixed(3)));
  });

  test(seed+" binocular aim and vertical lid following survive blink and expression",()=>{
    for(const person of cast) {
      const head=makeHead(person);
      const rest=eyeOffsets(head,person,{});
      assert.ok(rest[0]>0 && rest[2]<0,"neutral eyes converge");
      for(const pose of [neutral,{gaze:78,vertical:-65},{gaze:-85,vertical:90}]) {
        const offsets=eyeOffsets(head,person,pose);
        assert.deepEqual(eyeOffsets(head,person,{...pose,blink:1}),offsets);
        const targets=head.eyes.map((anchor,i)=>{
          const {offset,center,radius}=orbitFrame(head,anchor,person,pose);
          assert.deepEqual(offset,offsets.slice(2*i,2*i+2));
          // Extend each visual ray through its corneal image to the target plane.
          const x=anchor.x+offset[0]-center[0],y=offset[1]+1.6;
          const depth=Math.sqrt(radius*radius-x*x-y*y);
          const scale=(2900-center[2])/depth;
          return [anchor.x+offset[0]*scale,center[1]+y*scale];
        });
        assert.ok(Math.hypot(targets[0][0]-targets[1][0],targets[0][1]-targets[1][1])<1e-7);
        const visible=[];
        addEyes({grid:name=>visible.push(name)},head,person,{...pose,blink:1});
        for(const tag of ["iris","pupil","sclera"]) assert.ok(!visible.includes(tag));
      }
      for(const anchor of head.eyes) {
        const lid=(vertical,cheekLift=0,smile=0)=>orbitFrame(head,{...anchor,cheekLift},person,{vertical,smile}).bounds(0);
        const up=lid(-80),down=lid(80);
        assert.ok(down[0]-up[0]>down[1]-up[1] && down[1]>up[1]);
        assert.ok(lid(0,1)[1]<lid(0)[1]);
        assert.deepEqual(lid(0,1,100),lid(0,1),"smile lift counted only once");
      }
    }
  });
}
