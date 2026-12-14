// Shared by the portrait and walking-sprite editors. Keep the browns, reds
// and highlights in short ramps so skin can cross several stops in shadow.
export const palettes = {
  vga: [
    "#141326", "#25213c", "#3b354e", "#584e64", "#807884", "#aca7a9", "#d9d3c5", "#fff4df",
    "#391f30", "#59303a", "#7d4142", "#a35342", "#bd6950", "#d6825d", "#ed9e70", "#ffbe83",
    "#775350", "#986a5e", "#b68771", "#d2a087", "#eab99b", "#f7d1b3", "#ffe4c7", "#ffdf85",
    "#192d47", "#304865", "#45678b", "#748fb4", "#1a404b", "#29616a", "#429190", "#89c8af",
  ],
  // Sixteen 12-bit RGB swatches, expanded by repeating each nibble.
  amiga: [
    "#111122", "#332244", "#554477", "#886688", "#cc9988", "#ffeedd",
    "#552233", "#883344", "#bb5544", "#dd7744", "#ee9966", "#ffcc88",
    "#223355", "#335577", "#448899", "#88ccbb",
  ],
  neon: [
    "#110e29", "#262056", "#50318c", "#954297", "#db539c", "#ff84a0",
    "#ffbaaa", "#fff0cd", "#184278", "#256e98", "#25b5bb", "#75f5db",
  ],
  ink: ["#181724", "#f8edd3"],
  handheld: ["#102f32", "#326051", "#87ac67", "#e7efac"],
  dusk: [
    "#18152d", "#373158", "#505689", "#7d89ae", "#bfb3ce", "#fff1da",
    "#613951", "#925064", "#c56c76", "#ee977e", "#ffcb99", "#618b90",
  ],
  retro: [
    "#151827", "#333653", "#52649b", "#5a9dbb", "#96dbd2", "#fcf4da",
    "#355552", "#67935d", "#b2cb72", "#f6ca63", "#e88945", "#c14450",
    "#623749", "#945443", "#cc8262", "#f7b990",
  ],
  mono: ["#121212", "#414141", "#737373", "#a3a3a3", "#d0d0d0", "#fafafa"],
  cga4: ["#000000", "#55FFFF", "#FF55FF", "#FFFFFF"],
  tri3: ["#182238", "#B57158", "#FFE7B0"],
};

export const paletteNames = {
  vga:"VGA", amiga:"Amiga", neon:"Neon", ink:"Tusz", handheld:"Konsola",
  dusk:"Zmierzch", retro:"Retro", mono:"Szarości", cga4:"CGA · 4 kolory", tri3:"Trzy tusze",
};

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
  return {colors, warm, grayscale};
}

export const colorTables = new Map(Object.entries(palettes).map(([name,swatches]) =>
  [name, prepare(name,swatches)]));

// Project onto segments from the nearest ink. Penalize widely separated
// endpoints to keep the stipple local in hue and contrast. Order by lightness
// so the pattern doesn't invert when the nearest endpoint changes.
export function paletteColor(table, point, r, g, b, threshold, strength, warm) {
  const {L,a,b:blue} = coordinates(point, r, g, b, table.grayscale);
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
