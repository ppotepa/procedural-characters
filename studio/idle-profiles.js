// Session, embedded player and exported sheets share the same serializable value.
export const channels = Object.freeze({
  blink:"Mruganie", eyes:"Spojrzenia", turn:"Obrót głowy", tilt:"Przechył głowy",
  nod:"Kiwnięcia", brow:"Ruch brwi", breath:"Oddech torsu",
  echo:"Głowa przy oddechu", hair:"Bezwładność włosów",
});

export const profiles = Object.freeze({
  full:"Pełny", noBreath:"Bez oddechu", retro:"Retro · dialog",
  turns:"Mruganie + obrót 3D", eyes:"Tylko mruganie", still:"Bez ruchu",
});

const keys = Object.keys(channels);
const gains = value => Object.fromEntries(keys.map(key => [key, value]));
const full = {weights:gains(1), spacing:1, snap:false};
const still = {weights:gains(0), spacing:1, snap:false};
const eyes = {...still, weights:{...still.weights, blink:1}, snap:true};
const turns = {...eyes, weights:{...eyes.weights, turn:1}, spacing:2};
const defaults = {
  full,
  noBreath:{...full, weights:{...full.weights, breath:0, echo:0}},
  retro:{...turns, weights:{...turns.weights, eyes:0.55}},
  turns, eyes, still,
};

const normalized = new WeakSet();
function freeze(preset, weights, spacing, snap) {
  const value = Object.freeze({version:1, preset, weights:Object.freeze(weights), spacing, snap});
  normalized.add(value);
  return value;
}
const presets = Object.fromEntries(Object.entries(defaults).map(([id, d]) =>
  [id, freeze(id, d.weights, d.spacing, d.snap)]));

// Normalize at input boundaries. Reusing the frozen result per frame is free of allocations.
export function normalizeIdle(input) {
  if (normalized.has(input)) return input;
  const name = typeof input === "string" ? input : input?.preset;
  const preset = typeof name === "string" && Object.hasOwn(presets, name) ? name : "full";
  const base = presets[preset];
  if (!input || typeof input !== "object") return base;
  const spacing = [1,2,3].includes(input.spacing) ? input.spacing : base.spacing;
  const snap = typeof input.snap === "boolean" ? input.snap : base.snap;
  let weights = base.weights;
  for (const key of keys) {
    const value = input.weights?.[key];
    if (!Number.isFinite(value)) continue;
    const gain = Math.max(0, Math.min(1, value));
    if (gain === base.weights[key]) continue;
    if (weights === base.weights) weights = {...base.weights};
    weights[key] = gain;
  }
  if (weights === base.weights && snap === base.snap && spacing === base.spacing) return base;
  return freeze(preset, weights, spacing, snap);
}
