import { raster, featureMap } from "./raster.js";
import { portraitSource } from "./portrait-source.js";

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
  const input=portraitSource(draw,canvas,side,1,{guided:true,depth:false});
  if(canvas)return make(input.source,input.kinds);
  return input.then(({source,kinds})=>make(source,kinds));
}
