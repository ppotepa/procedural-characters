import { lightAngles } from "./portrait-light.js";
import { raster, svgRaster } from "./raster.js";
import { svgTarget } from "./svg/svg-target.js";
import { webglTarget } from "./webgl/sculpt-scene.js";
import { drawPortrait, portraitTile } from "./post-portrait.js";

function frameView(renderer, camera, style, playing) {
  if(renderer==="webgl") return {...lightAngles(style.light),...camera};
  return playing===undefined ? {...camera,style} : {...camera,style,playing};
}

export function mountPlayerTarget(renderer, host, size, camera) {
  let canvas;
  let target;
  if(renderer==="webgl") {
    canvas=document.createElement("canvas");
    canvas.width=canvas.height=size;
    canvas.style.cssText="display:block;width:100%;height:auto";
    target=webglTarget(canvas);
    host.replaceChildren(canvas);
  } else {
    target=svgTarget(host);
  }
  return {
    draw(frame,style,playing=false) {
      target(frame,frameView(renderer,camera,style,playing));
    },
    snapshot() {
      return canvas ? canvas.toDataURL("image/png") : target.snapshot();
    },
    tile(frame,style,meta) {
      const {size,fx}=meta;
      if(Object.keys(fx).length) {
        drawPortrait(target,canvas,frame,frameView(renderer,camera,style),meta);
        return portraitTile(target,canvas,size,fx);
      }
      target(frame,frameView(renderer,camera,style,false));
      return canvas ? raster(canvas,size) : svgRaster(target.snapshot(size),size);
    },
    dispose() { target.dispose?.(); },
  };
}
