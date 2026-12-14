import {castFor} from "../portrait-player.js";
import {fxProfiles} from "../core/pixel/post-profiles.js";
import {svgTarget} from "../render/svg/svg-target.js";
import {webglTarget} from "../render/webgl/sculpt-scene.js";
import {drawPortrait,portraitTile} from "../render/post-portrait.js";
import {idleFrame} from "./idle-motion.js";

export const cast=castFor("2s6ur5");
export function renderer() {
  const svg=document.createElement("div");
  svg.style.cssText="position:fixed;left:-1200px;top:0;width:800px;pointer-events:none";
  document.body.append(svg);
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=800;
  const vector=svgTarget(svg);
  let mesh;
  try { mesh=webglTarget(canvas); } catch { /* The prototype also runs with SVG only. */ }
  const view={yaw:-2,pitch:0,roll:0,body:0,azimuth:-49,elevation:34,fill:.38,
    shadows:true,hair:true,extras:true,clay:false,distance:2900,crop:0,beard:"auto"};
  return async ({slot=13,config,t,fps=8,size=96,profile="lcd",stable=true})=>{
    const frame=idleFrame(cast[slot],t,config,fps);
    const fx={...fxProfiles[profile].fx};
    if(!stable) fx.stability=0;
    drawPortrait(vector,null,frame,view,{size,fx},"-148 42 696 696");
    const flat=portraitTile(vector,null,size,fx);
    if (!mesh) return [await flat];
    drawPortrait(mesh,canvas,frame,view,{size,fx});
    const solid=portraitTile(mesh,canvas,size,fx);
    return [await flat,solid];
  };
}
