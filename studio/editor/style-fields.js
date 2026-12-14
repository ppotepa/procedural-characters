import { LIGHTS } from "../render/light-presets.js";
import { FIELDS, MATERIAL_FIELDS, LIGHT_FIELDS } from "../render/portrait-styles.js";

const labels = {
  direction: "Kierunek ↔",
  elevation: "Wysokość ↕",
  power: "Siła światła",
  softness: "Miękkość",
  fill: "Wypełnienie",
  rim: "Światło krawędzi",
  warmth: "Ciepło",
  exposure: "Ekspozycja EV",
  contact: "Cień kontaktowy",
  sheen: "Połysk",
  skinDetail: "Skóra",
  eyeDetail: "Oczy",
  strands: "Włosy",
  outline: "Grubość konturu",
  eyes: "Wielkość oczu",
  mouth: "Wielkość ust",
  blush: "Rumieńce",
  creases: "Zmarszczki",
  shadow: "Głębia cienia",
  saturation: "Nasycenie",
  contrast: "Kontrast",
  grain: "Ziarno",
  jaw: "Kształt szczęki",
  nose: "Wielkość nosa",
  eyelid: "Powieki",
  lips: "Kontur ust",
  hairDetail: "Pasma włosów",
};

const numericFields = [...FIELDS,...MATERIAL_FIELDS,...LIGHT_FIELDS];
export const styleFields = numericFields.map(([key,min,max])=>[key,labels[key],min,max,.01]);

export function mountStyleFields(get, currentStyle, update) {
  for (const [key,label,min,max,step] of styleFields) {
    const row = document.createElement("label");
    row.htmlFor = key;
    row.textContent = label;
    const input = document.createElement("input");
    Object.assign(input,{type:"range",id:key,min,max,step});
    const output = document.createElement("output");
    output.id = key + "Value";
    const isLight = Object.hasOwn(LIGHTS.flat,key);
    const isMaterial = MATERIAL_FIELDS.some(([name]) => name === key);
    input.oninput = () => {
      const style = currentStyle();
      const value = input.valueAsNumber;
      const next = isLight ? {...style,light:{...style.light,[key]:value}} : {...style,[key]:value};
      if (isMaterial && value > 0) {
        if (!next.light.power) next.light = LIGHTS.window;
        if (key === "skinDetail" && next.relief === "paint") next.relief = "cast";
      }
      update(next);
    };
    row.append(input,output);
    get(isLight ? "lightFields" : isMaterial ? "materialFields" : "fields").append(row);
  }
}
