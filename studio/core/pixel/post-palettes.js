import { palettes } from "./palette-catalog.js";

const linear = Float64Array.from({length:256}, (_, i) => {
  const c = i / 255;
  return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
});

// Oklab with extra weight on chroma. In particular a warm midtone and an
// olive swatch of the same lightness should not be interchangeable.
function coordinates(out, red, green, blue, grayscale) {
  if (grayscale) {
    out.L = (.2126 * red + .7152 * green + .0722 * blue) / 255;
    out.a = out.b = 0;
    return out;
  }
  const r = linear[Math.round(red)], g = linear[Math.round(green)], b = linear[Math.round(blue)];
  const l = Math.cbrt(.41222147*r + .53633254*g + .05144599*b);
  const m = Math.cbrt(.2119035*r + .68069955*g + .10739696*b);
  const s = Math.cbrt(.08830246*r + .28171884*g + .6299787*b);
  out.L = .21045426*l + .79361779*m - .00407205*s;
  out.a = 1.2 * (1.9779985*l - 2.4285922*m + .4505937*s);
  out.b = 1.2 * (.02590404*l + .78277177*m - .80867577*s);
  return out;
}

function prepare(name, swatches) {
  // Tri-ink artwork is selected by brightness alone. This makes its three
  // deliberately chosen inks usable across warm and cool source pixels.
  const grayscale = ["handheld", "ink", "mono", "tri3"].includes(name);
  const colors = swatches.map(hex => {
    const rgb = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16));
    return coordinates({rgb}, ...rgb, grayscale);
  });
  for (const base of colors) {
    base.pairs = colors.filter(other => other !== base).map(other => {
      const L = other.L-base.L, a = other.a-base.a, b = other.b-base.b;
      const length2 = L*L + a*a + b*b;
      return {other, L, a, b, length2};
    });
  }
  // Keep the neutral and violet shadow stops, but don't simulate warm
  // browns by mixing red with complementary greens, even for sparse palettes.
  const warm = ["cga4", "tri3"].includes(name)
    ? colors
    : colors.filter(({rgb:[r,g,b]}) => g<=r+4 && b<=r+24);
  for (const base of warm) base.warmPairs = base.pairs.filter(p => warm.includes(p.other));
  if (grayscale) colors.sort((a,b) => a.L-b.L);
  return {colors, warm, grayscale};
}

export const colorTables = new Map(Object.entries(palettes).map(([name,swatches]) =>
  [name, prepare(name,swatches)]));

// On a brightness ramp the projection term is constant for all
// candidates on the same side. Only the nearest neighbor minimizes
// the length penalty. Keep the original operation order at thresholds.
function rampColor(colors, L, threshold, strength) {
  let i = 0;
  while (i+1 < colors.length && L > colors[i+1].L) i++;
  const low = colors[i], high = colors[i+1];
  if (!high || L <= low.L) return low.rgb;
  const upper = L-low.L > high.L-L;
  const base = upper ? high : low, other = upper ? low : high;
  if (!strength) return base.rgb;
  const delta = other.L-base.L, length2 = delta*delta;
  const dot = (L-base.L)*delta, ratio = dot/length2;
  const rank = upper ? 1-threshold : threshold;
  return dot*ratio > .035*length2 && ratio > .5+(rank-.5)*strength ? other.rgb : base.rgb;
}

// Project onto segments from the nearest ink. Penalize widely separated
// endpoints to keep the stipple local in hue and contrast. Order by lightness
// so the pattern doesn't invert when the nearest endpoint changes.
export function paletteColor(table, point, r, g, b, threshold, strength, warm) {
  const {L,a,b:blue} = coordinates(point, r, g, b, table.grayscale);
  if (table.grayscale) return rampColor(table.colors,L,threshold,strength);
  let base, distance = Infinity;
  for (const color of warm ? table.warm : table.colors) {
    const d = (L-color.L)**2 + (a-color.a)**2 + (blue-color.b)**2;
    if (d < distance) {
      base = color;
      distance = d;
    }
  }
  if (!strength || !distance) return base.rgb;
  const dl = L-base.L, da = a-base.a, db = blue-base.b;
  let best = 0, choice = base;
  for (const pair of warm ? base.warmPairs : base.pairs) {
    const dot = dl*pair.L + da*pair.a + db*pair.b;
    if (dot <= 0) continue;
    const ratio = dot / pair.length2;
    const improvement = dot*ratio - .035*pair.length2 - .075*(pair.a**2+pair.b**2);
    if (improvement > best) {
      best = improvement;
      const rank = pair.L > 0 ? threshold : 1-threshold;
      choice = ratio > .5 + (rank-.5)*strength ? pair.other : base;
    }
  }
  return choice.rgb;
}
