import {bakeSheet,sheetPlan,raster,svgRaster} from "./postfx.js";
import {drawPortrait,portraitTile} from "./post-portrait.js";
import {normalizeIdle} from "./idle-profiles.js";
export {frameTime,processPixels,palettes,sheetPlan} from "./postfx.js";
export {fxProfiles} from "./post-profiles.js";
export {normalizeIdle, profiles as idleProfiles, channels as idleChannels} from "./idle-profiles.js";
import { actors } from "./portrait-people.js";
import { variants } from "./portrait-cast.js";
import { svgTarget } from "./svg-target.js";
import { webglTarget } from "./sculpt-scene.js";
export { createScene, sampleFrame } from "./human-performance.js";
export { svgTarget, webglTarget };
export { personById } from "./portrait-cast.js";
export { resolvePerson } from "./human-appearance.js";

export function castFor(seed) {
  return seed===undefined ? actors : variants(actors,seed);
}
import { createScene, sampleFrame } from "./human-performance.js";
import { moods, reactions } from "./portrait-performance.js";
import { LIGHTS, lightAngles } from "./portrait-light.js";
import { PRESETS, validateStyle } from "./portrait-styles.js";

export const options = Object.freeze({
  moods: Object.freeze(Object.keys(moods)), reactions: Object.freeze(Object.keys(reactions)),
  lights: Object.freeze(Object.keys(LIGHTS)), styles: Object.freeze(Object.keys(PRESETS)),
});

function select(values, key, kind) {
  if (!Object.hasOwn(values, key)) throw new RangeError("Unknown " + kind + " " + key);
  return values[key];
}

// No timers or page-level listeners. The game supplies its own clock and can
// replay any frame, including after a pause or when baking a sprite sheet.
export function createPortrait(target, {seed, index = 0, person, style = "natural", light, renderer = "svg", view = {}} = {}) {
  if (person === undefined) {
    const people = castFor(seed);
    if (!Number.isInteger(index) || !people[index]) throw new RangeError("Invalid actor index");
    person = people[index];
  }
  const base = typeof style === "string" ? select(PRESETS, style, "style") : validateStyle(style);
  const initialLight = light === undefined ? base.light : select(LIGHTS,light,"light");
  if(!person?.appearance || !person?.anatomy || !person?.identity) throw new TypeError("Expected a resolved person");
  if(!["svg","webgl"].includes(renderer)) throw new RangeError("Unknown portrait renderer");
  const is3D=renderer==="webgl";
  const camera={...view};
  let lastFrame, lastPlaying;
  function mount(host,size) {
    if(!is3D) return {draw:svgTarget(host)};
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=size;
    canvas.style.cssText="display:block;width:100%;height:auto";
    const draw=webglTarget(canvas);
    host.replaceChildren(canvas);
    return {draw,canvas};
  }
  const live=mount(target,800);
  let currentStyle = {...base, light:initialLight};
  let scene;

  function setScene(settings) {
    scene = createScene(settings);
    return scene.duration;
  }

  function draw(output,frame,style,playing=false) {
    if(!is3D) return output.draw(frame,{...camera,style,playing});
    output.draw(frame,{...lightAngles(style.light),...camera});
  }
  function renderFrame(frame,playing=false) {
    draw(live,frame,currentStyle,playing);
    lastFrame=frame;
    lastPlaying=playing;
  }
  function render(timeMs,playing=false,{stepMs=0}={}) {
    const frame=sampleFrame(person,scene,timeMs,{stepMs});
    renderFrame(frame,playing);
    return frame;
  }
  function snapshot() {
    return is3D?live.canvas.toDataURL("image/png"):live.draw.snapshot();
  }

  // Build away from the live rig so seeking and scene edits never mix
  // different poses into the same export. Use a connected SVG for getBBox.
  async function bake(options={}) {
    const meta=sheetPlan(options);
    const {size,fx,interval}=meta;
    const stage = document.createElement("div");
    stage.style.cssText = "position:fixed;left:-600px;top:0;width:512px;height:512px;pointer-events:none";
    stage.setAttribute("aria-hidden","true");
    const sample=scene,style=currentStyle;
    meta.idleProfile=sample.idle?sample.idleProfile:normalizeIdle("still");
    document.body.append(stage);
    let offline;
    try {
      offline=mount(stage,Object.keys(fx).length?800:size);
      const {png}=await bakeSheet(meta,time=>{
        const frame=sampleFrame(person,sample,time,{stepMs:interval});
        if(Object.keys(fx).length) {
          const view=is3D?{...lightAngles(style.light),...camera}:{...camera,style};
          drawPortrait(offline.draw,offline.canvas,frame,view,meta);
          return portraitTile(offline.draw,offline.canvas,size,fx);
        }
        draw(offline,frame,style);
        return is3D?raster(offline.canvas,size):svgRaster(offline.draw.snapshot(size),size);
      },options.progress,options.signal);
      return {png,meta};
    } finally { offline?.draw.dispose?.(); stage.remove(); }
  }

  setScene();
  render(0);
  return {
    name:person.name, person, render, renderFrame, setScene, snapshot, bake,
    setLight(key) {
      currentStyle = {...base,light:select(LIGHTS,key,"light")};
      renderFrame(lastFrame,lastPlaying);
    },
    destroy() { live.draw.dispose?.(); target.replaceChildren(); },
  };
}
