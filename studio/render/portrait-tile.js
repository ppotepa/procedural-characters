import { raster, processPixels, featureMap, stabilize } from "./raster.js";

const tileRegions=new WeakMap();
export const portraitTileRegions=tile=>tileRegions.get(tile);

export function processPortraitTile({source,kinds,depth},size,samples,fx,guided,anchor,baseline) {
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
