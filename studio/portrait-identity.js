import { normalizeIdle } from "./idle-profiles.js";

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
    const accent = kind === "blink" ? cursor + blinkAccent(duration) : undefined;
    entries.push({ start: cursor, duration, target, vertical, accent });
  }
  const cycle = cursor + between(random, 2800, 5100);
  return {cycle, entries};
}

function scheduleFor(identity, kind) {
  if (!schedules.has(identity)) {
    schedules.set(identity, {blink:makeSchedule(identity,"blink"),focus:makeSchedule(identity,"focus")});
  }
  return schedules.get(identity)[kind];
}

function sampleSchedule(identity, time, kind, spacing=1) {
  const schedule = scheduleFor(identity, kind);
  const cycle = schedule.cycle * spacing;
  const local = (time + identity.phase * cycle) % cycle;
  for (const entry of schedule.entries) {
    const start = entry.start * spacing;
    if (local < start) break;
    if (local <= start + entry.duration) return {...entry,local:local-start};
  }
}

function pulse(local, duration, attack, release) {
  if (local < 0 || local > duration) return 0;
  return ease(local / attack) * (1 - ease((local - (duration - release)) / release));
}

// The first strong closure is always on the attack. Solve it once per event.
function blinkAccent(duration) {
  let low = 0, high = 44;
  for (let i = 0; i < 36; i++) {
    const mid = (low + high) / 2;
    if (pulse(mid, duration, 44, 80) < .8) low = mid;
    else high = mid;
  }
  return high;
}

function snappedBlink(identity, time, blinkSpeed, stepMs) {
  const {cycle, entries} = scheduleFor(identity, "blink");
  const phase = identity.phase * cycle;
  const start = Math.max(0, time - stepMs / 2) * blinkSpeed + phase;
  const end = (time + stepMs / 2) * blinkSpeed + phase;
  const local = start % cycle;
  const limit = local + end - start;
  // Half-open windows assign an exact tie to the later frame. Tolerate the
  // roundoff from computing adjacent boundaries at fractional frame steps.
  const margin = 4 * Number.EPSILON * end;
  return Number(entries.some(({accent}) =>
    (accent >= local - margin && accent < limit - margin) || accent + cycle < limit - margin));
}

/** Deterministic idle offsets in the portrait rig's pose units. */
export function idleAt(identity, elapsedMs, blinkSpeed = 1, spacing = 1) {
  if (!identity || typeof identity !== "object" || !Number.isFinite(elapsedMs)) {
    throw new TypeError("idleAt needs an identity and a finite elapsed time");
  }
  const time = Math.max(0, elapsedMs);
  const breathPhase = 2 * Math.PI * time / (3650 + identity.phase * 1150) + identity.phase * Math.PI * 2;
  const breath = 2.45 * Math.sin(breathPhase) + 0.45 * Math.sin(breathPhase * 2.07 + 0.4);
  const blinkSchedule = sampleSchedule(identity, time * blinkSpeed, "blink");
  const blink = blinkSchedule ? pulse(blinkSchedule.local, blinkSchedule.duration, 44, 80) : 0;
  const focusSchedule = sampleSchedule(identity, time, "focus", spacing);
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
  expression = 1, motion = 1, blinkSpeed = 1, mode = "idle", idleProfile, stepMs = 0, motionRate = 1,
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
  const {weights, spacing, snap} = normalizeIdle(idleProfile);
  const idle = idleAt(identity,time,blinkSpeed,spacing);
  const attention = mode === "typing" ? .16 : mode === "speech" ? .55 : 1;
  for (const key of ["gaze","vertical","tilt","brow"]) {
    const weight = weights[key === "gaze" || key === "vertical" ? "eyes" : key];
    if (weight) offset(key,idle[key] * motion * attention * weight);
  }
  if (weights.breath) {
    const breath = idle.breath * motion * weights.breath;
    pose.breath = pose.breath === undefined ? breath : pose.breath + breath;
  }
  if (weights.nod || weights.echo) {
    offset("nod",(idle.nod * attention * weights.nod + idle.breath * .42 * weights.echo) * motion);
  }
  if (weights.blink) {
    const stepped = snap && stepMs >= 1000 / 12 && stepMs <= 1000 / 4 &&
      blinkSpeed > 0 && Number.isFinite(blinkSpeed);
    // FPS controls whether to snap. During retimed speech the motion clock
    // covers a different number of milliseconds per displayed frame.
    const blink = stepped ? snappedBlink(identity,Math.max(0,time),blinkSpeed,stepMs*motionRate) : idle.blink;
    pose.blink = blink * weights.blink;
  }
  return pose;
}
