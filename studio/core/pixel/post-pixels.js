import { contours } from "./contours.js";
import { colorTables, paletteColor } from "./post-palettes.js";
import { patterns, psxOffset } from "./post-patterns.js";
import { featureEmphasis, pixelOptions } from "./pixel-options.js";
import { clampChannel, featureBias, luminanceAt, toneCoefficients } from "./pixel-correction.js";
export { palettes, paletteNames } from "./palette-catalog.js";

function rgb555(value) {
  const bits = clampChannel(value) >> 3;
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
  const {dither,amount,contrast,saturation,alpha,edges,levels}=pixelOptions(fx);
  const psx = dither === "psx";
  const palette = !psx && colorTables.get(fx.palette);
  const emphasis=featureEmphasis(fx,features,width);
  if (!palette && !levels && !contrast && !saturation && !alpha && !edges && !emphasis) return imageData;

  const step = levels ? 255 / (levels - 1) : 0;
  const pattern = Object.hasOwn(patterns,dither) && patterns[dither];
  const strength = amount / 100, edgeStrength = edges / 100;
  const masks = edges && contours(imageData, fx.depth ? depth : null, alpha || 1);
  const {chroma,midpoint,luminanceWeight}=toneCoefficients(contrast,saturation);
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
      const tone=luminanceAt(data,i);
      let bias=midpoint + tone*luminanceWeight + shade;
      if (emphasis) {
        const ink=features.ink[pixel], lift=features.lift[pixel];
        bias+=featureBias(tone*chroma+bias,ink,lift,emphasis);
        protect*=1-emphasis*Math.min(1,2*(ink+lift));
      }
      const rank = pattern ? pattern(x,y) : .5;
      const amountHere = strength*protect;
      const j = (x+1)*3;
      const r = clampChannel(data[i]*chroma + bias + (row ? row[j]*protect : 0));
      const g = clampChannel(data[i+1]*chroma + bias + (row ? row[j+1]*protect : 0));
      const b = clampChannel(data[i+2]*chroma + bias + (row ? row[j+2]*protect : 0));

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
