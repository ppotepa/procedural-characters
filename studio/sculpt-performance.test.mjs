import test from "node:test";
import assert from "node:assert/strict";
import { samplePerformance, expressionAt } from "./core/animation/human-performance.js";
import { identityFor } from "./core/animation/portrait-identity.js";
import { phraseTimeline } from "./core/animation/activity.js";

const npc={identity:identityFor("2s6ur5/2")};
test("performance can be sampled at any time without carrying state between renders",()=>{
  for(const mode of ["idle","typing","speech"]) {
    const timeline=phraseTimeline("Mamo! Widzę ptaki.",mode==="typing");
    const at=time=>samplePerformance(npc,{mode,timeline,time,actor:2,emotion:"Śmiech"});
    const frames=[0,125,501,1043,2*timeline.duration+345].map(t=>[t,at(t)]);
    for(const [t,pose] of frames.reverse()) assert.deepEqual(at(t),pose);
    assert.notDeepEqual(at(0),at(501));
  }
});
test("manual closure overrides a smile while speech takes priority over manual opening",()=>{
  const base={open:0,emotion:"Śmiech"};
  assert.equal(samplePerformance(npc,base).open,0);
  assert.ok(samplePerformance(npc,{...base,open:-1}).open>0);
  const speech={...base,mode:"speech",timeline:phraseTimeline("Ma"),actor:2};
  assert.equal(samplePerformance(npc,{...speech,open:90,time:50}).open,0);
  assert.ok(samplePerformance(npc,{...speech,time:150}).open>0);
});


test("expression blending starts at the displayed pose and leaves speech closure intact",()=>{
  const [calm,laugh,anger]=["Spokój","Śmiech","Złość"];
  const first={from:expressionAt(calm,0),start:100};
  assert.deepEqual(expressionAt(laugh,100,first),first.from);
  const mid=expressionAt(laugh,265,first);
  assert.ok(mid.open>0 && mid.open<58);
  const change={from:mid,start:265};
  assert.deepEqual(expressionAt(anger,265,change),mid);
  assert.deepEqual(expressionAt(anger,725,change),expressionAt(anger,725));
  const timeline=phraseTimeline("Aapa");
  const time=timeline.cues.find(c=>c.seal).start+25;
  assert.ok(time>change.start && time<change.start+460);
  const pose=samplePerformance(npc,{mode:"speech",timeline,emotion:anger,transition:change,time});
  assert.equal(pose.open,0);
});
