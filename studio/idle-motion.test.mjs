import assert from "node:assert/strict";
import test from "node:test";
import { attentionAt } from "./core/animation/human-attention.js";
import { createScene, sampleFrame, samplePerformance } from "./core/animation/human-performance.js";
import { closedBlink } from "./core/animation/human-expression.js";
import { normalizeIdle } from "./core/animation/idle-profiles.js";
import { variants } from "./core/character/portrait-cast.js";
import { idleAt } from "./core/animation/portrait-identity.js";
import { actors } from "./core/character/portrait-people.js";
import { hairSwing, poseHairSwing } from "./editor/sculpt-motion.js";

const cast = variants(actors,"2s6ur5");
const person = cast[13];
const custom = (weights, options) => normalizeIdle({preset:"still",weights,...options});
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-10,`${a} vs ${b}`);

test("full retains the native curves and older sampling calls",()=>{
  const scene=createScene();
  const full=createScene({idleProfile:"full"});
  const baseline=sampleFrame(person,createScene({idle:false}),0).pose;
  for (let t=0;t<9000;t+=19) {
    const pose=sampleFrame(person,scene,t).pose;
    const source=idleAt(person.identity,t);
    const focus=attentionAt(person.identity,t);
    assert.deepEqual(pose,sampleFrame(person,full,t,{stepMs:125}).pose);
    assert.equal(pose.blink,source.blink);
    assert.equal(pose.breath,source.breath);
    assert.equal(pose.tilt,source.tilt);
    assert.equal(pose.brow,baseline.brow+source.brow);
    assert.equal(pose.nod,source.nod+source.breath*.42);
    assert.equal(pose.gaze,baseline.gaze+focus.gaze);
    assert.equal(pose.vertical,baseline.vertical+focus.vertical);
    assert.equal(pose.followYaw,focus.yaw);
    assert.equal(pose.followPitch,focus.pitch);
  }
});

test("idle weights apply to their own offsets and preserve the authored pose",()=>{
  const base={open:38,jaw:44,gaze:8,vertical:2,brow:9,tilt:6,nod:3,breath:4,smile:11};
  const normalized=custom({blink:.4,eyes:.3,turn:.6,tilt:.5,nod:.7,brow:.8,breath:.15,echo:.2});
  const at=(time,idleProfile)=>samplePerformance(person,{base,time,idleProfile});
  const rest=at(null);
  for (let t=0;t<7000;t+=23) {
    const source=idleAt(person.identity,t);
    const focus=attentionAt(person.identity,t);
    const pose=at(t,normalized);
    near(pose.blink,source.blink*.4);
    near(pose.gaze,rest.gaze+focus.gaze*.3);
    near(pose.vertical,rest.vertical+focus.vertical*.3);
    near(pose.followYaw,focus.yaw*.6);
    near(pose.followPitch,focus.pitch*.6);
    near(pose.tilt,rest.tilt+source.tilt*.5);
    near(pose.nod,rest.nod+source.nod*.7+source.breath*.42*.2);
    near(pose.brow,rest.brow+source.brow*.8);
    near(pose.breath,rest.breath+source.breath*.15);
    assert.deepEqual(at(t,"still"),rest);
    assert.deepEqual(at(t,custom({nod:1})),{...rest,nod:rest.nod+source.nod});
    assert.deepEqual(at(t,custom({blink:1})),{...rest,blink:source.blink});
    assert.deepEqual(at(t,custom({echo:1})),{...rest,nod:rest.nod+source.breath*.42});
    assert.deepEqual(at(t,custom({breath:1})),{...rest,breath:rest.breath+source.breath});
    for (const key of ["open","jaw","smile","lids","asym","cornerL","cornerR"]) {
      assert.equal(pose[key],rest[key],key);
    }
  }
});

test("directional spacing inserts idle time without changing the shift or head delay",()=>{
  const period=3650+person.identity.phase*480;
  const normal=createScene({idleProfile:custom({eyes:1,turn:1})});
  const spaced=createScene({idleProfile:custom({eyes:1,turn:1},{spacing:3})});
  const directional=(scene,t)=>{
    const {gaze,vertical,followYaw,followPitch}=sampleFrame(person,scene,t).pose;
    return [gaze,vertical,followYaw,followPitch];
  };
  const rest=directional(normal,0);
  for (let slot=0;slot<4;slot++) {
    let eyeLead=false, headFollowing=false;
    for (let t=20;t<period;t+=20) {
      const expected=directional(normal,slot*period+t);
      const actual=directional(spaced,slot*period*3+t);
      actual.forEach((v,i)=>near(v,expected[i]));
      if (expected[0]!==rest[0]&&!expected[2]) eyeLead=true;
      if (expected[2]) headFollowing=true;
      assert.deepEqual(directional(spaced,slot*period*3+period+t),rest);
    }
    assert.ok(eyeLead&&headFollowing);
  }
});

