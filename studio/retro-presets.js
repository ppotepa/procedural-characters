import {fxProfiles} from "./post-profiles.js";
import {paletteNames} from "./post-palettes.js";

const sizes = new Set([32,48,64,96,128,192,256,512]);
const levels = new Set([0,2,3,4,6,8,16,32]);
const ditherMethods = new Set(["none","bayer2","bayer","blue","floyd","atkinson"]);
const sections = ["grid","color","tone","dither","smart","screen"];
export const screenProfiles = freezeDeep({
  off:{mode:"off"},
  short:{mode:"crt",strength:14,halfLifeMs:6,tint:"native",protect:true,lines:15,mask:10,glow:7},
  retro:{mode:"crt",strength:28,halfLifeMs:55,tint:"native",protect:true,lines:30,mask:15,glow:12},
  pc:{mode:"crt",strength:10,halfLifeMs:8,tint:"native",protect:true,lines:20,mask:12,glow:8},
  arcade:{mode:"crt",strength:18,halfLifeMs:18,tint:"native",protect:true,lines:42,mask:23,glow:20},
  terminal:{mode:"crt",strength:42,halfLifeMs:140,tint:"green",protect:true,lines:28,mask:0,glow:22},
});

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
  const allowed = {
    grid:{size:v=>{if(!sizes.has(v))throw new RangeError("Invalid size");},alpha:v=>integer(v,0,255,"alpha")},
    color:{target:v=>{if(v!=="none"&&v!=="psx"&&!Object.hasOwn(paletteNames,v))throw new RangeError("Invalid color target");},
      levels:v=>{if(!levels.has(v))throw new RangeError("Invalid color levels");}},
    tone:{contrast:v=>integer(v,-100,100,"contrast"),saturation:v=>integer(v,-100,100,"saturation")},
    dither:{method:v=>{if(!ditherMethods.has(v))throw new RangeError("Invalid dither method");},amount:v=>integer(v,0,100,"dither amount")},
    smart:{enabled:v=>{if(typeof v!=="boolean")throw new TypeError("smart.enabled must be boolean");},
      edges:v=>integer(v,0,100,"edges"),depth:v=>{if(typeof v!=="boolean")throw new TypeError("smart.depth must be boolean");},
      stability:v=>integer(v,0,100,"stability"),features:v=>integer(v,0,100,"features")},
    screen:{mode:v=>{if(v!=="off"&&v!=="crt")throw new RangeError("Invalid screen mode");},
      lines:v=>integer(v,0,100,"scanline strength"),mask:v=>integer(v,0,100,"mask strength"),
      glow:v=>integer(v,0,100,"glow strength"),strength:v=>integer(v,0,100,"screen strength"),halfLifeMs:v=>integer(v,1,250,"screen half-life"),
      tint:v=>{if(!["native","green","amber"].includes(v))throw new RangeError("Invalid screen tint");},
      protect:v=>{if(typeof v!=="boolean")throw new TypeError("screen.protect must be boolean");}},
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

export function spriteSettings(state, fps) {
  if(!Number.isFinite(fps)||fps<0||fps>60)throw new RangeError("Invalid FPS");
  const size=state?.grid?.size;
  if(!sizes.has(size))throw new RangeError("Invalid size");
  if(!state.enabled)return {size,fps,fx:{}};
  const target=state.color.target, method=target==="psx"?"psx":state.dither.method;
  const palette=target==="psx"?"none":target;
  let effectiveLevels=target==="psx"?32:palette!=="none"?0:state.color.levels;
  if(palette==="none"&&method!=="none"&&!effectiveLevels)effectiveLevels=6;
  return {size,fps,fx:{palette,dither:method,amount:state.dither.amount,levels:effectiveLevels,
    contrast:state.tone.contrast,saturation:state.tone.saturation,alpha:state.grid.alpha,
    edges:state.smart.edges,depth:state.smart.depth,
    stability:state.smart.enabled?state.smart.stability:0,features:state.smart.enabled?state.smart.features:0}};
}
