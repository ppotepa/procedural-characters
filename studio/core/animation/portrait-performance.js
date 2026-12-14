import { randomSource } from "../character/random.js";

import { moods, reactions, DEFAULT_SETTINGS, DEFAULT_RELATION } from "./emotion-presets.js";

export { moods, reactions, DEFAULT_SETTINGS, DEFAULT_RELATION } from "./emotion-presets.js";

const channels = [
  ["brow", -100], ["worry", -100], ["asym", -100], ["lids", -100], ["gaze", -100], ["vertical", -100],
  ["smile", -100], ["open", 0], ["round", 0], ["cornerL", -100], ["cornerR", -100],
  ["tension", 0], ["teeth", 0], ["cheek", 0], ["tilt", -100],
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const smoothstep = value => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};

const signatures = new WeakMap();
const neutral = {eye:1,mouth:1,body:1,linger:0};
function timing(identity) {
  if (!identity) return neutral;
  if (!signatures.has(identity)) {
    const sample = randomSource("reaction/" + identity.phase);
    signatures.set(identity,{
      eye:.68 + .52*sample(), mouth:.8 + .5*sample(),
      body:.76 + .47*sample(), linger:sample()-.5,
    });
  }
  return signatures.get(identity);
}

function reactionMix(elapsedMs, settings, key, signature) {
  if (elapsedMs === Infinity) return 1;
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return 0;
  if (elapsedMs >= settings.onset + settings.holdMs + settings.release) return 0;

  // Eyes settle first; the mouth follows a fraction later. Each channel still
  // shares the same release horizon so the whole expression returns to rest.
  const eye = ["brow", "worry", "asym", "lids", "gaze", "vertical"].includes(key);
  const mouth = ["smile", "open", "round", "cornerL", "cornerR", "tension", "teeth"].includes(key);
  const start = mouth ? 18 * signature.mouth : 0;
  const onsetScale = eye ? .86 * signature.eye : mouth ? signature.mouth : .93 * signature.body;
  const riseTime = Math.min(settings.onset * onsetScale, settings.onset + settings.holdMs*.45 - start);
  const rise = smoothstep((elapsedMs - start) / Math.max(1,riseTime));
  const releaseDelay = Math.max(-settings.holdMs*.45,
    (eye ? -8 : mouth ? 18 : 8) + signature.linger * settings.release * .38);
  const releaseAt = settings.onset + settings.holdMs + releaseDelay;
  const fall = 1 - smoothstep((elapsedMs - releaseAt) / Math.max(1, settings.release - releaseDelay));
  return clamp(Math.min(rise, fall), 0, 1);
}

/**
 * Sample the lab's context and emotional pose without applying speech activity.
 * elapsedMs is null for no reaction, Infinity for a held reaction, or time from
 * reaction start in milliseconds.
 */
export function emotionalPose(settings = {}, relation = {}, reactionName = "Powitanie", elapsedMs = null, identity) {
  const s = {...DEFAULT_SETTINGS, ...settings};
  const r = {...DEFAULT_RELATION, ...relation};
  const mood = moods[s.mood] ?? {};
  const reaction = reactions[reactionName] ?? {};
  const gain = s.express / 70 * (1 - r.mask / 115);
  const signature = timing(identity);
  const pose = {};

  for (const [key, min] of channels) {
    const accent = reactionMix(elapsedMs, s, key, signature) * s.intensity / 100 * (.65 + r.trust * .005);
    const emotion = (mood[key] ?? 0) + accent * (reaction[key] ?? 0);
    pose[key] = clamp(s[key] + gain * emotion, min, 100);
  }
  pose.smile = clamp(pose.smile + (r.close - 50) * .29 - s.stress * .09, -100, 100);
  pose.lids = clamp(pose.lids + (s.energy - 65) * .45, -100, 100);
  pose.worry = clamp(pose.worry - s.stress * .25, -100, 100);
  pose.gaze = clamp(pose.gaze + (50 - r.trust) * .28, -100, 100);
  return pose;
}
