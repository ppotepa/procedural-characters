import {processPixels,palettes} from "./post-pixels.js";
export {processPixels,palettes};

// Absolute time, including non-divisors of 1000. No accumulation of rounded intervals.
export function frameTime(time,fps) {
  return time==null || !fps ? time : Math.floor(time*fps/1000+1e-9)*1000/fps;
}

export function sheetPlan({duration, size=128, frames=48, fps=0, fx={}}) {
  if(!Number.isFinite(duration)||duration<=0||!Number.isInteger(size)||size<16||size>512||
     !Number.isInteger(fps)||fps<0||fps>60) throw new RangeError("Invalid duration, resolution or FPS");
  const count=fps?Math.ceil(duration*fps/1000):frames;
  const columns=Math.ceil(Math.sqrt(count)),rows=Math.ceil(count/columns);
  if(!Number.isInteger(count)||count<1||count>1200||columns*size>4096)
    throw new RangeError("Za duży arkusz. Zmniejsz rozdzielczość, czas lub FPS (limit 4096 px i 1200 klatek).");
  const interval=fps?1000/fps:duration/count;
  // The final cell may be shorter. Sample every gesture with the nominal
  // interval, including sheets requested by frame count instead of FPS.
  const meta={duration,size,columns,rows,interval,fps:fps||count*1000/duration,fx:{...fx},frames:[]};
  for(let i=0;i<count;i++) {
    const time=i*interval;
    meta.frames.push({x:i%columns*size,y:Math.floor(i/columns)*size,time,duration:Math.min(interval,duration-time)});
  }
  return meta;
}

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

export async function bakeSheet(meta,render,progress=()=>{},signal) {
  const canvas=surface(meta.size*meta.columns);
  canvas.height=meta.size*meta.rows;
  const context=canvas.getContext("2d");
  let batch=performance.now();
  for(const [i,cell] of meta.frames.entries()) {
    signal?.throwIfAborted();
    const tile=await render(cell.time);
    context.drawImage(tile,cell.x,cell.y,meta.size,meta.size);
    progress(i+1,meta.frames.length);
    if(performance.now()-batch>35) {
      await new Promise(resolve=>setTimeout(resolve,0));
      batch=performance.now();
    }
  }
  signal?.throwIfAborted();
  const png=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
  if(!png)throw Error("PNG encoding failed");
  return {canvas,png,meta};
}
