const target = (label, open, round = 0, jaw = open * 0.72, extras = {}) => ({
  label, open, round, jaw, seal: 0, bite: 0, tongue: 0, spread: 0, ...extras,
});

export const VISEMES = Object.freeze({
  REST: target("REST", 0, 0, 0, { seal: 0 }),
  CLOSED: target("CLOSED", 0, 0, 0, { seal: 100 }),
  BITE: target("BITE", 15, 0, 8, { bite: 100, spread: 12 }),
  OPEN: target("OPEN", 88, 8, 92),
  WIDE: target("WIDE", 44, -15, 36, { spread: 86 }),
  NARROW: target("NARROW", 16, 20, 12, { spread: 36 }),
  ROUND: target("ROUND", 54, 86, 40),
  PUCKER: target("PUCKER", 25, 100, 18, { spread: 8 }),
  HUSH: target("HUSH", 14, 58, 10, { spread: 24 }),
  TEETH: target("TEETH", 21, -6, 13, { spread: 68 }),
  TONGUE: target("TONGUE", 39, 5, 26, { tongue: 88 }),
  BREATH: target("BREATH", 8, 5, 5),
});

const vowels = {
  a: "OPEN", ą: "OPEN", e: "WIDE", ę: "WIDE", i: "NARROW", y: "NARROW",
  o: "ROUND", ó: "PUCKER", u: "PUCKER",
};

const plDigraphs = new Map([
  ["dź", "NARROW"], ["dż", "HUSH"], ["ch", "NARROW"], ["cz", "HUSH"],
  ["rz", "HUSH"], ["sz", "HUSH"], ["dz", "NARROW"], ["ż", "HUSH"],
  ["ź", "NARROW"], ["ś", "NARROW"], ["ć", "NARROW"],
]);
const enDigraphs = new Map([["sh", "HUSH"], ["ch", "HUSH"], ["th", "TEETH"], ["ph", "BITE"]]);
const closure = new Set(["m", "b", "p"]);

function normalizedLanguage(language) {
  const code = String(language ?? "PL").trim().toUpperCase();
  return code.startsWith("EN") ? "EN" : "PL";
}

function tokenize(text, language) {
  const input = Array.from(String(text ?? "").trim().toLowerCase());
  const tokens = [];
  const digraphs = language === "PL" ? plDigraphs : enDigraphs;
  for (let i = 0; i < input.length;) {
    if (/\s/u.test(input[i])) {
      while (i < input.length && /\s/u.test(input[i])) i++;
      tokens.push({ text: " ", kind: "space" });
      continue;
    }
    if (/[.!?…,:;—–-]/u.test(input[i])) {
      const start = i;
      while (i < input.length && /[.!?…,:;—–-]/u.test(input[i])) i++;
      const raw = input.slice(start, i).join("");
      const sentence = /[.!?…]/u.test(raw);
      tokens.push({ text: raw, kind: sentence ? "sentence" : "pause" });
      continue;
    }
    const pair = input.slice(i, i + 2).join("");
    if (pair.length === 2 && digraphs.has(pair)) {
      tokens.push({ text: pair, label: digraphs.get(pair), kind: "sound" });
      i += 2;
      continue;
    }
    const letter = input[i++];
    if (closure.has(letter)) tokens.push({ text: letter, label: "CLOSED", kind: "sound" });
    else if (language === "PL" && letter === "w") tokens.push({ text: letter, label: "BITE", kind: "sound" });
    else if (language === "EN" && letter === "w") tokens.push({ text: letter, label: "ROUND", kind: "sound" });
    else if (/[fv]/u.test(letter)) tokens.push({ text: letter, label: "BITE", kind: "sound" });
    else if (vowels[letter]) tokens.push({ text: letter, label: vowels[letter], kind: "sound" });
    else if (/[szc]/u.test(letter)) tokens.push({ text: letter, label: "TEETH", kind: "sound" });
    else if (letter === "l") tokens.push({ text: letter, label: "TONGUE", kind: "sound" });
    else if (/[td]/u.test(letter)) tokens.push({ text: letter, label: "TONGUE", kind: "sound" });
    else if (letter === "n") tokens.push({ text: letter, label: "TONGUE", kind: "sound" });
    else tokens.push({ text: letter, label: "REST", kind: "sound" });
  }
  return tokens;
}

export function phraseTimeline(text, typing = false, language = "PL") {
  const lang = normalizedLanguage(language);
  const tokens = tokenize(text, lang);
  const original = String(text).trim().replace(/\s+/gu, " ");
  let offset = 0;
  const cues = [];
  let start = 0;
  let wordIndex = 0;
  const add = (ms, label, cueText, extra = {}) => {
    const span = original.slice(offset, offset + cueText.length);
    offset += cueText.length;
    cues.push({ start, ms, text: span, ...VISEMES[label], ...extra });
    start += ms;
  };

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.kind === "space") {
      wordIndex++;
      add(typing ? 220 : 92, "REST", token.text, { pause: true, boundary: true, wordIndex });
    } else if (token.kind === "sentence") {
      add(480, "BREATH", token.text, {
        pause: true, boundary: true, sentenceEnd: true, wordIndex,
      });
    } else if (token.kind === "pause") {
      add(300, "BREATH", token.text, { pause: true, boundary: true, wordIndex });
    } else {
      const label = token.label;
      const base = label === "CLOSED" ? 90 : ["OPEN", "ROUND", "PUCKER", "WIDE"].includes(label) ? 145 : 88;
      add(typing ? 125 : base, label, token.text, {
        pause: false,
        wordIndex,
      });
    }
  }
  if (!cues.length || !cues.at(-1).finalRelease) {
    add(typing ? 650 : 420, "REST", "", { pause: true, boundary: true, finalRelease: true, wordIndex });
  }
  return { cues, duration: start, language: lang };
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Number.isFinite(value) ? value : 0));
}

