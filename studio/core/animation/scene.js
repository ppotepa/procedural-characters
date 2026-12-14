import { normalizeIdle } from "./idle-profiles.js";
import { phraseTimeline } from "./activity.js";
import { DEFAULT_SETTINGS, moods, reactions } from "./emotion-presets.js";

export function timestamp(time) {
  if (!Number.isFinite(time) || time < 0) throw new RangeError("Time must be finite and nonnegative");
  return time;
}

function amount(value) {
  if (!Number.isFinite(value) || value < 0 || value > 100) throw new RangeError("Expected 0 to 100");
  return value;
}

function resolveScene({mood = "Spokój", reaction = null, reactionAt = 0, mode = "idle",
  text = "", language = "PL", activityAt = 0, energy = 65, stress = 10, intensity = 85,
  trust = 55, close = 50, mask = 10, idle = true, idleProfile, loop = false, muted = false, aim = null} = {}) {
  if (!Object.hasOwn(moods,mood)) throw new RangeError("Unknown mood " + mood);
  if (reaction !== null && !Object.hasOwn(reactions,reaction)) throw new RangeError("Unknown reaction " + reaction);
  if (!["idle","typing","speech"].includes(mode)) throw new RangeError("Unknown activity");
  if (!["PL","EN"].includes(language)) throw new RangeError("Unknown language");
  if (typeof text !== "string" || (mode !== "idle" && !text.trim())) throw new TypeError("Activity needs text");
  if (aim !== null && (!Array.isArray(aim) || aim.length !== 2 ||
      ![aim[0],aim[1]].every(x => Number.isFinite(x) && Math.abs(x) <= 100))) {
    throw new RangeError("Expected two gaze coordinates in [-100,100]");
  }
  timestamp(reactionAt);
  timestamp(activityAt);
  const timeline = mode === "idle" ? null : phraseTimeline(text,mode === "typing",language);
  if (timeline) {
    timeline.cues.forEach(Object.freeze);
    Object.freeze(timeline.cues);
    Object.freeze(timeline);
  }
  const {onset,holdMs,release} = DEFAULT_SETTINGS;
  const duration = Math.max(timeline ? activityAt + timeline.duration : 0,
    reaction ? reactionAt + onset + holdMs + release : 0);
  return Object.freeze({
    settings:Object.freeze({mood,energy:amount(energy),stress:amount(stress),intensity:amount(intensity)}),
    relation:Object.freeze({trust:amount(trust),close:amount(close),mask:amount(mask)}),
    reaction, reactionAt, activityAt, mode, timeline, duration, idle:!!idle, idleProfile:normalizeIdle(idleProfile),
    loop:!!loop, muted:!!muted,
    aim:aim && Object.freeze([...aim]),
  });
}

export const sceneVersion = 1;

function sceneSettings(input) {
  if (input === undefined) return {};
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("Expected scene settings");
  }
  if (!Object.hasOwn(input, "version")) return input;
  if (input.version !== sceneVersion) throw new RangeError("Unsupported scene version " + input.version);
  if (!input.scene || typeof input.scene !== "object" || Array.isArray(input.scene)) {
    throw new TypeError("Expected scene settings in versioned record");
  }
  return input.scene;
}

export function createScene(input) {
  return resolveScene(sceneSettings(input));
}

/** Store authored settings. Derived cues and duration are rebuilt on load. */
export function saveScene(input) {
  const settings = sceneSettings(input);
  const scene = resolveScene(settings);
  return {
    version: sceneVersion,
    scene: {
      ...scene.settings, ...scene.relation,
      mode: scene.mode, text: settings.text ?? "", language: settings.language ?? "PL",
      reaction: scene.reaction, reactionAt: scene.reactionAt, activityAt: scene.activityAt,
      idle: scene.idle, idleProfile: scene.idleProfile, loop: scene.loop, muted: scene.muted, aim: scene.aim,
    },
  };
}
