export const clampChannel = value => Math.max(0, Math.min(255, value));

export const luminanceAt = (data,i) => .2126*data[i] + .7152*data[i+1] + .0722*data[i+2];

export function toneCoefficients(contrast,saturation) {
  const gain = 1 + contrast / 100;
  const chroma = gain * (1 + saturation / 100);
  return {chroma,midpoint:127.5*(1-gain),luminanceWeight:gain-chroma};
}

// Reserve contrast for a visible stroke and the opening beside it before
// quantization so both still belong to the palette.
export function featureBias(level,ink,lift,emphasis) {
  return emphasis*(ink*Math.min(0,20-level) + (lift ? Math.max(0,60+172*lift-level) : 0));
}
