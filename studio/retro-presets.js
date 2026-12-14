import {fxProfiles} from "./core/pixel/post-profiles.js";
import {paletteNames} from "./core/pixel/palette-catalog.js";

import { spriteSizes } from "./core/pixel/sprite-settings.js";
import { screenProfiles, validateScreenPatch } from "./display/screen-settings.js";

export { spriteSettings } from "./core/pixel/sprite-settings.js";
export { screenProfiles } from "./display/screen-settings.js";
const levels = new Set([0,2,3,4,6,8,16,32]);
const ditherMethods = new Set(["none","bayer2","bayer","blue","floyd","atkinson"]);
const sections = ["grid","color","tone","dither","smart","screen"];
const defaults = {
  v:1, base:"off", enabled:false,
  grid:{size:128,alpha:0}, color:{target:"none",levels:0},
  tone:{contrast:0,saturation:0}, dither:{method:"none",amount:65},
  smart:{enabled:true,edges:0,depth:true,stability:80,features:75},
  screen:{...screenProfiles.retro,mode:"off"},
};

function fromProfile(id, profile) {
  const {size,fx} = profile;
  const target = fx.dither === "psx" ? "psx" : fx.palette ?? "none";
  return {
    v:1, base:id, enabled:true,
    grid:{size,alpha:fx.alpha ?? 0},
    color:{target,levels:target === "psx" ? 32 : fx.levels ?? 0},
    tone:{contrast:fx.contrast ?? 0,saturation:fx.saturation ?? 0},
    dither:{method:ditherMethods.has(fx.dither) ? fx.dither : "bayer",amount:fx.amount ?? 65},
    smart:{enabled:true,edges:fx.edges ?? 0,depth:fx.depth ?? true,
      stability:fx.stability ?? 80,features:fx.features ?? 75},
    screen:{...screenProfiles.retro,mode:"off"},
  };
}

const states = Object.fromEntries(Object.entries(fxProfiles).map(([id,profile]) => [id,fromProfile(id,profile)]));
states.off = structuredClone(defaults);
states.portrait96 = {
  ...fromProfile("portrait96",fxProfiles.vga),base:"portrait96",
  grid:{...fromProfile("vga",fxProfiles.vga).grid,size:96},
  screen:{...screenProfiles.retro},
};
states.cgaNight = {
  ...fromProfile("cgaNight",fxProfiles.amiga),base:"cgaNight",
  color:{target:"cga4",levels:0},dither:{method:"bayer2",amount:60},
  smart:{...fromProfile("lcd",fxProfiles.lcd).smart},
  screen:{...screenProfiles.short},
};
states.threeInks = {
  ...fromProfile("threeInks",fxProfiles.lcd),base:"threeInks",
  grid:{...fromProfile("lcd",fxProfiles.lcd).grid,size:96},
  color:{target:"tri3",levels:0},dither:{method:"bayer",amount:45},
};

export const presets = Object.freeze(Object.fromEntries(Object.entries(states).map(([id,state]) =>
  [id,freezeDeep({name:({off:"Wyłączone",vga:fxProfiles.vga.name,amiga:fxProfiles.amiga.name,
    psx:fxProfiles.psx.name,neon:fxProfiles.neon.name,lcd:fxProfiles.lcd.name,ink:fxProfiles.ink.name,
    portrait96:"Portret 96",cgaNight:"Noc CGA",threeInks:"Trzy tusze"})[id],state})])));

function clone(value) { return structuredClone(value); }
function freezeDeep(value) {
  if(value && typeof value === "object" && !Object.isFrozen(value)) {
    for(const child of Object.values(value))freezeDeep(child);
    Object.freeze(value);
  }
  return value;
}
function assertObject(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError(`${label} must be an object`);
}
function integer(value, min, max, label) {
  if (!Number.isInteger(value) || value < min || value > max) throw new RangeError(`Invalid ${label}`);
}
function validateSection(section, value) {
  assertObject(value,section);
  if(section==="screen") return validateScreenPatch(value);
  const allowed = {
    grid:{size:v=>{if(!spriteSizes.includes(v))throw new RangeError("Invalid size");},alpha:v=>integer(v,0,255,"alpha")},
    color:{target:v=>{if(v!=="none"&&v!=="psx"&&!Object.hasOwn(paletteNames,v))throw new RangeError("Invalid color target");},
      levels:v=>{if(!levels.has(v))throw new RangeError("Invalid color levels");}},
    tone:{contrast:v=>integer(v,-100,100,"contrast"),saturation:v=>integer(v,-100,100,"saturation")},
    dither:{method:v=>{if(!ditherMethods.has(v))throw new RangeError("Invalid dither method");},amount:v=>integer(v,0,100,"dither amount")},
    smart:{enabled:v=>{if(typeof v!=="boolean")throw new TypeError("smart.enabled must be boolean");},
      edges:v=>integer(v,0,100,"edges"),depth:v=>{if(typeof v!=="boolean")throw new TypeError("smart.depth must be boolean");},
      stability:v=>integer(v,0,100,"stability"),features:v=>integer(v,0,100,"features")},
  }[section];
  for(const [key,valueForKey] of Object.entries(value)) {
    if(!Object.hasOwn(allowed,key))throw new RangeError(`Unknown ${section} field: ${key}`);
    allowed[key](valueForKey);
  }
}

export function createRetro(base="off") {
  if(!Object.hasOwn(presets,base))throw new RangeError(`Unknown retro preset: ${base}`);
  return clone(presets[base].state);
}

export function patchRetro(state, changes) {
  assertObject(state,"state"); assertObject(changes,"changes");
  const next=clone(state);
  for(const [key,value] of Object.entries(changes)) {
    if(sections.includes(key)) {
      validateSection(key,value);
      next[key]={...next[key],...value};
      if(key==="color" && value.target && value.target!=="none")next.color.levels=value.target==="psx"?32:0;
    } else if(key==="enabled") {
      if(typeof value!=="boolean")throw new TypeError("enabled must be boolean");
      next.enabled=value;
    } else if(key==="base") {
      if(typeof value!=="string"||!Object.hasOwn(presets,value))throw new RangeError("Invalid base");
      next.base=value;
    } else if(key==="v") {
      if(value!==1)throw new RangeError("Unsupported retro version");
      next.v=1;
    } else throw new RangeError(`Unknown state field: ${key}`);
  }
  return next;
}

export function resetSection(state, section) {
  if(!sections.includes(section))throw new RangeError(`Unknown retro section: ${section}`);
  const base=presets[state?.base];
  if(!base)throw new RangeError("Invalid retro base");
  return {...clone(state),[section]:clone(base.state[section])};
}
