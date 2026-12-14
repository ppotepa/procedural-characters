import {samplePerformance} from "./human-performance.js";
import {featureMap,sampleCount} from "./post-guides.js";
import {raster,surface,svgImage,processPixels} from "./postfx.js";

const tileRegions=new WeakMap();
export const portraitTileRegions=tile=>tileRegions.get(tile);

// Use an independently rendered rest pose, never the last displayed frame.
// Seeking, dropped frames, offline baking and the first frame of a loop must
// all make exactly the same decision. Compare ungraded pixels, then reuse
// whole output colors so even error diffusion can't crawl down a still shirt.
export function stabilize(source,output,regions,reference,strength,width) {
  if(!strength)return;
  const {raw,printed,parts}=reference;
  for(let p=0;p<regions.length;p++) {
    const region=regions[p],i=p*4;
    if(region===1 || region!==parts[p] || !output[i+3] || output[i+3]!==printed[i+3])continue;
    let tolerance=region===2?24:region===0?7:11;
    const delta=Math.max(Math.abs(source[i]-raw[i]),Math.abs(source[i+1]-raw[i+1]),
      Math.abs(source[i+2]-raw[i+2]),Math.abs(source[i+3]-raw[i+3])*.4);
    // Breathing is vertical. Subpixel motion of a contrasting thread can
    // change its coverage much more than a fold in the same piece of cloth.
    if(region===2 && delta>tolerance*strength/100) {
      let gradient=0;
      for(const q of [p-width,p+width])if(parts[q]===2) {
        for(let c=0;c<3;c++)gradient=Math.max(gradient,Math.abs(raw[i+c]-raw[q*4+c]));
      }
      tolerance+=Math.min(62,gradient*.78);
    }
    if(delta>tolerance*strength/100)continue;
    output[i]=printed[i];
    output[i+1]=printed[i+1];
    output[i+2]=printed[i+2];
  }
}

async function vectorKinds(snapshot,side) {
  const image=await svgImage(snapshot);
  const ctx=surface(side).getContext("2d",{willReadFrequently:true});
  ctx.drawImage(image,0,0,side,side);
  const data=ctx.getImageData(0,0,side,side).data;
  const kinds=new Uint8Array(side*side);
  for(let i=0;i<kinds.length;i++)kinds[i]=Math.round(data[i*4+2]/12);
  return kinds;
}

// All six thumbnail sizes divide 384. Share one visibility pass without
// baking six additional rest poses for a static contact sheet.
export function thumbnailSource(draw,canvas) {
  const side=384;
  function make(image,kinds) {
    const maps=new Map();
    return (size,fx)=>{
      if(side%size)return raster(image,size,fx);
      if(!maps.has(size))maps.set(size,featureMap(kinds,size,side/size));
      return raster(image,size,fx,null,maps.get(size));
    };
  }
  if(canvas)return make(canvas,draw.readGuide(side,1).kinds);
  return Promise.all([svgImage(draw.snapshot(800)),vectorKinds(draw.guide(side),side)])
    .then(([source,kinds])=>make(source,kinds));
}

// Capture the original and the guide synchronously before another sample
// can move the rig. The SVG decoder may finish after a later frame.
function capture(draw,canvas,size,fx,reference=null,baseline=false) {
  const guided=fx.features>0 || fx.stability>0;
  const samples=guided?sampleCount(size):1;
  function finish(source,kinds,depth,anchor) {
    const tile=raster(source,size);
    const context=tile.getContext("2d");
    const pixels=context.getImageData(0,0,size,size);
    const features=guided?featureMap(kinds,size,samples):null;
    const raw=baseline||anchor?pixels.data.slice():null;
    processPixels(pixels,fx,depth,features);
    if(baseline)return {raw,printed:pixels.data,parts:features.regions};
    if(anchor)stabilize(raw,pixels.data,features.regions,anchor,fx.stability,size);
    context.putImageData(pixels,0,0);
    if(features)tileRegions.set(tile,features.regions);
    return tile;
  }
  if(canvas) {
    const guide=guided || (fx.depth && fx.edges) ? draw.readGuide(size,samples) : null;
    return finish(canvas,guide?.kinds,guide?.depth,reference);
  }
  const side=size*samples;
  return Promise.all([svgImage(draw.snapshot(800)),guided?vectorKinds(draw.guide(side),side):null,reference])
    .then(([source,kinds,anchor])=>finish(source,kinds,null,anchor));
}

const references=new WeakMap();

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
    const key=JSON.stringify([size,fx,crop,fixed]);
    const cached=references.get(draw);
    if(cached?.person!==person || cached.key!==key) {
      paint({person,pose:samplePerformance(person)},fixed);
      references.set(draw,{person,key,image:capture(draw,canvas,size,fx,null,true)});
    }
  }
  return paint(frame,view);
}

export function portraitTile(draw,canvas,size,fx) {
  const anchor=fx.stability>0?references.get(draw)?.image:null;
  return capture(draw,canvas,size,fx,anchor);
}
