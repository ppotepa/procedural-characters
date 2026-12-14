import { createScene } from "../core/animation/scene.js";
import { sampleFrame } from "../core/animation/human-performance.js";
import { stabilize as stabilizeJS } from "../core/pixel/stabilize.js";
import { featureMap as featuresFromJS } from "../core/pixel/features.js";
import {processPixels as jsPixels,palettes} from "../core/pixel/post-pixels.js";
import {withLcdBackend} from "./lcd-backend.js";
const processPixels = typeof __LCD_WASM__ === "undefined" ? jsPixels :
  withLcdBackend(() => Uint8Array.from(atob(__LCD_WASM__), c => c.charCodeAt(0)));
export {processPixels,palettes};
export const prepareScene = processPixels.prepareScene ?? ((person,settings) => {
  const scene=createScene(settings);
  let disposed=false;
  return {sample(time,options) {
    if (disposed) throw new Error("Scene sampler is disposed");
    return sampleFrame(person,scene,time,options);
  },dispose() { disposed=true; }};
});
export const sampleScene = processPixels.sampleScene ?? ((person,settings,time,options) =>
  sampleFrame(person,createScene(settings),time,options));
export const stabilize = processPixels.stabilize ?? stabilizeJS;
export const featureMap = processPixels.featureMap ?? featuresFromJS;


export function surface(size) {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=size;
  return canvas;
}

// Work in transparent, tile-local coordinates. Never diffuse errors across frames.
export function raster(source,size,fx={},readDepth,features) {
  const tile=surface(size);
  const ctx=tile.getContext("2d",{willReadFrequently:true});
  ctx.imageSmoothingQuality="high";
  ctx.drawImage(source,0,0,size,size);
  if(Object.keys(fx).length) {
    const pixels=ctx.getImageData(0,0,size,size);
    const depth=fx.depth && fx.edges && readDepth ? readDepth(size) : undefined;
    processPixels(pixels,fx,depth,features);
    ctx.putImageData(pixels,0,0);
  }
  return tile;
}

export async function svgImage(snapshot) {
  const image=new Image();
  image.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(snapshot);
  await image.decode();
  return image;
}

export async function svgRaster(snapshot,size,fx) {
  return raster(await svgImage(snapshot),size,fx);
}
