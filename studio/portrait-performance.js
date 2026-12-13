import { randomSource } from "./portrait-identity.js";

const freezeMap = entries => Object.freeze(Object.fromEntries(
  Object.entries(entries).map(([name, pose]) => [name, Object.freeze(pose)]),
));

export const moods = freezeMap({
  "Spokój": {},
  "Radość": {smile:55, lids:-8},
  "Przygnębienie": {smile:-40, worry:30, lids:-28, vertical:38},
  "Napięcie": {worry:-28, lids:15, smile:-22},
  "Nieufność": {lids:-35, asym:28, gaze:30},
  "Ciepło": {smile:30, lids:-12},
  "Złość": {worry:-68, smile:-44, brow:-18},
  "Zakłopotanie": {asym:48, open:8, brow:18},
  "Zmęczenie": {lids:-46, vertical:22, tilt:15},
});

export const reactions = freezeMap({
  "Powitanie": {smile:45, brow:30},
  "Śmiech": {smile:85, open:58, lids:-55, cheek:60},
  "Ulga": {smile:32, lids:-50, worry:24},
  "Zaciekawienie": {brow:42, tilt:50, lids:20},
  "Niedowierzanie": {asym:70, smile:-18, lids:-20},
  "Zaskoczenie": {brow:65, lids:62, open:62, round:85},
  "Troska": {worry:60, smile:-25, tilt:-30},
  "Smutek": {worry:68, smile:-65, vertical:48},
  "Irytacja": {worry:-65, lids:-25, smile:-48},
  "Niechęć": {asym:38, smile:-42, gaze:48},
  "Wstyd": {vertical:70, gaze:-48, cheek:80, tilt:32},
  "Wycofanie": {gaze:64, lids:-38, vertical:25},
  "Uprzejmy uśmiech": {smile:38, gaze:15},
  "Gorzka radość": {smile:44, worry:59, vertical:24},
});

const channels = [
  ["brow", -100], ["worry", -100], ["asym", -100], ["lids", -100], ["gaze", -100], ["vertical", -100],
  ["smile", -100], ["open", 0], ["round", 0], ["cornerL", -100], ["cornerR", -100],
  ["tension", 0], ["teeth", 0], ["cheek", 0], ["tilt", -100],
];

export const DEFAULT_SETTINGS = Object.freeze({
  mood:"Spokój", baseline:100, express:70, energy:65, stress:10, intensity:85,
  brow:0, worry:0, asym:0, lids:0, gaze:0, vertical:0,
  smile:0, open:0, round:0, cornerL:0, cornerR:0, tension:12, teeth:75, cheek:0, tilt:0,
  idleGain:80, blink:45, speed:48, articulation:85, jawRange:100, gestures:65,
  onset:220, holdMs:700, release:650,
});

export const DEFAULT_RELATION = Object.freeze({trust:55, close:50, mask:10});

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
