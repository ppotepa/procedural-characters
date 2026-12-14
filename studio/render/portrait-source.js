import { surface, svgImage } from "./raster.js";

async function vectorKinds(snapshot,side) {
  const image=await svgImage(snapshot);
  const ctx=surface(side).getContext("2d",{willReadFrequently:true});
  ctx.drawImage(image,0,0,side,side);
  const data=ctx.getImageData(0,0,side,side).data;
  const kinds=new Uint8Array(side*side);
  for(let i=0;i<kinds.length;i++)kinds[i]=Math.round(data[i*4+2]/12);
  return kinds;
}

export function portraitSource(draw,canvas,size,samples,{guided,depth}) {
  if(canvas) {
    const guide = guided || depth ? draw.readGuide(size,samples,{depth,kinds:guided}) : null;
    return {source:canvas,kinds:guide?.kinds,depth:guide?.depth};
  }
  const side=size*samples;
  return Promise.all([svgImage(draw.snapshot(800)),guided?vectorKinds(draw.guide(side),side):null])
    .then(([source,kinds])=>({source,kinds}));
}

