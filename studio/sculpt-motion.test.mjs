import test from "node:test";
import assert from "node:assert/strict";
import { hairSwing, manualAngles, settle } from "./editor/sculpt-motion.js";

test("held head, lag, recoil, reversal and finite settlement",()=>{
  assert.deepEqual(hairSwing(()=>[48,-11]),[0,0]);
  const moves=manualAngles();
  const response=t=>hairSwing(()=>[0,0],moves.impulse(t));
  moves.add(100,30,-15);
  const [x,y]=response(101);
  assert.ok(x<-.07 && x>=-.081 && y>.04 && y<=.047);
  assert.ok(response(390)[0]>0);
  assert.ok(response(270)[0]-response(269)[0]>0 && response(270)[0]-response(269)[0]<.004);
  moves.add(391,-45,15);
  assert.ok(response(392)[0]>0 && response(392)[1]<0);
  assert.deepEqual(response(391+settle),[0,0]);
  assert.equal(moves.active(391+settle),false);
  moves.add(990,1,1);
  moves.clear();
  assert.deepEqual(response(991),[0,0]);
});

test("secondary motion is independent of sample order and frame cadence",()=>{
  const pose=t=>[65*Math.sin(t/2000),6*Math.cos(t/400)];
  const sample=t=>hairSwing(ago=>pose(t-ago));
  const target=sample(1130);
  assert.ok(Math.abs(target[0])>.02);
  for(let t=0;t<5000;t+=34) sample(t);
  assert.deepEqual(sample(1130),target);
  assert.notDeepEqual(sample(0),target);
});
