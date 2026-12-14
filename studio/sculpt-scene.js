import { LIGHTS, lightAngles } from "./portrait-light.js";
import { makeHead } from "./sculpt-head.js";
import { addEyes, orbitFrame, headAngles } from "./sculpt-eyes.js";
import { addFeatures, lipContours, LIP_SEGMENTS } from "./sculpt-features.js";
import { addBust } from "./sculpt-bust.js";
import { addHair } from "./sculpt-hair.js";
import { addHat } from "./sculpt-hats.js";
import { addGlasses } from "./sculpt-glasses.js";
import { meshBuffer, skinSurface } from "./sculpt-mesh.js";
import { renderer } from "./sculpt-render.js";

import { portraitInput } from "./portrait-input.js";

const round=Math.round;
export const defaultView=Object.freeze({
  yaw:0,pitch:0,roll:0,body:0,crop:0,distance:2900,
  ...lightAngles(LIGHTS.window),shadows:true,
  hair:true,extras:true,beard:"auto",clay:false,
});

export function webglTarget(canvas) {
  const gpu=renderer(canvas),mesh=meshBuffer(),skin=skinSurface();
  let head,lastActor,lastExtras,previousShape,previousFace;
  const edges=new Float32Array(4*(LIP_SEGMENTS+1));
  // xy and zw hold the two eyelid openings, sampled inner to outer.
  const lids=new Float32Array(17*4);
  let person,lastState;
  const draw=({person:source,pose},view={})=>{
    const state={...defaultView,hairSwing:pose.hairSwing,...view};
    const actorDirty=lastActor!==source || lastExtras!==state.extras;
    if(actorDirty) person=portraitInput(source);
    let featuresDirty=actorDirty;
    state.nod=pose.nod??0;
    state.breath=pose.breath??0;
    const planes={...pose,brow:round((pose.brow??0)*.5)*2};
    const shape=["jaw","open","smile","brow","asym","worry","cheek","cheekL","cheekR","cornerL","cornerR"].map(k=>planes[k]??0).join("/");
    const face=JSON.stringify(pose);
    if(actorDirty) {
      mesh.clear();addBust(mesh,person);gpu.upload(0,mesh);
    }
    if(actorDirty || shape!==previousShape) {
      head=makeHead(person,planes);
      skin.rebuild(head);
      gpu.upload(1,skin.mesh);
      head=Object.assign(Object.create(head),{depth:skin.depth});
      featuresDirty=true;
      previousShape=shape;
    }
    if(actorDirty) {
      const rest=makeHead(person);
      mesh.clear();addHair(mesh,rest,person,state.extras&&person.hat);gpu.upload(3,mesh);
      mesh.clear();addGlasses(mesh,rest,person);addHat(mesh,rest,person);gpu.upload(4,mesh);
    }
    if(featuresDirty || face!==previousFace) {
      mesh.clear();
      addEyes(mesh,head,person,pose);
      addFeatures(mesh,head,person,pose);
      gpu.upload(2,mesh);
      previousFace=face;
    }
    lastActor=source; lastExtras=state.extras;
    state.eyeCenters=head.eyes.flatMap(eye=>[eye.x,eye.y]);
    state.lids=lids;
    state.gaze=head.eyes.flatMap((anchor,index)=>{
      const orbit=orbitFrame(head,anchor,person,pose);
      state.eyeWidth=orbit.width;
      for(let i=0;i<=16;i++) lids.set(orbit.bounds(i/8-1),4*i+index*2);
      return orbit.offset;
    });
    const {lip,offset,half,bounds}=lipContours(head,person,pose);
    state.noseTip=[head.nose.x,head.nose.y,head.nose.width,head.nose.length];
    for(let i=0;i<=LIP_SEGMENTS;i++) {
      const {top,bottom,upper,lower}=bounds(i/LIP_SEGMENTS);
      edges[i*4]=top; edges[i*4+1]=bottom;
      edges[i*4+2]=top-upper; edges[i*4+3]=bottom+lower;
    }
    state.edges=edges;
    state.lips=[half,edges[LIP_SEGMENTS*2],edges[LIP_SEGMENTS*2+1],(lip.left+lip.right)*.5+offset];
    [state.yaw,state.pitch,state.roll]=headAngles(state,pose);
    gpu.draw(person,state);
    lastState=state;
  };
  draw.readGuide=(size,samples)=>gpu.readGuide(person,lastState,size,samples);
  draw.readDepth=size=>draw.readGuide(size,1).depth;
  draw.dispose=()=>canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
  return draw;
}
