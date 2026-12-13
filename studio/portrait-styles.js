import { LIGHTS } from "./portrait-light.js";

export const LIGHT_FIELDS = [
  ["direction","Kierunek ↔",-1,1,.01], ["elevation","Wysokość ↕",-1,1,.01],
  ["power","Siła światła",0,1,.01], ["softness","Miękkość",0,1,.01],
  ["fill","Wypełnienie",0,1,.01], ["rim","Światło krawędzi",0,1,.01],
  ["warmth","Ciepło",-1,1,.01], ["exposure","Ekspozycja EV",-1,1,.01],
  ["contact","Cień kontaktowy",0,1,.01], ["sheen","Połysk",0,1,.01],
];

export const MATERIAL_FIELDS = [
  ["skinDetail","Skóra",0,1,.01],
  ["eyeDetail","Oczy",0,1,.01],
  ["strands","Włosy",0,1,.01],
];

export const FIELDS = [
  ["outline", "Grubość konturu", 0.65, 1.55, 0.01],
  ["eyes", "Wielkość oczu", 0.85, 1.2, 0.01],
  ["mouth", "Wielkość ust", 0.85, 1.2, 0.01],
  ["blush", "Rumieńce", 0, 1.8, 0.01],
  ["creases", "Zmarszczki", 0, 1, 0.01],
  ["shadow", "Głębia cienia", 0, 1, 0.01],
  ["saturation", "Nasycenie", 0.5, 1.4, 0.01],
  ["contrast", "Kontrast", 0.75, 1.4, 0.01],
  ["grain", "Ziarno", 0, 1, 0.01],
  ["jaw", "Kształt szczęki", 0.85, 1.15, 0.01],
  ["nose", "Wielkość nosa", 0.8, 1.2, 0.01],
  ["eyelid", "Powieki", 0, 1, 0.01],
  ["lips", "Kontur ust", 0, 1, 0.01],
  ["hairDetail", "Pasma włosów", 0, 1, 0.01],
];

const DEFAULTS = Object.freeze({
  skinDetail: 0,
  eyeDetail: 0,
  strands: 0,
  relief: "paint",
  outlines: true,
  outline: 1,
  eyes: 1,
  mouth: 1,
  blush: 1,
  creases: 0,
  shadow: 0,
  saturation: 1,
  contrast: 1,
  grain: 0,
  ink: "#382622",
  eyeShape: "classic",
  jaw: 1,
  nose: 1,
  eyelid: 0,
  lips: 0,
  hairDetail: 0,
  light: LIGHTS.flat,
});

const styles = {
  classic: Object.freeze({ ...DEFAULTS }),
  editorial: Object.freeze({
    ...DEFAULTS,
    outline: 1.18,
    eyes: 0.93,
    mouth: 0.96,
    blush: 0.48,
    creases: 0.28,
    shadow: 0.48,
    saturation: 0.84,
    contrast: 1.14,
    grain: 0.06,
    ink: "#29252b",
    eyeShape: "angular",
    jaw: 1.12,
    nose: 0.87,
    eyelid: 0.45,
    lips: 0.5,
    hairDetail: 0.5,
    light: LIGHTS.studio,
  }),
  painted: Object.freeze({
    ...DEFAULTS,
    outline: 1.12,
    eyes: 0.96,
    mouth: 1.02,
    blush: 0.62,
    creases: 0.42,
    shadow: 0.32,
    saturation: 0.78,
    contrast: 1.04,
    grain: 0.18,
    ink: "#352d2b",
    eyeShape: "classic",
    jaw: 0.94,
    nose: 1.08,
    eyelid: 0.7,
    lips: 0.75,
    hairDetail: 0.85,
    light: LIGHTS.window,
  }),
};

export const PRESETS = Object.freeze({
  ...styles,
  natural: Object.freeze({
    ...styles.painted,
    outlines:false,
    relief:"cast",
    skinDetail:.9,
    eyeDetail:.85,
    strands:.9,
  }),
});

export function validateStyle(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("Style must be a JSON object");
  }
  const expected = Object.keys(DEFAULTS);
  if (Object.keys(input).length !== expected.length || expected.some(key => !Object.hasOwn(input, key))) {
    throw new TypeError("Style must contain every supported field exactly once");
  }
  if (!input.light || typeof input.light !== "object" || Array.isArray(input.light) ||
      Object.keys(input.light).length !== LIGHT_FIELDS.length) throw new TypeError("Invalid light settings");
  const style = {light:{}};
  for (const [key, , min, max] of [...FIELDS,...MATERIAL_FIELDS,...LIGHT_FIELDS]) {
    const lightField = Object.hasOwn(LIGHTS.flat,key);
    const value = (lightField ? input.light : input)[key];
    if (typeof value !== "number") {
      throw new TypeError(`${key} must be a number`);
    }
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new RangeError(`${key} must be a finite number between ${min} and ${max}`);
    }
    (lightField ? style.light : style)[key] = value;
  }
  if (typeof input.ink !== "string" || !/^#[\da-fA-F]{6}$/.test(input.ink)) {
    throw new TypeError("ink must be a six-digit hexadecimal color");
  }
  if (input.eyeShape !== "classic" && input.eyeShape !== "angular") {
    throw new TypeError('eyeShape must be "classic" or "angular"');
  }
  if (typeof input.outlines !== "boolean") throw new TypeError("outlines must be boolean");
  if (!["paint","surface","cast"].includes(input.relief)) throw new TypeError("Invalid skin relief");
  style.relief = input.relief;
  style.outlines = input.outlines;
  style.ink = input.ink.toLowerCase();
  style.eyeShape = input.eyeShape;
  return style;
}
