import { timestamp } from "./scene.js";

export const frameVersion = 1;

export function loadFrame(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    throw new TypeError("Expected a frame record");
  }
  if (Object.hasOwn(record, "version") && record.version !== frameVersion) {
    throw new RangeError("Unsupported frame version " + record.version);
  }
  timestamp(record.timeMs);
  if (!record.person?.id || !record.pose || typeof record.pose !== "object" || Array.isArray(record.pose)) {
    throw new TypeError("Expected a resolved person and pose");
  }
  return record;
}

export function saveFrame(frame, { idleProfile, stepMs, view, postFX, retro } = {}) {
  const { person, timeMs, pose } = loadFrame(frame);
  return { version: frameVersion, person, timeMs, pose, idleProfile, stepMs, view, postFX, retro };
}
