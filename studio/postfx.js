import { surface } from "./render/raster.js";
export * from "./render/raster.js";
export { sheetPlan, frameTime } from "./core/pixel/sheet-plan.js";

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
