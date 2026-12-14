import { LIGHTS } from "./light-presets.js";

import { DEFAULTS } from "./style-presets.js";

export { PRESETS } from "./style-presets.js";

export const LIGHT_FIELDS = [
  ["direction", -1, 1], ["elevation", -1, 1],
  ["power", 0, 1], ["softness", 0, 1],
  ["fill", 0, 1], ["rim", 0, 1],
  ["warmth", -1, 1], ["exposure", -1, 1],
  ["contact", 0, 1], ["sheen", 0, 1],
];

export const MATERIAL_FIELDS = [
  ["skinDetail", 0, 1],
  ["eyeDetail", 0, 1],
  ["strands", 0, 1],
];

export const FIELDS = [
  ["outline", 0.65, 1.55],
  ["eyes", 0.85, 1.2],
  ["mouth", 0.85, 1.2],
  ["blush", 0, 1.8],
  ["creases", 0, 1],
  ["shadow", 0, 1],
  ["saturation", 0.5, 1.4],
  ["contrast", 0.75, 1.4],
  ["grain", 0, 1],
  ["jaw", 0.85, 1.15],
  ["nose", 0.8, 1.2],
  ["eyelid", 0, 1],
  ["lips", 0, 1],
  ["hairDetail", 0, 1],
];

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
  for (const [key, min, max] of [...FIELDS,...MATERIAL_FIELDS,...LIGHT_FIELDS]) {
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
