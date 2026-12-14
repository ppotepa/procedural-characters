import { loadFrame } from "./core/animation/frame-record.js";
import {bakeSheet,sheetPlan} from "./postfx.js";
import { mountPlayerTarget } from "./render/player-targets.js";
import {normalizeIdle} from "./core/animation/idle-profiles.js";
export {frameTime,processPixels,palettes,sheetPlan} from "./postfx.js";
export {fxProfiles} from "./core/pixel/post-profiles.js";
export {normalizeIdle, profiles as idleProfiles, channels as idleChannels} from "./core/animation/idle-profiles.js";
import { actors } from "./core/character/portrait-people.js";
import { variants } from "./core/character/portrait-cast.js";
import { svgTarget } from "./render/svg/svg-target.js";
import { webglTarget } from "./render/webgl/sculpt-scene.js";
export { createScene, sampleFrame } from "./core/animation/human-performance.js";
export { svgTarget, webglTarget };
export { personById } from "./core/character/portrait-cast.js";
export { resolvePerson } from "./core/character/human-appearance.js";

export function castFor(seed) {
  return seed===undefined ? actors : variants(actors,seed);
}
import { createScene, saveScene } from "./core/animation/scene.js";
import { prepareScene } from "./render/raster.js";
import { moods, reactions } from "./core/animation/portrait-performance.js";
import { LIGHTS } from "./render/light-presets.js";
import { PRESETS, validateStyle } from "./render/portrait-styles.js";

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
  const camera={...view};
  let lastFrame, lastPlaying;
  const live=mountPlayerTarget(renderer,target,800,camera);
  let currentStyle = {...base, light:initialLight};

  let sampler, currentRecord;
  function setScene(settings) {
    const record = saveScene(settings);
    const next = prepareScene(person,record);
    sampler?.dispose();
    sampler = next;
    currentRecord = record;
    return createScene(record).duration;
  }

  function renderFrame(frame,playing=false) {
    if (frame && Object.hasOwn(frame, "version")) frame = loadFrame(frame);
    live.draw(frame,currentStyle,playing);
    lastFrame=frame;
    lastPlaying=playing;
  }
  function render(timeMs,playing=false,{stepMs=0}={}) {
    const frame=sampler.sample(timeMs,{stepMs});
    renderFrame(frame,playing);
    return frame;
  }

  // Build away from the live rig so seeking and scene edits never mix
  // different poses into the same export. Use a connected SVG for getBBox.
  async function bake(options={}) {
    const meta=sheetPlan(options);
    const {size,fx,interval}=meta;
    const stage = document.createElement("div");
    stage.style.cssText = "position:fixed;left:-600px;top:0;width:512px;height:512px;pointer-events:none";
    stage.setAttribute("aria-hidden","true");
    const record=currentRecord,style=currentStyle;
    const sample=createScene(record);
    meta.idleProfile=sample.idle?sample.idleProfile:normalizeIdle("still");
    document.body.append(stage);
    let offline, exportSampler;
    try {
      exportSampler=prepareScene(person,record);
      offline=mountPlayerTarget(renderer,stage,Object.keys(fx).length?800:size,camera);
      const {png}=await bakeSheet(meta,time=>{
        const frame=exportSampler.sample(time,{stepMs:interval});
        return offline.tile(frame,style,meta);
      },options.progress,options.signal);
      return {png,meta};
    } finally { exportSampler?.dispose(); offline?.dispose(); stage.remove(); }
  }

  setScene();
  render(0);
  return {
    name:person.name, person, render, renderFrame, setScene, snapshot:live.snapshot, bake,
    setLight(key) {
      currentStyle = {...base,light:select(LIGHTS,key,"light")};
      renderFrame(lastFrame,lastPlaying);
    },
    destroy() { sampler?.dispose(); live.dispose(); target.replaceChildren(); },
  };
}

export { saveScene, sceneVersion } from "./core/animation/scene.js";

export { loadFrame, saveFrame, frameVersion } from "./core/animation/frame-record.js";

export { prepareScene, sampleScene } from "./render/raster.js";

export { geometryRecord } from "./render/webgl/geometry-record.js";
