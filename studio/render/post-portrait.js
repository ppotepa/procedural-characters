import {samplePerformance} from "../core/animation/human-performance.js";
import {sampleCount} from "../core/pixel/features.js";
import { portraitSource } from "./portrait-source.js";
import { processPortraitTile } from "./portrait-tile.js";

// Capture the original and the guide synchronously before another sample
// can move the rig. The SVG decoder may finish after a later frame.
function capture(draw,canvas,size,fx,reference=null,baseline=false) {
  const guided=fx.features>0 || fx.stability>0;
  const samples=guided?sampleCount(size):1;
  const source=portraitSource(draw,canvas,size,samples,{guided,depth:Boolean(fx.depth&&fx.edges)});
  const finish=(pixels,anchor)=>processPortraitTile(pixels,size,samples,fx,guided,anchor,baseline);
  if(canvas)return finish(source,reference);
  return Promise.all([source,reference]).then(([pixels,anchor])=>finish(pixels,anchor));
}


const references=new WeakMap();

function printKey(size,fx) {
  const entries=Object.keys(fx).sort().map(key=>[key,fx[key]]);
  return JSON.stringify([size,entries]);
}

// Reuse the rig and GPU context. One reference per target bounds memory
// even while changing actors, resolution, materials, lights or camera.
export function drawPortrait(draw,canvas,frame,view,options,crop) {
  function paint(sample,settings) {
    const svg=draw(sample,settings);
    if(svg && crop)svg.setAttribute("viewBox",crop);
    return svg;
  }
  if(options?.fx.stability>0) {
    const {size,fx}=options, {person}=frame;
    const {playing,hairSwing,...fixed}=view;
    const print=printKey(size,fx);
    const key=JSON.stringify([print,crop,fixed]);
    const cached=references.get(draw);
    if(cached?.person!==person || cached.key!==key) {
      paint({person,pose:samplePerformance(person)},fixed);
      const image=capture(draw,canvas,size,fx,null,true);
      const reference={person,key,print,image};
      references.set(draw,reference);
      if(!canvas) image.catch(()=>{
        if(references.get(draw)===reference) references.delete(draw);
      });
    }
  } else references.delete(draw);
  return paint(frame,view);
}

export function portraitTile(draw,canvas,size,fx) {
  const cached=fx.stability>0?references.get(draw):null;
  const anchor=cached && cached.print===printKey(size,fx)?cached.image:null;
  return capture(draw,canvas,size,fx,anchor);
}
