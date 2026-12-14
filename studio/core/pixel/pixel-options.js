// The JS path defines the defaults for both backends. Unknown dithers still
// enable the fallback number of levels and are handled by the JS processor.
export function pixelOptions(fx) {
  const {dither="none",amount=100,contrast=0,saturation=0,alpha=0,edges=0}=fx;
  const levels=fx.levels>=2?fx.levels:dither==="none"?0:6;
  return {dither,amount,contrast,saturation,alpha,edges,levels};
}

export function featureEmphasis(fx,features,width) {
  return features && fx.features ? fx.features/100 * Math.min(1,128/width) : 0;
}
