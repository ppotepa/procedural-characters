// All matrices are addressed in output tile coordinates. A blink must
// never change the phase of a pattern in another part of the portrait.
const bayer2 = [0,2,3,1];
const bayer4 = [
   0,  8,  2, 10,
  12,  4, 14,  6,
   3, 11,  1,  9,
  15,  7, 13,  5,
];
const psx = [
  -4,  0, -3,  1,
   2, -2,  3, -1,
  -3,  1, -4,  0,
   3, -1,  2, -2,
];

// Ulichney void-and-cluster. Keep the Gaussian density on a torus, updating
// only the contribution of the sample that was inserted or removed.
function blueRanks() {
  const count = 32*32, initial = 100;
  const mask = new Uint8Array(count), density = new Float64Array(count);
  const ranks = new Uint16Array(count);
  const kernel = Float64Array.from({length:32}, (_,i) =>
    Math.exp(-(Math.min(i,32-i)**2)/(2*1.6**2)));
  function toggle(i) {
    const change = mask[i] ? -1 : 1;
    mask[i] ^= 1;
    for (let y=0; y<32; y++) {
      const row = change * kernel[(y-(i>>5)) & 31];
      for (let x=0; x<32; x++) density[y*32+x] += row * kernel[(x-i) & 31];
    }
  }
  function extreme(occupied) {
    let best = -Infinity, index;
    for (let i=0; i<count; i++) {
      if (mask[i] !== occupied) continue;
      const value = occupied ? density[i] : -density[i];
      if (value > best) {best = value; index = i;}
    }
    return index;
  }
  let seed = 1993;
  for (let i=0; i<initial;) {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    const index = seed >>> 22;
    if (!mask[index]) {toggle(index); i++;}
  }
  for (let i=0; i<count; i++) {
    const cluster = extreme(1);
    toggle(cluster);
    const hole = extreme(0);
    toggle(hole);
    if (cluster === hole) break;
  }
  const start = mask.slice(), blur = density.slice();
  for (let rank=initial-1; rank>=0; rank--) {
    const i = extreme(1);
    ranks[i] = rank;
    toggle(i);
  }
  mask.set(start);
  density.set(blur);
  // Above 50% the largest void is also the tightest cluster of zeroes.
  for (let rank=initial; rank<count; rank++) {
    const i = extreme(0);
    ranks[i] = rank;
    toggle(i);
  }
  return ranks;
}

let blue;
export const patterns = {
  bayer2: (x,y) => (bayer2[(y&1)*2+(x&1)]+.5)/4,
  bayer: (x,y) => (bayer4[(y&3)*4+(x&3)]+.5)/16,
  blue: (x,y) => ((blue ??= blueRanks())[(y&31)*32+(x&31)]+.5)/1024,
};

// Unlike Bayer, the console offsets are signed integers before truncation.
export function psxOffset(x,y) {
  return psx[(y&3)*4+(x&3)];
}
