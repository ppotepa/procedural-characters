import test from "node:test";
import assert from "node:assert/strict";
import {frameTime,sheetPlan} from "./postfx.js";

test("8 FPS samples a two-second clip on the preview clock",()=>{
  const plan=sheetPlan({duration:2000,fps:8,size:64});
  assert.deepEqual([plan.columns,plan.rows,plan.frames.length],[4,4,16]);
  for(const [i,cell] of plan.frames.entries()) {
    assert.equal(cell.time,125*i);
    assert.equal(cell.duration,125);
    assert.equal(frameTime(cell.time+124,8),cell.time);
    assert.equal(cell.x,i%4*64);
    assert.equal(cell.y,Math.floor(i/4)*64);
  }
  assert.equal(frameTime(null,8),null);
  assert.equal(frameTime(527,0),527);
});
test("fractional intervals keep their phase and stop at the end of speech",()=>{
  for(const fps of [4,6,8,10,12,15,20,24,30,60]){
    const {frames,interval}=sheetPlan({duration:2768,fps,size:32});
    assert.equal(interval,1000/fps);
    assert.ok(frames.at(-1).duration < interval);
    assert.equal(frames.length,Math.ceil(2.768*fps));
    for(const f of frames)assert.ok(Math.abs(frameTime(f.time,fps)-f.time)<1e-8);
    assert.equal(frames.at(-1).time+frames.at(-1).duration,2768);
  }
});
test("a manual frame count publishes the exact sampling interval in milliseconds",()=>{
  const meta=sheetPlan({duration:1799,frames:13,size:96});
  assert.equal(meta.interval,1799/13);
  for(const [index, cell] of meta.frames.entries()) assert.equal(cell.time,index*meta.interval);
  assert.equal(JSON.parse(JSON.stringify(meta)).interval,meta.interval);
});
test("oversized or invalid sheet requests fail before rendering",()=>{
  for(const bad of [{duration:0},{fps:-1},{fps:2.5},{fps:61},{size:513},{frames:0},{frames:65,size:512},{frames:1201}])
    assert.throws(()=>sheetPlan({duration:1000,...bad}),RangeError);
});
