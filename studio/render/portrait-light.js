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
