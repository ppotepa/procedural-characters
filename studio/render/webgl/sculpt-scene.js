import { portraitGeometry } from "./portrait-geometry.js";
import { LIGHTS } from "../light-presets.js";
import { lightAngles } from "../portrait-light.js";
import { renderer } from "./sculpt-render.js";


import { headAngles } from "./eye-geometry.js";
import { LIP_SEGMENTS } from "./lip-contours.js";
export const defaultView=Object.freeze({
  yaw:0,pitch:0,roll:0,body:0,crop:0,distance:2900,
  ...lightAngles(LIGHTS.window),shadows:true,
  hair:true,extras:true,beard:"auto",clay:false,
});

export function webglTarget(canvas, {onRebuild} = {}) {
  const gpu=renderer(canvas);
  const prepare=portraitGeometry(gpu.upload,onRebuild);
  const edges=new Float32Array(4*(LIP_SEGMENTS+1));
  // xy and zw hold the two eyelid openings, sampled inner to outer.
  const lids=new Float32Array(17*4);
  let person,lastState;
  const draw=({person:source,pose},view={})=>{
    const state={...defaultView,hairSwing:pose.hairSwing,...view};
    const geometry = prepare(source,pose,state);
    const {head,orbits,contours}=geometry;
    person=geometry.person;
    state.nod=pose.nod??0;
    state.breath=pose.breath??0;
    state.eyeCenters=head.eyes.flatMap(eye=>[eye.x,eye.y]);
    state.lids=lids;
    state.gaze=orbits.flatMap((orbit,index)=>{
      state.eyeWidth=orbit.width;
      for(let i=0;i<=16;i++) lids.set(orbit.bounds(i/8-1),4*i+index*2);
      return orbit.offset;
    });
    const {lip,offset,half,bounds}=contours;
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
  draw.readGuide=(size,samples,planes)=>gpu.readGuide(person,lastState,size,samples,planes);
  draw.readDepth=size=>draw.readGuide(size,1,{kinds:false}).depth;
  draw.memoryUsage=gpu.memoryUsage;
  draw.dispose=gpu.dispose;
  return draw;
}
