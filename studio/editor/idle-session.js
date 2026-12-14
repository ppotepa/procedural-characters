import { normalizeIdle } from "../core/animation/idle-profiles.js";

export function createIdleSettings(change) {
  const full = normalizeIdle();
  let selected = full, custom = false, comparing = false, remembered = {};

  function choose(preset) {
    selected = normalizeIdle(preset);
    remembered = {};
    custom = false;
    comparing = false;
    change();
  }
  function edit(overrides) {
    selected = normalizeIdle({...selected,...overrides});
    custom = true;
    comparing = false;
    change();
  }
  return {
    get profile() { return selected; },
    get preview() { return comparing ? full : selected; },
    get comparing() { return comparing; },
    get custom() { return custom; },
    choose,
    edit,
    setComparison(value) {
      if (value === comparing) return;
      comparing = value;
      change();
    },
    gain(key) { return selected.weights[key] || remembered[key] || 1; },
    setWeight(key, weight) {
      if (weight) remembered[key] = weight;
      else if (selected.weights[key]) remembered[key] = selected.weights[key];
      edit({weights:{...selected.weights,[key]:weight}});
    },
  };
}
