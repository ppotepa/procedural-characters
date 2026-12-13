const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function hashKey(key) {
  let state = 0x811c9dc5;
  for (const char of key) {
    state ^= char.codePointAt(0);
    state = Math.imul(state, 0x01000193);
  }
  return state >>> 0 || 0x6d2b79f5;
}

export function randomSource(key) {
  return stream(hashKey(key));
}

function stream(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const centered = random => random() + random() + random() - 1.5;
const between = (random, min, max) => min + random() * (max - min);
const ease = (value) => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};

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

const schedules = new WeakMap();
function makeSchedule(identity, kind) {
  const seed = hashKey(`${identity.phase.toFixed(8)}:${kind}`);
  const random = stream(seed);
  const entries = [];
  let cursor = 0;
  const count = 24;
  for (let i = 0; i < count; i++) {
    const interval = kind === "blink" ? between(random, 2850, 5100) : between(random, 2850, 6250);
    const duration = kind === "blink" ? between(random, 115, 175) : between(random, 380, 920);
    const target = kind === "blink" ? 1 : (random() < .5 ? -1 : 1) * between(random, 8, 24);
    const vertical = kind === "blink" ? 0 : between(random, -12, 12);
    cursor += interval;
    entries.push({ start: cursor, duration, target, vertical });
  }
  const cycle = cursor + between(random, 2800, 5100);
  return {cycle, entries};
}

function sampleSchedule(identity, time, kind) {
  if (!schedules.has(identity)) {
    schedules.set(identity, {blink:makeSchedule(identity,"blink"),focus:makeSchedule(identity,"focus")});
  }
  const {cycle, entries} = schedules.get(identity)[kind];
  const local = (time + identity.phase * cycle) % cycle;
  for (const entry of entries) {
    if (local < entry.start) break;
    if (local <= entry.start + entry.duration) return {...entry,local:local-entry.start};
  }
}

function pulse(local, duration, attack, release) {
  if (local < 0 || local > duration) return 0;
  return ease(local / attack) * (1 - ease((local - (duration - release)) / release));
}

/** Deterministic idle offsets in the portrait rig's pose units. */
export function idleAt(identity, elapsedMs, blinkSpeed = 1) {
  if (!identity || typeof identity !== "object" || !Number.isFinite(elapsedMs)) {
    throw new TypeError("idleAt needs an identity and a finite elapsed time");
  }
  const time = Math.max(0, elapsedMs);
  const breathPhase = 2 * Math.PI * time / (3650 + identity.phase * 1150) + identity.phase * Math.PI * 2;
  const breath = 2.45 * Math.sin(breathPhase) + 0.45 * Math.sin(breathPhase * 2.07 + 0.4);
  const blinkSchedule = sampleSchedule(identity, time * blinkSpeed, "blink");
  const blink = blinkSchedule ? pulse(blinkSchedule.local, blinkSchedule.duration, 44, 80) : 0;
  const focusSchedule = sampleSchedule(identity, time, "focus");
  const focus = focusSchedule
    ? pulse(focusSchedule.local, focusSchedule.duration, 160, 260)
    : 0;
  const targetGaze = focusSchedule?.target ?? 0;
  const targetVertical = focusSchedule?.vertical ?? 0;
  const gentleDrift = Math.sin(time / 1900 + identity.phase * Math.PI * 2) * 3.2;
  return {
    blink: clamp(blink, 0, 1),
    gaze: clamp(gentleDrift + targetGaze * focus, -30, 30),
    vertical: clamp(targetVertical * focus + Math.sin(time / 5100 + identity.phase) * 2, -30, 30),
    tilt: clamp(Math.sin(time / 2300 + identity.phase * 6) * 6 + targetGaze * focus * 0.22, -12, 12),
    nod: clamp((blink * 1.3 + focus * targetVertical * 0.16) * Math.sin(time / 440 + identity.phase * 4), -3, 3),
    brow: clamp(Math.sin(time / 5900 + identity.phase * 3) * 2.7 + focus * targetGaze * 0.1, -5, 5),
    breath: clamp(breath, -3, 3),
  };
}

// Compose the resting expression on a fresh sample. Speech keeps sole control
// of the aperture and jaw, so even an asymmetric smile seals on M, B and P.
export function perform(pose, identity, time = null, {
  expression = 1, motion = 1, blinkSpeed = 1, mode = "idle",
} = {}) {
  const offset = (key, value) => {
    pose[key] = clamp((pose[key] ?? 0) + value, -100, 100);
  };
  for (const key of ["smile","lids","brow","asym"]) {
    offset(key,identity[key] * expression);
  }
  offset("cornerL",identity.corner * expression);
  offset("cornerR",-identity.corner * expression);
  pose.blink = 0;
  if (time === null || !motion) return pose;
  const idle = idleAt(identity,time,blinkSpeed);
  const attention = mode === "typing" ? .16 : mode === "speech" ? .55 : 1;
  for (const key of ["gaze","vertical","tilt","brow"]) {
    offset(key,idle[key] * motion * attention);
  }
  pose.breath = idle.breath * motion;
  offset("nod",(idle.nod * attention + idle.breath * .42) * motion);
  pose.blink = idle.blink;
  return pose;
}
