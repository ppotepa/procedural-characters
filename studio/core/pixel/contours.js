const unit = value => Math.max(0, Math.min(1, value));
const luma = (data,i) => .2126*data[i] + .7152*data[i+1] + .0722*data[i+2];

// Derive both masks from the untouched frame. Darken the near side of a
// depth break, but ignore constant slopes on cheeks and clothes. A small
// dark feature like an eyelid can be flush with the skin in both renderers.
export function contours({width, height, data}, depth, cutoff) {
  const size = width * height;
  const shade = new Float32Array(size), detail = new Float32Array(size);
  const light = new Float32Array(size);
  for (let i=0; i<size; i++) light[i] = luma(data,i*4);
  const depthStep = Math.max(5, 1200/width);
  const neighbors = new Int32Array(4);
  for (let i=0; i<size; i++) {
    if (data[i*4+3] < cutoff) continue;
    const x = i%width;
    const left = x ? i-1 : i, right = x+1<width ? i+1 : i;
    const up = i>=width ? i-width : i, down = i+width<size ? i+width : i;
    let rim = 0, contrast = 0, sum = 0;
    neighbors[0] = left;
    neighbors[1] = right;
    neighbors[2] = up;
    neighbors[3] = down;
    for (let side=0; side<4; side++) {
      const j = neighbors[side];
      if (data[j*4+3] < cutoff) {rim = 1; continue;}
      const delta = light[i]-light[j];
      sum += delta;
      contrast = Math.max(contrast, Math.abs(delta));
    }
    if (depth && Number.isFinite(depth[i])) {
      const dx = 2*depth[i] - depth[left] - depth[right];
      const dy = 2*depth[i] - depth[up] - depth[down];
      rim = Math.max(rim, unit((Math.max(dx||0,dy||0)/depthStep-1)*.55));
    }
    detail[i] = Math.max(rim, unit((contrast-10)/60));
    shade[i] = Math.max(-65, Math.min(18, sum*.22)) - rim*(16+.29*light[i]);
  }
  return {shade, detail};
}
