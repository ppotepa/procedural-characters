import { oval } from "./sculpt-mesh.js";

// Parametric crown, band and brim surfaces for the six cast hat silhouettes.
// The crown is a closed dome above the head and all coordinates face +Z.

const TAU = Math.PI * 2;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const smooth = t => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};

const styles = {
  beanie: {top: 55, base: 193, rx: 147, rz: 150, round: 0.82, band: 38, frontDrop: 3},
  cap: {top: 73, base: 202, rx: 150, rz: 157, round: 0.82, band: 4, frontDrop: 5,
    brim: "front", brimX: 13, brimZ: 80, brimY: 228, pitch: -9},
  beret: {top: 78, base: 199, rx: 145, rz: 156, round: 0.61, band: 11, frontDrop: 15, tilt: 22},
  bucket: {top: 79, base: 180, rx: 151, rz: 149, round: 0.88, band: 5, frontDrop: 4,
    brim: "full", brimX: 37, brimZ: 49, brimY: 234, pitch: 6, sag: 11},
  flatcap: {top: 83, base: 204, rx: 145, rz: 159, round: 0.6, band: 4, frontDrop: 10, forward: 14,
    brim: "front", brimX: 8, brimZ: 57, brimY: 222, pitch: 7},
  fedora: {top: 47, base: 173, rx: 151, rz: 155, round: 0.82, band: 32, frontDrop: 4,
    brim: "full", brimX: 50, brimZ: 64, brimY: 211, pitch: 3, sag: -13},
};

export function addHat(mesh, head, person = {}) {
  const shape = styles[person.hat];
  if (!shape) return;

  const apex = typeof head?.profile === "function" ? head.profile(95) : null;
  const centerX = Number.isFinite(apex?.center) ? apex.center : 200;
  const centerZ = Number.isFinite(apex?.front) ? apex.front + 3 : 0;
  const top = shape.top;
  const base = shape.base;
  const rx = shape.rx;
  const rz = shape.rz;
  const topDepth = Math.max(0.06, shape.round);
  const baseFrontDrop = shape.frontDrop;

  function baseY(a) {
    return base + baseFrontDrop * Math.max(0, Math.cos(a))
      + (person.hat === "beret" ? 6 * Math.sin(a) : 0);
  }
  const crownEdgeWave = a => person.hat === "beanie" ? 1.2 * Math.sin(a * 24) : 0;

  // Quarter-ellipsoid cross-sections converge to one apex row, so the crown
  // closes cleanly and the final row is its continuous lower rim.
  mesh.grid("hat", 96, 48, (u, v) => {
    const a = u * TAU;
    const theta = v * Math.PI * 0.5;
    const sin=Math.sin(a),cos=Math.cos(a);
    const dome=Math.pow(Math.sin(theta),topDepth);
    const tailored=person.hat==="fedora"||person.hat==="bucket";
    const radial=tailored ? (v<.35?.84*Math.sin(v/.35*Math.PI*.5):.84+.16*(v-.35)/.65) : dome;
    const easeY=tailored ? (v<.35?.13*(v/.35)**3:.13+.87*(v-.35)/.65) : 1-Math.cos(theta);
    const beretOffset=(shape.tilt??0)*(1-smooth(v));
    const forward=(shape.forward??0)*(1-smooth(v));
    const bell=Math.sin(Math.PI*v);
    let extra=0, height=0;
    if(person.hat==="fedora") {
      height=22*Math.exp(-((radial*sin)**2/.14+radial**2*.88))*(1-smooth(v));
      extra=-18*bell*Math.exp(-((Math.abs(sin)-.54)**2)/.06)*Math.max(0,cos);
    } else if(person.hat==="beret") {
      extra=(37+12*sin)*bell;
      height=18*sin*bell;
    } else if(person.hat==="flatcap") {
      extra=(14+33*Math.max(0,cos))*bell;
      height=25*cos*bell;
    } else if(person.hat==="cap") {
      extra=-2.2*Math.pow(Math.cos(3*a),36)*bell;
    } else if(person.hat==="beanie") {
      extra=bell*(2.5*Math.sin(16*a)+3*Math.sin(4*a+5*v));
    }
    return [
      centerX+beretOffset+(rx*radial+extra)*sin,
      top+(baseY(a)-top)*easeY+crownEdgeWave(a)*smooth((v-.79)/.21)+height,
      centerZ+forward+(rz*radial+extra)*cos,
    ];
  });

  // A shaped band meets the crown at its lower ring and rolls to the shared
  // brim line without a gap. The beanie cuff is deliberately taller.
  const bandHeight = shape.band;
  mesh.grid("hat", 96, 8, (u, v) => {
    const a = u * TAU;
    const lower = smooth(v);
    const radiusWave = person.hat === "beanie" ? (8+1.8*Math.sin(a*40))*smooth(v*6) : 2*Math.sin(Math.PI*v);
    return [
      centerX + (rx + radiusWave) * Math.sin(a),
      baseY(a) + crownEdgeWave(a) * (1 - lower) + bandHeight * lower,
      centerZ + (rz + radiusWave) * Math.cos(a),
    ];
  });

  mesh.grid("hat",96,4,(u,v)=>{
    const a=TAU*u;
    const h=person.hat==="beanie"?8+1.8*Math.sin(a*40):0;
    return [centerX+(rx+h-45*v)*Math.sin(a),baseY(a)+bandHeight-5*v,centerZ+(rz+h-45*v)*Math.cos(a)];
  });
  if(person.hat==="cap" || person.hat==="beret") oval(mesh,"hat",[centerX+(shape.tilt??0),top,centerZ],[8,6,8],14);
  if (shape.brim) {
    const frontOnly = shape.brim === "front";
    const angleAt = u => frontOnly ? (u - 0.5) * 2.56 : u * TAU;
    const thickness = person.hat === "cap" || person.hat === "flatcap" ? 3.2 : 2.8;
    function brimPoint(u, v, underside = 0) {
      const a = angleAt(u);
      const f = Math.max(0, Math.cos(a));
      const rX = rx + (shape.brimX ?? 0) * v;
      const rZ = rz + (shape.brimZ ?? 0) * v;
      const edgeY = shape.brimY + (shape.pitch ?? 0) * f + (shape.sag ?? 0) * Math.abs(Math.sin(a));
      const billArch = (person.hat === "cap" || person.hat === "flatcap")
        ? 3.2 * f * v * (1 - v) : 1.6 * f * v * (1 - v);
      return [
        centerX + rX * Math.sin(a),
        baseY(a) + bandHeight + (edgeY - baseY(a) - bandHeight) * v + billArch + thickness * v * underside,
        centerZ + rZ * Math.cos(a) + billArch * 0.42 - 0.5 * underside * v,
      ];
    }
    // Both faces share the crown/band inner edge. The outer wall wraps their
    // perimeter into a closed bill instead of leaving a thin floating sheet.
    mesh.grid("hat", 96, 16, (u, v) => brimPoint(u, v, 0));
    mesh.grid("hat", 96, 16, (u, v) => brimPoint(u, v, 1));
    mesh.grid("hat", 96, 5, (u, v) => {
      const topPoint = brimPoint(u, 1, 0), bottomPoint = brimPoint(u, 1, 1);
      return topPoint.map((p, i) => p + (bottomPoint[i] - p) * v);
    });
    if (frontOnly) {
      for (const end of [0, 1]) mesh.grid("hat", 5, 16, (u, v) => {
        const topPoint = brimPoint(end, u, 0), bottomPoint = brimPoint(end, u, 1);
        return topPoint.map((p, i) => p + (bottomPoint[i] - p) * v);
      });
    }
  }
}
