import { outfits } from "../../core/character/wardrobe.js";

const builds = {
  slim: {neck: 65, shoulders: 293},
  athletic: {neck: 68, shoulders: 307},
  stocky: {neck: 86, shoulders: 323},
};

export function neckline(kind, left, right, y, inset = 0) {
  const start = left + inset * .45;
  const end = right - inset * .45;
  const edge = y + inset;
  if (kind === "v") {
    return `M${start} ${edge} Q${start + 18} ${edge + 22} 200 ${edge + 52}
      Q${end - 18} ${edge + 22} ${end} ${edge}`;
  }
  const depth = kind === "scoop" ? 45 : 32;
  return `M${start} ${edge} C${start + 6} ${edge + depth - 7} 171 ${edge + depth} 200 ${edge + depth}
    S${end - 6} ${edge + depth - 7} ${end} ${edge}`;
}

export function bustGeometry(person) {
  const {neck: halfNeck, shoulders} = builds[person.build] ?? builds.athletic;
  const phase = Number.isFinite(person.identity?.phase) ? person.identity.phase : .5;
  const wave = offset => Math.sin(phase * Math.PI * 2 + offset);
  const neckBias = wave(0) * 2.6;
  const leftHalfNeck = halfNeck + neckBias;
  const rightHalfNeck = halfNeck - neckBias * .68;
  const shoulderShift = wave(1.7) * 6.5;
  const leftShoulders = shoulders + shoulderShift;
  const rightShoulders = shoulders - shoulderShift * .72;
  const shoulderDropL = wave(2.4) * 2.3;
  const shoulderDropR = wave(4.1) * 2.3;
  const left = 200 - leftHalfNeck;
  const right = 200 + rightHalfNeck;
  const outerLeft = 200 - leftShoulders;
  const outerRight = 200 + rightShoulders;
  const outfitKind = outfits[person.outfit]?.neckline;
  const kind = outfitKind ?? (person.gender === "female" ? (person.build === "slim" ? "v" : "scoop") : "crew");
  const collarY = 548;
  const spread = kind === "scoop" ? 24 : 14;
  const collarL = left - spread;
  const collarR = right + spread;
  const stripeBow = 20 + wave(2.9) * 4;
  const stripeTilt = wave(5.2) * 1.8;
  const drape = wave(.8) * 7;
  return {left,right,outerLeft,outerRight,shoulderDropL,shoulderDropR,outfitKind,kind,collarY,collarL,collarR,stripeBow,stripeTilt,drape};
}