test("snapped closure belongs to one frame per event for each actor",()=>{
  assert.equal(cast.length,20);
  const duration=60000;
  let total=0;
  for (const actor of cast) {
    const events=[];
    let strong=false;
    for (let t=0;t<duration;t++) {
      const blink=idleAt(actor.identity,t).blink>=.8;
      if (blink&&!strong) events.push(t);
      strong=blink;
    }
    total+=events.length;
    for (const fps of [4,6,8,10,12]) {
      const stepMs=1000/fps;
      const closed=[];
      for (let i=0;i<60*fps;i++) {
        const time=i*stepMs;
        const {blink}=samplePerformance(actor,{time,stepMs,idleProfile:"eyes"});
        if (blink>=closedBlink) closed.push(time);
        assert.ok(blink===0||blink===1);
      }
      assert.equal(closed.length,events.length,`${actor.id}, ${fps} FPS`);
      for (let i=0;i<closed.length;i++) {
        assert.ok(Math.abs(closed[i]-events[i])<=stepMs/2+1,`${actor.id}, ${fps} FPS, event ${i+1}`);
      }
    }
  }
  assert.equal(total,295);
});

test("step windows have one owner at a tie and respect the profile gain",()=>{
  let right=Array.from({length:6000},(_,i)=>i).find(t=>idleAt(person.identity,t).blink>=.8);
  let left=right-1;
  for (let i=0;i<35;i++) {
    const mid=(left+right)/2;
    if (idleAt(person.identity,mid).blink<.8) left=mid;
    else right=mid;
  }
  const idleProfile=custom({blink:.4},{snap:true});
  const stepMs=125;
  const at=(time,step)=>samplePerformance(person,{time,idleProfile,stepMs:step}).blink;
  assert.deepEqual([at(right-stepMs/2,stepMs),at(right+stepMs/2,stepMs)],[0,.4]);
  for (const step of [0,1000/24,1000/3]) near(at(right,step),.8*.4);
});

test("retiming a phrase keeps one blink per accent at the display cadence",()=>{
  for (const fps of [4,8,12]) for (const motionRate of [.4,1.65]) {
    const stepMs = 1000/fps;
    let closed = 0;
    for (let i=0;i<60*fps;i++) {
      const time = i*stepMs;
      const options = {idleProfile:"eyes",stepMs,blinkSpeed:1.15};
      const pose = samplePerformance(person,{...options,time:time*motionRate,motionRate});
      const reference = samplePerformance(person,{...options,time,blinkSpeed:1.15*motionRate});
      assert.equal(pose.blink, reference.blink, `frame ${i} at ${fps} FPS, rate ${motionRate}`);
      closed += pose.blink;
    }
    assert.ok(closed>0);
  }
});

test("speech, typing and manual gaze survive idle suppression",()=>{
  for (const text of ["Mama!","Baba!","Papa!"]) {
    const setup={mode:"speech",text,reaction:"Śmiech",aim:[30,-45],loop:true};
    const scene=createScene({...setup,idleProfile:"still"});
    const off=createScene({...setup,idle:false,idleProfile:"retro"});
    const full=createScene({...setup,idleProfile:"full"});
    const read=(scene,t)=>sampleFrame(person,scene,t,{stepMs:125}).pose;
    const closed=read(scene,25);
    assert.deepEqual([closed.seal,closed.open,closed.jaw],[100,0,0],text);
    assert.deepEqual([closed.gaze,closed.vertical,closed.followYaw,closed.followPitch],[30,-45,0,0]);
    const cue=scene.timeline.cues.find(cue=>cue.sentenceEnd);
    const t=cue.start+cue.ms/2;
    const {hairSwing,...still}=read(scene,t);
    assert.deepEqual(still,read(off,t));
    for (const key of ["smile","open","jaw","seal","cheek","asym","cornerL","cornerR"]) {
      assert.equal(still[key],read(full,t)[key]);
    }
    assert.notEqual(still.nod,read(scene,0).nod);
  }
  const typing=createScene({mode:"typing",text:"Mama",aim:[30,-45],idleProfile:"still"});
  assert.ok(sampleFrame(person,typing,110).pose.vertical>70);
  assert.equal(sampleFrame(person,typing,typing.duration).pose.vertical,-45);
});

test("hair uses the same filtered snapshots across seeks and keeps manual inertia",()=>{
  const profile=custom({turn:.6,echo:.3,hair:.5},{spacing:2,snap:true});
  const base=createScene({idleProfile:profile});
  const stepMs=125;
  const at=t=>sampleFrame(person,base,t,{stepMs});
  const t=Array.from({length:80},(_,i)=>i*125).find(t=>{
    const pose=at(t).pose;
    return !pose.followYaw && Math.abs(pose.hairSwing[0])>.001;
  });
  assert.ok(Number.isFinite(t));
  const before=at(t);
  const expected=hairSwing(ago=>{
    const pose=at(Math.max(0,t-ago)).pose;
    return [pose.followYaw,pose.followPitch+(pose.nod??0)*.32];
  });
  before.pose.hairSwing.forEach((v,i)=>near(v,expected[i]*.5));
  assert.ok(Object.isFrozen(before.pose.hairSwing));
  assert.notDeepEqual(before,at(t+5000));
  assert.deepEqual(at(t),before);
  assert.deepEqual(sampleFrame(person,createScene({idleProfile:"still"}),t).pose.hairSwing,[0,0]);
  const impulse=[15,-20];
  const turn=ago=>10*Math.sin(ago/400);
  assert.deepEqual(poseHairSwing(()=>assert.fail("idle sample should be skipped"),{weight:0,turn,impulse}),
    hairSwing(ago=>[turn(ago),0],impulse));
});
