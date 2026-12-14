import { colorTables, paletteColor } from "./post-palettes.js";
import { patterns, psxOffset } from "./post-patterns.js";
export { palettes, paletteNames } from "./post-palettes.js";

const clamp = value => Math.max(0, Math.min(255, value));
const unit = value => Math.max(0, Math.min(1, value));
const luma = (data,i) => .2126*data[i] + .7152*data[i+1] + .0722*data[i+2];

// Derive both masks from the untouched frame. Darken the near side of a
// depth break, but ignore constant slopes on cheeks and clothes. A small
// dark feature like an eyelid can be flush with the skin in both renderers.
function contours({width, height, data}, depth, cutoff) {
  const size = width * height;
  const shade = new Float32Array(size), detail = new Float32Array(size);
  const light = Float32Array.from({length:size}, (_,i) => luma(data,i*4));
  const depthStep = Math.max(5, 1200/width);
  for (let i=0; i<size; i++) {
    if (data[i*4+3] < cutoff) continue;
    const x = i%width;
    const left = x ? i-1 : i, right = x+1<width ? i+1 : i;
    const up = i>=width ? i-width : i, down = i+width<size ? i+width : i;
    let rim = 0, contrast = 0, sum = 0;
    for (const j of [left,right,up,down]) {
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

function rgb555(value) {
  const bits = clamp(value) >> 3;
  return (bits << 3) | (bits >> 2);
}

// Each row has padding for writes at both ends. Atkinson sends six eighths
// of the error, skipping two-step jumps across a hole in the sprite.
function diffuse(row, next, far, j, error, across, below) {
  if (far) {
    row[j+3] += error;
    if (across) row[j+6] += error;
    next[j-3] += error;
    next[j] += error;
    next[j+3] += error;
    if (below) far[j] += error;
  } else {
    row[j+3] += 7*error;
    next[j-3] += 3*error;
    next[j] += 5*error;
    next[j+3] += error;
  }
}

// Depth, when requested, is a top-down tile of linear camera-space Z values.
// It belongs to this render only and never enters exported FX metadata.
export function processPixels(imageData, fx = {}, depth, features) {
  const { width, height, data } = imageData;
  const { dither = "none", amount = 100, contrast = 0, saturation = 0, alpha = 0, edges = 0 } = fx;
  const psx = dither === "psx";
  const palette = !psx && colorTables.get(fx.palette);
  const levels = fx.levels >= 2 ? fx.levels : dither === "none" ? 0 : 6;
  const emphasis = features && fx.features ? fx.features/100 * Math.min(1,128/width) : 0;
  if (!palette && !levels && !contrast && !saturation && !alpha && !edges && !emphasis) return imageData;

  const gain = 1 + contrast / 100;
  const chroma = gain * (1 + saturation / 100);
  const step = levels ? 255 / (levels - 1) : 0;
  const pattern = Object.hasOwn(patterns,dither) && patterns[dither];
  const strength = amount / 100, edgeStrength = edges / 100;
  const masks = edges && contours(imageData, fx.depth ? depth : null, alpha || 1);
  const point = {};
  const atkinson = dither === "atkinson";
  const weight = strength * (atkinson ? 1/8 : dither === "floyd" ? 1/16 : 0);
  let row = weight && new Float32Array((width+3)*3);
  let next = weight && new Float32Array(row.length);
  let far = weight && atkinson && new Float32Array(row.length);

  for (let y=0; y<height; y++) {
    for (let x=0; x<width; x++) {
      const pixel = y*width+x, i = 4*pixel;
      if (alpha) data[i+3] = data[i+3] >= alpha ? 255 : 0;
      if (!data[i+3]) continue;

      let protect = masks ? 1 - edgeStrength*masks.detail[pixel] : 1;
      const shade = masks ? edgeStrength*masks.shade[pixel] : 0;
      const tone=luma(data,i);
      let bias = 127.5*(1-gain) + tone*(gain-chroma) + shade;
      if (emphasis) {
        const ink=features.ink[pixel], lift=features.lift[pixel];
        const level=tone*chroma+bias;
        // Reserve contrast for the visible line and the opening beside it.
        // Work before quantization so every stroke still belongs to the palette.
        bias+=emphasis*(ink*Math.min(0,20-level) + (lift ? Math.max(0,60+172*lift-level) : 0));
        protect*=1-emphasis*Math.min(1,2*(ink+lift));
      }
      const rank = pattern ? pattern(x,y) : .5;
      const amountHere = strength*protect;
      const j = (x+1)*3;
      const r = clamp(data[i]*chroma + bias + (row ? row[j]*protect : 0));
      const g = clamp(data[i+1]*chroma + bias + (row ? row[j+1]*protect : 0));
      const b = clamp(data[i+2]*chroma + bias + (row ? row[j+2]*protect : 0));

      if (palette) {
        // Classify before adding diffusion error, which can flip the hue.
        const warm = !palette.grayscale && (data[i]-Math.max(data[i+1],data[i+2]))*chroma > 4;
        const color = paletteColor(palette, point, r,g,b, rank, pattern ? amountHere : 0, warm);
        data[i] = color[0];
        data[i+1] = color[1];
        data[i+2] = color[2];
      } else if (psx) {
        const offset = Math.round(psxOffset(x,y)*amountHere);
        data[i] = rgb555(Math.round(r)+offset);
        data[i+1] = rgb555(Math.round(g)+offset);
        data[i+2] = rgb555(Math.round(b)+offset);
      } else {
        const offset = (rank-.5)*step*amountHere;
        data[i] = step ? Math.round((r+offset)/step)*step : r;
        data[i+1] = step ? Math.round((g+offset)/step)*step : g;
        data[i+2] = step ? Math.round((b+offset)/step)*step : b;
      }
      if (weight) {
        const across = atkinson && x+1<width && data[i+7] >= (alpha||1);
        const below = atkinson && y+1<height && data[i+4*width+3] >= (alpha||1);
        const w = weight*protect;
        diffuse(row,next,far,j,(r-data[i])*w,across,below);
        diffuse(row,next,far,j+1,(g-data[i+1])*w,across,below);
        diffuse(row,next,far,j+2,(b-data[i+2])*w,across,below);
      }
    }
    if (weight) {
      if (far) {
        [row,next,far] = [next,far,row];
        far.fill(0);
      } else {
        [row,next] = [next,row];
        next.fill(0);
      }
    }
  }
  return imageData;
}
