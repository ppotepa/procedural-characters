import { spectacleMount } from "./spectacle-mount.js";

const TAU=Math.PI*2;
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

export function addGlasses(mesh,head,person={}) {
  const mount=spectacleMount(head,person);
  if(!mount) return;
  // The lenses are open frames. Mesh resolution belongs to this adapter.
  for(const rim of mount.rims) addTube(mesh,rim,true,mount.stroke/2,72,8);
  addTube(mesh,mount.bridge,false,2.1,30,8);
  for(const arm of mount.arms) addTube(mesh,arm,false,1.65,36,7);
}
