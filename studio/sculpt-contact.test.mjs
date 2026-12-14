import test from "node:test";
import assert from "node:assert/strict";
import faces from "./core/character/npc-faces.json" with {type:"json"};
import { variants } from "./core/character/portrait-cast.js";
import { makeHead } from "./render/webgl/sculpt-head.js";
import { contactTarget, orbitFrame } from "./render/webgl/eye-geometry.js";
import { cameraParameters } from "./render/webgl/sculpt-render.js";

const clamp=(v,limit)=>Math.max(-limit,Math.min(limit,v));
const presets=faces.map((face,i)=>({face,gender:i%2?"female":"male"}));
const views=[
  [{yaw:0,pitch:0,roll:0,crop:0,distance:2900},{}],
  [{yaw:-12,pitch:0,roll:0,crop:1,distance:1200},{nod:4}],
  [{yaw:12,pitch:0,roll:0,crop:0,distance:4200},{nod:-3}],
  [{yaw:0,pitch:12,roll:0,crop:1,distance:2900},{}],
  [{yaw:0,pitch:-12,roll:0,crop:1,distance:4200},{}],
  [{yaw:-12,pitch:-12,roll:12,crop:0,distance:1200},{}],
  [{yaw:12,pitch:-12,roll:-12,crop:0,distance:1200},{}],
  [{yaw:8,pitch:5,roll:-7,crop:.35,distance:1700},
    {nod:3,tilt:32,followYaw:2.4,followPitch:-1.1}],
  [{yaw:-9,pitch:-6,roll:8,crop:.8,distance:2900},
    {nod:-5,tilt:-27,followYaw:-1.8,followPitch:1.2}],
];

// Evaluate the vertex shader's forward rotation in world space. Perspective
// division is undefined at the camera itself, so compare before projection.
function worldPoint([x,y,z],view,pose) {
  function turn(a,b,degrees) {
    const rad=degrees*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
    return [c*a+s*b,c*b-s*a];
  }
  x-=200;
  y-=418;
  [y,z]=turn(y,z,clamp(view.pitch+(pose.followPitch??0),18));
  [x,z]=turn(x,z,clamp(view.yaw+(pose.followYaw??0),90));
  [x,y]=turn(x,y,view.roll-.075*(pose.tilt??0));
  return [x,y+418+(pose.nod??0),z];
}

test("viewer contact inverts the head transform at the selected camera",()=>{
  for(const [view,pose] of views) {
    const [cy,,distance]=cameraParameters(view.crop,view.distance);
    const [x,y,z]=worldPoint(contactTarget(view,pose),view,pose);
    assert.ok(Math.hypot(x,y-cy,z-distance)<.001,
      "camera mismatch for "+JSON.stringify({view,pose,x,y,z}));
  }
});

for(const seed of ["2s6ur5","Wierzbin"]) {
  const cast=variants(presets,seed);
  test(seed+" both visual axes converge on the viewer in local space",()=>{
    for(const person of cast) {
      const head=makeHead(person);
      for(const [view,pose] of views) {
        const target=contactTarget(view,pose);
        for(const anchor of head.eyes) {
          const {center,radius,offset}=orbitFrame(head,anchor,person,{...pose,target});
          const dx=offset[0],dy=offset[1]+1.6;
          // The visual origin is directly behind the neutral cornea,
          // distinct from the sphere center in the tapered orbit.
          const dz=Math.sqrt(radius*radius-(anchor.x+dx-center[0])**2-dy*dy);
          const scale=(target[2]-center[2])/dz;
          const miss=Math.hypot(anchor.x+dx*scale-target[0],center[1]+dy*scale-target[1]);
          assert.ok(scale>1 && miss<.001,person.name+" eye "+anchor.sign+" missed by "+miss);
        }
      }
    }
  });

  test(seed+" profile contact eases before the iris reaches the canthus",()=>{
    for(const person of cast) {
      const head=makeHead(person);
      for(const yaw of [-90,-86,-65,-38,38,65,86,90]) for(const sign of [-1,1]) {
        const view={yaw,pitch:sign*18,roll:-sign*12,crop:1,distance:1200};
        const pose={followYaw:Math.sign(yaw)*3,followPitch:sign,tilt:sign*44,nod:sign*5};
        for(const gaze of [-100,0,100]) {
          const target=contactTarget(view,{...pose,gaze,vertical:sign*gaze});
          assert.ok(target.every(Number.isFinite));
          for(const anchor of head.eyes) {
            const {offset:[dx,dy],width,radius}=orbitFrame(head,anchor,person,{...pose,target});
            assert.ok(Math.abs(dx)<width*.8 && Math.hypot(dx,dy+1.6)<radius*.6,
              person.name+" unbounded profile gaze "+[yaw,dx,dy]);
            if(!gaze && Math.abs(yaw)>=86)
              assert.ok(Math.abs(dx)<width*.15,"eyes release the viewer at full profile");
          }
        }
      }
    }
  });
}
