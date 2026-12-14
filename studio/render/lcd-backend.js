import { lazyWasm } from "./wasm-instance.js";
import { attachGuides } from "./wasm-guides.js";
import { attachScenes } from "./wasm-scenes.js";
import { colorTables } from "../core/pixel/post-palettes.js";
import { processPixels } from "../core/pixel/post-pixels.js";
import { featureEmphasis, pixelOptions } from "../core/pixel/pixel-options.js";

const palettes = new Map([["handheld",0],["ink",1],["mono",2],["tri3",3]]);
const patterns = new Map([["none",0],["bayer2",1],["bayer",2],["blue",3],["floyd",4],["atkinson",5]]);

// A backend owns its staging buffer. Views never survive a memory growth.
export function withLcdBackend(load) {
  const getBackend=lazyWasm(load);
  let activePalette;
  function prepareColor(backend,name) {
    if (activePalette === name) return true;
    const offset = backend.swatches?.();
    if (!offset) return false;
    const {colors} = colorTables.get(name);
    const bytes = new Uint8Array(backend.memory.buffer,offset,colors.length*3);
    colors.forEach(({rgb},i)=>bytes.set(rgb,3*i));
    if (!backend.prepare_color(colors.length,Number(name !== "cga4"))) return false;
    activePalette=name;
    return true;
  }
  function process(image, fx = {}, depth, features) {
    const { width, height, data } = image;
    const {dither,amount,contrast,saturation,alpha,edges:edgeOption,levels}=pixelOptions(fx);
    const edges=edgeOption ?? 0;
    const palette = palettes.get(fx.palette);
    const pattern = patterns.get(dither);
    const monochrome = palette !== undefined && pattern !== undefined;
    const color = palette === undefined && pattern !== undefined && colorTables.has(fx.palette);
    const psx = dither === "psx";
    const corrections = [contrast, saturation].every(value => Number.isFinite(value) && Math.abs(value) <= 100) &&
        Number.isInteger(alpha) && alpha >= 0 && alpha <= 255;
    const guided = Boolean(fx.edges || (features && fx.features));
    const emphasis=featureEmphasis(fx,features,width);
    const useDepth = Boolean(edges && fx.depth && depth);
    const maskCompatible = !guided || (width*height <= 512*512 &&
      (!useDepth || (depth instanceof Float32Array && depth.length === width*height)) &&
      Number.isFinite(edges) && edges >= 0 && edges <= 100 &&
      emphasis >= 0 && emphasis <= 1 &&
      (!emphasis || [features.ink,features.lift].every(p => p instanceof Float32Array && p.length === width*height)));
    const channelLevels = !monochrome && !color && !psx && pattern !== undefined &&
      Number.isInteger(levels) && levels <= 256 && (levels || contrast || saturation || alpha || guided);
    if ((monochrome || color || psx || channelLevels) && corrections && maskCompatible &&
        Number.isInteger(amount) && amount >= 0 && amount <= 100 &&
        Number.isInteger(width) && width > 0 && Number.isInteger(height) && height > 0 &&
        data instanceof Uint8ClampedArray && data.length === width * height * 4 &&
        data.length <= 4096 * 4096 * 4) {
      const backend=getBackend();
      if (backend && (!color || prepareColor(backend,fx.palette))) {
        const offset = backend.reserve(data.length);
        const maskOffset = guided ? backend.reserve_mask?.(width*height) : 0;
        if (offset && (!guided || maskOffset)) {
          if (guided) {
            const mask = new Float32Array(backend.memory.buffer, maskOffset, data.length);
            for (let i=0;i<width*height;i++) {
              mask[4*i] = useDepth ? depth[i] : 0;
              mask[4*i+1] = 0;
              mask[4*i+2] = emphasis ? features.ink[i] : 0;
              mask[4*i+3] = emphasis ? features.lift[i] : 0;
            }
          }
          const tile = new Uint8Array(backend.memory.buffer, offset, data.length);
          tile.set(data);
          const corrections = [contrast,saturation,alpha,edges/100,emphasis,Number(useDepth)];
          const success = psx ? backend.apply_psx?.(width,amount,...corrections) :
            color ? backend.apply_color?.(width,amount,pattern,...corrections) :
            channelLevels ? backend.apply_levels?.(width,amount,levels,pattern,...corrections) :
              backend.apply_monochrome?.(width,amount,palette,pattern,...corrections);
          if (success) {
            // Native contour scratch allocation can grow Wasm memory.
            data.set(new Uint8Array(backend.memory.buffer, offset, data.length));
            return image;
          }
        }
      }
    }
    return processPixels(image, fx, depth, features);
  }
  attachGuides(process,getBackend);
  attachScenes(process,getBackend);
  return process;
}
