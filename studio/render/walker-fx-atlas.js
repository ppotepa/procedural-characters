import { FACINGS, walkerAtlasPlan } from "../core/pixel/walker-atlas.js";
import { raster, surface } from "./raster.js";

export function walkerFxAtlas({span,baseline},side,fx) {
  const source=surface(span);
  const ctx=source.getContext("2d");
  const origin={x:side/2,y:Math.round(baseline*side/span)};

  return function bake(raw) {
    const {width,height,rects}=walkerAtlasPlan(raw.rects,{width:side,height:side,origin});
    const canvas=surface(width);
    canvas.height=height;
    const output=canvas.getContext("2d");
    for(const facing of FACINGS) {
      for(const [column,cell] of raw.rects[facing].entries()) {
        const {x,y}=rects[facing][column];
        ctx.clearRect(0,0,span,span);
        ctx.drawImage(raw.canvas,cell.x,cell.y,cell.width,cell.height,
          span/2-cell.origin.x,baseline-cell.origin.y,cell.width,cell.height);
        output.drawImage(raster(source,side,fx),x,y);
      }
    }
    return {canvas,rects};
  };
}