export function applyViseme(pose, label, articulation = 100) {
  const viseme = VISEMES[label] ?? VISEMES.REST;
  const gain = clamp(articulation) / 100;
  const sealed = viseme.seal === 100;
  pose.seal = sealed ? 100 : clamp((viseme.seal ?? 0) * gain);
  pose.open = sealed ? 0 : clamp(viseme.open * gain);
  pose.round = clamp(viseme.round * gain, -25, 100);
  pose.jaw = sealed ? 0 : clamp(viseme.jaw * gain);
  pose.bite = clamp(viseme.bite * gain);
  pose.tongue = clamp(viseme.tongue * gain);
  pose.spread = clamp(viseme.spread * gain);
  return pose;
}

const channels = ["open","round","seal","jaw","spread","tongue","bite"];
function smooth(t) {
  t = clamp(t, 0, 1);
  return t*t*(3-2*t);
}

function activityGesture(pose, cue, local, gestures, actorIndex) {
  const gain = clamp(gestures) / 100;
  if (!gain || !cue.boundary) return;
  const actor = Math.abs(Math.trunc(actorIndex) || 0);
  const sparse = cue.sentenceEnd || (cue.wordIndex + actor) % (3 + actor % 2) === 0;
  if (!sparse) return;
  if (cue.ms < 150) return;
  const window = cue.ms;
  const pulse = Math.sin(Math.PI * clamp(local / window)) ** 2;
  const restraint = 0.65 + (actor % 4) * 0.1;
  const signed = ((actor % 3) - 1) * 23;
  pose.gaze = (pose.gaze ?? 0) + signed * gain * pulse;
  pose.nod = (pose.nod ?? 0) + (cue.sentenceEnd ? 5 : 2.5) * gain * restraint * pulse;
  pose.cheek = (pose.cheek ?? 0) + (cue.sentenceEnd ? 11 : 4) * gain * restraint * pulse;
  pose.brow = (pose.brow ?? 0) + (cue.sentenceEnd ? 17 : 9) * gain * pulse;
}

export function applyActivity(pose, mode, timeline, elapsed, articulation = 100, gestures = 60, actorIndex = 0) {
  const { cues = [], duration = 0 } = timeline ?? {};
  if (!Number.isFinite(duration) || duration <= 0 || !cues.length) {
    applyViseme(pose, "REST", articulation);
    return 1;
  }
  const actor = Math.abs(Math.trunc(actorIndex) || 0);

  const time = Math.max(0, Math.min(duration, (Number.isFinite(elapsed) ? elapsed : 0)));
  const index = cues.findIndex((cue) => time < cue.start + cue.ms);
  const cueIndex = index < 0 ? cues.length - 1 : index;
  const cue = cues[cueIndex];
  const previous = cues[Math.max(0, cueIndex - 1)];
  const local = Math.max(0, time - cue.start);
  const raw = clamp(local / Math.max(1, cue.ms), 0, 1);

  if (mode === "typing") {
    const wasTyping = cueIndex > 0 && !previous.pause;
    const focus = Number(wasTyping) + (Number(!cue.pause) - Number(wasTyping)) * smooth(local / 100);
    pose.vertical = (pose.vertical ?? 0) + (86 - (pose.vertical ?? 0)) * focus;
    pose.gaze = (pose.gaze ?? 0) + (24 * Math.sin(time / 370) - (pose.gaze ?? 0)) * focus;
    pose.lids = (pose.lids ?? 0) - 24 * focus;
    pose.tilt = (pose.tilt ?? 0) + 26 * focus;
    pose.brow = (pose.brow ?? 0) - 12 * focus;
    pose.nod = focus * (9 + 1.5 * Math.sin(time / 39));
    applyViseme(pose, "REST", articulation);
    return time / duration;
  }

  // Crossfade on both sides of a boundary using one timeline for the face and text.
  // Seal consonants reach full contact at onset and hold until their release.
  const baseline = {open:pose.open ?? 0, jaw:pose.jaw ?? pose.open ?? 0, round:pose.round ?? 0};
  const next = cues[cueIndex + 1];
  const targetPose = c => c ? applyViseme({}, c.label, articulation) : baseline;
  const lead = c => !c ? 0 : c.seal ? 36 : 17 + (actor % 4) * 2;
  const release = c => c.seal ? 0 : Math.min(60, c.ms * .46);
  let from = targetPose(cue), to = from, blend = 0;
  if (local < release(cue)) {
    from = targetPose(cueIndex ? previous : null);
    const ahead = cueIndex ? lead(cue) : 0;
    blend = smooth((local + ahead) / (release(cue) + ahead));
  } else if (next && local > cue.ms - lead(next)) {
    to = targetPose(next);
    blend = smooth((local - cue.ms + lead(next)) / (lead(next) + release(next)));
  } else if (!next) {
    to = baseline;
    blend = smooth((raw - .45) / .55);
  }
  for (const key of channels) {
    const start = from[key] ?? 0;
    pose[key] = start + ((to[key] ?? 0) - start) * blend;
  }
  activityGesture(pose, cue, local, gestures, actor);
  return time / duration;
}
