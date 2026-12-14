export const spriteSizes = Object.freeze([32,48,64,96,128,192,256,512]);

export function spriteSettings(state, fps) {
  if(!Number.isFinite(fps)||fps<0||fps>60)throw new RangeError("Invalid FPS");
  const size=state?.grid?.size;
  if(!spriteSizes.includes(size))throw new RangeError("Invalid size");
  if(!state.enabled)return {size,fps,fx:{}};
  const target=state.color.target, method=target==="psx"?"psx":state.dither.method;
  const palette=target==="psx"?"none":target;
  let effectiveLevels=target==="psx"?32:palette!=="none"?0:state.color.levels;
  if(palette==="none"&&method!=="none"&&!effectiveLevels)effectiveLevels=6;
  return {size,fps,fx:{palette,dither:method,amount:state.dither.amount,levels:effectiveLevels,
    contrast:state.tone.contrast,saturation:state.tone.saturation,alpha:state.grid.alpha,
    edges:state.smart.edges,depth:state.smart.depth,
    stability:state.smart.enabled?state.smart.stability:0,features:state.smart.enabled?state.smart.features:0}};
}
