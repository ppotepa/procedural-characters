export const LIGHTS = Object.freeze({
  flat: Object.freeze({ power:0, direction:0, elevation:0, softness:1, fill:1, warmth:0, exposure:0, rim:0, contact:0, sheen:0 }),
  studio: Object.freeze({ power:.58, direction:-.15, elevation:.42, softness:.78, fill:.76, warmth:.08, exposure:0, rim:.2, contact:.28, sheen:.16 }),
  window: Object.freeze({ power:.85, direction:-.62, elevation:.55, softness:.48, fill:.4, warmth:.12, exposure:-.04, rim:.1, contact:.54, sheen:.18 }),
  autumn: Object.freeze({ power:.72, direction:-.66, elevation:.28, softness:.4, fill:.25, warmth:.72, exposure:-.08, rim:.2, contact:.48, sheen:.26 }),
  monitor: Object.freeze({ power:.69, direction:.2, elevation:-.68, softness:.82, fill:.68, warmth:-.92, exposure:-.24, rim:0, contact:.16, sheen:.05 }),
  lamp: Object.freeze({ power:.64, direction:.68, elevation:.2, softness:.56, fill:.32, warmth:.78, exposure:-.16, rim:.18, contact:.5, sheen:.38 }),
  fluorescent: Object.freeze({ power:.48, direction:.12, elevation:.82, softness:.66, fill:.48, warmth:-.52, exposure:.04, rim:.08, contact:.42, sheen:.1 }),
  evening: Object.freeze({ power:.62, direction:-.35, elevation:-.32, softness:.64, fill:.22, warmth:.42, exposure:-.36, rim:.28, contact:.38, sheen:.08 }),
  cinematic: Object.freeze({ power:.9, direction:-.72, elevation:.34, softness:.28, fill:.28, warmth:.16, exposure:-.12, rim:.56, contact:.7, sheen:.44 }),
});

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function decode(channel) {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function encode(channel) {
  const c = clamp(channel, 0, 0.985);
  return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
}

function luminance([r, g, b]) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function asHex(channels) {
  return `#${channels.map((channel) => Math.round(encode(channel) * 255).toString(16).padStart(2, "0")).join("")}`;
}

export function linearSkin(encoded,light) {
  const exposure = 2 ** light.exposure;
  const warmth = light.warmth;
  const temperature = [1 + warmth * 0.18, 1 + warmth * 0.016, 1 - warmth * 0.23];
  return encoded.map((channel, i) => decode(channel) * exposure * temperature[i]);
}

export { encode, decode };

// Project a signed light vector onto a gradient. A wider ramp at near
// frontal incidence keeps the midtone instead of collapsing or flipping.
export function lightAxis(cx, cy, dx, dy, span) {
  const magnitude = Math.hypot(dx, dy);
  const radius = span / Math.max(.001, Math.min(1, magnitude));
  const x = magnitude ? dx * radius / magnitude : 0;
  const y = magnitude ? dy * radius / magnitude : -radius;
  return [cx + x, cy + y, cx - x, cy - y];
}

/** Derive display sRGB light-role colors from a display sRGB base swatch. */
export function palette(hex, light) {
  if (typeof hex !== "string" || !/^#[\da-f]{6}$/i.test(hex)) throw new TypeError("hex must be a six-digit sRGB color");
  const original = hex.toLowerCase();
  if (light.power === 0) return { lit:original, mid:original, shade:original, bounce:original };

  const encoded = original.slice(1).match(/../g).map((part) => parseInt(part, 16) / 255);
  const base = linearSkin(encoded,light);
  const baseLuminance = Math.max(1e-8, luminance(base));
  const requestedLit = 1 + light.power * (0.34 - 0.06 * light.softness) * (1 - 0.08 * light.fill);
  const litCap = 0.985 / Math.max(...base);
  const litFactor = Math.min(requestedLit, litCap);
  const lit = base.map((channel) => channel * litFactor);
  const litLuminance = luminance(lit);
  const targetRatio = 1 + light.power * (1.55 - light.softness * .26 - light.fill * .6);
  const shadeFactor = Math.min(litLuminance / (baseLuminance * targetRatio), 0.985 / Math.max(...base));
  const shade = base.map((channel) => channel * shadeFactor);
  const midFactor = Math.min(1, (litFactor + shadeFactor) * .55);
  const mid = base.map((channel) => channel * midFactor);
  const bounceFactor = shadeFactor + (litFactor - shadeFactor) * (.17 * light.fill + .83 * light.rim);
  const bounce = base.map((channel) => channel * bounceFactor);
  return { lit:asHex(lit), mid:asHex(mid), shade:asHex(shade), bounce:asHex(bounce) };
}

// Relief lights are slopes with a nominal forward component of 0.6.
// Map through the unit ray so a light preset also works on a rotated mesh.
export function lightAngles({direction,elevation,fill,rayDepth=.6}) {
  const horizontal=Math.hypot(direction,rayDepth);
  return {azimuth:Math.atan2(direction,rayDepth)*180/Math.PI,
    elevation:Math.atan2(elevation,horizontal)*180/Math.PI,fill};
}

export function lightVector(azimuth,elevation) {
  const a=azimuth*Math.PI/180,b=elevation*Math.PI/180;
  return [Math.sin(a)*Math.cos(b),-Math.sin(b),Math.cos(a)*Math.cos(b)];
}

export function projectedStyle(style,view) {
  const {light}=style;
  const {azimuth,elevation,fill}={...lightAngles(light),...view};
  const [x,y,z]=lightVector(azimuth,elevation);
  // A single-valued frontal height field cannot expose the back of the
  // skull. At grazing angles retain a shallow front ray and fade the key.
  const scale=Math.min(1/Math.max(.001,Math.abs(x),Math.abs(y)),.6/Math.max(.05,z));
  const strength=Math.min(1,Math.max(0,1+z*2));
  return {...style,relief:view.shadows===false && style.relief==="cast"?"surface":style.relief,
    light:{...light,direction:x*scale,elevation:-y*scale,rayDepth:Math.max(.05,z*scale),
      power:light.power*strength,fill}};
}
