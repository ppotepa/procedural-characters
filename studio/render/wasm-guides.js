import { stabilize as stabilizeJS } from "../core/pixel/stabilize.js";
import { featureMap as featuresFromJS } from "../core/pixel/features.js";

export function attachGuides(process,getBackend) {
  process.featureMap = (kinds,size,samples) => {
    if (kinds instanceof Uint8Array && Number.isInteger(size) && size>0 && size<=512 &&
        Number.isInteger(samples) && samples>0 && samples<=7 && kinds.length === (size*samples)**2) {
      const backend=getBackend();
      const offset=backend?.reserve_kinds?.(kinds.length);
      if (offset) {
        new Uint8Array(backend.memory.buffer,offset,kinds.length).set(kinds);
        const output=backend.apply_features(size,samples);
        if (output) {
          const count=size*size;
          const values=new Float32Array(backend.memory.buffer,output,count*3);
          const ink=new Float32Array(count), lift=new Float32Array(count), regions=new Uint8Array(count);
          for(let i=0;i<count;i++) {
            ink[i]=values[i*3];
            lift[i]=values[i*3+1];
            regions[i]=values[i*3+2];
          }
          return {ink,lift,regions};
        }
      }
    }
    return featuresFromJS(kinds,size,samples);
  };
  process.stabilize = (source,output,regions,reference,strength,width) => {
    if (!strength) return;
    const {raw,printed,parts}=reference;
    const count=regions.length, bytes=count*4;
    if (count<=512*512 && Number.isInteger(width) && width>0 && count%width===0 &&
        Number.isFinite(strength) && strength>0 && strength<=100 &&
        parts.length===count && [source,output,raw,printed].every(data=>data.length===bytes) &&
        [source,output,raw,printed,regions,parts].every(data=>
          data instanceof Uint8Array || data instanceof Uint8ClampedArray)) {
      const backend=getBackend();
      const offset=backend?.reserve_stability?.(count);
      const printedOffset=offset && backend.reserve(bytes);
      if (printedOffset) {
        const staging=new Uint8Array(backend.memory.buffer,offset,count*14);
        staging.set(output);
        staging.set(source,bytes);
        staging.set(raw,bytes*2);
        staging.set(regions,bytes*3);
        staging.set(parts,bytes*3+count);
        new Uint8Array(backend.memory.buffer,printedOffset,bytes).set(printed);
        if (backend.apply_stability(width,strength)) {
          output.set(new Uint8Array(backend.memory.buffer,offset,bytes));
          return;
        }
      }
    }
    stabilizeJS(source,output,regions,reference,strength,width);
  };
}
