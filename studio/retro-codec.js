import {createRetro,patchRetro,presets} from "./retro-presets.js";

const sections=["grid","color","tone","dither","smart","screen"];
const fields=new Set(["enabled",...sections]);

function isRecord(value) {
  return value!==null && typeof value==="object" && !Array.isArray(value);
}

function difference(base,state) {
  const delta={};
  if(state.enabled!==base.enabled)delta.enabled=state.enabled;
  for(const section of sections) {
    const changed={};
    for(const key of Object.keys(base[section]))
      if(state[section]?.[key]!==base[section][key])changed[key]=state[section]?.[key];
    if(Object.keys(changed).length)delta[section]=changed;
  }
  return delta;
}

function applyDifferences(base,delta) {
  let state=base;
  for(const [key,value] of Object.entries(delta)) {
    if(!fields.has(key))continue;
    if(key==="enabled") {
      if(typeof value==="boolean")state=patchRetro(state,{enabled:value});
      continue;
    }
    if(!isRecord(value))continue;
    for(const [field,fieldValue] of Object.entries(value)) {
      try {
        state=patchRetro(state,{[key]:{[field]:fieldValue}});
      } catch {
        // A bad field does not discard other valid fields in this section.
      }
    }
  }
  return state;
}

/** Restore a full v1 retro state from the legacy fx and optional fxv1 fields. */
export function readRetro(params) {
  const id=params instanceof URLSearchParams?params.get("fx"):null;
  if(id===null || !Object.hasOwn(presets,id))return createRetro("off");
  const base=createRetro(id);
  const encoded=params instanceof URLSearchParams?params.get("fxv1"):null;
  if(encoded===null)return base;
  let delta;
  try { delta=JSON.parse(encoded); }
  catch { return base; }
  if(!isRecord(delta))return base;
  return applyDifferences(base,delta);
}

/** Change only the two retro URL fields, leaving all caller-owned fields intact. */
export function writeRetro(params,state) {
  if(!(params instanceof URLSearchParams))throw new TypeError("params must be URLSearchParams");
  params.delete("fx");
  params.delete("fxv1");
  const id=Object.hasOwn(presets,state?.base)?state.base:"off";
  const base=createRetro(id);
  const delta=difference(base,state??{});
  const changed=Object.keys(delta).length>0;
  if(id==="off"&&!changed)return params;
  params.set("fx",id);
  if(changed)params.set("fxv1",JSON.stringify(delta));
  return params;
}

/** Freeze export metadata at the call site and do not share nested state objects. */
export function retroMetadata(state) {
  return structuredClone(state);
}
