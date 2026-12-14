import { anatomyFor } from "./human-anatomy.js";

// Materialize target-specific fields only at a renderer boundary. A wardrobe
// override edits the appearance block, never the source actor or cast.
export function portraitInput(person) {
  const anatomy=person.anatomy ?? anatomyFor(person);
  const a=person.appearance;
  if(!a) return {...person,anatomy};
  const base=["crop","buzz","bob","ponytail"].includes(a.cut);
  return {...person,...a,anatomy,hair:base?a.cut:"crop",cut:base?undefined:a.cut};
}

// Lens envelopes in frontal face units. Keep the bridge clear even when
// the eye spacing and aperture are at opposite ends of their ranges.
export function spectacleFit(person) {
  const style=person.glasses?.id??person.glasses;
  const square=style==="square", round=style==="round";
  const scale=person.anatomy?.eyeHalfWidth/27.78 || person.identity?.eyeWidth || 1;
  const span=person.anatomy?.eyeHalfSpan??59;
  return {rx:Math.min(span-7,(square?44:42)*scale),ry:(square?28:round?39:31)*scale,
    stroke:square?5.8:4,ink:square?"#272329":round?"#57402d":"#49323e"};
}
