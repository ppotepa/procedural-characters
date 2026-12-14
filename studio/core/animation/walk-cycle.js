const walkPhases = Array.from({length: 8}, (_, step) => {
  const phase = step * Math.PI / 4;
  return {stride: Math.cos(phase), lift: Math.sin(phase)};
});
export const frontWalk = walkPhases.map(({stride, lift}) => ({
  legL: Math.max(0, lift) * 0.26,
  legR: Math.max(0, -lift) * 0.26,
  armL: -stride * 0.30,
  armR: stride * 0.30,
  bob: Math.abs(lift) * 0.45,
}));
export const sideWalk = stand => walkPhases.map(({stride, lift}) => ({
  ...stand,
  lean: 2,
  arm: {a: -stride * 14, b: -stride * 14 + 9},
  off: {a: stride * 14, b: stride * 14 + 9},
  legN: {a: stride * 18, b: stride * 18 - Math.max(0, lift) * 22},
  legF: {a: -stride * 18, b: -stride * 18 - Math.max(0, -lift) * 22},
  footN: 0,
  footF: 0,
}));
