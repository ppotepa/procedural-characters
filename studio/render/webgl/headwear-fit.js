import { hats } from "../../core/character/headwear.js";

const styles = {
  beanie: {hairCuff:228, top: 55, base: 193, rx: 147, rz: 150, round: 0.82, band: 38, frontDrop: 3},
  cap: {hairCuff:203, top: 73, base: 202, rx: 150, rz: 157, round: 0.82, band: 4, frontDrop: 5,
    brim: "front", brimX: 13, brimZ: 80, brimY: 228, pitch: -9},
  beret: {hairCuff:205, top: 78, base: 199, rx: 145, rz: 156, round: 0.61, band: 11, frontDrop: 15, tilt: 22},
  bucket: {hairCuff:183, top: 79, base: 180, rx: 151, rz: 149, round: 0.88, band: 5, frontDrop: 4,
    brim: "full", brimX: 37, brimZ: 49, brimY: 234, pitch: 6, sag: 11},
  flatcap: {hairCuff:205, top: 83, base: 204, rx: 145, rz: 159, round: 0.6, band: 4, frontDrop: 10, forward: 14,
    brim: "front", brimX: 8, brimZ: 57, brimY: 222, pitch: 7},
  fedora: {hairCuff:202, top: 47, base: 173, rx: 151, rz: 155, round: 0.82, band: 32, frontDrop: 4,
    brim: "full", brimX: 50, brimZ: 64, brimY: 211, pitch: 3, sag: -13},
};

export function headwearFit(head,id) {
  if (!Object.hasOwn(hats,id)) return;
  const shape=styles[id];

  const apex = typeof head?.profile === "function" ? head.profile(95) : null;
  const centerX = Number.isFinite(apex?.center) ? apex.center : 200;
  const centerZ = Number.isFinite(apex?.front) ? apex.front + 3 : 0;
  return {shape,centerX,centerZ};
}

export function hairCuff(id) {
  return Object.hasOwn(hats,id) ? styles[id].hairCuff : 205;
}
