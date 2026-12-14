// Preserve the original portrait scale on the frontal eye plane at z=110.
// The projection divides by halfFrame * (1 - z / distance).
export function cameraParameters(crop=0, distance=2900) {
  const d=Number.isFinite(distance)?Math.min(4200,Math.max(1200,distance)):2900;
  const halfFrame=(370-145*crop)*(1-110/1700)/(1-110/d);
  return [390-78*crop,halfFrame,d];
}
