import test from "node:test";
import assert from "node:assert/strict";
import faces from "./core/character/npc-faces.json" with { type: "json" };
import { variants } from "./core/character/portrait-cast.js";
import { makeHead } from "./render/webgl/sculpt-head.js";
import { cameraParameters } from "./render/webgl/sculpt-render.js";

const distances=[1200,1700,2900,4200];

// Evaluate the vertex shader's homogeneous divide in portrait units.
function project([x,y,z],[center,halfFrame,distance]) {
  const w=1-z/distance;
  return [(x-200)/(halfFrame*w),(center-y)/(halfFrame*w),-z/(900*w)];
}

test("portrait distance changes perspective without reframing the eye plane",()=>{
  assert.equal(cameraParameters()[2],2900);
  assert.equal(cameraParameters(0,0)[2],1200);
  assert.equal(cameraParameters(0,9000)[2],4200);
  for(const crop of [0,.5,1]) {
    const span=(z,camera)=>project([259,310,z],camera)[0]-project([141,310,z],camera)[0];
    const original=[390-78*crop,370-145*crop,1700];
    const target=span(110,original);
    let previous=Infinity;
    for(const distance of distances) {
      const camera=cameraParameters(crop,distance);
      assert.equal(camera[2],distance);
      assert.equal(camera[0],original[0]);
      assert.ok(Math.abs(span(110,camera)/target-1)<.01);
      const ratio=span(160,camera)/span(110,camera);
      assert.ok(ratio>1 && ratio<previous);
      previous=ratio;
    }
  }
});

test("seeded head depth stays inside the clip planes through pose extremes",()=>{
  const cast=variants(faces.map((face,i)=>({face,gender:i%2?"female":"male"})),"2s6ur5");
  const radians=Math.PI/180;
  // Roll rotates XY after the YZ and XZ rotations, leaving depth unchanged.
  // Zoom can intentionally trim the silhouette, so test only near/far clipping.
  for(const actor of cast) {
    const head=makeHead(actor,{jaw:100});
    const points=[];
    for(let i=0;i<=48;i++) for(let j=0;j<=32;j++) points.push(head.point(i/48,j/32));
    for(const yaw of [-90,-86,-38,0,38,86,90]) for(const pitch of [-18,0,18]) {
      const a=yaw*radians,b=pitch*radians;
      let near=-Infinity,far=Infinity;
      for(const [x,y,z] of points) {
        const depth=Math.cos(a)*(Math.cos(b)*z-Math.sin(b)*(y-418))-Math.sin(a)*(x-200);
        near=Math.max(near,depth);
        far=Math.min(far,depth);
      }
      for(const distance of distances) {
        const camera=cameraParameters(0,distance);
        for(const depth of [far,near]) {
          assert.ok(depth<distance && Math.abs(project([200,418,depth],camera)[2])<1,
            actor.name+" clipped at "+[yaw,pitch,distance,depth].join("/"));
        }
      }
    }
  }
});
