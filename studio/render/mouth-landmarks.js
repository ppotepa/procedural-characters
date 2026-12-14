const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
// Shared frontal mouth geometry in portrait coordinates.
export function mouthLandmarks({
  open = 0, round = 0, jaw = open, seal = 0, bite = 0, tongue: tonguePose = 0,
  spread = 0, smile = 0, cornerL = 0, cornerR = 0,
}, style) {
  const closure = clamp(seal / 100, 0, 1);
  const contact = 1 - closure;
  const rounding = clamp(round / 100, 0, 1);
  const biteAmount = clamp(bite / 100, 0, 1);
  const tongueAmount = clamp(tonguePose / 100, 0, 1);
  const gape = clamp(open / 100, 0, 1);
  const jawUnit = clamp(jaw / 100, 0, 1);
  const half = clamp(35 + smile * .067 + spread * .12 - round * .205, 11, 57) * (style.mouth ?? 1);
  const center = 436 + jawUnit * 4;
  const left = 436 + jawUnit * 3 - smile * .155 - cornerL * .11;
  const right = 436 + jawUnit * 3 - smile * .155 - cornerR * .11;
  const naturalGap = gape * (16 + 34 * gape + 9 * jawUnit + 12 * rounding);
  const gap = contact * Math.max(naturalGap * (1 - biteAmount * .59), 11 * biteAmount, 6 * tongueAmount);
  const upperMid = center - gap * (.30 + .16 * rounding + .13 * biteAmount);
  const lowerMid = upperMid + gap;
  return {closure,rounding,biteAmount,tongueAmount,half,left,right,gap,upperMid,lowerMid};
}
