import { randomSource } from "./random.js";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const centered = random => random() + random() + random() - 1.5;

/** Stable resting face traits derived from a persistent actor key. */
export function identityFor(key) {
  if (typeof key !== "string" || !key.trim()) throw new TypeError("actor key must be a nonempty string");
  const random = randomSource(key);
  const signed = (range) => clamp(centered(random) * range, -range, range);
  return Object.freeze({
    spacing: signed(9),
    eyeY: signed(8),
    eyeSkew: signed(3),
    eyeWidth: clamp(0.99 + signed(0.13), 0.86, 1.12),
    lidSkew: signed(8),
    noseY: signed(6),
    noseX: signed(3),
    noseWidth: clamp(1.005 + signed(0.15), 0.85, 1.16),
    mouthY: clamp(centered(random) * 6.5 - 0.5, -7, 6),
    mouthWidth: clamp(1.005 + signed(0.18), 0.82, 1.19),
    jawWidth: clamp(1 + signed(0.07), 0.93, 1.07),
    smile: signed(22),
    lids: signed(20) * 0.875 - 2.5,
    brow: signed(16),
    asym: signed(16),
    corner: signed(20),
    phase: random(),
  });
}
