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
  function render(timeMs,playing=false) {
    const frame=sampleFrame(person,scene,timeMs);
    renderFrame(frame,playing);
    return frame;
  }
  function snapshot() {
    return is3D?live.canvas.toDataURL("image/png"):live.draw.snapshot();
  }

  // Build away from the live rig so seeking and scene edits never mix
  // different poses into the same export. Use a connected SVG for getBBox.
  async function bake({duration, size = 128, frames = 48} = {}) {
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isInteger(size) || size < 16 || size > 512 ||
        !Number.isInteger(frames) || frames < 1 || frames > 144) throw new RangeError("Invalid sheet dimensions or duration");
    const columns = Math.ceil(Math.sqrt(frames));
    const rows = Math.ceil(frames / columns);
    if (columns * size > 4096) throw new RangeError("Sheet exceeds 4096 px");
    const stage = document.createElement("div");
    stage.style.cssText = "position:fixed;left:-600px;top:0;width:512px;height:512px;pointer-events:none";
    stage.setAttribute("aria-hidden","true");
    const canvas = document.createElement("canvas");
    canvas.width = size * columns;
    canvas.height = size * rows;
    const context = canvas.getContext("2d");
    const sample = scene, style=currentStyle;
    const meta = {duration, size, columns, rows, frames:[]};
    document.body.append(stage);
    let offline;
    try {
      offline=mount(stage,size);
      const image = new Image();
      for (let i=0; i<frames; i++) {
        const time = i / frames * duration;
        const x = i % columns * size, y = Math.floor(i / columns) * size;
        draw(offline,sampleFrame(person,sample,time),style);
        if(!is3D) {
          image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(offline.draw.snapshot(size));
          await image.decode();
        }
        context.drawImage(is3D?offline.canvas:image,x,y,size,size);
        meta.frames.push({x,y,time});
      }
      const png = await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
      if (!png) throw new Error("PNG encoding failed");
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
