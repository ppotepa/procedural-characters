import { LIGHTS } from "../render/light-presets.js";
import { PRESETS } from "../render/portrait-styles.js";

export function reliefComparison(current) {
  const light = current.light.power ? current.light : LIGHTS.window;
  const reference = {...current,light,relief:"paint"};
  const style = {...reference,relief:current.relief === "paint" ? "cast" : current.relief};
  return {reference,style,name:"Cieniowanie SVG"};
}

export function naturalMaterials(current, compare = false) {
  const {skinDetail,eyeDetail,strands} = PRESETS.natural;
  const base = {...current,light:current.light.power ? current.light : LIGHTS.window,
    relief:current.relief === "paint" ? "cast" : current.relief};
  const style = compare && (base.skinDetail || base.eyeDetail || base.strands)
    ? base : {...base,skinDetail,eyeDetail,strands};
  if (!compare) return { style };
  return {style,reference:{...base,skinDetail:0,eyeDetail:0,strands:0},name:"Bez detali materiałów"};
}
