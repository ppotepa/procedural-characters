import { lightAngles, lightVector } from "../portrait-light.js";

// Project a signed light vector onto a gradient. A wider ramp at near
// frontal incidence keeps the midtone instead of collapsing or flipping.
export function lightAxis(cx, cy, dx, dy, span) {
  const magnitude = Math.hypot(dx, dy);
  const radius = span / Math.max(.001, Math.min(1, magnitude));
  const x = magnitude ? dx * radius / magnitude : 0;
  const y = magnitude ? dy * radius / magnitude : -radius;
  return [cx + x, cy + y, cx - x, cy - y];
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
