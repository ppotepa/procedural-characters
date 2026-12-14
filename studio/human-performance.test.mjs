import test from "node:test";
import assert from "node:assert/strict";
import { identityFor } from "./core/animation/portrait-identity.js";
import { emotionalPose } from "./core/animation/portrait-performance.js";
import { attentionAt } from "./core/animation/human-attention.js";
import { createScene, freezeFrame, sampleFrame, samplePerformance } from "./core/animation/human-performance.js";

const npc = Object.freeze({id:"town/2",actorIndex:2,identity:identityFor("2s6ur5/2")});
const at = (scene,t) => sampleFrame(npc,scene,t).pose;

test("resolved frames retain only immutable visible inputs",()=>{
  const aim = [34,-21];
  const scene = createScene({aim,mode:"speech",text:"A private phrase",trust:75});
  aim[0] = 100;
  const frame = sampleFrame(npc,scene,85);
  assert.deepEqual(Object.keys(frame),["person","timeMs","pose"]);
  assert.equal(frame.person,npc);
  assert.equal(frame.pose.gaze,34);
  assert.doesNotMatch(JSON.stringify(frame),/private phrase|trust|relation|mask|energy|stress/);
  for (const part of [scene,scene.settings,scene.relation,scene.timeline,scene.timeline.cues,
    ...scene.timeline.cues,scene.aim,frame,frame.pose]) assert.ok(Object.isFrozen(part));
  const target = [0,1,2], pose = {target};
  const fixed = freezeFrame(npc,null,pose);
  target[1] = -1;
  assert.ok(Object.isFrozen(fixed.pose.target));
  assert.equal(fixed.pose.target[1],1);
  assert.throws(()=>at(scene,-1),RangeError);
  assert.throws(()=>at(scene,NaN),RangeError);
});

test("PL and EN lines seek identically through player and lab and loop only on request",()=>{
  for (const [language,text] of [["PL","Mama!"],["EN","Papa!"]]) {
    const options = {language,text,mode:"speech",activityAt:285,idle:false};
    const scene = createScene(options);
    const rest = at(createScene({idle:false}),0);
    const base = emotionalPose({},{},"Powitanie",null,npc.identity);
    const boundary = scene.timeline.cues.find(cue=>cue.sentenceEnd);
    const samples = [25,150,355,boundary.start+boundary.ms/2,scene.timeline.duration-1].map(t=>[t,at(scene,t+285)]);
    for (const [t,pose] of samples.reverse()) {
      assert.deepEqual(at(scene,t+285),pose);
      assert.deepEqual(samplePerformance(npc,{base,mode:"speech",time:null,
        activityTime:t,timeline:scene.timeline,gestures:65}),pose);
    }
    assert.equal(scene.timeline.language,language);
    assert.deepEqual(at(scene,284),rest);
    assert.deepEqual(at(scene,scene.duration),rest);
    assert.deepEqual(at(scene,scene.duration+150),rest);
    assert.deepEqual(at(createScene({...options,loop:true}),scene.duration+150),at(scene,435));
    assert.deepEqual(at(createScene({...options,muted:true}),435),rest);
  }
});

test("listener response changes the smile while closure overrides laughter",()=>{
  const options = {reaction:"Śmiech",reactionAt:110,mode:"speech",text:"Ba",activityAt:550};
  const scene = createScene(options);
  assert.deepEqual(at(scene,55),at(createScene(),55));
  assert.ok(at(scene,575).smile > at(createScene({...options,mask:90}),575).smile);
  const closed = at(scene,575);
  assert.equal(closed.seal,100);
  assert.equal(closed.jaw,0);
  assert.equal(closed.open,0);
  assert.ok(at(scene,700).jaw>0);
  assert.deepEqual(at(scene,scene.duration),at(createScene(),scene.duration));
});

test("typing overrides manual gaze and idle attention replays after the line",()=>{
  const scene = createScene({mode:"typing",text:"Ma",aim:[30,-45]});
  assert.ok(at(scene,110).vertical>70);
  assert.equal(at(scene,scene.duration).vertical,-45);
  const idle = createScene({trust:50});
  const t = Array.from({length:80},(_,i)=>50*i).find(t=>attentionAt(npc.identity,t).yaw);
  const focus = attentionAt(npc.identity,t);
  assert.equal(at(idle,t).gaze,focus.gaze);
  assert.equal(at(idle,t).followYaw,focus.yaw);
  assert.deepEqual(at(createScene({mode:"typing",text:"Ma"}),4000),at(createScene(),4000));
});
