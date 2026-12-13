import { spectacleFit } from "./portrait-input.js";
// Swept 3D spectacle frames fitted to the head's sampled eye and side planes.

const TAU = Math.PI * 2;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const smooth = t => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
const unit = v => {
  const n = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / n, v[1] / n, v[2] / n];
};

function addTube(mesh, curve, closed, radius, columns = 64, rows = 8) {
  mesh.grid("frame", columns, rows, (u, v) => {
    const t = u;
    const eps = 1 / (columns * 4);
    const before = closed ? (t - eps + 1) % 1 : Math.max(0, t - eps);
    const after = closed ? (t + eps) % 1 : Math.min(1, t + eps);
    const p = curve(t), a = curve(before), b = curve(after);
    const tangent = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    let normal = unit([-tangent[1], tangent[0], 0]);
    if (Math.hypot(normal[0], normal[1]) < 0.1) normal = [1, 0, 0];
    const binormal = unit([
      tangent[1] * normal[2] - tangent[2] * normal[1],
      tangent[2] * normal[0] - tangent[0] * normal[2],
      tangent[0] * normal[1] - tangent[1] * normal[0],
    ]);
    const phi = v * TAU;
    const r = radius * (1 + 0.045 * Math.cos(phi * 3));
    const cn = Math.cos(phi) * r, cb = Math.sin(phi) * r;
    return [p[0] + normal[0] * cn + binormal[0] * cb,
      p[1] + normal[1] * cn + binormal[1] * cb,
      p[2] + normal[2] * cn + binormal[2] * cb];
  });
}

export function addGlasses(mesh, head, person = {}) {
  const raw = person.glasses;
  const style = typeof raw === "string" ? raw : raw?.id;
  if (!raw || !style || style === "none") return;

  const anchors = head?.eyes;
  if (!Array.isArray(anchors) || anchors.length !== 2 || typeof head.depth !== "function"
    || typeof head.profile !== "function") return;

  const {rx,ry,stroke}=spectacleFit(person);
  const corner = style==="square" ? .39 : 1;
  let bridgeZ = head.depth(200, (anchors[0].y+anchors[1].y)*.5)+9;
  const plane = x=>bridgeZ - .0011*(x-200)**2;
  const lensCenterY = (anchors[0].y + anchors[1].y) * 0.5 + 1;

  function lensPoint(anchor, t) {
    const a = t * TAU;
    const sx = Math.cos(a), sy = Math.sin(a);
    const x = anchor.x + rx * Math.sign(sx) * Math.pow(Math.abs(sx), corner);
    const y = lensCenterY + ry * Math.sign(sy) * Math.pow(Math.abs(sy), corner);
    return [x, y, plane(x)];
  }

  // Fit once at rest. Reserve space below the eyes for the raised cheek
  // so a laugh cannot clip the lower rims or shift the glasses in depth.
  let clearance=0;
  for(const anchor of anchors) for(let i=0;i<72;i++) {
    const [x,y,z]=lensPoint(anchor,i/72);
    const lift=13*smooth((y-lensCenterY+3)/29);
    clearance=Math.max(clearance,head.depth(x,y)+stroke/2+lift+2-z);
  }
  bridgeZ+=clearance;

  // Each lens is an open air frame: no transparent or solid lens surface.
  for (const anchor of anchors) {
    addTube(mesh, t => lensPoint(anchor, t), true, stroke/2, 72, 8);
  }

  // A shallow arch follows the bridge of the nose and meets the inner rim edges.
  const left = anchors[0], right = anchors[1];
  const lx = left.x + rx, rxInner = right.x - rx;
  const bridgeY = lensCenterY;
  addTube(mesh, t => {
    const x = lx + (rxInner - lx) * t;
    const arch = Math.sin(Math.PI * t);
    const y = bridgeY - 6 * arch;
    return [x, y, plane(x)+2.6*arch];
  }, false, 2.1, 30, 8);

  // The arms leave the outer rim and taper back to the side plane at the ears.
  for (const anchor of anchors) {
    const sign = anchor.sign ?? (anchor === left ? -1 : 1);
    const startX = anchor.x + sign * rx;
    const startY = lensCenterY;
    const startZ = plane(startX);
    const side = head.profile(startY);
    const endX = side.center + sign * (side.width+2);
    const endY = startY - 3.5;
    const endSide = head.profile(endY);
    const endZ = endSide.side + 8;
    addTube(mesh, t => {
      const ease = smooth(t);
      const x = startX + (endX - startX) * (1-(1-t)**3);
      const y = startY - 2.4 * Math.sin(Math.PI * t) - 3.5 * t;
      const desired = startZ + (endZ - startZ) * ease;
      // Follow the sampled temple plane while keeping the arm just clear of skin.
      const z = Math.max(desired, head.depth(x, y) + 5.5 * (1 - ease) + 2.5 * ease);
      return [x, y, z];
    }, false, 1.65, 36, 7);
  }
}
