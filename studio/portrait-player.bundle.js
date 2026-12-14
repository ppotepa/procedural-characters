var ProceduralCharacters = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target2, all) => {
    for (var name in all)
      __defProp(target2, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // studio/portrait-player.js
  var portrait_player_exports = {};
  __export(portrait_player_exports, {
    castFor: () => castFor,
    createPortrait: () => createPortrait,
    createScene: () => createScene,
    frameTime: () => frameTime,
    frameVersion: () => frameVersion,
    fxProfiles: () => fxProfiles,
    geometryRecord: () => geometryRecord,
    idleChannels: () => channels,
    idleProfiles: () => profiles,
    loadFrame: () => loadFrame,
    normalizeIdle: () => normalizeIdle,
    options: () => options,
    palettes: () => palettes,
    personById: () => personById,
    prepareScene: () => prepareScene,
    processPixels: () => processPixels2,
    resolvePerson: () => resolvePerson,
    sampleFrame: () => sampleFrame,
    sampleScene: () => sampleScene,
    saveFrame: () => saveFrame,
    saveScene: () => saveScene,
    sceneVersion: () => sceneVersion,
    sheetPlan: () => sheetPlan,
    svgTarget: () => svgTarget,
    webglTarget: () => webglTarget
  });

  // studio/core/animation/idle-profiles.js
  var channels = Object.freeze({
    blink: "Mruganie",
    eyes: "Spojrzenia",
    turn: "Obrót głowy",
    tilt: "Przechył głowy",
    nod: "Kiwnięcia",
    brow: "Ruch brwi",
    breath: "Oddech torsu",
    echo: "Głowa przy oddechu",
    hair: "Bezwładność włosów"
  });
  var profiles = Object.freeze({
    full: "Pełny",
    noBreath: "Bez oddechu",
    retro: "Retro · dialog",
    turns: "Mruganie + obrót 3D",
    eyes: "Tylko mruganie",
    still: "Bez ruchu"
  });
  var keys = Object.keys(channels);
  var gains = (value) => Object.fromEntries(keys.map((key) => [key, value]));
  var full = { weights: gains(1), spacing: 1, snap: false };
  var still = { weights: gains(0), spacing: 1, snap: false };
  var eyes = { ...still, weights: { ...still.weights, blink: 1 }, snap: true };
  var turns = { ...eyes, weights: { ...eyes.weights, turn: 1 }, spacing: 2 };
  var defaults = {
    full,
    noBreath: { ...full, weights: { ...full.weights, breath: 0, echo: 0 } },
    retro: { ...turns, weights: { ...turns.weights, eyes: 0.55 } },
    turns,
    eyes,
    still
  };
  var normalized = /* @__PURE__ */ new WeakSet();
  function freeze(preset, weights, spacing, snap) {
    const value = Object.freeze({ version: 1, preset, weights: Object.freeze(weights), spacing, snap });
    normalized.add(value);
    return value;
  }
  var presets = Object.fromEntries(Object.entries(defaults).map(([id, d]) => [id, freeze(id, d.weights, d.spacing, d.snap)]));
  function normalizeIdle(input) {
    if (normalized.has(input)) return input;
    const name = typeof input === "string" ? input : input?.preset;
    const preset = typeof name === "string" && Object.hasOwn(presets, name) ? name : "full";
    const base = presets[preset];
    if (!input || typeof input !== "object") return base;
    const spacing = [1, 2, 3].includes(input.spacing) ? input.spacing : base.spacing;
    const snap = typeof input.snap === "boolean" ? input.snap : base.snap;
    let weights = base.weights;
    for (const key of keys) {
      const value = input.weights?.[key];
      if (!Number.isFinite(value)) continue;
      const gain2 = Math.max(0, Math.min(1, value));
      if (gain2 === base.weights[key]) continue;
      if (weights === base.weights) weights = { ...base.weights };
      weights[key] = gain2;
    }
    if (weights === base.weights && snap === base.snap && spacing === base.spacing) return base;
    return freeze(preset, weights, spacing, snap);
  }

  // studio/core/animation/speech-tokens.js
  var vowels = {
    a: "OPEN",
    ą: "OPEN",
    e: "WIDE",
    ę: "WIDE",
    i: "NARROW",
    y: "NARROW",
    o: "ROUND",
    ó: "PUCKER",
    u: "PUCKER"
  };
  var plDigraphs = /* @__PURE__ */ new Map([
    ["dź", "NARROW"],
    ["dż", "HUSH"],
    ["ch", "NARROW"],
    ["cz", "HUSH"],
    ["rz", "HUSH"],
    ["sz", "HUSH"],
    ["dz", "NARROW"],
    ["ż", "HUSH"],
    ["ź", "NARROW"],
    ["ś", "NARROW"],
    ["ć", "NARROW"]
  ]);
  var enDigraphs = /* @__PURE__ */ new Map([["sh", "HUSH"], ["ch", "HUSH"], ["th", "TEETH"], ["ph", "BITE"]]);
  var closure = /* @__PURE__ */ new Set(["m", "b", "p"]);
  function normalizedLanguage(language) {
    const code = String(language ?? "PL").trim().toUpperCase();
    return code.startsWith("EN") ? "EN" : "PL";
  }
  function tokenize(text, language) {
    const input = Array.from(String(text ?? "").trim().toLowerCase());
    const tokens = [];
    const digraphs = language === "PL" ? plDigraphs : enDigraphs;
    for (let i = 0; i < input.length; ) {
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

  // studio/core/animation/activity.js
  var target = (label, open, round = 0, jaw = open * 0.72, extras = {}) => ({
    label,
    open,
    round,
    jaw,
    seal: 0,
    bite: 0,
    tongue: 0,
    spread: 0,
    ...extras
  });
  var VISEMES = Object.freeze({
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
    BREATH: target("BREATH", 8, 5, 5)
  });
  function phraseTimeline(text, typing = false, language = "PL") {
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
          pause: true,
          boundary: true,
          sentenceEnd: true,
          wordIndex
        });
      } else if (token.kind === "pause") {
        add(300, "BREATH", token.text, { pause: true, boundary: true, wordIndex });
      } else {
        const label = token.label;
        const base = label === "CLOSED" ? 90 : ["OPEN", "ROUND", "PUCKER", "WIDE"].includes(label) ? 145 : 88;
        add(typing ? 125 : base, label, token.text, {
          pause: false,
          wordIndex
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
  function applyViseme(pose, label, articulation = 100) {
    const viseme = VISEMES[label] ?? VISEMES.REST;
    const gain2 = clamp(articulation) / 100;
    const sealed = viseme.seal === 100;
    pose.seal = sealed ? 100 : clamp((viseme.seal ?? 0) * gain2);
    pose.open = sealed ? 0 : clamp(viseme.open * gain2);
    pose.round = clamp(viseme.round * gain2, -25, 100);
    pose.jaw = sealed ? 0 : clamp(viseme.jaw * gain2);
    pose.bite = clamp(viseme.bite * gain2);
    pose.tongue = clamp(viseme.tongue * gain2);
    pose.spread = clamp(viseme.spread * gain2);
    return pose;
  }
  var channels2 = ["open", "round", "seal", "jaw", "spread", "tongue", "bite"];
  function smooth(t) {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  }
  function activityGesture(pose, cue, local, gestures, actorIndex) {
    const gain2 = clamp(gestures) / 100;
    if (!gain2 || !cue.boundary) return;
    const actor = Math.abs(Math.trunc(actorIndex) || 0);
    const sparse = cue.sentenceEnd || (cue.wordIndex + actor) % (3 + actor % 2) === 0;
    if (!sparse) return;
    if (cue.ms < 150) return;
    const durationMs = cue.ms;
    const pulse2 = Math.sin(Math.PI * clamp(local / durationMs)) ** 2;
    const restraint = 0.65 + actor % 4 * 0.1;
    const signed2 = (actor % 3 - 1) * 23;
    pose.gaze = (pose.gaze ?? 0) + signed2 * gain2 * pulse2;
    pose.nod = (pose.nod ?? 0) + (cue.sentenceEnd ? 5 : 2.5) * gain2 * restraint * pulse2;
    pose.cheek = (pose.cheek ?? 0) + (cue.sentenceEnd ? 11 : 4) * gain2 * restraint * pulse2;
    pose.brow = (pose.brow ?? 0) + (cue.sentenceEnd ? 17 : 9) * gain2 * pulse2;
  }
  function applyActivity(pose, mode, timeline, elapsed, articulation = 100, gestures = 60, actorIndex = 0) {
    const { cues = [], duration = 0 } = timeline ?? {};
    if (!Number.isFinite(duration) || duration <= 0 || !cues.length) {
      applyViseme(pose, "REST", articulation);
      return 1;
    }
    const actor = Math.abs(Math.trunc(actorIndex) || 0);
    const time = Math.max(0, Math.min(duration, Number.isFinite(elapsed) ? elapsed : 0));
    const index = cues.findIndex((cue2) => time < cue2.start + cue2.ms);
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
    const baseline = { open: pose.open ?? 0, jaw: pose.jaw ?? pose.open ?? 0, round: pose.round ?? 0 };
    const next = cues[cueIndex + 1];
    const targetPose = (c) => c ? applyViseme({}, c.label, articulation) : baseline;
    const lead = (c) => !c ? 0 : c.seal ? 36 : 17 + actor % 4 * 2;
    const release = (c) => c.seal ? 0 : Math.min(60, c.ms * 0.46);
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
      blend = smooth((raw - 0.45) / 0.55);
    }
    for (const key of channels2) {
      const start = from[key] ?? 0;
      pose[key] = start + ((to[key] ?? 0) - start) * blend;
    }
    activityGesture(pose, cue, local, gestures, actor);
    return time / duration;
  }

  // studio/core/animation/emotion-presets.js
  var freezeMap = (entries) => Object.freeze(Object.fromEntries(
    Object.entries(entries).map(([name, pose]) => [name, Object.freeze(pose)])
  ));
  var moods = freezeMap({
    "Spokój": {},
    "Radość": { smile: 55, lids: -8 },
    "Przygnębienie": { smile: -40, worry: 30, lids: -28, vertical: 38 },
    "Napięcie": { worry: -28, lids: 15, smile: -22 },
    "Nieufność": { lids: -35, asym: 28, gaze: 30 },
    "Ciepło": { smile: 30, lids: -12 },
    "Złość": { worry: -68, smile: -44, brow: -18 },
    "Zakłopotanie": { asym: 48, open: 8, brow: 18 },
    "Zmęczenie": { lids: -46, vertical: 22, tilt: 15 }
  });
  var reactions = freezeMap({
    "Powitanie": { smile: 45, brow: 30 },
    "Śmiech": { smile: 85, open: 58, lids: -55, cheek: 60 },
    "Ulga": { smile: 32, lids: -50, worry: 24 },
    "Zaciekawienie": { brow: 42, tilt: 50, lids: 20 },
    "Niedowierzanie": { asym: 70, smile: -18, lids: -20 },
    "Zaskoczenie": { brow: 65, lids: 62, open: 62, round: 85 },
    "Troska": { worry: 60, smile: -25, tilt: -30 },
    "Smutek": { worry: 68, smile: -65, vertical: 48 },
    "Irytacja": { worry: -65, lids: -25, smile: -48 },
    "Niechęć": { asym: 38, smile: -42, gaze: 48 },
    "Wstyd": { vertical: 70, gaze: -48, cheek: 80, tilt: 32 },
    "Wycofanie": { gaze: 64, lids: -38, vertical: 25 },
    "Uprzejmy uśmiech": { smile: 38, gaze: 15 },
    "Gorzka radość": { smile: 44, worry: 59, vertical: 24 }
  });
  var DEFAULT_SETTINGS = Object.freeze({
    mood: "Spokój",
    baseline: 100,
    express: 70,
    energy: 65,
    stress: 10,
    intensity: 85,
    brow: 0,
    worry: 0,
    asym: 0,
    lids: 0,
    gaze: 0,
    vertical: 0,
    smile: 0,
    open: 0,
    round: 0,
    cornerL: 0,
    cornerR: 0,
    tension: 12,
    teeth: 75,
    cheek: 0,
    tilt: 0,
    idleGain: 80,
    blink: 45,
    speed: 48,
    articulation: 85,
    jawRange: 100,
    gestures: 65,
    onset: 220,
    holdMs: 700,
    release: 650
  });
  var DEFAULT_RELATION = Object.freeze({ trust: 55, close: 50, mask: 10 });

  // studio/core/animation/scene.js
  function timestamp(time) {
    if (!Number.isFinite(time) || time < 0) throw new RangeError("Time must be finite and nonnegative");
    return time;
  }
  function amount(value) {
    if (!Number.isFinite(value) || value < 0 || value > 100) throw new RangeError("Expected 0 to 100");
    return value;
  }
  function resolveScene({
    mood = "Spokój",
    reaction = null,
    reactionAt = 0,
    mode = "idle",
    text = "",
    language = "PL",
    activityAt = 0,
    energy = 65,
    stress = 10,
    intensity = 85,
    trust = 55,
    close = 50,
    mask = 10,
    idle = true,
    idleProfile,
    loop = false,
    muted = false,
    aim: aim2 = null
  } = {}) {
    if (!Object.hasOwn(moods, mood)) throw new RangeError("Unknown mood " + mood);
    if (reaction !== null && !Object.hasOwn(reactions, reaction)) throw new RangeError("Unknown reaction " + reaction);
    if (!["idle", "typing", "speech"].includes(mode)) throw new RangeError("Unknown activity");
    if (!["PL", "EN"].includes(language)) throw new RangeError("Unknown language");
    if (typeof text !== "string" || mode !== "idle" && !text.trim()) throw new TypeError("Activity needs text");
    if (aim2 !== null && (!Array.isArray(aim2) || aim2.length !== 2 || ![aim2[0], aim2[1]].every((x) => Number.isFinite(x) && Math.abs(x) <= 100))) {
      throw new RangeError("Expected two gaze coordinates in [-100,100]");
    }
    timestamp(reactionAt);
    timestamp(activityAt);
    const timeline = mode === "idle" ? null : phraseTimeline(text, mode === "typing", language);
    if (timeline) {
      timeline.cues.forEach(Object.freeze);
      Object.freeze(timeline.cues);
      Object.freeze(timeline);
    }
    const { onset, holdMs, release } = DEFAULT_SETTINGS;
    const duration = Math.max(
      timeline ? activityAt + timeline.duration : 0,
      reaction ? reactionAt + onset + holdMs + release : 0
    );
    return Object.freeze({
      settings: Object.freeze({ mood, energy: amount(energy), stress: amount(stress), intensity: amount(intensity) }),
      relation: Object.freeze({ trust: amount(trust), close: amount(close), mask: amount(mask) }),
      reaction,
      reactionAt,
      activityAt,
      mode,
      timeline,
      duration,
      idle: !!idle,
      idleProfile: normalizeIdle(idleProfile),
      loop: !!loop,
      muted: !!muted,
      aim: aim2 && Object.freeze([...aim2])
    });
  }
  var sceneVersion = 1;
  function sceneSettings(input) {
    if (input === void 0) return {};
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
  function createScene(input) {
    return resolveScene(sceneSettings(input));
  }
  function saveScene(input) {
    const settings = sceneSettings(input);
    const scene = resolveScene(settings);
    return {
      version: sceneVersion,
      scene: {
        ...scene.settings,
        ...scene.relation,
        mode: scene.mode,
        text: settings.text ?? "",
        language: settings.language ?? "PL",
        reaction: scene.reaction,
        reactionAt: scene.reactionAt,
        activityAt: scene.activityAt,
        idle: scene.idle,
        idleProfile: scene.idleProfile,
        loop: scene.loop,
        muted: scene.muted,
        aim: scene.aim
      }
    };
  }

  // studio/core/animation/frame-record.js
  var frameVersion = 1;
  function loadFrame(record) {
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
  function saveFrame(frame3, { idleProfile, stepMs, view, postFX, retro } = {}) {
    const { person, timeMs, pose } = loadFrame(frame3);
    return { version: frameVersion, person, timeMs, pose, idleProfile, stepMs, view, postFX, retro };
  }

  // studio/core/animation/hair-motion.js
  var delays = [0, 80, 170, 270, 390, 540];
  var gain = [1, 0.72, 0.16, -0.19, -0.065];
  var settle = delays.at(-1);
  function hairSwing(at, [yaw, pitch] = [0, 0]) {
    let prev = at(0);
    for (let i = 0; i < gain.length; i++) {
      const next = at(delays[i + 1]);
      yaw += (next[0] - prev[0]) * gain[i];
      pitch += (next[1] - prev[1]) * gain[i];
      prev = next;
    }
    return [0.081 * Math.tanh(yaw * 0.19), 0.047 * Math.tanh(pitch * 0.25)];
  }
  function poseHairSwing(at, { weight = 1, turn, impulse } = {}) {
    if (!weight && !turn && !impulse?.some(Boolean)) return [0, 0];
    const yaw = (ago) => turn?.(ago) ?? 0;
    const manual = () => hairSwing((ago) => [yaw(ago), 0], impulse);
    if (!weight) return manual();
    const combined = hairSwing((ago) => {
      const pose = at(ago);
      return [yaw(ago) + pose.followYaw, pose.followPitch + (pose.nod ?? 0) * 0.32];
    }, impulse);
    if (weight === 1) return combined;
    if (!turn && !impulse?.some(Boolean)) return combined.map((value) => value * weight);
    return manual().map((value, index) => value + (combined[index] - value) * weight);
  }

  // studio/core/character/random.js
  function hashKey(key) {
    let state = 2166136261;
    for (const char of key) {
      state ^= char.codePointAt(0);
      state = Math.imul(state, 16777619);
    }
    return state >>> 0 || 1831565813;
  }
  function randomSource(key) {
    return stream(hashKey(key));
  }
  function stream(seed) {
    let state = seed >>> 0;
    return () => {
      state += 1831565813;
      let value = state;
      value = Math.imul(value ^ value >>> 15, value | 1);
      value ^= value + Math.imul(value ^ value >>> 7, value | 61);
      return ((value ^ value >>> 14) >>> 0) / 4294967296;
    };
  }

  // studio/core/animation/human-attention.js
  var smooth2 = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  function attentionAt(identity, timeMs, spacing = 1) {
    const neutral2 = { gaze: 0, vertical: 0, yaw: 0, pitch: 0 };
    if (!Number.isFinite(timeMs) || timeMs <= 0) return neutral2;
    const period = (3650 + identity.phase * 480) * spacing;
    const slot = Math.floor(timeMs / period);
    const rand = randomSource("attention/" + identity.phase + "/" + slot);
    const t = timeMs - slot * period - 550 - 1430 * rand();
    const hold = 440 + 575 * rand();
    if (t <= 0 || t >= hold + 525) return neutral2;
    const first = randomSource("side/" + identity.phase + "/" + Math.floor(slot / 3))() < 0.5 ? -1 : 1;
    const sign = slot % 3 === 2 ? rand() < 0.5 ? -1 : 1 : slot % 3 === 0 ? first : -first;
    const horizontal = sign * (slot % 3 === 0 ? 73 + 5 * rand() : 28 + 43 * rand());
    const vertical = rand() * 45 - 18;
    const shift = 68 + rand() * 39, release = 78 + rand() * 38;
    const eyes2 = smooth2(t / shift) * (1 - smooth2((t - hold) / release));
    const delay = 110 + 55 * rand();
    const turn = smooth2((t - delay) / 247) * (1 - smooth2((t - hold - delay) / 355));
    const yaw = turn * horizontal * 0.038;
    const pitch = turn * vertical * 0.044;
    return { gaze: horizontal * eyes2 - yaw * 4, vertical: vertical * eyes2 - pitch * 6, yaw, pitch };
  }

  // studio/core/character/identity.js
  var clamp2 = (value, min, max) => Math.min(max, Math.max(min, value));
  var centered = (random) => random() + random() + random() - 1.5;
  function identityFor(key) {
    if (typeof key !== "string" || !key.trim()) throw new TypeError("actor key must be a nonempty string");
    const random = randomSource(key);
    const signed2 = (range) => clamp2(centered(random) * range, -range, range);
    return Object.freeze({
      spacing: signed2(9),
      eyeY: signed2(8),
      eyeSkew: signed2(3),
      eyeWidth: clamp2(0.99 + signed2(0.13), 0.86, 1.12),
      lidSkew: signed2(8),
      noseY: signed2(6),
      noseX: signed2(3),
      noseWidth: clamp2(1.005 + signed2(0.15), 0.85, 1.16),
      mouthY: clamp2(centered(random) * 6.5 - 0.5, -7, 6),
      mouthWidth: clamp2(1.005 + signed2(0.18), 0.82, 1.19),
      jawWidth: clamp2(1 + signed2(0.07), 0.93, 1.07),
      smile: signed2(22),
      lids: signed2(20) * 0.875 - 2.5,
      brow: signed2(16),
      asym: signed2(16),
      corner: signed2(20),
      phase: random()
    });
  }

  // studio/core/animation/portrait-identity.js
  var clamp3 = (value, min, max) => Math.min(max, Math.max(min, value));
  var between = (random, min, max) => min + random() * (max - min);
  var ease = (value) => {
    const t = clamp3(value, 0, 1);
    return t * t * (3 - 2 * t);
  };
  var schedules = /* @__PURE__ */ new WeakMap();
  function makeSchedule(identity, kind) {
    const seed = hashKey(`${identity.phase.toFixed(8)}:${kind}`);
    const random = stream(seed);
    const entries = [];
    let cursor = 0;
    const count = 24;
    for (let i = 0; i < count; i++) {
      const interval = kind === "blink" ? between(random, 2850, 5100) : between(random, 2850, 6250);
      const duration = kind === "blink" ? between(random, 115, 175) : between(random, 380, 920);
      const target2 = kind === "blink" ? 1 : (random() < 0.5 ? -1 : 1) * between(random, 8, 24);
      const vertical = kind === "blink" ? 0 : between(random, -12, 12);
      cursor += interval;
      const accent = kind === "blink" ? cursor + blinkAccent(duration) : void 0;
      entries.push({ start: cursor, duration, target: target2, vertical, accent });
    }
    const cycle = cursor + between(random, 2800, 5100);
    return { cycle, entries };
  }
  function scheduleFor(identity, kind) {
    if (!schedules.has(identity)) {
      schedules.set(identity, { blink: makeSchedule(identity, "blink"), focus: makeSchedule(identity, "focus") });
    }
    return schedules.get(identity)[kind];
  }
  function sampleSchedule(identity, time, kind, spacing = 1) {
    const schedule = scheduleFor(identity, kind);
    const cycle = schedule.cycle * spacing;
    const local = (time + identity.phase * cycle) % cycle;
    for (const entry of schedule.entries) {
      const start = entry.start * spacing;
      if (local < start) break;
      if (local <= start + entry.duration) return { ...entry, local: local - start };
    }
  }
  function pulse(local, duration, attack, release) {
    if (local < 0 || local > duration) return 0;
    return ease(local / attack) * (1 - ease((local - (duration - release)) / release));
  }
  function blinkAccent(duration) {
    let low = 0, high = 44;
    for (let i = 0; i < 36; i++) {
      const mid = (low + high) / 2;
      if (pulse(mid, duration, 44, 80) < 0.8) low = mid;
      else high = mid;
    }
    return high;
  }
  function snappedBlink(identity, time, blinkSpeed, stepMs) {
    const { cycle, entries } = scheduleFor(identity, "blink");
    const phase = identity.phase * cycle;
    const start = Math.max(0, time - stepMs / 2) * blinkSpeed + phase;
    const end = (time + stepMs / 2) * blinkSpeed + phase;
    const local = start % cycle;
    const limit = local + end - start;
    const margin = 4 * Number.EPSILON * end;
    return Number(entries.some(({ accent }) => accent >= local - margin && accent < limit - margin || accent + cycle < limit - margin));
  }
  function idleAt(identity, elapsedMs, blinkSpeed = 1, spacing = 1) {
    if (!identity || typeof identity !== "object" || !Number.isFinite(elapsedMs)) {
      throw new TypeError("idleAt needs an identity and a finite elapsed time");
    }
    const time = Math.max(0, elapsedMs);
    const breathPhase = 2 * Math.PI * time / (3650 + identity.phase * 1150) + identity.phase * Math.PI * 2;
    const breath = 2.45 * Math.sin(breathPhase) + 0.45 * Math.sin(breathPhase * 2.07 + 0.4);
    const blinkSchedule = sampleSchedule(identity, time * blinkSpeed, "blink");
    const blink = blinkSchedule ? pulse(blinkSchedule.local, blinkSchedule.duration, 44, 80) : 0;
    const focusSchedule = sampleSchedule(identity, time, "focus", spacing);
    const focus = focusSchedule ? pulse(focusSchedule.local, focusSchedule.duration, 160, 260) : 0;
    const targetGaze = focusSchedule?.target ?? 0;
    const targetVertical = focusSchedule?.vertical ?? 0;
    const gentleDrift = Math.sin(time / 1900 + identity.phase * Math.PI * 2) * 3.2;
    return {
      blink: clamp3(blink, 0, 1),
      gaze: clamp3(gentleDrift + targetGaze * focus, -30, 30),
      vertical: clamp3(targetVertical * focus + Math.sin(time / 5100 + identity.phase) * 2, -30, 30),
      tilt: clamp3(Math.sin(time / 2300 + identity.phase * 6) * 6 + targetGaze * focus * 0.22, -12, 12),
      nod: clamp3((blink * 1.3 + focus * targetVertical * 0.16) * Math.sin(time / 440 + identity.phase * 4), -3, 3),
      brow: clamp3(Math.sin(time / 5900 + identity.phase * 3) * 2.7 + focus * targetGaze * 0.1, -5, 5),
      breath: clamp3(breath, -3, 3)
    };
  }
  function perform(pose, identity, time = null, {
    expression = 1,
    motion = 1,
    blinkSpeed = 1,
    mode = "idle",
    idleProfile,
    stepMs = 0,
    motionRate = 1
  } = {}) {
    const offset = (key, value) => {
      pose[key] = clamp3((pose[key] ?? 0) + value, -100, 100);
    };
    for (const key of ["smile", "lids", "brow", "asym"]) {
      offset(key, identity[key] * expression);
    }
    offset("cornerL", identity.corner * expression);
    offset("cornerR", -identity.corner * expression);
    pose.blink = 0;
    if (time === null || !motion) return pose;
    const { weights, spacing, snap } = normalizeIdle(idleProfile);
    const idle = idleAt(identity, time, blinkSpeed, spacing);
    const attention = mode === "typing" ? 0.16 : mode === "speech" ? 0.55 : 1;
    for (const key of ["gaze", "vertical", "tilt", "brow"]) {
      const weight = weights[key === "gaze" || key === "vertical" ? "eyes" : key];
      if (weight) offset(key, idle[key] * motion * attention * weight);
    }
    if (weights.breath) {
      const breath = idle.breath * motion * weights.breath;
      pose.breath = pose.breath === void 0 ? breath : pose.breath + breath;
    }
    if (weights.nod || weights.echo) {
      offset("nod", (idle.nod * attention * weights.nod + idle.breath * 0.42 * weights.echo) * motion);
    }
    if (weights.blink) {
      const stepped = snap && stepMs >= 1e3 / 12 && stepMs <= 1e3 / 4 && blinkSpeed > 0 && Number.isFinite(blinkSpeed);
      const blink = stepped ? snappedBlink(identity, Math.max(0, time), blinkSpeed, stepMs * motionRate) : idle.blink;
      pose.blink = blink * weights.blink;
    }
    return pose;
  }

  // studio/core/animation/portrait-performance.js
  var channels3 = [
    ["brow", -100],
    ["worry", -100],
    ["asym", -100],
    ["lids", -100],
    ["gaze", -100],
    ["vertical", -100],
    ["smile", -100],
    ["open", 0],
    ["round", 0],
    ["cornerL", -100],
    ["cornerR", -100],
    ["tension", 0],
    ["teeth", 0],
    ["cheek", 0],
    ["tilt", -100]
  ];
  var clamp4 = (value, min, max) => Math.min(max, Math.max(min, value));
  var smoothstep = (value) => {
    const t = clamp4(value, 0, 1);
    return t * t * (3 - 2 * t);
  };
  var signatures = /* @__PURE__ */ new WeakMap();
  var neutral = { eye: 1, mouth: 1, body: 1, linger: 0 };
  function timing(identity) {
    if (!identity) return neutral;
    if (!signatures.has(identity)) {
      const sample = randomSource("reaction/" + identity.phase);
      signatures.set(identity, {
        eye: 0.68 + 0.52 * sample(),
        mouth: 0.8 + 0.5 * sample(),
        body: 0.76 + 0.47 * sample(),
        linger: sample() - 0.5
      });
    }
    return signatures.get(identity);
  }
  function reactionMix(elapsedMs, settings, key, signature) {
    if (elapsedMs === Infinity) return 1;
    if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return 0;
    if (elapsedMs >= settings.onset + settings.holdMs + settings.release) return 0;
    const eye2 = ["brow", "worry", "asym", "lids", "gaze", "vertical"].includes(key);
    const mouth3 = ["smile", "open", "round", "cornerL", "cornerR", "tension", "teeth"].includes(key);
    const start = mouth3 ? 18 * signature.mouth : 0;
    const onsetScale = eye2 ? 0.86 * signature.eye : mouth3 ? signature.mouth : 0.93 * signature.body;
    const riseTime = Math.min(settings.onset * onsetScale, settings.onset + settings.holdMs * 0.45 - start);
    const rise = smoothstep((elapsedMs - start) / Math.max(1, riseTime));
    const releaseDelay = Math.max(
      -settings.holdMs * 0.45,
      (eye2 ? -8 : mouth3 ? 18 : 8) + signature.linger * settings.release * 0.38
    );
    const releaseAt = settings.onset + settings.holdMs + releaseDelay;
    const fall = 1 - smoothstep((elapsedMs - releaseAt) / Math.max(1, settings.release - releaseDelay));
    return clamp4(Math.min(rise, fall), 0, 1);
  }
  function emotionalPose(settings = {}, relation = {}, reactionName = "Powitanie", elapsedMs = null, identity) {
    const s = { ...DEFAULT_SETTINGS, ...settings };
    const r = { ...DEFAULT_RELATION, ...relation };
    const mood = moods[s.mood] ?? {};
    const reaction = reactions[reactionName] ?? {};
    const gain2 = s.express / 70 * (1 - r.mask / 115);
    const signature = timing(identity);
    const pose = {};
    for (const [key, min] of channels3) {
      const accent = reactionMix(elapsedMs, s, key, signature) * s.intensity / 100 * (0.65 + r.trust * 5e-3);
      const emotion = (mood[key] ?? 0) + accent * (reaction[key] ?? 0);
      pose[key] = clamp4(s[key] + gain2 * emotion, min, 100);
    }
    pose.smile = clamp4(pose.smile + (r.close - 50) * 0.29 - s.stress * 0.09, -100, 100);
    pose.lids = clamp4(pose.lids + (s.energy - 65) * 0.45, -100, 100);
    pose.worry = clamp4(pose.worry - s.stress * 0.25, -100, 100);
    pose.gaze = clamp4(pose.gaze + (50 - r.trust) * 0.28, -100, 100);
    return pose;
  }

  // studio/core/animation/human-performance.js
  function expressionAt(emotion, time, transition) {
    const target2 = moods[emotion] ?? reactions[emotion] ?? {};
    if (!transition || time === null || time >= transition.start + 460) return { ...target2 };
    if (time <= transition.start) return { ...transition.from };
    const from = transition.from, result = {};
    for (const key of /* @__PURE__ */ new Set([...Object.keys(from), ...Object.keys(target2)])) {
      const eye2 = key === "gaze" || key === "vertical";
      const brow3 = key === "worry" || key === "asym" || key === "brow" || key === "lids";
      const delay = eye2 ? 0 : brow3 ? 25 : 65;
      const duration = eye2 ? 140 : brow3 ? 265 : 395;
      const t = Math.max(0, Math.min(1, (time - transition.start - delay) / duration));
      const s = t * t * (3 - 2 * t);
      result[key] = (from[key] ?? 0) * (1 - s) + (target2[key] ?? 0) * s;
    }
    return result;
  }
  function freezeFrame(person, timeMs, pose) {
    const resolved = { ...pose };
    if (pose.hairSwing) resolved.hairSwing = Object.freeze([...pose.hairSwing]);
    if (pose.target) resolved.target = Object.freeze([...pose.target]);
    return Object.freeze({ person, timeMs, pose: Object.freeze(resolved) });
  }
  function scenePose(person, scene, timeMs, idleProfile, stepMs) {
    const { settings, relation, reaction, reactionAt, activityAt, idle } = scene;
    const age = timestamp(timeMs) - reactionAt;
    const base = emotionalPose(settings, relation, reaction ?? "Powitanie", reaction && age >= 0 ? age : null, person.identity);
    const pose = samplePerformance(person, {
      ...scene,
      base,
      time: idle ? timeMs : null,
      activityTime: timeMs - activityAt,
      idleProfile,
      stepMs
    });
    return pose;
  }
  function sampleFrame(person, scene, timeMs, { stepMs = 0 } = {}) {
    const idleProfile = normalizeIdle(scene.idleProfile);
    const pose = scenePose(person, scene, timeMs, idleProfile, stepMs);
    if (scene.idle) {
      pose.hairSwing = poseHairSwing(
        (ago) => ago ? scenePose(person, scene, Math.max(0, timeMs - ago), idleProfile, stepMs) : pose,
        { weight: idleProfile.weights.hair }
      );
    }
    return freezeFrame(person, timeMs, pose);
  }
  var signed = (value) => Math.max(-100, Math.min(100, value));
  function samplePerformance(person, {
    emotion,
    transition,
    base,
    mode = "idle",
    timeline,
    time = null,
    activityTime = time ?? 0,
    actor = person.actorIndex ?? 0,
    loop = false,
    muted = false,
    open = -1,
    aim: aim2 = null,
    adjustments = {},
    viseme = "AUTO",
    articulation = 100,
    gestures = 65,
    jawRange = 100,
    expression = 1,
    motion = 1,
    blinkSpeed = 1,
    idle = true,
    idleProfile,
    stepMs = 0,
    motionRate = 1
  } = {}) {
    const pose = base ? { ...base } : expressionAt(emotion, time, transition);
    const active = timeline && mode !== "idle" && !(muted && mode === "speech") && activityTime >= 0 && (loop || activityTime < timeline.duration);
    if (!active) mode = "idle";
    if (active) {
      applyActivity(pose, mode, timeline, activityTime % timeline.duration, articulation, gestures, actor);
    } else if (viseme !== "AUTO") {
      applyViseme(pose, viseme, articulation);
    } else if (open >= 0) {
      pose.open = pose.jaw = open;
    }
    pose.open ??= 0;
    pose.jaw = Math.max(0, Math.min(100, (pose.jaw ?? pose.open) * (jawRange / 100)));
    if (pose.seal === 100) pose.open = pose.jaw = 0;
    const intentX = pose.gaze ?? 0, intentY = pose.vertical ?? 0;
    const profile = normalizeIdle(idleProfile);
    const idleTime = idle ? time : null;
    perform(pose, person.identity, idleTime, { mode, expression, motion, blinkSpeed, idleProfile: profile, stepMs, motionRate });
    for (const key of ["cornerL", "cornerR", "cheekL", "cheekR"]) {
      if (!adjustments[key]) continue;
      const cheek = key.startsWith("cheek");
      const amount2 = (pose[key] ?? (cheek ? pose.cheek : 0) ?? 0) + adjustments[key];
      pose[key] = Math.max(cheek ? 0 : -100, Math.min(100, amount2));
    }
    const focus = attentionAt(person.identity, idleTime, profile.spacing);
    const attention = motion * (mode === "typing" ? 0.09 : mode === "speech" ? 0.52 : 1);
    const manual = mode === "typing" ? null : aim2;
    const { eyes: eyes2, turn } = profile.weights;
    pose.gaze = manual?.[0] ?? signed(intentX + focus.gaze * attention * eyes2);
    pose.vertical = manual?.[1] ?? signed(intentY + focus.vertical * attention * eyes2);
    pose.followYaw = manual || !turn ? 0 : focus.yaw * attention * turn;
    pose.followPitch = manual || !turn ? 0 : focus.pitch * attention * turn;
    pose.lids = signed(pose.lids);
    pose.tilt = signed(pose.tilt ?? 0);
    return pose;
  }

  // studio/core/pixel/stabilize.js
  function stabilize(source, output, regions, reference, strength, width) {
    if (!strength) return;
    const { raw, printed, parts } = reference;
    for (let p = 0; p < regions.length; p++) {
      const region = regions[p], i = p * 4;
      if (region === 1 || region !== parts[p] || !output[i + 3] || output[i + 3] !== printed[i + 3]) continue;
      let tolerance = region === 2 ? 24 : region === 0 ? 7 : 11;
      const delta = Math.max(
        Math.abs(source[i] - raw[i]),
        Math.abs(source[i + 1] - raw[i + 1]),
        Math.abs(source[i + 2] - raw[i + 2]),
        Math.abs(source[i + 3] - raw[i + 3]) * 0.4
      );
      if (region === 2 && delta > tolerance * strength / 100) {
        let gradient2 = 0;
        for (const q of [p - width, p + width]) if (parts[q] === 2) {
          for (let c = 0; c < 3; c++) gradient2 = Math.max(gradient2, Math.abs(raw[i + c] - raw[q * 4 + c]));
        }
        tolerance += Math.min(62, gradient2 * 0.78);
      }
      if (delta > tolerance * strength / 100) continue;
      output[i] = printed[i];
      output[i + 1] = printed[i + 1];
      output[i + 2] = printed[i + 2];
    }
  }

  // rust/material-ids.json
  var material_ids_default = [
    "skin",
    "sclera",
    "iris",
    "pupil",
    "brow",
    "crease",
    "wet",
    "fabric",
    "trim",
    "upper",
    "lower",
    "mouth",
    "teeth",
    "tongue",
    "hair",
    "frame",
    "hat",
    "nostril"
  ];

  // studio/core/pixel/material-ids.js
  var materials = Object.freeze([...material_ids_default]);
  var ids = Object.freeze(Object.fromEntries(materials.map((key, i) => [key, i])));

  // studio/core/pixel/features.js
  var { sclera, iris, pupil, brow, crease, fabric, trim, upper, lower, mouth, teeth, hair, frame, hat, nostril } = ids;
  function sampleCount(size3) {
    return size3 <= 48 ? 7 : size3 <= 96 ? 5 : size3 <= 192 ? 3 : 1;
  }
  function featureMap(kinds, size3, samples) {
    const side = size3 * samples, count = size3 * size3;
    const coverage = () => new Float32Array(count);
    const rims = coverage(), lips = coverage(), dark = coverage(), light = coverage();
    const regions = new Uint8Array(count);
    const weights = Array.from({ length: samples }, (_, i) => 1 - Math.abs((i + 0.5) / samples - 0.5) * 1.5);
    const total = weights.reduce((a, b) => a + b) ** 2;
    const bins = new Float32Array(materials.length);
    for (let y = 0; y < size3; y++) for (let x = 0; x < size3; x++) {
      bins.fill(0);
      for (let v = 0; v < samples; v++) {
        const start = (y * samples + v) * side + x * samples;
        for (let u = 0; u < samples; u++) bins[kinds[start + u]] += weights[u] * weights[v] / total;
      }
      const i = y * size3 + x;
      rims[i] = bins[frame];
      lips[i] = bins[upper];
      dark[i] = Math.max(
        bins[pupil] * 2 + bins[iris] * 0.65,
        bins[brow] * 0.62,
        bins[crease] * 1.4,
        bins[nostril] * 2.2,
        bins[mouth] * 1.4
      );
      light[i] = Math.max(bins[sclera] * 1.9, bins[teeth] * 1.35, bins[lower] * 0.35);
      if (dark[i] + light[i] + rims[i] + lips[i] > 0.025) regions[i] = 1;
      else if (bins[fabric] + bins[trim] > 0.5) regions[i] = 2;
      else if (bins[hair] > 0.5) regions[i] = 3;
      else if (bins[hat] > 0.5) regions[i] = 4;
    }
    const ink3 = coverage(), lift = coverage();
    for (let i = 0; i < count; i++) {
      const x = i % size3;
      const l = x ? i - 1 : i, r = x < size3 - 1 ? i + 1 : i, u = i >= size3 ? i - size3 : i, d = i + size3 < count ? i + size3 : i;
      const edge = rims[i];
      const ridge = edge > rims[l] && edge >= rims[r] || edge > rims[u] && edge >= rims[d];
      if (edge > 0.44 || ridge && edge > 0.115) {
        ink3[i] = 1;
      } else if (lips[i] > 0.13 && lips[i] > lips[u] && lips[i] >= lips[d]) {
        ink3[i] = 0.93;
      } else if (dark[i] > 0.19 && dark[i] >= light[i] * 0.72) {
        ink3[i] = Math.min(0.94, dark[i] * 1.22);
      } else if (light[i] > 0.16) {
        lift[i] = Math.min(1, light[i]);
      } else if (Math.max(rims[l], rims[r], rims[u], rims[d]) > 0.24) {
        lift[i] = regions[i] === 3 ? 0.16 : 0.32;
      } else if (regions[i] === 3 || regions[i] === 4) {
        if ([l, r, u, d].some((j) => regions[j] !== regions[i])) ink3[i] = 0.25;
      }
    }
    return { ink: ink3, lift, regions };
  }

  // studio/core/pixel/contours.js
  var unit = (value) => Math.max(0, Math.min(1, value));
  var luma = (data, i) => 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  function contours({ width, height, data }, depth, cutoff) {
    const size3 = width * height;
    const shade = new Float32Array(size3), detail = new Float32Array(size3);
    const light = new Float32Array(size3);
    for (let i = 0; i < size3; i++) light[i] = luma(data, i * 4);
    const depthStep = Math.max(5, 1200 / width);
    const neighbors = new Int32Array(4);
    for (let i = 0; i < size3; i++) {
      if (data[i * 4 + 3] < cutoff) continue;
      const x = i % width;
      const left = x ? i - 1 : i, right = x + 1 < width ? i + 1 : i;
      const up = i >= width ? i - width : i, down = i + width < size3 ? i + width : i;
      let rim = 0, contrast = 0, sum = 0;
      neighbors[0] = left;
      neighbors[1] = right;
      neighbors[2] = up;
      neighbors[3] = down;
      for (let side = 0; side < 4; side++) {
        const j = neighbors[side];
        if (data[j * 4 + 3] < cutoff) {
          rim = 1;
          continue;
        }
        const delta = light[i] - light[j];
        sum += delta;
        contrast = Math.max(contrast, Math.abs(delta));
      }
      if (depth && Number.isFinite(depth[i])) {
        const dx = 2 * depth[i] - depth[left] - depth[right];
        const dy = 2 * depth[i] - depth[up] - depth[down];
        rim = Math.max(rim, unit((Math.max(dx || 0, dy || 0) / depthStep - 1) * 0.55));
      }
      detail[i] = Math.max(rim, unit((contrast - 10) / 60));
      shade[i] = Math.max(-65, Math.min(18, sum * 0.22)) - rim * (16 + 0.29 * light[i]);
    }
    return { shade, detail };
  }

  // studio/core/pixel/palette-catalog.js
  var palettes = {
    vga: [
      "#141326",
      "#25213c",
      "#3b354e",
      "#584e64",
      "#807884",
      "#aca7a9",
      "#d9d3c5",
      "#fff4df",
      "#391f30",
      "#59303a",
      "#7d4142",
      "#a35342",
      "#bd6950",
      "#d6825d",
      "#ed9e70",
      "#ffbe83",
      "#775350",
      "#986a5e",
      "#b68771",
      "#d2a087",
      "#eab99b",
      "#f7d1b3",
      "#ffe4c7",
      "#ffdf85",
      "#192d47",
      "#304865",
      "#45678b",
      "#748fb4",
      "#1a404b",
      "#29616a",
      "#429190",
      "#89c8af"
    ],
    // Sixteen 12-bit RGB swatches, expanded by repeating each nibble.
    amiga: [
      "#111122",
      "#332244",
      "#554477",
      "#886688",
      "#cc9988",
      "#ffeedd",
      "#552233",
      "#883344",
      "#bb5544",
      "#dd7744",
      "#ee9966",
      "#ffcc88",
      "#223355",
      "#335577",
      "#448899",
      "#88ccbb"
    ],
    neon: [
      "#110e29",
      "#262056",
      "#50318c",
      "#954297",
      "#db539c",
      "#ff84a0",
      "#ffbaaa",
      "#fff0cd",
      "#184278",
      "#256e98",
      "#25b5bb",
      "#75f5db"
    ],
    ink: ["#181724", "#f8edd3"],
    handheld: ["#102f32", "#326051", "#87ac67", "#e7efac"],
    dusk: [
      "#18152d",
      "#373158",
      "#505689",
      "#7d89ae",
      "#bfb3ce",
      "#fff1da",
      "#613951",
      "#925064",
      "#c56c76",
      "#ee977e",
      "#ffcb99",
      "#618b90"
    ],
    retro: [
      "#151827",
      "#333653",
      "#52649b",
      "#5a9dbb",
      "#96dbd2",
      "#fcf4da",
      "#355552",
      "#67935d",
      "#b2cb72",
      "#f6ca63",
      "#e88945",
      "#c14450",
      "#623749",
      "#945443",
      "#cc8262",
      "#f7b990"
    ],
    mono: ["#121212", "#414141", "#737373", "#a3a3a3", "#d0d0d0", "#fafafa"],
    cga4: ["#000000", "#55FFFF", "#FF55FF", "#FFFFFF"],
    tri3: ["#182238", "#B57158", "#FFE7B0"]
  };

  // studio/core/pixel/post-palettes.js
  var linear = Float64Array.from({ length: 256 }, (_, i) => {
    const c = i / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  function coordinates(out, red, green, blue2, grayscale) {
    if (grayscale) {
      out.L = (0.2126 * red + 0.7152 * green + 0.0722 * blue2) / 255;
      out.a = out.b = 0;
      return out;
    }
    const r = linear[Math.round(red)], g = linear[Math.round(green)], b = linear[Math.round(blue2)];
    const l = Math.cbrt(0.41222147 * r + 0.53633254 * g + 0.05144599 * b);
    const m = Math.cbrt(0.2119035 * r + 0.68069955 * g + 0.10739696 * b);
    const s = Math.cbrt(0.08830246 * r + 0.28171884 * g + 0.6299787 * b);
    out.L = 0.21045426 * l + 0.79361779 * m - 407205e-8 * s;
    out.a = 1.2 * (1.9779985 * l - 2.4285922 * m + 0.4505937 * s);
    out.b = 1.2 * (0.02590404 * l + 0.78277177 * m - 0.80867577 * s);
    return out;
  }
  function prepare(name, swatches) {
    const grayscale = ["handheld", "ink", "mono", "tri3"].includes(name);
    const colors3 = swatches.map((hex) => {
      const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      return coordinates({ rgb }, ...rgb, grayscale);
    });
    for (const base of colors3) {
      base.pairs = colors3.filter((other) => other !== base).map((other) => {
        const L = other.L - base.L, a = other.a - base.a, b = other.b - base.b;
        const length2 = L * L + a * a + b * b;
        return { other, L, a, b, length2 };
      });
    }
    const warm = ["cga4", "tri3"].includes(name) ? colors3 : colors3.filter(({ rgb: [r, g, b] }) => g <= r + 4 && b <= r + 24);
    for (const base of warm) base.warmPairs = base.pairs.filter((p) => warm.includes(p.other));
    if (grayscale) colors3.sort((a, b) => a.L - b.L);
    return { colors: colors3, warm, grayscale };
  }
  var colorTables = new Map(Object.entries(palettes).map(([name, swatches]) => [name, prepare(name, swatches)]));
  function rampColor(colors3, L, threshold, strength) {
    let i = 0;
    while (i + 1 < colors3.length && L > colors3[i + 1].L) i++;
    const low = colors3[i], high = colors3[i + 1];
    if (!high || L <= low.L) return low.rgb;
    const upper3 = L - low.L > high.L - L;
    const base = upper3 ? high : low, other = upper3 ? low : high;
    if (!strength) return base.rgb;
    const delta = other.L - base.L, length2 = delta * delta;
    const dot = (L - base.L) * delta, ratio = dot / length2;
    const rank = upper3 ? 1 - threshold : threshold;
    return dot * ratio > 0.035 * length2 && ratio > 0.5 + (rank - 0.5) * strength ? other.rgb : base.rgb;
  }
  function paletteColor(table, point, r, g, b, threshold, strength, warm) {
    const { L, a, b: blue2 } = coordinates(point, r, g, b, table.grayscale);
    if (table.grayscale) return rampColor(table.colors, L, threshold, strength);
    let base, distance = Infinity;
    for (const color of warm ? table.warm : table.colors) {
      const d = (L - color.L) ** 2 + (a - color.a) ** 2 + (blue2 - color.b) ** 2;
      if (d < distance) {
        base = color;
        distance = d;
      }
    }
    if (!strength || !distance) return base.rgb;
    const dl = L - base.L, da = a - base.a, db = blue2 - base.b;
    let best = 0, choice = base;
    for (const pair of warm ? base.warmPairs : base.pairs) {
      const dot = dl * pair.L + da * pair.a + db * pair.b;
      if (dot <= 0) continue;
      const ratio = dot / pair.length2;
      const improvement = dot * ratio - 0.035 * pair.length2 - 0.075 * (pair.a ** 2 + pair.b ** 2);
      if (improvement > best) {
        best = improvement;
        const rank = pair.L > 0 ? threshold : 1 - threshold;
        choice = ratio > 0.5 + (rank - 0.5) * strength ? pair.other : base;
      }
    }
    return choice.rgb;
  }

  // rust/dither/bayer2.json
  var bayer2_default = [0, 2, 3, 1];

  // rust/dither/bayer4.json
  var bayer4_default = [
    0,
    8,
    2,
    10,
    12,
    4,
    14,
    6,
    3,
    11,
    1,
    9,
    15,
    7,
    13,
    5
  ];

  // rust/dither/psx.json
  var psx_default = [
    -4,
    0,
    -3,
    1,
    2,
    -2,
    3,
    -1,
    -3,
    1,
    -4,
    0,
    3,
    -1,
    2,
    -2
  ];

  // studio/core/pixel/post-patterns.js
  function blueRanks() {
    const count = 32 * 32, initial = 100;
    const mask = new Uint8Array(count), density = new Float64Array(count);
    const ranks = new Uint16Array(count);
    const kernel = Float64Array.from({ length: 32 }, (_, i) => Math.exp(-(Math.min(i, 32 - i) ** 2) / (2 * 1.6 ** 2)));
    function toggle(i) {
      const change = mask[i] ? -1 : 1;
      mask[i] ^= 1;
      for (let y = 0; y < 32; y++) {
        const row = change * kernel[y - (i >> 5) & 31];
        for (let x = 0; x < 32; x++) density[y * 32 + x] += row * kernel[x - i & 31];
      }
    }
    function extreme(occupied) {
      let best = -Infinity, index;
      for (let i = 0; i < count; i++) {
        if (mask[i] !== occupied) continue;
        const value = occupied ? density[i] : -density[i];
        if (value > best) {
          best = value;
          index = i;
        }
      }
      return index;
    }
    let seed = 1993;
    for (let i = 0; i < initial; ) {
      seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
      const index = seed >>> 22;
      if (!mask[index]) {
        toggle(index);
        i++;
      }
    }
    for (let i = 0; i < count; i++) {
      const cluster = extreme(1);
      toggle(cluster);
      const hole = extreme(0);
      toggle(hole);
      if (cluster === hole) break;
    }
    const start = mask.slice(), blur = density.slice();
    for (let rank = initial - 1; rank >= 0; rank--) {
      const i = extreme(1);
      ranks[i] = rank;
      toggle(i);
    }
    mask.set(start);
    density.set(blur);
    for (let rank = initial; rank < count; rank++) {
      const i = extreme(0);
      ranks[i] = rank;
      toggle(i);
    }
    return ranks;
  }
  var blue;
  var patterns = {
    bayer2: (x, y) => (bayer2_default[(y & 1) * 2 + (x & 1)] + 0.5) / 4,
    bayer: (x, y) => (bayer4_default[(y & 3) * 4 + (x & 3)] + 0.5) / 16,
    blue: (x, y) => ((blue ??= blueRanks())[(y & 31) * 32 + (x & 31)] + 0.5) / 1024
  };
  function psxOffset(x, y) {
    return psx_default[(y & 3) * 4 + (x & 3)];
  }

  // studio/core/pixel/pixel-options.js
  function pixelOptions(fx) {
    const { dither = "none", amount: amount2 = 100, contrast = 0, saturation = 0, alpha = 0, edges = 0 } = fx;
    const levels = fx.levels >= 2 ? fx.levels : dither === "none" ? 0 : 6;
    return { dither, amount: amount2, contrast, saturation, alpha, edges, levels };
  }
  function featureEmphasis(fx, features, width) {
    return features && fx.features ? fx.features / 100 * Math.min(1, 128 / width) : 0;
  }

  // studio/core/pixel/pixel-correction.js
  var clampChannel = (value) => Math.max(0, Math.min(255, value));
  var luminanceAt = (data, i) => 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  function toneCoefficients(contrast, saturation) {
    const gain2 = 1 + contrast / 100;
    const chroma = gain2 * (1 + saturation / 100);
    return { chroma, midpoint: 127.5 * (1 - gain2), luminanceWeight: gain2 - chroma };
  }
  function featureBias(level, ink3, lift, emphasis) {
    return emphasis * (ink3 * Math.min(0, 20 - level) + (lift ? Math.max(0, 60 + 172 * lift - level) : 0));
  }

  // studio/core/pixel/post-pixels.js
  function rgb555(value) {
    const bits = clampChannel(value) >> 3;
    return bits << 3 | bits >> 2;
  }
  function diffuse(row, next, far, j, error, across, below) {
    if (far) {
      row[j + 3] += error;
      if (across) row[j + 6] += error;
      next[j - 3] += error;
      next[j] += error;
      next[j + 3] += error;
      if (below) far[j] += error;
    } else {
      row[j + 3] += 7 * error;
      next[j - 3] += 3 * error;
      next[j] += 5 * error;
      next[j + 3] += error;
    }
  }
  function processPixels(imageData, fx = {}, depth, features) {
    const { width, height, data } = imageData;
    const { dither, amount: amount2, contrast, saturation, alpha, edges, levels } = pixelOptions(fx);
    const psx = dither === "psx";
    const palette3 = !psx && colorTables.get(fx.palette);
    const emphasis = featureEmphasis(fx, features, width);
    if (!palette3 && !levels && !contrast && !saturation && !alpha && !edges && !emphasis) return imageData;
    const step2 = levels ? 255 / (levels - 1) : 0;
    const pattern = Object.hasOwn(patterns, dither) && patterns[dither];
    const strength = amount2 / 100, edgeStrength = edges / 100;
    const masks = edges && contours(imageData, fx.depth ? depth : null, alpha || 1);
    const { chroma, midpoint, luminanceWeight } = toneCoefficients(contrast, saturation);
    const point = {};
    const atkinson = dither === "atkinson";
    const weight = strength * (atkinson ? 1 / 8 : dither === "floyd" ? 1 / 16 : 0);
    let row = weight && new Float32Array((width + 3) * 3);
    let next = weight && new Float32Array(row.length);
    let far = weight && atkinson && new Float32Array(row.length);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const pixel = y * width + x, i = 4 * pixel;
        if (alpha) data[i + 3] = data[i + 3] >= alpha ? 255 : 0;
        if (!data[i + 3]) continue;
        let protect = masks ? 1 - edgeStrength * masks.detail[pixel] : 1;
        const shade = masks ? edgeStrength * masks.shade[pixel] : 0;
        const tone = luminanceAt(data, i);
        let bias = midpoint + tone * luminanceWeight + shade;
        if (emphasis) {
          const ink3 = features.ink[pixel], lift = features.lift[pixel];
          bias += featureBias(tone * chroma + bias, ink3, lift, emphasis);
          protect *= 1 - emphasis * Math.min(1, 2 * (ink3 + lift));
        }
        const rank = pattern ? pattern(x, y) : 0.5;
        const amountHere = strength * protect;
        const j = (x + 1) * 3;
        const r = clampChannel(data[i] * chroma + bias + (row ? row[j] * protect : 0));
        const g = clampChannel(data[i + 1] * chroma + bias + (row ? row[j + 1] * protect : 0));
        const b = clampChannel(data[i + 2] * chroma + bias + (row ? row[j + 2] * protect : 0));
        if (palette3) {
          const warm = !palette3.grayscale && (data[i] - Math.max(data[i + 1], data[i + 2])) * chroma > 4;
          const color = paletteColor(palette3, point, r, g, b, rank, pattern ? amountHere : 0, warm);
          data[i] = color[0];
          data[i + 1] = color[1];
          data[i + 2] = color[2];
        } else if (psx) {
          const offset = Math.round(psxOffset(x, y) * amountHere);
          data[i] = rgb555(Math.round(r) + offset);
          data[i + 1] = rgb555(Math.round(g) + offset);
          data[i + 2] = rgb555(Math.round(b) + offset);
        } else {
          const offset = (rank - 0.5) * step2 * amountHere;
          data[i] = step2 ? Math.round((r + offset) / step2) * step2 : r;
          data[i + 1] = step2 ? Math.round((g + offset) / step2) * step2 : g;
          data[i + 2] = step2 ? Math.round((b + offset) / step2) * step2 : b;
        }
        if (weight) {
          const across = atkinson && x + 1 < width && data[i + 7] >= (alpha || 1);
          const below = atkinson && y + 1 < height && data[i + 4 * width + 3] >= (alpha || 1);
          const w = weight * protect;
          diffuse(row, next, far, j, (r - data[i]) * w, across, below);
          diffuse(row, next, far, j + 1, (g - data[i + 1]) * w, across, below);
          diffuse(row, next, far, j + 2, (b - data[i + 2]) * w, across, below);
        }
      }
      if (weight) {
        if (far) {
          [row, next, far] = [next, far, row];
          far.fill(0);
        } else {
          [row, next] = [next, row];
          next.fill(0);
        }
      }
    }
    return imageData;
  }

  // studio/render/wasm-instance.js
  function lazyWasm(load) {
    let backend;
    return function getBackend() {
      if (backend === void 0) {
        try {
          backend = new WebAssembly.Instance(new WebAssembly.Module(load())).exports;
        } catch {
          backend = null;
        }
      }
      return backend;
    };
  }

  // studio/render/wasm-guides.js
  function attachGuides(process, getBackend) {
    process.featureMap = (kinds, size3, samples) => {
      if (kinds instanceof Uint8Array && Number.isInteger(size3) && size3 > 0 && size3 <= 512 && Number.isInteger(samples) && samples > 0 && samples <= 7 && kinds.length === (size3 * samples) ** 2) {
        const backend = getBackend();
        const offset = backend?.reserve_kinds?.(kinds.length);
        if (offset) {
          new Uint8Array(backend.memory.buffer, offset, kinds.length).set(kinds);
          const output = backend.apply_features(size3, samples);
          if (output) {
            const count = size3 * size3;
            const values = new Float32Array(backend.memory.buffer, output, count * 3);
            const ink3 = new Float32Array(count), lift = new Float32Array(count), regions = new Uint8Array(count);
            for (let i = 0; i < count; i++) {
              ink3[i] = values[i * 3];
              lift[i] = values[i * 3 + 1];
              regions[i] = values[i * 3 + 2];
            }
            return { ink: ink3, lift, regions };
          }
        }
      }
      return featureMap(kinds, size3, samples);
    };
    process.stabilize = (source, output, regions, reference, strength, width) => {
      if (!strength) return;
      const { raw, printed, parts } = reference;
      const count = regions.length, bytes = count * 4;
      if (count <= 512 * 512 && Number.isInteger(width) && width > 0 && count % width === 0 && Number.isFinite(strength) && strength > 0 && strength <= 100 && parts.length === count && [source, output, raw, printed].every((data) => data.length === bytes) && [source, output, raw, printed, regions, parts].every((data) => data instanceof Uint8Array || data instanceof Uint8ClampedArray)) {
        const backend = getBackend();
        const offset = backend?.reserve_stability?.(count);
        const printedOffset = offset && backend.reserve(bytes);
        if (printedOffset) {
          const staging = new Uint8Array(backend.memory.buffer, offset, count * 14);
          staging.set(output);
          staging.set(source, bytes);
          staging.set(raw, bytes * 2);
          staging.set(regions, bytes * 3);
          staging.set(parts, bytes * 3 + count);
          new Uint8Array(backend.memory.buffer, printedOffset, bytes).set(printed);
          if (backend.apply_stability(width, strength)) {
            output.set(new Uint8Array(backend.memory.buffer, offset, bytes));
            return;
          }
        }
      }
      stabilize(source, output, regions, reference, strength, width);
    };
  }

  // studio/render/wasm-scenes.js
  var baseChannels = [
    ["brow", 11],
    ["worry", 22],
    ["asym", 15],
    ["lids", 9],
    ["gaze", 7],
    ["vertical", 8],
    ["smile", 14],
    ["open", 0],
    ["round", 1],
    ["cornerL", 16],
    ["cornerR", 17],
    ["tension", 24],
    ["teeth", 23],
    ["cheek", 13],
    ["tilt", 10]
  ];
  function decodePose(values, scene, time, actor) {
    const pose = Object.fromEntries(baseChannels.map(([key, i]) => [key, values[i]]));
    const elapsed = time - scene.activityAt;
    const timeline = scene.timeline;
    const active = timeline && elapsed >= 0 && (scene.loop || elapsed < timeline.duration) && !(scene.muted && scene.mode === "speech");
    let nod = false;
    if (active) {
      if (scene.mode === "typing") pose.nod = values[12];
      pose.seal = values[2];
      pose.jaw = values[3];
      if (scene.mode === "typing") {
        pose.bite = values[6];
        pose.tongue = values[5];
        pose.spread = values[4];
      } else {
        pose.spread = values[4];
        pose.tongue = values[5];
        pose.bite = values[6];
        const local = elapsed % timeline.duration;
        const cue = timeline.cues.find((cue2) => local < cue2.start + cue2.ms) ?? timeline.cues.at(-1);
        const index = Math.abs(Math.trunc(actor) || 0);
        nod = cue.boundary && cue.ms >= 150 && (cue.sentenceEnd || (cue.wordIndex + index) % (3 + index % 2) === 0);
        if (nod) pose.nod = values[12];
      }
    } else pose.jaw = values[3];
    pose.blink = values[19];
    const weights = scene.idleProfile.weights;
    if (scene.idle && weights.breath) pose.breath = values[18];
    if (scene.idle && (weights.nod || weights.echo) && !nod) pose.nod = values[12];
    pose.followYaw = values[20];
    pose.followPitch = values[21];
    if (values[27]) pose.hairSwing = [values[25], values[26]];
    return pose;
  }
  function attachScenes(process, getBackend) {
    process.prepareScene = (person, settings) => {
      const record = saveScene(settings).scene;
      const scene = createScene(record);
      const fallback = (timeMs, options2) => sampleFrame(person, scene, timeMs, options2);
      let disposed = false;
      const jsSampler = { sample(time, options2) {
        if (disposed) throw new Error("Scene sampler is disposed");
        return fallback(time, options2);
      }, dispose() {
        disposed = true;
      } };
      if (typeof TextEncoder === "undefined") return jsSampler;
      const backend = getBackend();
      if (!backend?.scene_input) return jsSampler;
      const text = new TextEncoder().encode([record.mood, record.reaction ?? "", record.text].join("\n"));
      const textOffset = backend.scene_text(text.length);
      if (!textOffset) return jsSampler;
      new Uint8Array(backend.memory.buffer, textOffset, text.length).set(text);
      const { phase, smile, lids, brow: brow3, asym, corner } = person.identity;
      const { spacing, snap, weights: w } = record.idleProfile;
      const mode = { idle: 0, speech: 1, typing: 2 }[record.mode];
      const input = backend.scene_input();
      new Float64Array(backend.memory.buffer, input, 36).set([
        phase,
        smile,
        lids,
        brow3,
        asym,
        corner,
        person.actorIndex ?? 0,
        mode,
        Number(record.language === "EN"),
        record.reactionAt,
        record.activityAt,
        record.energy,
        record.stress,
        record.intensity,
        record.trust,
        record.close,
        record.mask,
        Number(record.idle),
        Number(record.loop),
        Number(record.muted),
        ...record.aim ?? [0, 0],
        spacing,
        Number(snap),
        w.eyes,
        w.turn,
        w.blink,
        w.tilt,
        w.brow,
        w.breath,
        w.nod,
        w.echo,
        w.hair,
        Number(Boolean(record.aim))
      ]);
      let handle = backend.scene_prepare();
      if (!handle) return jsSampler;
      return {
        sample(timeMs, { stepMs = 0 } = {}) {
          if (!handle) throw new Error("Scene sampler is disposed");
          const result = backend.scene_sample(handle, timeMs, stepMs);
          if (!result) return fallback(timeMs, { stepMs });
          const values = new Float64Array(backend.memory.buffer, result, 28);
          return freezeFrame(person, timeMs, decodePose(values, scene, timeMs, person.actorIndex ?? 0));
        },
        dispose() {
          if (!handle) return;
          backend.scene_release(handle);
          handle = 0;
        }
      };
    };
    process.sampleScene = (person, settings, time, options2) => {
      const sampler = process.prepareScene(person, settings);
      try {
        return sampler.sample(time, options2);
      } finally {
        sampler.dispose();
      }
    };
  }

  // studio/render/lcd-backend.js
  var palettes2 = /* @__PURE__ */ new Map([["handheld", 0], ["ink", 1], ["mono", 2], ["tri3", 3]]);
  var patterns2 = /* @__PURE__ */ new Map([["none", 0], ["bayer2", 1], ["bayer", 2], ["blue", 3], ["floyd", 4], ["atkinson", 5]]);
  function withLcdBackend(load) {
    const getBackend = lazyWasm(load);
    let activePalette;
    function prepareColor(backend, name) {
      if (activePalette === name) return true;
      const offset = backend.swatches?.();
      if (!offset) return false;
      const { colors: colors3 } = colorTables.get(name);
      const bytes = new Uint8Array(backend.memory.buffer, offset, colors3.length * 3);
      colors3.forEach(({ rgb }, i) => bytes.set(rgb, 3 * i));
      if (!backend.prepare_color(colors3.length, Number(name !== "cga4"))) return false;
      activePalette = name;
      return true;
    }
    function process(image, fx = {}, depth, features) {
      const { width, height, data } = image;
      const { dither, amount: amount2, contrast, saturation, alpha, edges: edgeOption, levels } = pixelOptions(fx);
      const edges = edgeOption ?? 0;
      const palette3 = palettes2.get(fx.palette);
      const pattern = patterns2.get(dither);
      const monochrome = palette3 !== void 0 && pattern !== void 0;
      const color = palette3 === void 0 && pattern !== void 0 && colorTables.has(fx.palette);
      const psx = dither === "psx";
      const corrections = [contrast, saturation].every((value) => Number.isFinite(value) && Math.abs(value) <= 100) && Number.isInteger(alpha) && alpha >= 0 && alpha <= 255;
      const guided = Boolean(fx.edges || features && fx.features);
      const emphasis = featureEmphasis(fx, features, width);
      const useDepth = Boolean(edges && fx.depth && depth);
      const maskCompatible = !guided || width * height <= 512 * 512 && (!useDepth || depth instanceof Float32Array && depth.length === width * height) && Number.isFinite(edges) && edges >= 0 && edges <= 100 && emphasis >= 0 && emphasis <= 1 && (!emphasis || [features.ink, features.lift].every((p) => p instanceof Float32Array && p.length === width * height));
      const channelLevels = !monochrome && !color && !psx && pattern !== void 0 && Number.isInteger(levels) && levels <= 256 && (levels || contrast || saturation || alpha || guided);
      if ((monochrome || color || psx || channelLevels) && corrections && maskCompatible && Number.isInteger(amount2) && amount2 >= 0 && amount2 <= 100 && Number.isInteger(width) && width > 0 && Number.isInteger(height) && height > 0 && data instanceof Uint8ClampedArray && data.length === width * height * 4 && data.length <= 4096 * 4096 * 4) {
        const backend = getBackend();
        if (backend && (!color || prepareColor(backend, fx.palette))) {
          const offset = backend.reserve(data.length);
          const maskOffset = guided ? backend.reserve_mask?.(width * height) : 0;
          if (offset && (!guided || maskOffset)) {
            if (guided) {
              const mask = new Float32Array(backend.memory.buffer, maskOffset, data.length);
              for (let i = 0; i < width * height; i++) {
                mask[4 * i] = useDepth ? depth[i] : 0;
                mask[4 * i + 1] = 0;
                mask[4 * i + 2] = emphasis ? features.ink[i] : 0;
                mask[4 * i + 3] = emphasis ? features.lift[i] : 0;
              }
            }
            const tile = new Uint8Array(backend.memory.buffer, offset, data.length);
            tile.set(data);
            const corrections2 = [contrast, saturation, alpha, edges / 100, emphasis, Number(useDepth)];
            const success = psx ? backend.apply_psx?.(width, amount2, ...corrections2) : color ? backend.apply_color?.(width, amount2, pattern, ...corrections2) : channelLevels ? backend.apply_levels?.(width, amount2, levels, pattern, ...corrections2) : backend.apply_monochrome?.(width, amount2, palette3, pattern, ...corrections2);
            if (success) {
              data.set(new Uint8Array(backend.memory.buffer, offset, data.length));
              return image;
            }
          }
        }
      }
      return processPixels(image, fx, depth, features);
    }
    attachGuides(process, getBackend);
    attachScenes(process, getBackend);
    return process;
  }

  // studio/render/raster.js
  var processPixels2 = typeof __LCD_WASM__ === "undefined" ? processPixels : withLcdBackend(() => Uint8Array.from(atob(__LCD_WASM__), (c) => c.charCodeAt(0)));
  var prepareScene = processPixels2.prepareScene ?? ((person, settings) => {
    const scene = createScene(settings);
    let disposed = false;
    return { sample(time, options2) {
      if (disposed) throw new Error("Scene sampler is disposed");
      return sampleFrame(person, scene, time, options2);
    }, dispose() {
      disposed = true;
    } };
  });
  var sampleScene = processPixels2.sampleScene ?? ((person, settings, time, options2) => sampleFrame(person, createScene(settings), time, options2));
  var stabilize2 = processPixels2.stabilize ?? stabilize;
  var featureMap2 = processPixels2.featureMap ?? featureMap;
  function surface(size3) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size3;
    return canvas;
  }
  function raster(source, size3, fx = {}, readDepth, features) {
    const tile = surface(size3);
    const ctx = tile.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, size3, size3);
    if (Object.keys(fx).length) {
      const pixels = ctx.getImageData(0, 0, size3, size3);
      const depth = fx.depth && fx.edges && readDepth ? readDepth(size3) : void 0;
      processPixels2(pixels, fx, depth, features);
      ctx.putImageData(pixels, 0, 0);
    }
    return tile;
  }
  async function svgImage(snapshot) {
    const image = new Image();
    image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(snapshot);
    await image.decode();
    return image;
  }
  async function svgRaster(snapshot, size3, fx) {
    return raster(await svgImage(snapshot), size3, fx);
  }

  // studio/core/animation/frame-clock.js
  function frameTime(time, fps) {
    return time == null || !fps ? time : Math.floor(time * fps / 1e3 + 1e-9) * 1e3 / fps;
  }

  // studio/core/pixel/sheet-plan.js
  function sheetPlan({ duration, size: size3 = 128, frames = 48, fps = 0, fx = {} }) {
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isInteger(size3) || size3 < 16 || size3 > 512 || !Number.isInteger(fps) || fps < 0 || fps > 60) throw new RangeError("Invalid duration, resolution or FPS");
    const count = fps ? Math.ceil(duration * fps / 1e3) : frames;
    const columns = Math.ceil(Math.sqrt(count)), rows = Math.ceil(count / columns);
    if (!Number.isInteger(count) || count < 1 || count > 1200 || columns * size3 > 4096)
      throw new RangeError("Za duży arkusz. Zmniejsz rozdzielczość, czas lub FPS (limit 4096 px i 1200 klatek).");
    const interval = fps ? 1e3 / fps : duration / count;
    const meta = { duration, size: size3, columns, rows, interval, fps: fps || count * 1e3 / duration, fx: { ...fx }, frames: [] };
    for (let i = 0; i < count; i++) {
      const time = i * interval;
      meta.frames.push({ x: i % columns * size3, y: Math.floor(i / columns) * size3, time, duration: Math.min(interval, duration - time) });
    }
    return meta;
  }

  // studio/postfx.js
  async function bakeSheet(meta, render, progress = () => {
  }, signal) {
    const canvas = surface(meta.size * meta.columns);
    canvas.height = meta.size * meta.rows;
    const context = canvas.getContext("2d");
    let batch = performance.now();
    for (const [i, cell] of meta.frames.entries()) {
      signal?.throwIfAborted();
      const tile = await render(cell.time);
      context.drawImage(tile, cell.x, cell.y, meta.size, meta.size);
      progress(i + 1, meta.frames.length);
      if (performance.now() - batch > 35) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        batch = performance.now();
      }
    }
    signal?.throwIfAborted();
    const png = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!png) throw Error("PNG encoding failed");
    return { canvas, png, meta };
  }

  // studio/render/portrait-light.js
  var clamp5 = (value, min, max) => Math.min(max, Math.max(min, value));
  function decode(channel) {
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }
  function encode(channel) {
    const c = clamp5(channel, 0, 0.985);
    return c <= 31308e-7 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
  }
  function luminance([r, g, b]) {
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function asHex(channels4) {
    return `#${channels4.map((channel) => Math.round(encode(channel) * 255).toString(16).padStart(2, "0")).join("")}`;
  }
  function linearSkin(encoded2, light) {
    const exposure = 2 ** light.exposure;
    const warmth = light.warmth;
    const temperature = [1 + warmth * 0.18, 1 + warmth * 0.016, 1 - warmth * 0.23];
    return encoded2.map((channel, i) => decode(channel) * exposure * temperature[i]);
  }
  function palette(hex, light) {
    if (typeof hex !== "string" || !/^#[\da-f]{6}$/i.test(hex)) throw new TypeError("hex must be a six-digit sRGB color");
    const original = hex.toLowerCase();
    if (light.power === 0) return { lit: original, mid: original, shade: original, bounce: original };
    const encoded2 = original.slice(1).match(/../g).map((part) => parseInt(part, 16) / 255);
    const base = linearSkin(encoded2, light);
    const baseLuminance = Math.max(1e-8, luminance(base));
    const requestedLit = 1 + light.power * (0.34 - 0.06 * light.softness) * (1 - 0.08 * light.fill);
    const litCap = 0.985 / Math.max(...base);
    const litFactor = Math.min(requestedLit, litCap);
    const lit = base.map((channel) => channel * litFactor);
    const litLuminance = luminance(lit);
    const targetRatio = 1 + light.power * (1.55 - light.softness * 0.26 - light.fill * 0.6);
    const shadeFactor = Math.min(litLuminance / (baseLuminance * targetRatio), 0.985 / Math.max(...base));
    const shade = base.map((channel) => channel * shadeFactor);
    const midFactor = Math.min(1, (litFactor + shadeFactor) * 0.55);
    const mid = base.map((channel) => channel * midFactor);
    const bounceFactor = shadeFactor + (litFactor - shadeFactor) * (0.17 * light.fill + 0.83 * light.rim);
    const bounce = base.map((channel) => channel * bounceFactor);
    return { lit: asHex(lit), mid: asHex(mid), shade: asHex(shade), bounce: asHex(bounce) };
  }
  function lightAngles({ direction, elevation, fill, rayDepth = 0.6 }) {
    const horizontal = Math.hypot(direction, rayDepth);
    return {
      azimuth: Math.atan2(direction, rayDepth) * 180 / Math.PI,
      elevation: Math.atan2(elevation, horizontal) * 180 / Math.PI,
      fill
    };
  }
  function lightVector(azimuth, elevation) {
    const a = azimuth * Math.PI / 180, b = elevation * Math.PI / 180;
    return [Math.sin(a) * Math.cos(b), -Math.sin(b), Math.cos(a) * Math.cos(b)];
  }

  // studio/render/svg/light-projection.js
  function lightAxis(cx, cy, dx, dy, span) {
    const magnitude = Math.hypot(dx, dy);
    const radius = span / Math.max(1e-3, Math.min(1, magnitude));
    const x = magnitude ? dx * radius / magnitude : 0;
    const y = magnitude ? dy * radius / magnitude : -radius;
    return [cx + x, cy + y, cx - x, cy - y];
  }
  function projectedStyle(style, view) {
    const { light } = style;
    const { azimuth, elevation, fill } = { ...lightAngles(light), ...view };
    const [x, y, z] = lightVector(azimuth, elevation);
    const scale = Math.min(1 / Math.max(1e-3, Math.abs(x), Math.abs(y)), 0.6 / Math.max(0.05, z));
    const strength = Math.min(1, Math.max(0, 1 + z * 2));
    return {
      ...style,
      relief: view.shadows === false && style.relief === "cast" ? "surface" : style.relief,
      light: {
        ...light,
        direction: x * scale,
        elevation: -y * scale,
        rayDepth: Math.max(0.05, z * scale),
        power: light.power * strength,
        fill
      }
    };
  }

  // studio/core/animation/human-expression.js
  var clamp6 = (t) => Math.max(0, Math.min(1, t));
  var bell = (t) => Math.exp(-t * t);
  var smooth3 = (t) => clamp6(t) ** 2 * (3 - 2 * clamp6(t));
  var closedBlink = 0.987;
  function cheekAction(pose, sign) {
    const smile = Math.max(-1, Math.min(1, (Number(pose.smile) || 0) / 100));
    const unit4 = (value) => clamp6((Number(value) || 0) / 100);
    const signedUnit = (value) => Math.max(-1, Math.min(1, (Number(value) || 0) / 100));
    const side = sign < 0 ? "L" : "R";
    const cheek = unit4(pose["cheek" + side] ?? pose.cheek);
    const corner = signedUnit(pose["corner" + side]);
    const positiveSmile = Math.max(0, smile), frown = Math.max(0, -smile);
    return {
      cheek,
      corner,
      drive: clamp6(0.58 * cheek + 0.23 * positiveSmile + 0.36 * Math.max(0, corner)),
      frown: clamp6(0.24 * frown + 0.14 * Math.max(0, -corner)),
      cheekLift: clamp6(0.72 * cheek + 0.2 * positiveSmile + 0.3 * Math.max(0, corner) - 0.18 * frown)
    };
  }
  function lidSlope(person, sign) {
    const traits = person.anatomy ?? person.identity;
    const slope = traits.eyeSlope ?? 1.8 + 3.8 * Math.sin(person.identity.phase * 2 * Math.PI);
    return 1.95 + (slope - 1.8) * 2.1 / 3.8 + traits.eyeSkew * sign * 0.18;
  }
  function lidBounds(person, pose, sign, cy, follow, blink, cheekLift) {
    const { lidSkew, eyeSize } = person.anatomy ?? person.identity;
    const slope = lidSlope(person, sign);
    const cheek = clamp6(Math.max((pose.smile ?? 0) / 100, cheekLift));
    const size3 = (eyeSize ?? person.face.eye.size) * (person.gender === "female" ? 1.09 : 1);
    const opening = Math.min(1.52, Math.max(0.15, 1 + ((pose.lids ?? 0) + lidSkew * sign) / 125)) * size3;
    const squint = cheek * smooth3((1 - opening) / 0.65);
    const closure2 = clamp6(blink / closedBlink);
    return function bounds2(t) {
      const w = Math.max(0, 1 - t * t);
      const seam = cy + 1.6 - t * slope + 1.5 * bell((t + 0.86) / 0.13) - 4.5 * squint * w * (1 + 0.25 * t);
      const aperture2 = opening * w ** (0.32 * squint);
      const innerNotch = 1 - 0.4 * bell((t + 0.81) / 0.14);
      const upper3 = seam - 12.18 * aperture2 * w ** 0.84 * (1 - 0.26 * t) * innerNotch + follow * w * 0.34;
      const lower3 = seam + (8.15 - 3 * cheek) * aperture2 * w ** 0.95 * (1 + 0.26 * t) + follow * w * 0.19;
      const gap = Math.max(0, lower3 - upper3);
      const closed = upper3 + 0.76 * gap;
      return [closed - 0.76 * gap * (1 - closure2), closed + 0.24 * gap * (1 - closure2)];
    };
  }

  // studio/render/light-presets.js
  var LIGHTS = Object.freeze({
    flat: Object.freeze({ power: 0, direction: 0, elevation: 0, softness: 1, fill: 1, warmth: 0, exposure: 0, rim: 0, contact: 0, sheen: 0 }),
    studio: Object.freeze({ power: 0.58, direction: -0.15, elevation: 0.42, softness: 0.78, fill: 0.76, warmth: 0.08, exposure: 0, rim: 0.2, contact: 0.28, sheen: 0.16 }),
    window: Object.freeze({ power: 0.85, direction: -0.62, elevation: 0.55, softness: 0.48, fill: 0.4, warmth: 0.12, exposure: -0.04, rim: 0.1, contact: 0.54, sheen: 0.18 }),
    autumn: Object.freeze({ power: 0.72, direction: -0.66, elevation: 0.28, softness: 0.4, fill: 0.25, warmth: 0.72, exposure: -0.08, rim: 0.2, contact: 0.48, sheen: 0.26 }),
    monitor: Object.freeze({ power: 0.69, direction: 0.2, elevation: -0.68, softness: 0.82, fill: 0.68, warmth: -0.92, exposure: -0.24, rim: 0, contact: 0.16, sheen: 0.05 }),
    lamp: Object.freeze({ power: 0.64, direction: 0.68, elevation: 0.2, softness: 0.56, fill: 0.32, warmth: 0.78, exposure: -0.16, rim: 0.18, contact: 0.5, sheen: 0.38 }),
    fluorescent: Object.freeze({ power: 0.48, direction: 0.12, elevation: 0.82, softness: 0.66, fill: 0.48, warmth: -0.52, exposure: 0.04, rim: 0.08, contact: 0.42, sheen: 0.1 }),
    evening: Object.freeze({ power: 0.62, direction: -0.35, elevation: -0.32, softness: 0.64, fill: 0.22, warmth: 0.42, exposure: -0.36, rim: 0.28, contact: 0.38, sheen: 0.08 }),
    cinematic: Object.freeze({ power: 0.9, direction: -0.72, elevation: 0.34, softness: 0.28, fill: 0.28, warmth: 0.16, exposure: -0.12, rim: 0.56, contact: 0.7, sheen: 0.44 })
  });

  // studio/render/style-presets.js
  var DEFAULTS = Object.freeze({
    skinDetail: 0,
    eyeDetail: 0,
    strands: 0,
    relief: "paint",
    outlines: true,
    outline: 1,
    eyes: 1,
    mouth: 1,
    blush: 1,
    creases: 0,
    shadow: 0,
    saturation: 1,
    contrast: 1,
    grain: 0,
    ink: "#382622",
    eyeShape: "classic",
    jaw: 1,
    nose: 1,
    eyelid: 0,
    lips: 0,
    hairDetail: 0,
    light: LIGHTS.flat
  });
  var styles = {
    classic: Object.freeze({ ...DEFAULTS }),
    editorial: Object.freeze({
      ...DEFAULTS,
      outline: 1.18,
      eyes: 0.93,
      mouth: 0.96,
      blush: 0.48,
      creases: 0.28,
      shadow: 0.48,
      saturation: 0.84,
      contrast: 1.14,
      grain: 0.06,
      ink: "#29252b",
      eyeShape: "angular",
      jaw: 1.12,
      nose: 0.87,
      eyelid: 0.45,
      lips: 0.5,
      hairDetail: 0.5,
      light: LIGHTS.studio
    }),
    painted: Object.freeze({
      ...DEFAULTS,
      outline: 1.12,
      eyes: 0.96,
      mouth: 1.02,
      blush: 0.62,
      creases: 0.42,
      shadow: 0.32,
      saturation: 0.78,
      contrast: 1.04,
      grain: 0.18,
      ink: "#352d2b",
      eyeShape: "classic",
      jaw: 0.94,
      nose: 1.08,
      eyelid: 0.7,
      lips: 0.75,
      hairDetail: 0.85,
      light: LIGHTS.window
    })
  };
  var PRESETS = Object.freeze({
    ...styles,
    natural: Object.freeze({
      ...styles.painted,
      outlines: false,
      relief: "cast",
      skinDetail: 0.9,
      eyeDetail: 0.85,
      strands: 0.9
    })
  });

  // studio/render/portrait-styles.js
  var LIGHT_FIELDS = [
    ["direction", -1, 1],
    ["elevation", -1, 1],
    ["power", 0, 1],
    ["softness", 0, 1],
    ["fill", 0, 1],
    ["rim", 0, 1],
    ["warmth", -1, 1],
    ["exposure", -1, 1],
    ["contact", 0, 1],
    ["sheen", 0, 1]
  ];
  var MATERIAL_FIELDS = [
    ["skinDetail", 0, 1],
    ["eyeDetail", 0, 1],
    ["strands", 0, 1]
  ];
  var FIELDS = [
    ["outline", 0.65, 1.55],
    ["eyes", 0.85, 1.2],
    ["mouth", 0.85, 1.2],
    ["blush", 0, 1.8],
    ["creases", 0, 1],
    ["shadow", 0, 1],
    ["saturation", 0.5, 1.4],
    ["contrast", 0.75, 1.4],
    ["grain", 0, 1],
    ["jaw", 0.85, 1.15],
    ["nose", 0.8, 1.2],
    ["eyelid", 0, 1],
    ["lips", 0, 1],
    ["hairDetail", 0, 1]
  ];
  function validateStyle(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw new TypeError("Style must be a JSON object");
    }
    const expected = Object.keys(DEFAULTS);
    if (Object.keys(input).length !== expected.length || expected.some((key) => !Object.hasOwn(input, key))) {
      throw new TypeError("Style must contain every supported field exactly once");
    }
    if (!input.light || typeof input.light !== "object" || Array.isArray(input.light) || Object.keys(input.light).length !== LIGHT_FIELDS.length) throw new TypeError("Invalid light settings");
    const style = { light: {} };
    for (const [key, min, max] of [...FIELDS, ...MATERIAL_FIELDS, ...LIGHT_FIELDS]) {
      const lightField = Object.hasOwn(LIGHTS.flat, key);
      const value = (lightField ? input.light : input)[key];
      if (typeof value !== "number") {
        throw new TypeError(`${key} must be a number`);
      }
      if (!Number.isFinite(value) || value < min || value > max) {
        throw new RangeError(`${key} must be a finite number between ${min} and ${max}`);
      }
      (lightField ? style.light : style)[key] = value;
    }
    if (typeof input.ink !== "string" || !/^#[\da-fA-F]{6}$/.test(input.ink)) {
      throw new TypeError("ink must be a six-digit hexadecimal color");
    }
    if (input.eyeShape !== "classic" && input.eyeShape !== "angular") {
      throw new TypeError('eyeShape must be "classic" or "angular"');
    }
    if (typeof input.outlines !== "boolean") throw new TypeError("outlines must be boolean");
    if (!["paint", "surface", "cast"].includes(input.relief)) throw new TypeError("Invalid skin relief");
    style.relief = input.relief;
    style.outlines = input.outlines;
    style.ink = input.ink.toLowerCase();
    style.eyeShape = input.eyeShape;
    return style;
  }

  // studio/render/svg/portrait-eye.js
  var clamp7 = (value, min, max) => Math.min(max, Math.max(min, value));
  function stops(create, gradient2, values) {
    gradient2.replaceChildren(...values.map(([offset, color, opacity]) => create("stop", {
      offset: `${offset}%`,
      "stop-color": color,
      "stop-opacity": opacity
    })));
  }
  function addEyeDetail({ eye: eye2, person, id, create, layer: layer2, defs }) {
    const [clipPath, sclera3] = eye2.paths;
    const apertureClip = `url(#${clipPath.parentElement.id})`;
    const detail = layer2(create("g", { "pointer-events": "none", opacity: 0, "clip-path": apertureClip }), "eye-anatomy");
    const scleraShape = create("path", {
      d: "",
      fill: `url(#${id}-sclera-volume)`,
      "clip-path": apertureClip
    });
    const upperContact = create("path", {
      d: "",
      fill: "none",
      stroke: "#77534b",
      "stroke-width": 3.2,
      "stroke-linecap": "round",
      opacity: 0.14,
      "clip-path": apertureClip
    });
    const lowerRimClip = create("clipPath", { id: `${id}-lower-rim` });
    lowerRimClip.append(create("rect", { x: -50, y: 2, width: 100, height: 80 }));
    defs.append(lowerRimClip);
    const lowerWet = create("path", {
      d: "",
      fill: "none",
      stroke: "#f3d8d1",
      "stroke-width": 1.45,
      "stroke-linecap": "round",
      opacity: 0.5,
      "clip-path": `url(#${id}-lower-rim)`
    });
    const tearDuct = create("path", {
      d: "",
      fill: "#bd746d",
      stroke: "#a7645e",
      "stroke-width": 0.65,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      opacity: 0.48
    });
    detail.append(scleraShape, upperContact, lowerWet, tearDuct);
    sclera3.after(detail);
    const volume = create("radialGradient", {
      id: `${id}-sclera-volume`,
      r: ".62"
    });
    defs.append(volume);
    const iris3 = eye2.iris;
    const irisBase = iris3.firstElementChild;
    const pupil3 = irisBase.nextElementSibling;
    const pupilBias = (randomSource("pupil/" + person.identity.phase)() - 0.5) * 1.4;
    const irisDetail = layer2(create("g", { "pointer-events": "none" }), "iris-fibers");
    const rng = randomSource(`iris/${person.identity.phase}/${eye2.sign}`);
    const fiberD = [[], []];
    const fiberCount = 22;
    for (let i = 0; i < fiberCount; i++) {
      const angle = i / fiberCount * Math.PI * 2 + (rng() - 0.5) * 0.17;
      const inner = 8.45 + rng() * 0.8;
      const outer = 11.25 + rng() * 1.1;
      const bend = (rng() - 0.5) * 0.75;
      const x1 = Math.cos(angle) * inner;
      const y1 = Math.sin(angle) * inner;
      const x2 = Math.cos(angle + bend * 0.035) * outer;
      const y2 = Math.sin(angle + bend * 0.035) * outer;
      fiberD[i % 3 === 0 ? 0 : 1].push(
        `M${x1.toFixed(2)} ${y1.toFixed(2)} Q${((x1 + x2) / 2 + bend).toFixed(2)} ${((y1 + y2) / 2 - bend).toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`
      );
    }
    const fibers = fiberD.map((paths, i) => create("path", {
      d: paths.join(" "),
      fill: "none",
      stroke: i ? "#241b19" : "#ead1a0",
      "stroke-width": i ? 0.78 : 0.92,
      "stroke-linecap": "round",
      opacity: i ? 0.4 : 0.54
    }));
    const limbalRing = create("circle", {
      r: 12.35,
      fill: "none",
      stroke: "#241a18",
      "stroke-width": 1.24,
      opacity: 0.72
    });
    irisDetail.append(limbalRing, ...fibers);
    irisBase.after(irisDetail);
    let strength = 0, lastOpening, lastBlink;
    function setStyle(style) {
      const light = style.light;
      strength = style.eyeDetail * light.power;
      lastBlink = void 0;
      const brightness = clamp7(light.power * 2 ** light.exposure * (0.7 + 0.3 * light.fill), 0, 1);
      pupil3.setAttribute("r", 8 + strength * (pupilBias + 1.35 - brightness * 3.6));
      if (!strength) return;
      volume.setAttribute("fx", 0.5 + light.direction * 0.25);
      volume.setAttribute("fy", 0.5 - light.elevation * 0.2);
      stops(create, volume, [
        [0, "#fffdf9", 0.06],
        [47, "#fffdf9", 0.015],
        [80, "#9d7874", 0.23],
        [100, "#764a46", 0.49]
      ]);
      lowerWet.setAttribute("stroke", light.warmth < 0 ? "#eef6ff" : "#ffede0");
      upperContact.setAttribute("opacity", 0.25 + 0.22 * light.contact);
      const sign = eye2.sign;
      const inner = -sign * 30 * person.identity.eyeWidth * style.eyes;
      tearDuct.setAttribute("d", `M${inner} 2q${sign * 6} -4 ${sign * 7} 1l${-sign * 1} 3Z`);
    }
    function draw(_pose, blink = 0) {
      if (blink !== lastBlink) {
        const opacity = strength * (1 - clamp7(blink, 0, 1));
        detail.setAttribute("opacity", opacity);
        irisDetail.setAttribute("opacity", opacity);
        lastBlink = blink;
      }
      if (!strength) return;
      const aperture2 = sclera3.getAttribute("d");
      if (lastOpening === aperture2) return;
      lastOpening = aperture2;
      scleraShape.setAttribute("d", aperture2);
      lowerWet.setAttribute("d", aperture2);
      upperContact.setAttribute("d", eye2.paths[2].getAttribute("d"));
    }
    return { setStyle, draw };
  }
  var eyeAnchors = [{ x: 140, y: 310 }, { x: 260, y: 310 }];
  function eyePaths(person, pose, style, sign, width, follow, blink, cheekLift) {
    const bounds2 = lidBounds(person, pose, sign, 0, follow, blink, cheekLift);
    const upper3 = [], lower3 = [];
    const count = style.eyeShape === "angular" ? 4 : 24;
    const scale = style.eyes / PRESETS.natural.eyes;
    for (let i = 0; i <= count; i++) {
      const t = -Math.cos(i * Math.PI / count);
      const [a, b] = bounds2(t);
      const x = (sign * width * t).toFixed(2);
      upper3.push(x + " " + (a * scale).toFixed(2));
      lower3.push(x + " " + (b * scale).toFixed(2));
    }
    return ["M" + upper3.join("L"), "L" + lower3.reverse().join("L") + "Z"];
  }
  function addRigEyes({ svg, person, id, left, right, browL, browR, create, layer: layer2, replace }) {
    const { spacing, eyeY, eyeSkew, eyeWidth } = person.identity;
    const blush = create("radialGradient", { id: id + "-blush" });
    blush.append(
      create("stop", { offset: 0, "stop-color": "#bd483c" }),
      create("stop", { offset: 1, "stop-color": "#bd483c", "stop-opacity": 0 })
    );
    svg.prepend(blush);
    return [left, right].map((node, i) => {
      const sign = i ? 1 : -1;
      const base = eyeAnchors[i];
      const dx = sign * spacing;
      const dy = eyeY + sign * eyeSkew;
      const anchor = { x: base.x + dx, y: base.y + dy };
      const side = i ? "right" : "left";
      const eye2 = replace(node, `eye-${side}`, anchor);
      const cheek = layer2(create("ellipse", {
        cx: base.x + sign * 26 * eyeWidth + dx,
        cy: 369 + dy,
        rx: 43,
        ry: 26,
        fill: "url(#" + blush.id + ")"
      }), `cheek-${side}`);
      const lid = layer2(create("g"), `lid-${side}`);
      lid.setAttribute("transform", `translate(${anchor.x} ${anchor.y})`);
      eye2.append(cheek, lid);
      const lidClip = `${id}-lid-${i}`;
      lid.innerHTML = `<clipPath id="${lidClip}"><path/></clipPath>
      <path fill="#fff9ee"/><g clip-path="url(#${lidClip})"><g><circle r="13" fill="#50392d"/>
      <circle r="8" fill="#211e20"/><circle cx="-4" cy="-4" r="3" fill="white"/></g></g>
      <path fill="none" stroke="#382622" stroke-linecap="round" stroke-width="5"/>`;
      const brow3 = i ? browR : browL;
      const wrapper = layer2(create("g"), `brow-${side}`, { x: anchor.x, y: 270 + dy });
      brow3.before(wrapper);
      wrapper.append(brow3);
      const iris3 = layer2(lid.querySelector("g").firstElementChild, `iris-${side}`);
      if (person.irisColor) iris3.firstElementChild.setAttribute("fill", person.irisColor);
      const browWidth = `translate(${base.x} 0) scale(${eyeWidth} 1) translate(${-base.x} 0)`;
      return { anchor, base, dx, dy, sign, browWidth, cheek, wrapper, lid, iris: iris3, paths: lid.querySelectorAll("path") };
    });
  }
  function drawRigEyes(eyes2, person, pose, style, blink) {
    const { eyeWidth } = person.identity;
    const { gaze = 0, vertical = 0, cheek = 0, brow: brow3 = 0, asym = 0, worry = 0, smile = 0, open = 0 } = pose;
    const [tx, ty, tz] = pose.target ?? [];
    const aimX = pose.target ? clamp7((tx - 200) / ((tz - 110) * 385e-5), -100, 100) : gaze;
    const aimY = pose.target ? clamp7((ty - 308) / ((tz - 110) * 265e-5), -100, 100) : vertical;
    for (const eye2 of eyes2) {
      const { sign, base, dx, dy } = eye2;
      const sideCheek = pose[sign < 0 ? "cheekL" : "cheekR"] ?? cheek;
      const liftCheek = Math.max(0, sideCheek) + 0.35 * Math.max(0, pose[sign < 0 ? "cornerL" : "cornerR"] ?? 0);
      const { cheekLift } = cheekAction(pose, sign);
      const [upper3, lower3] = eyePaths(person, pose, style, sign, 30 * eyeWidth * style.eyes, aimY * 0.1, blink, cheekLift);
      const outline = upper3 + " " + lower3;
      eye2.paths[0].setAttribute("d", outline);
      eye2.paths[1].setAttribute("d", outline);
      eye2.paths[2].setAttribute("d", upper3);
      eye2.iris.setAttribute("transform", `translate(${aimX * 0.14} ${aimY * 0.1 - 1.6}) scale(${style.eyes})`);
      eye2.cheek.setAttribute("cy", 369 + dy - liftCheek * 0.055 - Math.max(0, smile) * 0.11 + open * 0.025);
      eye2.cheek.setAttribute("opacity", clamp7((sideCheek * 4e-3 + (style.relief === "paint" ? 0 : 0.12 * style.light.power)) * style.blush, 0, 1));
      const lift = brow3 * 0.2 + sign * asym * 0.14;
      const squeeze = Math.max(0, -worry) * 0.075;
      eye2.wrapper.setAttribute("transform", `translate(${dx - sign * squeeze} ${dy - lift}) rotate(${sign * worry * 0.2} ${base.x} 270) ${eye2.browWidth}`);
    }
  }

  // studio/render/svg/rig-updates.js
  var classic = PRESETS.classic;
  var clamp8 = (value, min, max) => Math.min(max, Math.max(min, value));
  function rigUpdates({
    person,
    svg,
    head,
    headAnchor,
    hairBack,
    shirt,
    neck,
    eyes: eyes2,
    creases: { fore, frown, squint, folds },
    grain,
    contours: contours2,
    strokeNodes,
    moveJaw,
    applyStyle,
    fitBeard,
    drawDetails,
    shading,
    materials: materials2,
    lightGlasses
  }) {
    const { jawWidth, noseX, noseY, noseWidth, mouthY, mouthWidth } = person.identity;
    const movableBack = ["long", "waves", "bob", "ponytail"].includes(person.cut ?? person.hair);
    let style = classic;
    let lastPose;
    let lastBlink, lastPlaying;
    let lastBreath;
    function draw(pose, blink = 0, playing = false) {
      lastPlaying = playing;
      lastPose = pose;
      lastBlink = blink;
      const {
        tilt = 0,
        nod = 0,
        lids = 0,
        cheek = 0,
        brow: brow3 = 0,
        worry = 0,
        smile = 0,
        open = 0
      } = pose;
      const headTransform = `translate(0 ${nod}) rotate(${tilt * 0.075} ${headAnchor.x} ${headAnchor.y})`;
      head.setAttribute("transform", headTransform);
      const swing = movableBack ? pose.hairSwing?.[0] : 0;
      const lag = swing ? " translate(0 200) skewX(" + -swing * 24 + ") translate(0 -200)" : "";
      hairBack?.setAttribute("transform", headTransform + lag);
      const breath = clamp8(pose.breath ?? 0, -3, 3);
      if (breath !== lastBreath) {
        if (breath) {
          shirt.setAttribute("transform", `translate(0 ${breath})`);
          neck.setAttribute("transform", `translate(0 ${breath * 0.35})`);
        } else {
          shirt.removeAttribute("transform");
          neck.removeAttribute("transform");
        }
        lastBreath = breath;
      }
      drawRigEyes(eyes2, person, pose, style, blink);
      const jaw = clamp8(pose.jaw ?? open, 0, 100);
      moveJaw(style.jaw * jawWidth, jaw);
      fitBeard?.(style.mouth, pose);
      drawDetails(pose, style, blink);
      shading.draw(pose, blink, playing);
      materials2.draw(pose, blink);
      const foldShift = (noseY + mouthY) * 0.5 + jaw * 0.045 - smile * 0.04;
      folds.setAttribute("transform", `translate(${200 + noseX * 0.5} ${foldShift}) scale(${(mouthWidth + noseWidth) * 0.5} 1) translate(-200 0)`);
      const opacity = (value) => style.creases * clamp8(value / 100, 0, 0.8);
      fore.setAttribute("opacity", opacity(brow3));
      frown.setAttribute("opacity", opacity(-worry - Math.min(0, brow3) * 0.6));
      squint.setAttribute("opacity", opacity(cheek * 0.7 + Math.max(0, -lids) * 0.4 + blink * 24));
      folds.setAttribute("opacity", opacity(smile * 0.72 + cheek * 0.24));
    }
    function setColorFilter() {
      svg.style.filter = style.saturation === 1 && style.contrast === 1 ? "" : `saturate(${style.saturation}) contrast(${style.contrast})`;
    }
    draw.setStyle = (next) => {
      const changedFilter = style.saturation !== next.saturation || style.contrast !== next.contrast;
      const filterOnly = changedFilter && Object.keys({ ...style, ...next }).every((key) => key === "saturation" || key === "contrast" || style[key] === next[key]);
      style = next;
      if (filterOnly) {
        setColorFilter();
        return;
      }
      svg.dataset.outlines = style.outlines ? "on" : "off";
      for (const { node, opacity } of contours2) {
        if (!style.outlines) node.setAttribute("stroke-opacity", 0);
        else if (opacity === null) node.removeAttribute("stroke-opacity");
        else node.setAttribute("stroke-opacity", opacity);
      }
      for (const { node, width, ink: ink3 } of strokeNodes) {
        if (Number.isFinite(width)) node.setAttribute("stroke-width", width * style.outline);
        node.setAttribute("stroke", !style.outlines || style.ink === classic.ink ? ink3 : style.ink);
      }
      applyStyle(style);
      for (const eye2 of eyes2) {
        const amount2 = style.eyeDetail * style.light.power;
        eye2.paths[2].setAttribute("stroke-width", (5 - 1.6 * amount2) * style.outline);
        eye2.paths[2].setAttribute("stroke-opacity", 1 - 0.25 * amount2);
      }
      lightGlasses?.(style.light);
      shading.setStyle(style);
      materials2.setStyle(style);
      grain.setAttribute("opacity", style.grain * 0.26);
      setColorFilter();
      if (lastPose) draw(lastPose, lastBlink, lastPlaying);
    };
    draw.setStyle(style);
    draw({});
    return draw;
  }

  // studio/core/character/human-anatomy.js
  var clamp9 = (t) => Math.min(1, Math.max(0, t));
  function anatomyFor(person) {
    const identity = person.identity, face = person.face;
    const rng = randomSource("planes/" + identity.phase);
    const delicate = person.gender === "female" ? 1 : 0;
    const square = face.head.id === "head13" ? 1 : face.head.id === "head17" ? -1 : 0;
    const fat = face.fatness - 0.46;
    const cranialShape = 2 * rng() - 1;
    const jawShape = clamp9((0.62 * cranialShape + 0.78 * (2 * rng() - 1) + 1) / 2) * 2 - 1;
    const cheekShape = clamp9((0.55 * cranialShape + 0.84 * (2 * rng() - 1) + 1) / 2) * 2 - 1;
    const midfaceShape = clamp9((0.52 * cranialShape + 0.85 * (2 * rng() - 1) + 1) / 2) * 2 - 1;
    const chinShape = 0.58 * jawShape + 0.42 * cranialShape;
    const skullWidth = 0.974 + 0.074 * cranialShape + fat * 0.108 - 0.012 * delicate;
    const chinScale = 0.94 + 0.13 * chinShape;
    const cheekWidth = 0.011 + 0.024 * (0.5 + 0.5 * cheekShape), templeWidth = 0.014 + 0.018 * (0.5 + 0.5 * cranialShape);
    const jawAngle = 0.04 * jawShape;
    const faceLength = (rng() - 0.5) * 21 - 14 * delicate;
    const noseProjection = 0.93 + 0.085 * midfaceShape - 0.09 * delicate;
    const midfaceProjection = 3.5 + 2.7 * (0.5 + 0.5 * midfaceShape);
    const chinProjection = 3 + 4.5 * (0.5 + 0.5 * chinShape);
    const occiputShape = 0.045 * cranialShape;
    const bridgeSpan = 14 + 6 * rng();
    const eyeSpacing = identity.spacing * 0.7 + cranialShape * 3.2;
    const orbitalDepth = 9 + 4 * rng() - delicate * 1.4;
    const jawSoftness = 0.041 * square - 0.069 * delicate;
    const bridgeHeight = 22 + 8 * rng(), cheekHeight = 5 + 4 * rng(), cant = (rng() - 0.5) * 5;
    const brow3 = rng(), root = rng(), arch = rng(), rimSlope = 0.23 + 0.08 * rng();
    const wide = face.nose.id === "nose3", noseSize = face.nose.size;
    const noseWidth = (wide ? 1.17 : 0.96) * (0.42 + 0.65 * noseSize) * identity.noseWidth;
    const noseLength = (wide ? 0.91 : 1.04) * (0.46 + 0.6 * noseSize);
    const { eyeY, eyeSkew, eyeWidth, lidSkew, noseX, noseY, mouthWidth, mouthY, jawWidth } = identity;
    const eyeHalfSpan = 59 + eyeSpacing;
    const eyeHalfWidth = (27.78 + 0.38 * (Math.abs(eyeHalfSpan) - 59)) * (1 + 0.61 * (eyeWidth - 1));
    const eyeSlope = 1.8 + 3.8 * Math.sin(identity.phase * 2 * Math.PI);
    const mouthSpan = 0.55 * (1 + 0.71 * (mouthWidth - 1)) * (1 + 0.042 * cranialShape + 0.023 * jawShape);
    return Object.freeze({
      cranialShape,
      jawShape,
      cheekShape,
      midfaceShape,
      chinShape,
      skullWidth,
      chinScale,
      cheekWidth,
      templeWidth,
      jawAngle,
      faceLength,
      noseProjection,
      midfaceProjection,
      chinProjection,
      occiputShape,
      bridgeSpan,
      orbitalDepth,
      jawSoftness,
      bridgeHeight,
      cheekHeight,
      cant,
      brow: brow3,
      root,
      arch,
      rimSlope,
      delicate,
      fat,
      jawWidth,
      eyeSpacing,
      eyeHalfSpan,
      eyeHalfWidth,
      eyeY,
      eyeSkew,
      eyeWidth,
      eyeSlope,
      lidSkew,
      eyeSize: face.eye.size,
      wide,
      noseFlip: !!face.nose.flip,
      noseSize,
      noseWidth,
      noseLength,
      noseX,
      noseY,
      mouthSpan,
      mouthWidth,
      mouthY
    });
  }

  // studio/core/character/portrait-input.js
  function portraitInput(person) {
    const anatomy = person.anatomy ?? anatomyFor(person);
    const a = person.appearance;
    if (!a) return { ...person, anatomy };
    const base = ["crop", "buzz", "bob", "ponytail"].includes(a.cut);
    return { ...person, ...a, anatomy, hair: base ? a.cut : "crop", cut: base ? void 0 : a.cut };
  }
  function spectacleFit(person) {
    const style = person.glasses?.id ?? person.glasses;
    const square = style === "square", round = style === "round";
    const scale = person.anatomy?.eyeHalfWidth / 27.78 || person.identity?.eyeWidth || 1;
    const span = person.anatomy?.eyeHalfSpan ?? 59;
    return {
      rx: Math.min(span - 7, (square ? 44 : 42) * scale),
      ry: (square ? 28 : round ? 39 : 31) * scale,
      stroke: square ? 5.8 : 4,
      ink: square ? "#272329" : round ? "#57402d" : "#49323e"
    };
  }

  // studio/render/svg/portrait-input.js
  function svgInput(person, reference) {
    const input = portraitInput(person), a = input.anatomy;
    const eyeWidth = a.eyeHalfWidth / (30 * reference.eyes);
    const mouthWidth = a.mouthSpan * (a.eyeHalfSpan + a.eyeHalfWidth) / (35 * reference.mouth);
    const noseWidth = a.noseWidth / ((a.wide ? 1.17 : 0.96) * (0.42 + 0.65 * a.noseSize));
    const identity = {
      ...input.identity,
      spacing: a.eyeHalfSpan - 60,
      eyeY: a.eyeY * 1.25,
      eyeSkew: a.eyeSkew,
      eyeWidth,
      lidSkew: a.lidSkew,
      noseX: a.noseX,
      noseY: a.noseY,
      noseWidth,
      mouthY: a.mouthY - 9 + 0.31 * a.faceLength + 0.32 * a.noseY,
      mouthWidth,
      jawWidth: a.jawWidth
    };
    return { ...input, identity };
  }

  // studio/render/svg/shadow-projection.js
  function faceLightRamp(x, y, softness, colors3) {
    const range = 94 + softness * 80;
    const length = Math.hypot(x, y);
    const scale = range / Math.max(length, 1e-3) * (0.35 / Math.max(0.02, Math.min(length, 0.35)));
    const dx = x * scale, dy = length ? -y * scale : -range * 18;
    const bias = 0.08 * (1 - softness);
    const axis = { x1: 200 + dx, y1: 316 + dy, x2: 200 - dx, y2: 316 - dy };
    const stops2 = [
      [0, colors3.lit],
      [0.29 + bias, colors3.lit],
      [0.53, colors3.mid],
      [0.86 - bias, colors3.shade],
      [1, colors3.bounce]
    ];
    return { axis, stops: stops2, length };
  }
  function noseShadow({ nose, noseX, noseY, stretch, noseStyle, x, y, length, softness, shadowGain }) {
    const { size: size3, id: noseType } = nose;
    const depth = (0.42 + 0.65 * size3) * stretch;
    const tipHeight = (noseType === "nose3" ? 0.91 : 1.04) * (0.46 + 0.6 * size3) * (1 + (noseStyle - 1) * 0.65);
    const cx = 200 + noseX, cy = 370 + noseY + tipHeight * 19;
    const angle = Math.atan2(y, -x) * 180 / Math.PI;
    const reach = 6 + Math.min(1.3, length) * depth * (62 - 20 * softness);
    return {
      cx,
      cy,
      angle,
      reach,
      width: 9 + depth * 7,
      softnessScale: 1 + softness * 0.45,
      opacity: shadowGain * Math.min(1, length * 2) * (1.3 - softness * 0.7)
    };
  }

  // studio/render/mouth-landmarks.js
  var clamp10 = (value, min, max) => Math.min(max, Math.max(min, value));
  function mouthLandmarks({
    open = 0,
    round = 0,
    jaw = open,
    seal = 0,
    bite = 0,
    tongue: tonguePose = 0,
    spread = 0,
    smile = 0,
    cornerL = 0,
    cornerR = 0
  }, style) {
    const closure2 = clamp10(seal / 100, 0, 1);
    const contact = 1 - closure2;
    const rounding = clamp10(round / 100, 0, 1);
    const biteAmount = clamp10(bite / 100, 0, 1);
    const tongueAmount = clamp10(tonguePose / 100, 0, 1);
    const gape = clamp10(open / 100, 0, 1);
    const jawUnit = clamp10(jaw / 100, 0, 1);
    const half = clamp10(35 + smile * 0.067 + spread * 0.12 - round * 0.205, 11, 57) * (style.mouth ?? 1);
    const center = 436 + jawUnit * 4;
    const left = 436 + jawUnit * 3 - smile * 0.155 - cornerL * 0.11;
    const right = 436 + jawUnit * 3 - smile * 0.155 - cornerR * 0.11;
    const naturalGap = gape * (16 + 34 * gape + 9 * jawUnit + 12 * rounding);
    const gap = contact * Math.max(naturalGap * (1 - biteAmount * 0.59), 11 * biteAmount, 6 * tongueAmount);
    const upperMid = center - gap * (0.3 + 0.16 * rounding + 0.13 * biteAmount);
    const lowerMid = upperMid + gap;
    return { closure: closure2, rounding, biteAmount, tongueAmount, half, left, right, gap, upperMid, lowerMid };
  }

  // studio/render/svg/portrait-height.js
  var clamp11 = (value, min, max) => Math.min(max, Math.max(min, value));
  var finite = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
  function buildHeight({ person, style, eyes: eyes2, nose, mouth: mouth3, size: size3, output }, pose = {}) {
    if (!Number.isInteger(size3) || size3 < 1) throw new RangeError("size must be a positive integer");
    const field = output ?? new Float32Array(size3 * size3);
    if (!(field instanceof Float32Array) || field.length !== size3 * size3) {
      throw new RangeError("height field output must be a Float32Array with size squared elements");
    }
    const pitch = 480 / size3;
    const xs = new Float32Array(size3);
    const ys = new Float32Array(size3);
    const gx = new Float32Array(size3);
    const gy = new Float32Array(size3);
    for (let i = 0; i < size3; i++) {
      xs[i] = -40 + i * pitch;
      ys[i] = 60 + i * pitch;
    }
    const identity = person?.identity ?? {};
    const anatomy = person?.anatomy ?? {};
    const face = person?.face ?? {};
    const fatness = clamp11(finite(face.fatness, 0.48), 0.2, 0.76);
    const jawWidth = clamp11(finite(identity.jawWidth, 1), 0.93, 1.07) * finite(style?.jaw, 1);
    const noseSize = clamp11(finite(face.nose?.size, 0.9), 0.72, 1.08);
    const noseWide = face.nose?.id === "nose3";
    const noseWidth = (anatomy.noseWidth ?? (noseWide ? 1.17 : 0.96) * (0.42 + 0.65 * noseSize) * clamp11(finite(identity.noseWidth, 1), 0.85, 1.16)) * finite(style?.nose, 1);
    const noseLength = (anatomy.noseLength ?? (noseWide ? 0.91 : 1.04) * (0.46 + 0.6 * noseSize)) * (1 + (finite(style?.nose, 1) - 1) * 0.65);
    const mouthWidth = clamp11(finite(identity.mouthWidth, 1), 0.65, 1.95) * finite(style?.mouth, 1);
    const jaw = clamp11(finite(pose.jaw, finite(pose.open)), 0, 100);
    const smile = clamp11(finite(pose.smile), -100, 100);
    const brow3 = clamp11(finite(pose.brow), -100, 100);
    const blink = clamp11(finite(pose.blink), 0, 1);
    const asym = clamp11(finite(pose.asym), -100, 100) / 100;
    const mouthX = finite(mouth3?.x, 200);
    const mouthY = finite(mouth3?.y, 436) + jaw * 0.04;
    const offset = finite(mouth3?.y, 436) - 436;
    const { half, left, right, upperMid, lowerMid, gap } = mouthLandmarks(pose, style ?? {});
    function gaussian(cx, cy, rx, ry, amplitude) {
      if (!amplitude || rx <= 0 || ry <= 0) return;
      const minX = Math.max(0, Math.ceil((cx - rx * 3 + 40) / pitch));
      const maxX = Math.min(size3 - 1, Math.floor((cx + rx * 3 + 40) / pitch));
      const minY = Math.max(0, Math.ceil((cy - ry * 3 - 60) / pitch));
      const maxY = Math.min(size3 - 1, Math.floor((cy + ry * 3 - 60) / pitch));
      if (minX > maxX || minY > maxY) return;
      for (let i = minX; i <= maxX; i++) {
        const d = (xs[i] - cx) / rx;
        gx[i] = Math.exp(-d * d);
      }
      for (let j = minY; j <= maxY; j++) {
        const d = (ys[j] - cy) / ry;
        gy[j] = Math.exp(-d * d) * amplitude;
      }
      for (let j = minY; j <= maxY; j++) {
        const row = j * size3;
        const yv = gy[j];
        for (let i = minX; i <= maxX; i++) field[row + i] += yv * gx[i];
      }
    }
    const skullRadius = 164 * finite(anatomy.skullWidth, 0.9 + fatness * 0.2);
    const lowerLength = finite(anatomy.faceLength) + jaw * 0.22;
    const chinX = mouthX + finite(anatomy.cant);
    const chinY = 480 + lowerLength + 4 * finite(anatomy.chinShape);
    const nx = finite(nose?.x, 200);
    const ny = finite(nose?.y, 370);
    for (let i = 0; i < size3; i++) {
      const t = (xs[i] - 200) / skullRadius;
      gx[i] = 62 - t * t * (50 + 21 * t * t);
    }
    for (let j = 0; j < size3; j++) {
      const t = (ys[j] - 296) / (248 + lowerLength);
      const falloff = t * t * (46 + 12 * t * t);
      for (let i = 0; i < size3; i++) field[j * size3 + i] = gx[i] - falloff;
    }
    gaussian(200, mouthY, 78 * jawWidth, 62, 6 + finite(anatomy.midfaceProjection, 5));
    for (let index = 0; index < 2; index++) {
      const eye2 = eyes2?.[index] ?? { x: 140 + index * 120, y: 310 };
      const sign = index ? 1 : -1;
      const x = finite(eye2.x, 200);
      const y = finite(eye2.y, 310);
      const eyeScale = clamp11(finite(face.eye?.size, 0.92) * finite(identity.eyeWidth, 1), 0.72, 1.18) * finite(style?.eyes, 1);
      const sideVariation = sign * asym;
      const browY = y - 40 - brow3 * 0.2 - sideVariation * 14;
      const depth = finite(anatomy.orbitalDepth, 10);
      gaussian(x, y - 6, 48 * eyeScale, 30, -depth);
      gaussian(x - sign * 11, y - 15, 33 * eyeScale, 17, -depth * 0.42);
      gaussian(x, y + 9 - blink * 10, 31 * eyeScale, 12, 4 + blink * 3);
      gaussian(x, y + 20, 38 * eyeScale, 12, 2.4);
      gaussian(x, browY, 54 * eyeScale, 22, 8 + finite(anatomy.brow, 0.5) * 5 + brow3 * 0.02);
      const cheekShape = finite(anatomy.cheekShape);
      const cheekX = x + sign * (18 + 5 * cheekShape);
      const action = cheekAction(pose, sign);
      const cheekY = y + 58 - smile * 0.12 - action.cheekLift * 5 + jaw * 0.05 - sideVariation * 2;
      const cheekWidth = (49 + fatness * 16 + 4 * cheekShape) * (1 + Math.max(0, smile) * 14e-4);
      const cheekLift = clamp11(smile * (0.065 + sideVariation * 0.012), -5, 7);
      gaussian(cheekX, cheekY, cheekWidth, 44 + 12 * fatness, 12 + cheekLift + 4 * fatness + 4.8 * action.drive - 2.2 * action.frown);
      gaussian(cheekX + sign * 6, cheekY - 15, cheekWidth * 0.86, 24, finite(anatomy.cheekHeight, 7));
      const cornerY = (index ? right : left) + offset;
      gaussian(nx + sign * 35 * noseWidth, (ny + cornerY) * 0.5, 15, 28, -2 - Math.max(0, smile) * 0.02);
      gaussian(cheekX + sign * 19, cheekY + 53, 38, 33, -6 * (1 - fatness));
    }
    const eyeY = (finite(eyes2?.[0]?.y, 310) + finite(eyes2?.[1]?.y, 310)) * 0.5;
    const span = finite(anatomy.bridgeSpan, 17) * noseWidth;
    const projection = finite(anatomy.noseProjection, 0.93);
    const bridgeY = (eyeY + ny) * 0.5;
    gaussian(nx, eyeY - 15, span * 1.65, 31, 7 + 4 * finite(anatomy.root, 0.5));
    gaussian(nx, bridgeY, span * 1.8, 48 * noseLength, 8 * projection);
    gaussian(nx, bridgeY + 4, span, Math.max(28, ny - bridgeY + 13), finite(anatomy.bridgeHeight, 26) * projection);
    gaussian(nx, ny + 2 * noseLength, 18 * noseWidth, 17 * noseLength, 25 * projection);
    for (const sign of [-1, 1]) {
      gaussian(nx + sign * 19 * noseWidth, ny + 10 * noseLength, 11 * noseWidth, 11 * noseLength, 9 * projection);
      gaussian(nx + sign * 28 * noseWidth, ny + 9 * noseLength, 8 * noseWidth, 15 * noseLength, -2.2);
    }
    gaussian(nx, ny + 18 * noseLength, 9 * noseWidth, 9 * noseLength, 5 * projection);
    const mouthScale = Math.max(0.65, mouthWidth);
    const lipHalf = half * finite(identity.mouthWidth, 1);
    const upperY = upperMid + offset;
    const lowerY = lowerMid + offset;
    gaussian(mouthX, mouthY, 49 * mouthScale, 26, 8);
    gaussian(mouthX, upperY - 6, 29 * mouthScale, 6, 2);
    gaussian(mouthX, lowerY + 4, 25 * mouthScale, 6, 2.5);
    gaussian(mouthX - lipHalf * 0.72, left + offset, 12 * mouthScale, 10, 2.2);
    gaussian(mouthX + lipHalf * 0.72, right + offset, 12 * mouthScale, 10, 2.2);
    gaussian(mouthX, upperY + gap * 0.58, Math.max(8, lipHalf * 0.78), 4 + gap * 0.045, -4 - Math.min(5, gap * 0.07));
    const foldY = lowerY + 16;
    const chinWidth = 47 * jawWidth * finite(anatomy.chinScale, 0.94);
    gaussian(mouthX, lowerY + 7, 37 * mouthScale, 12, 4);
    gaussian(mouthX, foldY, 30 * mouthScale, 9, -4.5);
    gaussian(chinX, Math.max(foldY + 13, chinY), chinWidth, 29, 11 + finite(anatomy.chinProjection, 5));
    return field;
  }

  // studio/render/svg/portrait-radiance.js
  var clamp12 = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  function smoothstep2(edge0, edge1, value) {
    const t = clamp12((value - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  }
  var encoded = Uint8Array.from({ length: 4096 }, (_, i) => Math.round(encode(i / 4095) * 255));
  var materialFields = /* @__PURE__ */ new Map();
  function cachedMaterialField(size3, pitch, eyes2, nose, phase) {
    const anchors = Array.isArray(eyes2) ? eyes2.filter((eye2) => Number.isFinite(eye2?.x) && Number.isFinite(eye2?.y)) : [];
    const left = anchors[0] ?? { x: 158, y: 272 };
    const right = anchors[1] ?? { x: 242, y: 272 };
    const noseX = Number.isFinite(nose?.x) ? nose.x : 200;
    const noseY = Number.isFinite(nose?.y) ? nose.y : 300;
    const key = [size3, left.x, left.y, right.x, right.y, noseX, noseY, phase].join(":");
    let field = materialFields.get(key);
    if (field) return field;
    const centers = [
      { x: left.x - 12, y: left.y + 54, wx: 48, wy: 34 },
      { x: right.x + 12, y: right.y + 54, wx: 48, wy: 34 },
      { x: left.x, y: left.y + 7, wx: 42, wy: 26 },
      { x: right.x, y: right.y + 7, wx: 42, wy: 26 },
      { x: noseX, y: noseY + 5, wx: 23, wy: 49 },
      { x: 200, y: 195, wx: 112, wy: 48 }
    ];
    const gx = centers.map((center) => Float32Array.from({ length: size3 }, (_, x) => {
      const dx = (-40 + x * pitch - center.x) / center.wx;
      return Math.exp(-(dx * dx));
    }));
    const gy = centers.map((center) => Float32Array.from({ length: size3 }, (_, y) => {
      const dy = (60 + y * pitch - center.y) / center.wy;
      return Math.exp(-(dy * dy));
    }));
    const pigmentX = Float32Array.from({ length: size3 }, (_, x) => Math.sin((-40 + x * pitch + phase * 113) * 0.071));
    const pigmentY = Float32Array.from({ length: size3 }, (_, y) => Math.sin((60 + y * pitch - phase * 71) * 0.067));
    if (size3 <= 128) {
      const dense = new Float32Array(size3 * size3 * 5);
      for (let y = 0, i = 0; y < size3; y++) for (let x = 0; x < size3; x++, i += 5) {
        dense[i] = Math.max(gx[0][x] * gy[0][y], gx[1][x] * gy[1][y]);
        dense[i + 1] = Math.max(gx[2][x] * gy[2][y], gx[3][x] * gy[3][y]);
        dense[i + 2] = gx[4][x] * gy[4][y];
        dense[i + 3] = gx[5][x] * gy[5][y];
        dense[i + 4] = pigmentX[x] * pigmentY[y];
      }
      field = { dense };
    } else {
      field = { gx, gy, pigmentX, pigmentY };
    }
    if (materialFields.size >= 24) materialFields.delete(materialFields.keys().next().value);
    materialFields.set(key, field);
    return field;
  }
  function shadeHeight({ height, size: size3, skin, light, nose, cast: cast2, tilt = 0, material = 0, eyes: eyes2 = [], phase = 0 }, pixels) {
    if (!Number.isInteger(size3) || size3 < 2) throw new RangeError("size must be an integer of at least 2");
    if (!(height instanceof Float32Array) || height.length !== size3 * size3) {
      throw new TypeError("height must be a size Ã— size Float32Array");
    }
    if (!(pixels instanceof Uint8ClampedArray) || pixels.length !== size3 * size3 * 4) {
      throw new TypeError("pixels must be a size Ã— size RGBA Uint8ClampedArray");
    }
    if (typeof skin !== "string" || !/^#[\da-f]{6}$/i.test(skin)) throw new TypeError("skin must be a six-digit hex color");
    const hex = skin.slice(1).match(/../g).map((part) => parseInt(part, 16));
    if (light.power === 0) {
      for (let i = 0, p = 0; i < size3 * size3; i++, p += 4) {
        pixels[p] = hex[0];
        pixels[p + 1] = hex[1];
        pixels[p + 2] = hex[2];
        pixels[p + 3] = 255;
      }
      return pixels;
    }
    const pitch = 480 / size3;
    const radians = tilt * Math.PI / 180;
    const cos = Math.cos(radians), sin = Math.sin(radians);
    const screenX = light.direction;
    const screenY = -light.elevation;
    const lx0 = cos * screenX + sin * screenY;
    const ly0 = -sin * screenX + cos * screenY;
    const rayDepth = light.rayDepth ?? 0.6;
    const lightLength = Math.sqrt(lx0 * lx0 + ly0 * ly0 + rayDepth * rayDepth);
    const lx = lx0 / lightLength, ly = ly0 / lightLength, lz = rayDepth / lightLength;
    const base = linearSkin(hex.map((c) => c / 255), light);
    const ceiling = 0.985 / Math.max(...base, 1e-8);
    const power = clamp12(light.power);
    const shadowScale = 1 - 0.38 * clamp12(light.softness);
    const fill = clamp12(light.fill);
    const rim = clamp12(light.rim);
    const contact = clamp12(light.contact);
    const sheen = clamp12(light.sheen);
    const softness = clamp12(light.softness);
    const skinMaterial = clamp12(material);
    const identityPhase = clamp12(phase);
    const rowStride = size3;
    const halfScale = 1 / Math.sqrt(2 + 2 * lz);
    const reach = 68 / pitch;
    const stride = reach / 12;
    const ambient = 0.24 + fill * 0.34;
    const direct = 1.12 * (1 - fill * 0.4) * (1 - softness * 0.12);
    const lutScale = 4095;
    let zones;
    if (skinMaterial > 0) {
      zones = cachedMaterialField(size3, pitch, eyes2, nose, identityPhase);
    }
    for (let y = 0, p = 0; y < size3; y++) {
      const ym = Math.max(0, y - 1), yp = Math.min(size3 - 1, y + 1);
      const py = 60 + y * pitch;
      for (let x = 0; x < size3; x++, p += 4) {
        const xm = Math.max(0, x - 1), xp = Math.min(size3 - 1, x + 1);
        const dzdx = (height[y * rowStride + xp] - height[y * rowStride + xm]) / ((xp - xm) * pitch || pitch);
        const dzdy = (height[yp * rowStride + x] - height[ym * rowStride + x]) / ((yp - ym) * pitch || pitch);
        let nx = -dzdx, ny = -dzdy, nz = 1;
        const normalLength = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        nx *= normalLength;
        ny *= normalLength;
        nz *= normalLength;
        const diffuse2 = Math.max(0, nx * lx + ny * ly + nz * lz);
        let visibility = 1;
        const px = -40 + x * pitch;
        if (cast2 && nose && Math.abs(px - nose.x) <= 72 && Math.abs(py - nose.y) <= 65) {
          const receiver = height[y * rowStride + x];
          let blocker = 0;
          for (let i = 1; i <= 12; i++) {
            const step2 = i * stride;
            const sx = Math.round(x + lx0 * step2), sy = Math.round(y + ly0 * step2);
            if (sx < 0 || sx >= size3 || sy < 0 || sy >= size3) break;
            const rise = (height[sy * rowStride + sx] - receiver) / (step2 * pitch) - rayDepth;
            if (rise > blocker) blocker = rise;
          }
          const occlusion = smoothstep2(5e-3, 0.045 + softness * 0.065, blocker);
          visibility = 1 - 0.65 * contact * shadowScale * occlusion;
        }
        const grade = ambient + direct * diffuse2 * visibility;
        let factor = 1 + power * (grade - 1);
        let red = 1, green = 1, blue2 = 1;
        let scatter = 0;
        let localSheen = 0;
        if (zones) {
          let cheek, orbit, noseWarmth, forehead, pigment;
          if (zones.dense) {
            const fieldIndex = (y * size3 + x) * 5;
            cheek = zones.dense[fieldIndex];
            orbit = zones.dense[fieldIndex + 1];
            noseWarmth = zones.dense[fieldIndex + 2];
            forehead = zones.dense[fieldIndex + 3];
            pigment = zones.dense[fieldIndex + 4];
          } else {
            const { gx, gy, pigmentX, pigmentY } = zones;
            cheek = Math.max(gx[0][x] * gy[0][y], gx[1][x] * gy[1][y]);
            orbit = Math.max(gx[2][x] * gy[2][y], gx[3][x] * gy[3][y]);
            noseWarmth = gx[4][x] * gy[4][y];
            forehead = gx[5][x] * gy[5][y];
            pigment = pigmentX[x] * pigmentY[y];
          }
          factor -= power * contact * skinMaterial * orbit * 0.18;
          const warmth = skinMaterial * (cheek * 0.035 + noseWarmth * 0.035 + forehead * 8e-3 + pigment * 6e-3);
          const cool = skinMaterial * orbit * 0.055;
          red += warmth - cool * 0.9;
          green += warmth * 0.12 + cool * 0.06 + skinMaterial * forehead * 3e-3;
          blue2 += cool * 0.95 - warmth * 0.46;
          localSheen = skinMaterial * (noseWarmth * 0.13 + forehead * 0.065);
          const scatterT = clamp12((diffuse2 - 0.015) / 0.765);
          const terminator = 4 * scatterT * (1 - scatterT);
          scatter = skinMaterial * terminator * 0.055 * (1 - diffuse2) * direct * visibility;
        }
        const specDot = Math.max(0, (nx * lx + ny * ly + nz * (1 + lz)) * halfScale);
        const spec2 = specDot * specDot, spec4 = spec2 * spec2, spec8 = spec4 * spec4;
        const spec16 = spec8 * spec8;
        const skinLobe = spec8 * spec4;
        const spec = (sheen * 0.14 * spec16 * spec8 + localSheen * skinLobe) * diffuse2;
        const edge = rim * 0.24 * (1 - nz) * (1 - nz);
        factor = clamp12(factor + power * (spec * visibility + edge), 0, ceiling);
        pixels[p] = encoded[Math.round(clamp12(base[0] * (factor + scatter) * red, 0, 0.985) * lutScale)];
        pixels[p + 1] = encoded[Math.round(clamp12(base[1] * (factor + scatter * 0.24) * green, 0, 0.985) * lutScale)];
        pixels[p + 2] = encoded[Math.round(clamp12(base[2] * factor * blue2, 0, 0.985) * lutScale)];
        pixels[p + 3] = 255;
      }
    }
    return pixels;
  }

  // studio/render/svg/portrait-relief.js
  var size = 128;
  var step = (value, units) => Math.round((value ?? 0) / units) * units;
  var bounds = { x: -40, y: 60, width: 480, height: 480, "pointer-events": "none" };
  function snapshotRelief(svg, copy) {
    const selector = 'foreignObject[data-layer="skin-relief"]';
    const live = svg.querySelector(selector);
    if (!live) return;
    const frozen = document.createElementNS(svg.namespaceURI, "image");
    for (const attr of live.attributes) frozen.setAttribute(attr.name, attr.value);
    frozen.setAttribute("href", live.firstElementChild.toDataURL("image/png"));
    copy.querySelector(selector).replaceWith(frozen);
  }
  function addRelief({ person, eyes: eyes2, nose, mouth: mouth3, lamp, create, layer: layer2 }) {
    const anatomy = { person, eyes: eyes2.map((eye2) => eye2.anchor), nose, mouth: mouth3, size };
    const image = layer2(create("image", bounds), "skin-relief");
    const live = layer2(create("foreignObject", bounds), "skin-relief");
    let context, style, geometry, illumination, height, shape, last;
    const frames = /* @__PURE__ */ new Map();
    function setStyle(next) {
      style = next;
      if (style.relief === "paint" || !style.light.power) {
        image.remove();
        live.remove();
        return false;
      }
      if (!context) {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        canvas.style.cssText = "width:100%;height:100%;display:block";
        context = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
        live.append(canvas);
      }
      const nextGeometry = [style.nose, style.jaw, style.mouth, style.eyes].join();
      const nextLight = JSON.stringify([style.light, style.relief, style.skinDetail]);
      if (geometry !== nextGeometry) {
        geometry = nextGeometry;
        shape = null;
        frames.clear();
      }
      if (illumination !== nextLight) {
        illumination = nextLight;
        frames.clear();
      }
      return true;
    }
    function draw(pose, blink, playing) {
      const sample = {
        open: step(pose.open, 8),
        jaw: step(pose.jaw ?? pose.open, 8),
        round: step(pose.round, 12),
        smile: step(pose.smile, 8),
        brow: step(pose.brow, 8),
        blink: step(blink, 0.5),
        asym: step(pose.asym, 8),
        bite: step(pose.bite, 10),
        seal: step(pose.seal, 10),
        tongue: step(pose.tongue, 10),
        cheekL: step(pose.cheekL ?? pose.cheek, 8),
        cheekR: step(pose.cheekR ?? pose.cheek, 8),
        spread: step(pose.spread, 10),
        cornerL: step(pose.cornerL, 8),
        cornerR: step(pose.cornerR, 8)
      };
      const tilt = step((pose.tilt ?? 0) * 0.075, 1);
      const key = Object.values(sample).join();
      const frame3 = key + "/" + tilt;
      let tile = frames.get(frame3);
      if (!tile) {
        if (shape !== key) {
          height ??= new Float32Array(size * size);
          buildHeight({ ...anatomy, style, output: height }, sample);
          shape = key;
        }
        tile = context.createImageData(size, size);
        shadeHeight({
          height,
          size,
          skin: person.skin,
          light: style.light,
          nose,
          cast: style.relief === "cast",
          tilt,
          material: style.skinDetail,
          eyes: anatomy.eyes,
          phase: person.identity.phase
        }, tile.data);
        if (frames.size >= 12) frames.delete(frames.keys().next().value);
        frames.set(frame3, tile);
      }
      const node = playing ? live : image;
      if (tile === last && node.parentNode) return;
      if (tile !== last) context.putImageData(tile, 0, 0);
      last = tile;
      if (!playing) image.setAttribute("href", context.canvas.toDataURL("image/png"));
      if (!node.parentNode) {
        (playing ? image : live).remove();
        lamp.after(node);
      }
    }
    return { setStyle, draw };
  }

  // studio/render/svg/portrait-shading.js
  var clamp13 = (value, min, max) => Math.min(max, Math.max(min, value));
  function addShading({ shadow, nose, eyes: eyes2, mouth: mouth3, hair: hair3, head, person, id, defs, create, layer: layer2 }) {
    const { noseX, noseY, noseWidth, mouthY, mouthWidth } = person.identity;
    const set = (node, attrs) => {
      for (const [key2, value] of Object.entries(attrs)) node.setAttribute(key2, value);
    };
    const url = (node) => "url(#" + node.id + ")";
    function gradient2(name, stops2, radial = false) {
      const node = layer2(create(radial ? "radialGradient" : "linearGradient", {
        id: id + "-" + name,
        "color-interpolation": "linearRGB",
        gradientUnits: radial ? "objectBoundingBox" : "userSpaceOnUse"
      }), name);
      for (const [offset, alpha] of stops2) node.append(create("stop", { offset, "stop-opacity": alpha }));
      defs.append(node);
      return node;
    }
    const key = gradient2("key-light", [[0, 1], [0.35, 1], [0.55, 1], [0.87, 1], [1, 1]]);
    const occlusion = gradient2("occlusion", [[0, 1], [0.55, 0.47], [1, 0]], true);
    const gleam = gradient2("gleam", [[0, 1], [0.65, 0.23], [1, 0]], true);
    const lamp = layer2(create("g"), "face-light");
    shadow.after(lamp);
    lamp.append(create("rect", { x: 0, y: 50, width: 400, height: 510, fill: url(key) }));
    const ellipse = (name, cx, cy, rx, ry, ramp) => {
      const node = layer2(create("ellipse", { cx, cy, rx, ry, fill: url(ramp) }), name);
      lamp.append(node);
      return node;
    };
    const rolloff = gradient2("skin-falloff", [[0, 0], [0.57, 0], [0.83, 0.34], [1, 1]], true);
    for (const stop of rolloff.children) stop.setAttribute("stop-color", "#48212a");
    const volume = ellipse("face-volume", 200, 308, 172, 221, rolloff);
    const forehead = ellipse("forehead-light", 180, 219, 95, 88, gleam);
    const orbits = eyes2.map(({ anchor, sign }) => ({
      sign,
      anchor,
      socket: ellipse("eye-socket", anchor.x, anchor.y - 10, 63, 40, occlusion),
      cheek: ellipse("cheek-light", anchor.x, anchor.y + 42, 59, 32, gleam),
      cheekPlane: ellipse("cheek-plane", anchor.x + sign * (25 + person.face.fatness * 10), anchor.y + 65, 38 + person.face.fatness * 12, 32, occlusion),
      temple: ellipse("temple-plane", anchor.x + sign * (62 + person.face.fatness * 9), anchor.y - 4, 24, 49, occlusion)
    }));
    const castGradient = gradient2("nose-cast", [[0, 0.2], [0.24, 0.17], [0.62, 0.06], [1, 0]]);
    set(castGradient, { x1: 0, y1: 0, x2: 1, y2: 0 });
    for (const stop of castGradient.children) stop.setAttribute("stop-color", "#452027");
    const castShapes = [0.95, 0.62, 0.34].map((scale, index) => {
      const node = layer2(create("path", { d: "M0 -1 Q.45 -.86 1 -.15 Q1.1 0 1 .15 Q.45 .86 0 1 Z", fill: url(castGradient), opacity: 0 }), `nose-cast-${index}`);
      lamp.append(node);
      return { node, scale };
    });
    const lipShadow = ellipse("lip-shadow", 200, 449, 35, 11, occlusion);
    const chin = ellipse("chin-light", 200, 472, 47, 25, gleam);
    const tip = nose.querySelector('[data-layer="tip"]');
    const bridge = nose.querySelector('[data-layer="bridge"]');
    const near = nose.querySelector('[data-layer="bridge-glint"]');
    const highlight = nose.querySelector('[data-layer="tip-glint"]');
    const original = tip.getAttribute("fill");
    const hat3 = head.querySelector('[data-layer="headwear"]');
    const brimDepth = { cap: 78, fedora: 64, bucket: 55, flatcap: 49, beret: 25, beanie: 17 }[person.hat] ?? 0;
    const brim = hat3 && gradient2("brim-falloff", [[0, 1], [0.35, 0.86], [0.7, 0.35], [1, 0]]);
    const crown = hat3?.querySelector("linearGradient");
    const fringe = layer2(create("g"), "fringe-shadow");
    const outline = create("g", { transform: hair3.getAttribute("transform") ?? "" });
    for (const path of hair3.querySelectorAll("path")) {
      if (path.closest("defs,clipPath,mask") || path.getAttribute("fill") === "none") continue;
      const group = path.parentNode;
      const transform = group === hair3 ? "" : group.getAttribute("transform") ?? "";
      outline.append(create("path", { d: path.getAttribute("d"), transform }));
    }
    fringe.append(outline);
    if (brim) {
      for (const stop of brim.children) stop.setAttribute("stop-color", "#321c27");
      fringe.append(create("rect", { x: 0, y: 120, width: 400, height: 260, fill: url(brim) }));
    }
    lamp.after(fringe);
    const edge = layer2(volume.cloneNode(false), "relief-edge");
    fringe.before(edge);
    const flush = ellipse("nose-warmth", 200 + noseX, 376 + noseY, 31 * noseWidth, 27, occlusion);
    const tint2 = gradient2("skin-tint", [[0, 1], [0.55, 0.4], [1, 0]], true);
    for (const stop of tint2.children) stop.setAttribute("stop-color", "#b34236");
    flush.setAttribute("fill", url(tint2));
    fringe.before(flush);
    const relief = addRelief({ person, eyes: eyes2, mouth: mouth3, nose: { x: 200 + noseX, y: 370 + noseY }, lamp, create, layer: layer2 });
    const paintedNose = [...nose.querySelectorAll('path:not([data-layer="nostrils"])')];
    let sculpted = false;
    let light, lastTilt, lastDrop, lastBrow;
    const opacity = (node, n) => node.setAttribute("opacity", Math.max(0, Math.min(1, n)));
    function setStyle(style) {
      light = style.light;
      const { direction: x, elevation: y, power, softness, fill, contact, sheen, warmth } = light;
      lastTilt = lastDrop = lastBrow = void 0;
      sculpted = relief.setStyle(style);
      for (const path of paintedNose) {
        if (sculpted) path.setAttribute("display", "none");
        else path.removeAttribute("display");
      }
      opacity(shadow, sculpted ? 0 : style.shadow * 0.32 * (1 - power));
      opacity(lamp, sculpted ? 0 : Math.min(1, power * 5));
      const colors3 = palette(person.skin, light);
      const { axis, stops: stops2, length } = faceLightRamp(x, y, softness, colors3);
      set(key, axis);
      stops2.forEach(([offset, color], i) => set(key.children[i], { offset, "stop-color": color }));
      const warm = warmth >= 0 ? "#fff0cd" : "#cbeaff";
      for (const stop of gleam.children) stop.setAttribute("stop-color", warm);
      for (const stop of occlusion.children) stop.setAttribute("stop-color", "#3c202a");
      const shadowGain = power * contact * (1 - 0.45 * fill) * (0.7 + style.shadow);
      const glow = power * sheen;
      set(forehead, { cx: 200 + 65 * x, cy: 233 - 22 * y, rx: 62 + softness * 58 });
      opacity(forehead, glow * 0.42);
      for (const { socket, cheek, cheekPlane, temple, sign, anchor } of orbits) {
        opacity(socket, shadowGain * (0.47 - 0.13 * sign * x));
        opacity(cheek, glow * (0.42 + 0.3 * sign * x));
        set(cheek, { rx: 40 + softness * 28 });
        const away = clamp13(0.5 - sign * x * 0.5, 0.08, 1);
        opacity(cheekPlane, shadowGain * away * 0.23);
        opacity(temple, shadowGain * away * 0.15);
        set(cheekPlane, { cx: anchor.x + sign * (22 + person.face.fatness * 14) + x * 5, cy: anchor.y + 64 + style.mouth * 2, rx: 32 + person.face.fatness * 15 + softness * 8, ry: 27 + softness * 8 });
        set(temple, { cx: anchor.x + sign * (58 + person.face.fatness * 11) + x * 3, cy: anchor.y - 5 - y * 5, rx: 18 + softness * 9, ry: 39 + softness * 13 });
      }
      const stretch = style.nose * noseWidth;
      set(volume, { cx: 200 + 22 * x, cy: 309 - 14 * y, rx: 160 + person.face.fatness * 30 });
      opacity(volume, power * (0.3 - 0.14 * fill));
      set(edge, { cx: 200 + 18 * x, cy: 306 - 10 * y, rx: 143 + person.face.fatness * 30, ry: 216 });
      opacity(edge, sculpted ? power * (0.29 - 0.14 * fill) : 0);
      opacity(flush, sculpted ? power * style.blush * 0.16 : 0);
      const cast2 = noseShadow({ nose: person.face.nose, noseX, noseY, stretch, noseStyle: style.nose, x, y, length, softness, shadowGain });
      for (const { node, scale } of castShapes) {
        const width = cast2.width * scale * cast2.softnessScale;
        set(node, { transform: `translate(${cast2.cx} ${cast2.cy}) rotate(${cast2.angle}) scale(${cast2.reach} ${width})` });
        opacity(node, cast2.opacity);
      }
      opacity(lipShadow, shadowGain * 0.65);
      set(lipShadow, { rx: 34 * mouthWidth * style.mouth, cx: 200 - x * 4 });
      set(chin, { cx: 200 + x * 19 });
      opacity(chin, glow * 0.29);
      const overhead = Math.max(0, y);
      set(fringe, { fill: "#331f29", transform: `translate(${-x * 12} ${overhead * 17})` });
      opacity(outline, hat3 ? 0.45 : 1);
      opacity(fringe, shadowGain * (hat3 ? 0.38 + 0.74 * overhead : 0.13 + 0.33 * overhead));
      if (brim) {
        const fall = 14 + brimDepth * overhead + softness * 23;
        set(brim, { x1: 200, y1: 215, x2: 200 - x * fall * 0.2, y2: 215 + fall });
        const [x1, y1, x2, y2] = lightAxis(0.5, 0.46, x, -y, 0.47);
        set(crown, power ? { x1, y1, x2, y2 } : { x1: "20%", y1: "5%", x2: "75%", y2: "98%" });
      }
      tip.setAttribute("fill", power ? colors3.mid : original);
      const mirror = power && x > 0 !== Boolean(person.face.nose.flip) ? -1 : 1;
      for (const part of [bridge, near, highlight]) part.setAttribute("transform", "scale(" + mirror + " 1)");
      opacity(near, power ? 0.15 + glow * 0.58 : 0.32);
      opacity(highlight, power ? 0.2 + glow * 0.75 : 0.32);
      opacity(bridge, 0.17 + shadowGain * 0.19);
    }
    function draw(pose, blink, playing) {
      if (!light?.power) return;
      if (sculpted) return relief.draw(pose, blink, playing);
      const { tilt = 0, open = 0, jaw = open, smile = 0, brow: brow3 = 0, round = 0 } = pose;
      if (lastTilt !== tilt) {
        key.setAttribute("gradientTransform", `rotate(${-tilt * 0.075} 200 316)`);
        lastTilt = tilt;
      }
      const gap = open * 0.01 * (16 + 0.34 * open + 0.09 * jaw + 0.12 * Math.max(0, round));
      const drop = Math.round((gap * (0.7 - 16e-4 * round) + jaw * 0.04) * 2) / 2;
      if (lastDrop !== drop) {
        lipShadow.setAttribute("cy", 449 + mouthY + drop);
        chin.setAttribute("cy", 474 + jaw * 0.22);
        lastDrop = drop;
      }
      const lift = Math.round(brow3 * 0.15) + ":" + Math.round(smile * 0.12);
      if (lastBrow !== lift) {
        for (const { socket, cheek, cheekPlane, anchor } of orbits) {
          socket.setAttribute("cy", anchor.y - 12 - Math.round(brow3 * 0.15));
          cheek.setAttribute("cy", anchor.y + 46 - Math.round(smile * 0.12));
          cheekPlane.setAttribute("cy", anchor.y + 64 - Math.round(smile * 0.08) + jaw * 0.06);
        }
        lastBrow = lift;
      }
    }
    return { setStyle, draw };
  }

  // studio/render/svg/beard-paths.js
  function beardPaths(styleWidth, pose, { mouthY, mouthWidth, root }) {
    const lip = mouthLandmarks(pose, { mouth: styleWidth });
    const half = lip.half * mouthWidth + 12;
    const leftY = lip.left + mouthY;
    const rightY = lip.right + mouthY;
    const upper3 = lip.upperMid + mouthY;
    const lower3 = lip.lowerMid + mouthY;
    const edgeY = lower3 + 10;
    const gap = [
      `M${200 - half} ${leftY - 9}`,
      `Q${200 - half * 0.72} ${upper3 - 10} 200 ${upper3 - 10}`,
      `Q${200 + half * 0.72} ${upper3 - 10} ${200 + half} ${rightY - 9}`,
      `C${200 + half + 5} ${rightY + 5} ${200 + half * 0.76} ${edgeY + 6} ${200 + half * 0.52} ${edgeY + 5}`,
      `Q200 ${edgeY - 3} ${200 - half * 0.52} ${edgeY + 5}`,
      `C${200 - half * 0.76} ${edgeY + 6} ${200 - half - 5} ${leftY + 5} ${200 - half} ${leftY - 9}Z`
    ].join(" ");
    if (root === null) return { gap, moustache: null };
    const span = Math.max(32, half - 10);
    const center = Math.max(root + 4, upper3 - 12);
    const crown = Math.max(root, center - 11);
    const moustache = [-1, 1].map((side) => {
      const x = (t) => 200 + side * span * t;
      const tip = (side < 0 ? leftY : rightY) - 4;
      return "M" + x(0.035) + " " + (center - 1) + " Q" + x(0.12) + " " + crown + " " + x(0.36) + " " + crown + " Q" + x(0.72) + " " + crown + " " + x(1) + " " + tip + " Q" + x(0.78) + " " + (tip + 3) + " " + x(0.6) + " " + center + " Q" + x(0.31) + " " + (center - 2) + " " + x(0.045) + " " + (center + 4) + "Z";
    }).join(" ");
    return { gap, moustache };
  }

  // studio/render/svg/portrait-accessories.js
  function facialHair({ eyes: eyes2, surface: surface2, person, id, create, layer: layer2, defs }) {
    const fibers = [];
    const random = randomSource("hair/" + person.identity.phase);
    function texture(path, name, sign) {
      const box = path.getBBox();
      if (!box.width || !box.height) return;
      const clip = create("clipPath", { id: id + "-" + name + "-clip" });
      const contour = create("path", { d: path.getAttribute("d") });
      if (path.hasAttribute("transform")) contour.setAttribute("transform", path.getAttribute("transform"));
      clip.append(contour);
      const ramp = create("linearGradient", { id: id + "-" + name + "-tone" });
      const stops2 = [0, 0.5, 1].map((offset) => create("stop", { offset }));
      ramp.append(...stops2);
      defs.append(clip, ramp);
      const group = layer2(create("g", { "clip-path": "url(#" + clip.id + ")", "pointer-events": "none" }), name);
      const shade = create("rect", { x: box.x, y: box.y, width: box.width, height: box.height, fill: "url(#" + ramp.id + ")", opacity: sign ? 0.39 : 0.78 });
      const lines = ["", ""];
      const px = (v) => Math.round(v * 10) / 10;
      for (let i = 0; i < (sign ? 48 : 680); i++) {
        const t = random();
        const x = box.x + t * box.width, y = box.y + random() * box.height;
        const dx = sign ? sign * (4 + random() * 9) : (200 - x) * 0.04 + random() * 3 - 1.5;
        const dy = sign ? -2 - random() * 6 : 5 + random() * 10;
        lines[i % 2] += `M${px(x)} ${px(y)}q${px(dx * 0.25)} ${px(dy * 0.7)} ${px(dx)} ${px(dy)}`;
      }
      group.append(shade, ...lines.map((d, i) => create("path", {
        d,
        fill: "none",
        stroke: i ? "#ffdfa8" : "#15111a",
        "stroke-width": sign ? 1.15 : 1.6,
        "stroke-linecap": "round",
        opacity: i ? 0.145 : 0.36
      })));
      path.after(group);
      fibers.push({ group, ramp, stops: stops2, path, sign });
    }
    for (const { wrapper, sign } of eyes2) {
      const path = wrapper.querySelector("path");
      if (path) texture(path, sign < 0 ? "brow-fibers-left" : "brow-fibers-right", sign);
    }
    const beard = surface2.querySelector('[data-layer="beard"] g[mask] > path');
    if (beard && person.beard !== "stubble") texture(beard, "beard-fibers", 0);
    return ({ light, strands }) => {
      const colors3 = palette(person.hairColor, light);
      for (const { group, ramp, stops: stops2, path, sign } of fibers) {
        if (sign) path.setAttribute("fill-opacity", 1 - 0.58 * strands * light.power);
        group.setAttribute("opacity", strands * light.power);
        const axis = lightAxis(0.5, 0.5, light.direction, -light.elevation, 0.5);
        ["x1", "y1", "x2", "y2"].forEach((key, i) => ramp.setAttribute(key, axis[i]));
        [colors3.lit, colors3.mid, colors3.shade].forEach((value, i) => stops2[i].setAttribute("stop-color", value));
      }
    };
  }
  function addGlasses({ hair: hair3, surface: surface2, person, create, layer: layer2, anchors, eyeWidth }) {
    if (!person.glasses) return;
    const frame3 = layer2(create("g"), "glasses");
    frame3.setAttribute("data-shape", person.glasses);
    const square = person.glasses === "square";
    const { rx: radius, ry, stroke, ink: ink3 } = spectacleFit(person);
    const lines = { stroke: ink3, "stroke-width": stroke, fill: "none", "stroke-linecap": "round" };
    const [left, right] = anchors;
    const bridgeY = (left.y + right.y) / 2 - 15;
    frame3.append(create("path", {
      ...lines,
      d: `M${left.x + radius - 1} ${left.y - 3} Q${(left.x + right.x) / 2} ${bridgeY} ${right.x - radius + 1} ${right.y - 3}
      M${left.x - radius} ${left.y - 6} L${left.x - radius - 31} ${left.y - 12}
      M${right.x + radius} ${right.y - 6} L${right.x + radius + 31} ${right.y - 12}`
    }));
    for (const { x, y } of anchors) {
      const lens = { ...lines, fill: "#c2e2eb", "fill-opacity": 0.11 };
      frame3.append(square ? create("rect", { ...lens, x: x - radius, y: y + 2 - ry, width: radius * 2, height: ry * 2, rx: 14 }) : create("ellipse", { ...lens, cx: x, cy: y + 2, rx: radius, ry }));
      frame3.append(create("path", {
        d: `M${x - 30 * eyeWidth} ${y - 10} l10 -9 M${x - 27 * eyeWidth} ${y - 5} l15 -13`,
        fill: "none",
        stroke: "#fff8ef",
        "stroke-width": 3,
        opacity: 0.65
      }));
    }
    const contact = frame3.cloneNode(true);
    layer2(contact, "glasses-shadow");
    for (const glint of contact.querySelectorAll("path[opacity]")) glint.remove();
    contact.setAttribute("transform", "translate(0 1.35)");
    contact.setAttribute("opacity", ".13");
    contact.setAttribute("pointer-events", "none");
    for (const line of contact.querySelectorAll("path,rect,ellipse")) {
      line.setAttribute("stroke", "#302522");
      line.setAttribute("stroke-width", Number(line.getAttribute("stroke-width") || 0) + 2.4);
      if (line.getAttribute("fill") !== "none") line.setAttribute("fill", "#493c37");
    }
    surface2.append(contact);
    hair3.before(frame3);
    return (light) => {
      const lift = light.power * light.contact * (1 - light.fill * 0.5);
      contact.setAttribute("opacity", 0.06 + lift * 0.45);
      contact.setAttribute("transform", `translate(${-light.direction * 9 * light.power} ${1.35 + light.elevation * 10 * light.power})`);
    };
  }
  function addBeard({ surface: surface2, person, create, layer: layer2, id, mouthY, mouthWidth }) {
    if (!person.beard) return;
    const color = person.hairColor;
    const short = person.beard === "stubble";
    const goatee = person.beard === "goatee";
    const beard = layer2(create("g"), "beard");
    const edge = goatee ? "M155 447 Q178 455 200 448 Q222 455 245 447 Q239 475 257 495 Q242 529 200 540 Q158 529 143 495 Q161 475 155 447Z" : "M30 304 Q60 321 79 333 C78 373 100 411 138 415 Q146 416 155 411 Q168 405 182 417 Q200 424 218 417 Q231 406 245 411 Q258 419 275 410 Q316 390 321 333 Q345 321 370 304 V550 H30 Z";
    const maskId = id + "-beard-mouth";
    const mask = create("mask", { id: maskId, maskUnits: "userSpaceOnUse", x: 0, y: 280, width: 400, height: 280 });
    const mouthGap = create("path", { d: "", fill: "#000" });
    mask.append(create("rect", { x: 0, y: 280, width: 400, height: 280, fill: "#fff" }), mouthGap);
    const body = create("g", { mask: `url(#${maskId})` });
    body.append(create("path", { d: edge, fill: color, opacity: short ? 0.28 : 0.9 }));
    beard.append(mask, body);
    const moustache = short ? null : layer2(create("path", { fill: color }), "moustache");
    if (moustache) body.append(moustache);
    const strokes = [];
    for (let i = 0; i < 320; i++) {
      const x = Math.round(68 + i * 179 % 263);
      const y = Math.round(372 + (i * i * 31 + i * 11) % 147);
      if (goatee && Math.abs(x - 200) > 39) continue;
      if (y < 425 - Math.abs(x - 200) * 0.39) continue;
      strokes.push(`M${x} ${y}l${Math.sign(200 - x)} 4`);
    }
    body.append(create("path", { d: strokes.join(""), stroke: "#271e21", "stroke-width": 2.5, opacity: 0.44 }));
    surface2.append(beard);
    const root = moustache ? 391 + person.identity.noseY + 19 * (person.anatomy?.noseLength - 1 || 0) : null;
    const fit = { mouthY, mouthWidth, root };
    return (styleWidth, pose = {}) => {
      const paths = beardPaths(styleWidth, pose, fit);
      mouthGap.setAttribute("d", paths.gap);
      moustache?.setAttribute("d", paths.moustache);
    };
  }

  // studio/render/svg/portrait-strands.js
  function silhouette(root, create, defs, id, person, isBack) {
    if (!root) return null;
    const base = root.querySelector("path");
    if (!base) return null;
    const clip = create("mask", { id, maskUnits: "userSpaceOnUse", x: -30, y: 0, width: 500, height: 680 });
    const shapes = /* @__PURE__ */ new Set([base]);
    if (!person.cut) {
      for (const path of root.querySelectorAll("path")) {
        if (!path.closest("defs,clipPath,[data-layer=hair-light],[data-layer=hair-detail]")) shapes.add(path);
      }
    }
    if (person.cut && isBack) {
      for (const path of root.querySelectorAll('path[stroke]:not([stroke="none"]):not([fill="none"])')) shapes.add(path);
    }
    for (const shape of shapes) {
      const chain = [];
      for (let node = shape.parentElement; node && node !== root; node = node.parentElement) chain.unshift(node);
      const path = create("path", { d: shape.getAttribute("d") || "", fill: "#fff" });
      const transforms = chain.map((node) => node.getAttribute("transform")).filter(Boolean);
      if (shape.hasAttribute("transform")) transforms.push(shape.getAttribute("transform"));
      if (transforms.length) path.setAttribute("transform", transforms.join(" "));
      for (const attr of ["fill-rule", "clip-rule"]) {
        if (shape.hasAttribute(attr)) path.setAttribute(attr, shape.getAttribute(attr));
      }
      clip.append(path);
    }
    defs.append(clip);
    return clip.id;
  }
  function guides(kind, back, random) {
    if (back) {
      if (kind === "ponytail") return [[300, 192, 370, 200, 290, 410, 402, 515], [292, 199, 324, 290, 260, 458, 374, 516]];
      if (kind === "bun") return [[180, 112, 142, 36, 309, 28, 318, 114], [193, 106, 180, 59, 290, 56, 306, 117]];
      return [
        [91, 184, 9, 333, 100, 372, 45, 559],
        [291, 166, 425, 270, 271, 469, 385, 611],
        [111, 196, 31, 353, 155, 432, 62, 534],
        [278, 223, 352, 368, 243, 493, 348, 561]
      ];
    }
    if (kind === "curls") {
      const arcs = [];
      for (let row = 0; row < 4; row++) for (let col = 0; col < 6; col++) {
        const x = 41 + col * 58 + row % 2 * 19 + random() * 15, y = 80 + row * 46 + Math.abs(col - 2.5) * 12 + random() * 14;
        const theta = (random() - 0.5) * 2.8;
        const r = 22 + random() * 19;
        const point = (a, b) => [x + r * (a * Math.cos(theta) - b * Math.sin(theta)), y + r * (a * Math.sin(theta) + b * Math.cos(theta))];
        arcs.push([...point(-0.83, 0.4), ...point(-0.92, -0.88), ...point(0.38, -1.22), ...point(0.95, -0.13)]);
        if (random() > 0.48) arcs.push([...point(0.81, -0.24), ...point(0.73, 0.59), ...point(-0.12, 0.91), ...point(-0.54, 0.32)]);
      }
      return arcs;
    }
    if (kind === "bob") return [
      [116, 91, 63, 92, 12, 270, 77, 432],
      [115, 108, 58, 150, 34, 297, 87, 401],
      [116, 94, 105, 182, 88, 232, 57, 295],
      [109, 115, 98, 233, 196, 280, 309, 212],
      [106, 120, 128, 231, 256, 261, 321, 185],
      [112, 104, 161, 188, 253, 228, 330, 191],
      [113, 101, 166, 141, 279, 182, 334, 220],
      [110, 91, 229, 75, 379, 190, 333, 418],
      [118, 82, 284, 15, 407, 245, 338, 419],
      [129, 71, 235, 25, 364, 151, 341, 326],
      [121, 96, 208, 93, 298, 130, 332, 200]
    ];
    if (kind === "crop") return [
      [57, 205, 97, 62, 293, 85, 344, 202],
      [73, 208, 158, 96, 270, 133, 333, 208],
      [62, 217, 155, 130, 263, 178, 319, 226],
      [118, 126, 180, 92, 293, 97, 316, 156]
    ];
    if (kind === "sidepart" || kind === "pixie") return [
      [251, 108, 159, 57, 79, 147, 42, 225],
      [242, 113, 179, 93, 136, 188, 65, 191],
      [249, 124, 201, 125, 179, 219, 75, 225],
      [246, 122, 232, 193, 210, 210, 157, 228],
      [244, 105, 303, 85, 358, 146, 340, 270],
      [249, 117, 302, 135, 305, 201, 348, 237]
    ];
    if (kind === "bun") return [
      [67, 253, 71, 134, 206, 173, 252, 84],
      [55, 204, 86, 109, 159, 147, 201, 83],
      [230, 96, 237, 126, 290, 162, 352, 234],
      [245, 88, 330, 131, 344, 200, 355, 264]
    ];
    const part = kind === "waves" ? 156 : 201;
    return [
      [part, 104, 57, 70, 2, 270, 78, 434],
      [part, 109, 109, 115, 23, 274, 76, 399],
      [part, 117, 139, 205, 37, 220, 82, 323],
      [part, 108, 261, 8, 407, 219, 333, 423],
      [part, 109, 262, 68, 335, 220, 350, 393],
      [part, 123, 238, 167, 245, 273, 356, 301],
      [part, 129, 212, 221, 294, 299, 342, 385],
      [part, 96, 207, 67, 304, 58, 367, 211],
      [part, 99, 194, 81, 285, 156, 337, 241],
      [part, 94, 153, 155, 261, 218, 316, 258]
    ];
  }
  function flowPaths(kind, back, random) {
    const paths = ["", "", ""];
    const px = (v) => Math.round(v * 10) / 10;
    if (kind === "buzz") {
      for (let i = 0; i < 620; i++) {
        const x = 52 + random() * 299, y = 94 + random() * 203;
        paths[i % 2] += `M${px(x)} ${px(y)}l${px((200 - x) * 0.022)} -4 1 4Z`;
      }
      return paths;
    }
    for (const curve of guides(kind, back, random)) {
      const curl = kind === "curls";
      const count = curl ? 8 : 15;
      for (let i = 0; i < count; i++) {
        const band = i === 0 ? 2 : i % 2;
        const offset = (random() - 0.5) * (curl ? 25 : 39);
        const width = band === 2 ? 9 + random() * 12 : 0.8 + random() * 2.6;
        const points = [];
        for (let j = 0; j < 8; j += 2) {
          const prev = Math.max(0, j - 2), next = Math.min(6, j + 2);
          const dx = curve[next] - curve[prev], dy = curve[next + 1] - curve[prev + 1];
          const len = Math.hypot(dx, dy) || 1;
          const d2 = offset + random() * 5;
          const x = curve[j] - dy * d2 / len, y = curve[j + 1] + dx * d2 / len;
          const point = (w) => px(x - dy * w / len) + " " + px(y + dx * w / len);
          points.push([point(0), point(width)]);
        }
        const [a, b, c, d] = points;
        paths[band] += `M${a[0]}C${b[0]} ${c[0]} ${d[0]}C${c[1]} ${b[1]} ${a[0]}Z`;
      }
    }
    return paths;
  }
  function addStrands({ hair: hair3, hairBack, person, id, create, layer: layer2, defs }) {
    const random = randomSource("strands/" + person.identity.phase);
    const kind = person.cut || person.hair;
    const overlays = [];
    for (const [root, back] of [[hair3, false], [hairBack, true]]) {
      if (!root) continue;
      const name = back ? "back" : "front";
      const clipId = silhouette(root, create, defs, id + "-strands-" + name, person, back);
      if (!clipId) continue;
      const group = layer2(create("g", { mask: "url(#" + clipId + ")", "pointer-events": "none" }), "hair-strands-" + name);
      const ramp = create("linearGradient", { id: id + "-shine-" + name, gradientUnits: "userSpaceOnUse" });
      const stops2 = [0, 0.38, 0.59, 1].map((offset) => create("stop", { offset }));
      ramp.append(...stops2);
      defs.append(ramp);
      const [light, dark, wide] = flowPaths(kind, back, random);
      const lock = (d, fill, opacity) => create("path", { d, fill, opacity, stroke: "none" });
      const shine = "url(#" + ramp.id + ")";
      group.append(lock(wide, shine, 0.28), lock(dark, "#110912", kind === "curls" ? 0.26 : 0.36), lock(light, shine, 0.76));
      const transform = person.cut && root.firstElementChild?.getAttribute("transform");
      if (transform) for (const path of group.children) path.setAttribute("transform", transform);
      root.append(group);
      overlays.push({ group, ramp, stops: stops2, back, mirror: root.getAttribute("transform")?.includes("scale(-1") ? -1 : 1 });
    }
    const highlights = hair3.querySelector('[data-layer="hair-highlights"],[data-layer="hair-detail"]');
    return ({ light, strands, hairDetail }) => {
      const strength = strands * light.power;
      for (const { group, ramp, stops: stops2, back, mirror } of overlays) {
        group.setAttribute("opacity", strength * (back ? 0.72 : 1));
        const x = light.direction * mirror;
        const y = back ? 329 : 175;
        ramp.setAttribute("x1", 200 + x * 160);
        ramp.setAttribute("y1", y - 120 - light.elevation * 40);
        ramp.setAttribute("x2", 200 - x * 160);
        ramp.setAttribute("y2", y + 180 - light.elevation * 60);
        const opacity = [0.065, 0.235 + light.sheen * 0.32, 0.115, 0.035];
        stops2.forEach((s, i) => {
          s.setAttribute("stop-color", light.warmth < 0 ? "#dce4ff" : "#ffdfb6");
          s.setAttribute("stop-opacity", opacity[i]);
        });
      }
      highlights?.setAttribute("opacity", hairDetail * (1 - strength * (kind === "buzz" ? 0.28 : 1)));
    };
  }

  // studio/render/svg/paint-definitions.js
  var paintRef = (id) => `url(#${id})`;
  function gradient(create, defs, id, type, offsets, attrs = {}) {
    const node = create(type, { id, ...attrs });
    const stops2 = offsets.map((offset) => create("stop", { offset: offset + "%" }));
    node.append(...stops2);
    defs.append(node);
    return {
      fill: paintRef(id),
      set(values) {
        for (const [i, [color, opacity = 1]] of values.entries()) {
          stops2[i].setAttribute("stop-color", color);
          stops2[i].setAttribute("stop-opacity", opacity);
        }
      },
      axis(x1, y1, x2, y2, unit4 = "%") {
        node.setAttribute("x1", x1 + unit4);
        node.setAttribute("y1", y1 + unit4);
        node.setAttribute("x2", x2 + unit4);
        node.setAttribute("y2", y2 + unit4);
      },
      focus(x, y) {
        node.setAttribute("fx", x + "%");
        node.setAttribute("fy", y + "%");
      },
      ellipse(x, y, angle, rx, ry) {
        node.setAttribute("gradientTransform", `translate(${x} ${y}) rotate(${angle}) scale(${rx} ${ry})`);
      }
    };
  }
  function withPaint(nodes, fill) {
    const originals = nodes.map((node) => [node, node.getAttribute("fill")]);
    return (enabled) => {
      for (const [node, original] of originals) {
        const color = enabled ? fill : original;
        if (color == null) node.removeAttribute("fill");
        else node.setAttribute("fill", color);
      }
    };
  }

  // studio/render/svg/portrait-materials.js
  var named = (group, name) => group.querySelector(`[data-layer="${name}"]`);
  function eyeMaterial({ eye: eye2, id, create, layer: layer2, defs }) {
    const [lidClip, sclera3, lidLine] = eye2.paths;
    const iris3 = eye2.iris.firstElementChild;
    const oldGlint = eye2.iris.lastElementChild;
    const irisColor = iris3.getAttribute("fill") ?? "#50392d";
    const scleraColor = sclera3.getAttribute("fill") ?? "#fff9ee";
    const white = gradient(create, defs, id + "-white", "linearGradient", [0, 43, 74, 100]);
    const color = gradient(create, defs, id + "-iris", "radialGradient", [0, 48, 73, 100]);
    const lidShade = gradient(create, defs, id + "-lid-contact", "linearGradient", [0, 32, 63, 100], {
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 1
    });
    const applyWhite = withPaint([sclera3], white.fill);
    const applyColor = withPaint([iris3], color.fill);
    const clip = paintRef(lidClip.parentElement.id);
    const contact = layer2(create("path", { fill: lidShade.fill, opacity: 0, "pointer-events": "none" }), "sclera-contact");
    const reflections = layer2(create("g", { "clip-path": clip, opacity: 0, "pointer-events": "none" }), "corneal-reflection");
    const glint = create("g");
    glint.append(
      create("ellipse", { cx: 0, cy: 0, rx: 3.8, ry: 2.45, fill: "#fff8e9", transform: "rotate(-19)" }),
      create("circle", { cx: 4.6, cy: 4.5, r: 1.15, fill: "#edf4ff", opacity: 0.63 })
    );
    reflections.append(glint);
    lidLine.before(contact, reflections);
    let lighting;
    return {
      setLight(light, skin) {
        lighting = light;
        const power = light.power;
        const enabled = power > 0;
        applyWhite(enabled);
        applyColor(enabled);
        if (!enabled) {
          oldGlint.removeAttribute("opacity");
          contact.setAttribute("opacity", 0);
          reflections.setAttribute("opacity", 0);
          return;
        }
        const scleraTone = palette(scleraColor, light);
        const irisTone = palette(irisColor, light);
        white.axis(...lightAxis(50, 50, light.direction, -light.elevation, 48));
        white.set([[scleraTone.lit], [scleraTone.mid], [scleraTone.mid], [scleraTone.shade]]);
        color.focus(50 - light.direction * 14, 53 + light.elevation * 15);
        color.set([[irisTone.shade], [irisTone.lit], [irisTone.mid], [irisTone.shade]]);
        lidShade.set([[skin.shade, 0.69], [skin.shade, 0.29 + light.softness * 0.13], [skin.bounce, 0.04], [skin.bounce, 0]]);
        oldGlint.setAttribute("opacity", 1 - power);
      },
      draw(pose, blink) {
        if (!lighting?.power) return;
        const { power, direction, elevation, contact: depth, sheen, fill } = lighting;
        contact.setAttribute("d", sclera3.getAttribute("d"));
        contact.setAttribute("opacity", power * depth * (1 - fill * 0.46) * (1 - blink * 0.45));
        glint.setAttribute("transform", `translate(${direction * 4.8 + (pose.gaze ?? 0) * 0.045} ${-3 - elevation * 3.3 + (pose.vertical ?? 0) * 0.026})`);
        reflections.setAttribute("opacity", power * (0.45 + sheen * 0.55) * (1 - blink));
      }
    };
  }
  function hairMaterial({ hair: hair3, person, id, create, layer: layer2, defs }) {
    const base = (person.cut ? hair3.firstElementChild : hair3).querySelector("path");
    const color = gradient(create, defs, id + "-hair-volume", "linearGradient", [0, 49, 100]);
    const shine = gradient(create, defs, id + "-hair-sheen", "linearGradient", [0, 22, 38, 51, 61, 71, 100]);
    const overlay = layer2(create("g", { opacity: 0, "pointer-events": "none" }), "hair-light");
    const geometry = { d: base.getAttribute("d"), stroke: "none" };
    overlay.append(create("path", { ...geometry, fill: color.fill }), create("path", { ...geometry, fill: shine.fill }));
    base.after(overlay);
    return (light) => {
      const { power, direction, elevation, softness, sheen, rim, fill } = light;
      overlay.setAttribute("opacity", power);
      if (!power) return;
      const tone = palette(person.hairColor, light);
      const buzz = person.hair === "buzz" && !person.cut;
      const weak = buzz ? 0.36 : 1;
      color.axis(50 + direction * 46, 28 - elevation * 24, 50 - direction * 46, 80 + elevation * 20);
      color.set([[tone.lit, 0.38 * weak], [tone.mid, 0.14 * weak], [tone.shade, (0.54 - fill * 0.29) * weak]]);
      const tilt = direction * 31 + (person.cut === "sidepart" ? 14 : 0);
      const height = 50 - elevation * 23;
      shine.axis(50 - tilt, height - 33, 50 + tilt, height + 36);
      const bright = sheen * weak;
      shine.set([
        [tone.lit, 0],
        [tone.lit, bright * 0.05],
        [tone.lit, bright * (0.19 + softness * 0.11)],
        [tone.lit, bright * 0.58],
        [tone.bounce, bright * 0.13],
        [tone.bounce, bright * (0.18 + rim * 0.21)],
        [tone.bounce, 0]
      ]);
    };
  }
  function bustMaterial({ neck, shirt, silhouette: silhouette2, person, id, create, layer: layer2, defs }) {
    const neckSkin = named(neck, "neck-skin");
    const oldChin = named(neck, "under-chin-shadow");
    const oldNeckLight = named(neck, "neck-light");
    const oldShoulder = named(shirt, "shoulder-light");
    const shirtFabric = named(shirt, "shirt-fabric");
    const neckLight = gradient(create, defs, id + "-neck-light", "linearGradient", [0, 45, 70, 100]);
    const topLight = gradient(create, defs, id + "-fabric", "linearGradient", [0, 34, 69, 100], {
      gradientUnits: "userSpaceOnUse"
    });
    const trimLight = gradient(create, defs, id + "-fabric-trim", "linearGradient", [0, 34, 69, 100], {
      gradientUnits: "userSpaceOnUse"
    });
    const neckPaint = withPaint([neckSkin], neckLight.fill);
    const topNodes = [...shirt.querySelectorAll("[fill]")];
    const raised = /* @__PURE__ */ new Set(["denim-pocket", "denim-collar", "left-lapel", "right-lapel"]);
    const panels = topNodes.filter((node) => raised.has(node.dataset.layer));
    const panelLight = panels.length && gradient(create, defs, id + "-fabric-panel", "linearGradient", [0, 38, 100]);
    const panelPaint = panels.length && withPaint(panels, panelLight.fill);
    const topPaint = withPaint(topNodes.filter((node) => node.getAttribute("fill") === person.top && !raised.has(node.dataset.layer)), topLight.fill);
    const accent = person.accent ?? "#c6b79f";
    const trimPaint = withPaint(topNodes.filter((node) => accent !== person.top && node.getAttribute("fill") === accent), trimLight.fill);
    const radialSpace = { gradientUnits: "userSpaceOnUse", cx: 0, cy: 0, r: 1 };
    const volume = (name, contour, stops2) => {
      const tone = gradient(create, defs, id + "-" + name, "radialGradient", stops2, radialSpace);
      const shape = layer2(create("path", {
        d: contour,
        fill: tone.fill,
        opacity: 0,
        "pointer-events": "none"
      }), name);
      return { tone, shape };
    };
    const neckVolume = volume("neck-volume", neckSkin.getAttribute("d"), [0, 29, 66, 100]);
    const collar = named(shirt, "outfit-collar");
    const shoulders = [-1, 1].map((side) => {
      const highlight = volume(
        `shoulder-volume-${side < 0 ? "left" : "right"}`,
        shirtFabric.getAttribute("d"),
        [0, 42, 75, 100]
      );
      if (collar) collar.before(highlight.shape);
      else shirt.append(highlight.shape);
      return { side, ...highlight };
    });
    const clipId = id + "-neck-clip";
    const clip = create("clipPath", { id: clipId });
    clip.append(create("path", { d: neckSkin.getAttribute("d") }));
    defs.append(clip);
    const cast2 = layer2(create("g", { "clip-path": paintRef(clipId), opacity: 0, "pointer-events": "none" }), "chin-cast-shadow");
    const jawId = id + "-jaw-caster";
    silhouette2.setAttribute("id", jawId);
    silhouette2.removeAttribute("fill");
    const movingJaw = create("g");
    cast2.append(movingJaw);
    const projections = [0, 0.45, 1].map((t) => {
      const node = create("use", { href: "#" + jawId, opacity: 0.43 - 0.26 * t });
      movingJaw.append(node);
      return { node, t };
    });
    neckSkin.after(neckVolume.shape, cast2);
    const oldOpacity = [oldChin, oldNeckLight, oldShoulder].map((node) => [node, node.getAttribute("opacity")]);
    let lighting;
    return {
      setLight(light, skin) {
        lighting = light;
        const { power, direction, elevation, fill, softness, sheen, contact } = light;
        if (panelPaint) panelPaint(power > 0);
        for (const setPaint of [neckPaint, topPaint, trimPaint]) setPaint(power > 0);
        for (const [node, original] of oldOpacity) node.setAttribute("opacity", power ? Number(original) * (1 - power * (node === oldChin ? 1 : 0.7)) : original);
        cast2.setAttribute("opacity", power * (0.28 + contact * 0.72) * (1 - fill * 0.45));
        neckVolume.shape.setAttribute("opacity", power);
        for (const shoulder of shoulders) shoulder.shape.setAttribute("opacity", power);
        if (!power) return;
        neckLight.axis(50 + direction * 41, 27 - elevation * 17, 50 - direction * 41, 82);
        neckLight.set([[skin.lit], [skin.mid], [skin.shade], [skin.bounce]]);
        neckVolume.tone.ellipse(200 + direction * 31, 525 - elevation * 10, -direction * 12, 72, 81);
        neckVolume.tone.set([[skin.lit, 0.29], [skin.lit, 0.21], [skin.bounce, 0.1], [skin.shade, 0]]);
        const cloth = palette(person.top, light);
        if (panelLight) {
          const panel = palette(person.top, { ...light, exposure: light.exposure - 0.52 * power });
          panelLight.axis(50 + direction * 42, 20 - elevation * 18, 50 - direction * 42, 96);
          panelLight.set([[panel.lit], [panel.mid], [panel.shade]]);
        }
        const thread = palette("#e9d8c1", light);
        for (const { side, tone } of shoulders) {
          const facing = 0.5 + side * direction * 0.5;
          const glow = 0.025 + facing * (0.055 + sheen * 0.09);
          const falloff = (0.13 - facing * 0.095) * (1 - fill * 0.65);
          tone.ellipse(200 + side * (154 + facing * 10), 613 - elevation * 18, side * 24, 173, 74 + softness * 26);
          tone.set([[thread.lit, glow], [cloth.lit, glow * 0.79], [cloth.shade, falloff], [cloth.shade, 0]]);
        }
        for (const [manager, base] of [[topLight, person.top], [trimLight, accent]]) {
          const tone = palette(base, light);
          manager.axis(...lightAxis(200, 619, direction, -elevation * 0.62, 187), "");
          manager.set([[tone.lit], [tone.mid, 1 - sheen * 0.035], [tone.shade], [tone.bounce]]);
        }
        cast2.setAttribute("fill", skin.shade);
        for (const { node, t } of projections) {
          const depth = 14 + (t - 0.4) * (6 + 16 * softness);
          node.setAttribute("transform", `translate(${-direction * depth} ${6 + elevation * depth * 1.65 + t * 7})`);
        }
      },
      draw(pose) {
        if (!lighting?.power) return;
        const y = (pose.nod ?? 0) - (pose.breath ?? 0) * 0.35;
        movingJaw.setAttribute("transform", `translate(0 ${y}) rotate(${(pose.tilt ?? 0) * 0.075} 200 440)`);
      }
    };
  }
  function addMaterials({ eyes: eyes2, hair: hair3, hairBack, surface: surface2, silhouette: silhouette2, neck, shirt, person, id, create, layer: layer2, defs }) {
    const eyeSurfaces = eyes2.map((eye2, index) => eyeMaterial({ eye: eye2, id: `${id}-eye-${index}`, create, layer: layer2, defs }));
    const hairSurface = hairMaterial({ hair: hair3, person, id, create, layer: layer2, defs });
    const bust = bustMaterial({ neck, shirt, silhouette: silhouette2, person, id, create, layer: layer2, defs });
    let details, strands, fibers;
    return {
      setStyle(style) {
        const { light } = style;
        if (style.eyeDetail && !details) {
          details = eyes2.map((eye2, i) => addEyeDetail({ eye: eye2, person, id: id + "-detail-" + i, create, layer: layer2, defs }));
        }
        if (style.strands && !strands) {
          strands = addStrands({ hair: hair3, hairBack, person, id, create, layer: layer2, defs });
          fibers = facialHair({ eyes: eyes2, surface: surface2, person, id, create, layer: layer2, defs });
        }
        const skin = light.power ? palette(person.skin, light) : null;
        for (const eye2 of eyeSurfaces) eye2.setLight(light, skin);
        hairSurface(light);
        bust.setLight(light, skin);
        if (details) for (const detail of details) detail.setStyle(style);
        strands?.(style);
        fibers?.(style);
      },
      draw(pose, blink = 0) {
        for (const eye2 of eyeSurfaces) eye2.draw(pose, blink);
        if (details) for (const detail of details) detail.draw(pose, blink);
        bust.draw(pose);
      }
    };
  }

  // studio/core/character/headwear.js
  var hats = {
    beanie: "Czapka z dzianiny",
    cap: "Bejsbolówka",
    beret: "Beret",
    bucket: "Kapelusz rybacki",
    flatcap: "Kaszkiet",
    fedora: "Fedora"
  };

  // studio/render/svg/portrait-hats.js
  var ink = "#382622";
  var nextHat = 0;
  var designs = {
    beanie({ fabric: fabric3, panel, stitch }) {
      fabric3("M61 207 C53 169 66 124 90 96 C117 65 154 52 200 51 C248 50 288 66 314 95 C338 122 348 172 339 207 Q201 223 61 207 Z");
      panel("M65 190 Q200 204 335 190 L340 220 Q200 240 60 220 Z");
      for (let x = 70; x <= 330; x += 10) {
        const arc = 1 - ((x - 200) / 140) ** 2;
        stitch(`M${x} ${194 + arc * 5} Q${x + 1} ${206 + arc * 8} ${x} ${219 + arc * 8}`, 0.28);
      }
      stitch("M99 175 Q113 103 166 62 M268 172 Q263 110 226 55", 0.25);
      stitch("M70 187 Q200 200 330 187", 0.38, 1.8);
    },
    cap({ fabric: fabric3, panel, stitch, highlight, accent, shadow }) {
      fabric3("M64 205 Q60 134 99 97 Q135 60 199 58 Q271 58 309 99 Q340 134 342 208 Q207 228 64 205 Z");
      stitch("M70 195 Q200 209 338 200 M134 193 Q135 104 190 63 M255 195 Q256 105 207 63", 0.43, 2.3);
      accent("M190 60 Q199 50 211 59 Q207 65 190 60 Z", 0.8);
      panel("M69 203 Q154 185 247 190 Q334 194 365 211 Q384 221 374 230 Q354 239 308 226 Q199 209 74 226 Q61 220 69 203 Z", shadow);
      highlight("M74 208 Q174 188 269 199 Q328 205 359 219", 0.43, 2.5);
      stitch("M75 219 Q175 203 265 215 Q317 222 348 230", 0.24, 1.6, "5 5");
    },
    beret({ fabric: fabric3, panel, stitch, highlight, accent, shadow }) {
      fabric3("M61 202 Q47 179 56 149 Q70 103 119 74 C165 48 222 49 270 71 Q335 96 352 139 Q363 167 341 202 Q242 217 61 202 Z");
      accent("M187 58 Q182 47 190 43 Q195 43 198 47 Q189 49 194 58 Z", 0.72);
      panel("M61 193 Q175 202 250 193 Q313 188 342 185 L340 208 Q214 229 61 212 Z", shadow);
      stitch("M63 180 Q116 109 197 99 Q264 88 311 111 M261 193 Q318 185 338 155", 0.29, 2.6);
      highlight("M76 156 Q98 110 157 85 Q179 75 213 73", 0.34, 3.2);
      stitch("M70 207 Q206 218 333 202", 0.48, 1.8, "4 5");
    },
    bucket({ fabric: fabric3, panel, stitch, highlight, accent, shadow }) {
      panel("M70 170 Q200 150 330 170 L371 218 Q334 229 299 226 Q200 237 100 226 Q49 229 30 219 Z", shadow);
      fabric3("M59 199 L75 155 L86 112 Q93 82 128 70 Q205 45 278 72 Q314 84 321 111 L341 199 Q214 222 59 199 Z");
      panel("M63 180 Q199 201 336 180 L342 201 Q201 223 58 201 Z");
      stitch("M94 111 Q193 80 310 111 M79 157 Q192 134 323 157", 0.42, 2.2);
      stitch("M44 214 Q200 235 355 214 M56 207 Q200 226 344 207", 0.52, 1.7, "4 5");
      highlight("M70 187 Q191 206 325 187", 0.38, 1.9);
      accent("M109 138 a3.4 3.4 0 1 1 0 .1 Z M285 138 a3.4 3.4 0 1 1 0 .1 Z", 0.55);
    },
    flatcap({ fabric: fabric3, panel, stitch, highlight, shadow }) {
      fabric3("M56 202 Q58 158 85 120 Q112 84 156 72 Q208 58 254 74 Q320 93 340 140 Q356 174 346 203 Q219 219 56 202 Z");
      panel("M59 197 Q152 202 231 189 Q311 177 356 194 Q372 201 365 211 Q340 226 293 215 Q228 205 163 212 Q103 222 58 214 Z", shadow);
      panel("M59 200 Q89 152 156 120 Q236 80 291 102 Q324 117 343 160 Q355 173 347 190 Q306 182 243 192 Q151 207 59 200 Z");
      stitch("M66 197 Q157 201 241 188 Q318 177 342 186 M107 170 Q183 110 274 107", 0.38, 2.1, "5 4");
      highlight("M86 130 Q111 91 169 77 Q220 68 258 82", 0.36, 3.1);
    },
    fedora({ fabric: fabric3, panel, stitch, highlight, accent, shadow }) {
      panel("M71 178 Q199 157 330 179 C365 188 397 201 396 213 Q394 229 332 231 Q295 234 250 224 Q204 217 167 224 Q109 235 59 228 Q7 222 5 210 Q6 192 71 178 Z", shadow);
      fabric3("M65 192 L78 125 Q82 91 111 68 Q139 48 166 65 Q199 80 231 63 Q269 44 292 69 Q324 95 330 123 L338 190 Q248 214 65 192 Z");
      panel("M67 172 Q204 197 334 171 L338 195 Q205 220 63 195 Z", shadow);
      accent("M68 187 Q199 212 336 186 L337 192 Q201 217 65 193 Z", 0.67);
      stitch("M123 72 Q158 92 197 91 Q238 91 273 71 M106 116 Q111 89 129 82 M294 113 Q290 92 275 82", 0.49, 2.5);
      highlight("M22 213 Q89 227 151 218 M252 219 Q337 235 378 218", 0.38, 2.6);
    }
  };
  function tint(color, toward, amount2) {
    const colorAt = (hex, index) => parseInt(hex.slice(index, index + 2), 16);
    return "#" + [1, 3, 5].map((index) => Math.round(
      colorAt(color, index) * (1 - amount2) + colorAt(toward, index) * amount2
    ).toString(16).padStart(2, "0")).join("");
  }
  function drawHat({ head, person, create, layer: layer2 }) {
    if (!Object.hasOwn(hats, person.hat)) return;
    const hex = (value, fallback) => /^#[0-9a-f]{6}$/i.test(value ?? "") ? value : fallback;
    const color = hex(person.hatColor, "#454956");
    const trim3 = hex(person.accent, "#c8a47f");
    const shadow = tint(color, "#221b23", 0.36);
    const light = tint(color, "#fff1d9", 0.34);
    const fatness = Math.min(1, Math.max(0, person.face?.fatness ?? 0.5));
    const scale = (120 + 30 * fatness) / 140;
    const hat3 = layer2(create("g", { transform: `translate(200 0) scale(${scale} 1) translate(-200 0)` }), "headwear");
    hat3.setAttribute("data-hat", person.hat);
    const id = `hat-fabric-${++nextHat}`;
    const gradient2 = create("linearGradient", { id, x1: "20%", y1: "5%", x2: "75%", y2: "98%" });
    gradient2.append(
      create("stop", { offset: "0%", "stop-color": tint(color, "#fff1d9", 0.23) }),
      create("stop", { offset: "58%", "stop-color": color }),
      create("stop", { offset: "100%", "stop-color": shadow })
    );
    const defs = create("defs");
    defs.append(gradient2);
    hat3.append(defs);
    const outline = { stroke: ink, "stroke-width": 4, "stroke-linejoin": "round" };
    const paint = (d, fill, attrs) => hat3.append(create("path", { d, fill, ...attrs }));
    const line = (d, stroke, opacity, width, dash) => paint(d, "none", {
      stroke,
      opacity,
      "stroke-width": width,
      "stroke-linecap": "round",
      ...dash ? { "stroke-dasharray": dash } : {}
    });
    designs[person.hat]({
      fabric: (d) => paint(d, `url(#${id})`, outline),
      panel: (d, fill = tint(color, "#201922", 0.17)) => paint(d, fill, outline),
      stitch: (d, opacity, width = 2.4, dash) => line(d, ink, opacity, width, dash),
      highlight: (d, opacity, width) => line(d, light, opacity, width),
      accent: (d, opacity) => paint(d, trim3, { opacity }),
      shadow
    });
    head.append(hat3);
  }

  // studio/render/svg/portrait-hair.js
  var cuts = {
    waves: {
      back: "M64 172 Q-4 230 32 340 C-8 418 58 432 30 495 Q114 493 122 447 H284 Q350 487 380 453 Q332 420 366 347 Q385 257 325 159Z",
      front: "M62 352 C18 317 43 257 34 210 Q30 148 76 129 Q86 76 151 87 Q206 48 259 87 Q330 78 349 161 Q380 196 341 320 Q328 253 315 219 Q252 238 162 169 Q153 210 79 242 Q90 308 62 352Z",
      locks: "M56 228 Q46 119 141 117 Q76 155 56 228 M135 115 Q238 36 308 145 Q241 83 135 115 M180 152 Q242 187 299 179 Q266 210 180 152"
    },
    curls: {
      back: "M48 182 Q13 248 68 309 L308 305 Q380 264 338 185Z",
      locks: "M63 187 Q22 141 89 137 Q54 153 63 187 M101 133 Q94 80 152 98 Q121 100 101 133 M159 151 Q171 86 228 137 Q188 115 159 151 M233 92 Q292 77 284 135 Q269 97 233 92 M293 178 Q319 131 341 186 Q314 161 293 178"
    },
    sidepart: {
      front: "M63 287 Q29 200 68 148 Q77 92 137 93 Q213 48 273 102 Q341 107 342 213 L333 285 L306 209 Q273 191 261 153 Q205 218 88 209Z",
      locks: "M68 187 Q123 75 250 106 Q137 106 68 187 M96 190 Q194 158 235 123 Q210 172 96 190 M280 125 Q323 143 325 200 Q307 149 280 125"
    },
    pixie: {
      front: "M65 300 Q28 249 54 192 L33 199 Q37 129 111 111 L86 90 Q134 71 171 88 Q238 46 298 100 L325 91 L320 127 Q378 169 339 271 L306 206 Q277 208 251 165 Q237 204 169 224 L185 199 Q139 237 88 240Z",
      locks: "M61 176 Q94 103 203 107 Q135 117 61 176 M103 212 Q199 148 227 116 Q207 173 103 212 M257 106 Q315 126 316 184 Q278 131 257 106"
    },
    long: {
      back: "M53 210 C3 330 65 445 9 576 L113 556 Q143 513 141 446 L252 414 Q250 544 307 592 L390 625 Q346 526 359 381 Q375 190 288 121Z",
      front: "M51 474 Q62 388 33 293 C8 81 154 66 203 91 C307 64 379 166 351 324 Q334 405 364 524 Q299 426 322 288 Q242 259 202 157 Q178 235 79 264 Q101 372 51 474Z",
      locks: "M52 316 Q20 123 180 108 Q62 155 52 316 M222 104 Q345 121 341 271 Q309 148 222 104 M213 134 Q264 210 301 229 Q249 218 213 134"
    },
    bun: {
      front: "M62 278 Q28 185 79 136 Q132 73 202 88 Q328 73 345 208 L338 293 Q295 196 235 190 Q139 169 85 226Z",
      locks: "M64 209 Q72 102 189 105 Q100 132 64 209 M106 182 Q149 111 203 106 Q137 150 106 182 M233 104 Q293 101 322 193 Q270 124 233 104"
    }
  };
  function curlyShape(phase) {
    const random = randomSource("curl/" + phase);
    const vary = (n) => Math.round((random() * 2 - 1) * n);
    const crown = [[43, 144], [82, 103], [131, 82], [192, 72], [251, 77], [311, 101], [350, 141]];
    const fringe = [[317, 218], [284, 209], [233, 201], [193, 212], [131, 203], [83, 215]];
    function edge(roots, side) {
      let path = "";
      let [x, y] = roots[0];
      for (let i = 1; i < roots.length; i++) {
        const [rx, ry] = roots[i];
        const last = i === roots.length - 1;
        const u = rx + (last ? 0 : vary(8)), v = ry + (last ? 0 : vary(7));
        const height = 22 + vary(9);
        const lean = vary(10);
        const slope = (v - y) * 0.35;
        path += ` C${x + lean + slope} ${y + side * height} ${u + lean + slope} ${v + side * (height + vary(9))} ${u} ${v}`;
        x = u;
        y = v;
      }
      return path;
    }
    return `M59 282 Q12 263 34 219 Q-3 171 43 144${edge(crown, -1)} Q390 160 365 214 Q383 257 337 282 L317 218${edge(fringe, 1)} Q67 250 59 282Z`;
  }
  function customHair({ hair: hair3, hairBack, person, headAnchor, create, layer: layer2 }) {
    const { cut, hairColor: fill, hat: hat3 } = person;
    let { front, back, locks: locks2 } = cuts[cut];
    if (cut === "curls") front = curlyShape(person.appearance?.hairPhase ?? person.identity.phase);
    const scale = (120 + 30 * person.face.fatness) / 140;
    const side = person.appearance?.partSide ?? 1;
    const matrix = `translate(${headAnchor.x} ${headAnchor.y - 440}) scale(${side * scale} 1) translate(-200 0)`;
    const shape = (d) => create("path", { d, fill, stroke: "#302324", "stroke-width": 5, "stroke-linejoin": "round" });
    hair3.removeAttribute("transform");
    hair3.replaceChildren();
    const frontGroup = create("g", { transform: matrix });
    const backGroup = create("g", { transform: matrix });
    if (back) backGroup.append(shape(back));
    if (cut === "bun" && !hat3) {
      backGroup.append(shape("M207 145 C156 128 165 47 247 48 Q343 46 319 144Z"));
    }
    if (backGroup.childElementCount) hairBack.append(backGroup);
    if (hat3) {
      frontGroup.setAttribute("transform", matrix + " translate(0 68) scale(1 .74)");
    }
    frontGroup.append(shape(front));
    const highlights = layer2(create("g"), "hair-highlights");
    highlights.append(create("path", { d: locks2, fill: "#ffdfae", opacity: 0.34 }));
    frontGroup.append(highlights);
    hair3.append(frontGroup);
    return highlights;
  }

  // studio/render/svg/portrait-anatomy.js
  function drawFeatures({ nose, ears, person, create, layer: layer2 }) {
    const { face, skin } = person;
    const { wide, noseSize: size3, noseLength: length, noseFlip } = person.anatomy;
    const width = (wide ? 1.17 : 0.96) * (0.42 + 0.65 * size3);
    const turn = noseFlip ? -1 : 1;
    nose.replaceChildren();
    nose.setAttribute("transform", `translate(200 370) scale(${turn * width} ${length})`);
    const path = (d, attrs) => create("path", { d, ...attrs });
    const line = { fill: "none", stroke: "#58352d", "stroke-width": 3, "stroke-linecap": "round" };
    const shade = { fill: "#5b302c", opacity: 0.17 };
    const light = { fill: "#fff1ce", opacity: 0.32 };
    nose.append(
      layer2(path(
        wide ? "M13 -53 C12 -29 18 -15 25 0 L13 10 Q16 -8 13 -16 Q8 -37 13 -53Z" : "M10 -58 C10 -29 17 -16 21 0 L10 8 Q15 -6 11 -18 Q5 -40 10 -58Z",
        shade
      ), "bridge"),
      layer2(path("M-8 -47 Q-5 -23 -12 -3 Q-4 -9 -4 -28Z", light), "bridge-glint"),
      path("M-26 16 Q-20 23 -6 24 Q2 34 9 25 Q26 24 29 13 Q11 9 -26 16Z", shade),
      layer2(path("M-24 2 Q-15 0 -12 -4 Q1 -13 14 -3 Q18 1 24 2 Q33 10 24 18 Q15 18 6 22 Q0 26 -6 22 Q-15 18 -24 18 Q-33 10 -24 2Z", { fill: skin }), "tip"),
      path("M-24 14 Q-15 9 -7 14 Q1 19 9 13 Q18 8 26 13 Q23 19 13 19 Q5 20 2 24 Q-4 25 -9 20 Q-22 20 -24 14Z", { ...shade, opacity: 0.27 }),
      layer2(path("M-13 2 Q-5 -7 6 -3 Q10 -1 9 1 Q1 0 -6 5 Q-12 6 -13 2Z", light), "tip-glint"),
      path("M-23 2 Q-32 10 -25 16 M23 2 Q32 11 25 16", { ...line, opacity: 0.62 }),
      layer2(path("M-22 16 Q-16 9 -8 18 Q-9 20 -14 18 Q-20 18 -22 16 M22 16 Q16 9 8 18 Q9 20 14 18 Q20 18 22 16", { fill: "#492926" }), "nostrils"),
      path("M-5 21 Q0 25 5 21", { ...line, opacity: 0.67 })
    );
    for (const [i, ear2] of ears.entries()) {
      if (person.hair === "bob") {
        ear2.replaceChildren();
        continue;
      }
      const side = i ? 1 : -1;
      const x = 200 + side * (120 + 30 * face.fatness - 6);
      ear2.setAttribute("transform", `translate(${x} 326) scale(${side} ${0.85 + face.ear.size * 0.15})`);
      ear2.replaceChildren(
        path(
          "M-16 -23 C5 -53 34 -49 30 -18 Q28 0 17 20 C15 39 5 51 -13 42Z",
          { fill: skin, stroke: "#382622", "stroke-width": 4 }
        ),
        path("M3 -21 Q23 -39 21 -12 Q13 -16 10 5 Q16 18 0 22Z", shade),
        path("M6 -20 Q24 -35 20 -10 M11 -4 Q4 5 9 14", { ...line, opacity: 0.5 })
      );
    }
  }

  // studio/core/character/wardrobe.js
  var outfits = Object.freeze({
    hoodie: Object.freeze({ neckline: "crew", shading: 0 }),
    blazer: Object.freeze({ neckline: "v", shading: 0 }),
    zip: Object.freeze({ neckline: "crew", shading: 2 }),
    stripes: Object.freeze({ neckline: "crew", shading: 1 }),
    scarf: Object.freeze({ neckline: "crew", shading: 0 }),
    polo: Object.freeze({ neckline: "scoop", shading: 0 }),
    sweater: Object.freeze({ neckline: "crew", shading: 3 }),
    denim: Object.freeze({ neckline: "v", shading: 0 })
  });

  // studio/render/svg/bust-geometry.js
  var builds = {
    slim: { neck: 65, shoulders: 293 },
    athletic: { neck: 68, shoulders: 307 },
    stocky: { neck: 86, shoulders: 323 }
  };
  function neckline(kind, left, right, y, inset = 0) {
    const start = left + inset * 0.45;
    const end = right - inset * 0.45;
    const edge = y + inset;
    if (kind === "v") {
      return `M${start} ${edge} Q${start + 18} ${edge + 22} 200 ${edge + 52}
      Q${end - 18} ${edge + 22} ${end} ${edge}`;
    }
    const depth = kind === "scoop" ? 45 : 32;
    return `M${start} ${edge} C${start + 6} ${edge + depth - 7} 171 ${edge + depth} 200 ${edge + depth}
    S${end - 6} ${edge + depth - 7} ${end} ${edge}`;
  }
  function bustGeometry(person) {
    const { neck: halfNeck, shoulders } = builds[person.build] ?? builds.athletic;
    const phase = Number.isFinite(person.identity?.phase) ? person.identity.phase : 0.5;
    const wave = (offset) => Math.sin(phase * Math.PI * 2 + offset);
    const neckBias = wave(0) * 2.6;
    const leftHalfNeck = halfNeck + neckBias;
    const rightHalfNeck = halfNeck - neckBias * 0.68;
    const shoulderShift = wave(1.7) * 6.5;
    const leftShoulders = shoulders + shoulderShift;
    const rightShoulders = shoulders - shoulderShift * 0.72;
    const shoulderDropL = wave(2.4) * 2.3;
    const shoulderDropR = wave(4.1) * 2.3;
    const left = 200 - leftHalfNeck;
    const right = 200 + rightHalfNeck;
    const outerLeft = 200 - leftShoulders;
    const outerRight = 200 + rightShoulders;
    const outfitKind = outfits[person.outfit]?.neckline;
    const kind = outfitKind ?? (person.gender === "female" ? person.build === "slim" ? "v" : "scoop" : "crew");
    const collarY = 548;
    const spread = kind === "scoop" ? 24 : 14;
    const collarL = left - spread;
    const collarR = right + spread;
    const stripeBow = 20 + wave(2.9) * 4;
    const stripeTilt = wave(5.2) * 1.8;
    const drape = wave(0.8) * 7;
    return { left, right, outerLeft, outerRight, shoulderDropL, shoulderDropR, outfitKind, kind, collarY, collarL, collarR, stripeBow, stripeTilt, drape };
  }

  // studio/render/svg/portrait-bust.js
  var ink2 = "#382622";
  var nextClothingClip = 0;
  function addOutfit({ shirt, person, create, layer: layer2, path, collarL, collarR, outerLeft, outerRight, stripeBow, stripeTilt }) {
    const outfit = person.outfit;
    const accent = person.accent ?? "#c6b79f";
    const seam = { stroke: ink2, "stroke-width": 3.5, "stroke-linecap": "round", "stroke-linejoin": "round" };
    const detail = (name, d, fill = "none", attrs = {}) => path(name, d, fill, { ...seam, ...attrs });
    const disc = (name, cx, cy, r2, fill = accent) => layer2(create("circle", { cx, cy, r: r2, fill, ...seam }), name);
    const clipId = `clothing-${++nextClothingClip}`;
    const clip = create("clipPath", { id: clipId });
    clip.append(create("path", { d: shirt.firstElementChild.getAttribute("d") }));
    const fabric3 = layer2(create("g", { "clip-path": `url(#${clipId})` }), "outfit-" + outfit);
    const collar = layer2(create("g"), "outfit-collar");
    shirt.append(clip, fabric3, collar);
    const l = collarL;
    const r = collarR;
    const lo = outerLeft + 72;
    const ro = outerRight - 72;
    switch (outfit) {
      case "hoodie":
        collar.append(
          detail("hood", `M${l - 54} 573 Q${l - 16} 493 ${l + 27} 526
          Q158 558 200 580 Q242 558 ${r - 27} 526 Q${r + 16} 493 ${r + 54} 573
          C253 570 239 598 200 609 C161 598 147 570 ${l - 18} 569 Z`, accent),
          detail(
            "hood-opening",
            `M${l + 17} 545 Q158 578 200 596 Q242 578 ${r - 17} 545`,
            "none",
            { opacity: 0.45 }
          ),
          detail(
            "drawstrings",
            "M169 585 Q161 619 168 647 M231 585 Q239 611 231 635",
            "none",
            { stroke: "#eee3cb", "stroke-width": 4 }
          )
        );
        fabric3.append(detail(
          "hood-seams",
          "M68 580 Q105 623 109 696 M332 580 Q295 623 291 696",
          "none",
          { opacity: 0.35 }
        ));
        break;
      case "blazer":
        fabric3.append(detail("blazer-shirt", "M132 558 Q200 583 268 558 L214 692 L186 692 Z", accent));
        collar.append(
          detail("left-lapel", `M${l - 6} 547 L155 561 Q170 599 201 681
          L126 617 L144 603 L112 586 Z`, person.top),
          detail("right-lapel", `M${r + 6} 547 L245 561 Q230 599 199 681
          L274 617 L256 603 L288 586 Z`, person.top),
          detail("welt-pocket", "M265 638 h43", "none", { "stroke-width": 6 }),
          disc("blazer-button", 200, 677, 5)
        );
        break;
      case "zip":
        fabric3.append(
          detail("zip-placket", "M190 574 H210 V706 H190 Z", accent),
          detail("zip-teeth", "M200 581 V706", "none", { "stroke-dasharray": "2 4", "stroke-width": 5 }),
          detail("zip-pockets", "M111 652 L148 634 M289 652 L252 634", "none", { "stroke-width": 5 })
        );
        collar.append(
          detail("stand-collar", `M${l - 4} 554 L${l + 8} 527 Q160 556 199 565
          L201 565 Q240 556 ${r - 8} 527 L${r + 4} 554
          Q247 582 200 586 Q153 582 ${l - 4} 554 Z`, accent),
          detail("zip-pull", "M195 590 H205 L207 605 H193 Z", "#ddd2b9")
        );
        break;
      case "stripes":
        for (const y of [587, 621, 655, 689, 723]) {
          fabric3.append(path("stripe", `M-135 ${y - stripeTilt} Q200 ${y + stripeBow} 535 ${y + stripeTilt}
          V${y + 14 + stripeTilt} Q200 ${y + 14 + stripeBow} -135 ${y + 14 - stripeTilt} Z`, accent));
        }
        break;
      case "scarf":
        collar.append(
          detail("scarf-tail", "M224 562 Q253 553 260 568 L277 654 L271 667 L262 661 L253 669 L244 663 L236 668 Z", accent),
          detail("scarf-wrap", `M${l + 9} 529 Q158 540 198 543 Q244 540 ${r - 8} 524
          L${r + 7} 550 Q263 579 205 584 Q144 582 ${l - 8} 553 Z`, accent),
          detail("scarf-folds", `M${l + 5} 542 Q173 566 221 551 M188 573 Q242 571 ${r - 1} 546
          M251 591 L262 651`, "none", { opacity: 0.5 })
        );
        break;
      case "polo":
        collar.append(
          detail("polo-placket", "M187 578 H213 V632 H187 Z", accent),
          detail("polo-collar", `M${l + 2} 543 Q159 561 197 579 L164 609 Q${l + 16} 590 ${l - 11} 553 Z
          M${r - 2} 543 Q241 561 203 579 L236 609 Q${r - 16} 590 ${r + 11} 553 Z`, accent),
          disc("polo-button", 200, 603, 4, "#eee3cb"),
          disc("polo-button", 200, 622, 4, "#eee3cb")
        );
        break;
      case "sweater":
        collar.append(detail(
          "ribbed-neckband",
          neckline("crew", l, r, 548),
          "none",
          { stroke: accent, "stroke-width": 11 }
        ));
        fabric3.append(
          detail("sweater-yoke", `M${lo} 594 Q112 596 200 624 Q288 596 ${ro} 594
          L${ro} 606 Q288 609 200 638 Q112 609 ${lo} 606 Z`, accent),
          detail(
            "sweater-knit",
            `M${lo} 623 Q112 625 200 654 Q288 625 ${ro} 623`,
            "none",
            { stroke: accent, "stroke-width": 5, "stroke-dasharray": "4 9" }
          )
        );
        break;
      case "denim":
        fabric3.append(
          detail(
            "denim-yoke",
            `M${lo} 593 L132 619 H268 L${ro} 593`,
            "none",
            { stroke: accent, "stroke-width": 4 }
          ),
          detail(
            "denim-pocket",
            "M100 631 H156 V666 L128 677 L100 666 Z M244 631 H300 V666 L272 677 L244 666 Z",
            person.top
          ),
          detail(
            "denim-topstitch",
            "M105 637 H151 M249 637 H295 M194 620 V701 M207 620 V701",
            "none",
            { stroke: accent, "stroke-width": 2.5, "stroke-dasharray": "5 4" }
          )
        );
        collar.append(
          detail("denim-collar", `M${l - 6} 544 Q155 566 194 589 L153 615 L119 565 Z
          M${r + 6} 544 Q245 566 206 589 L247 615 L281 565 Z`, person.top),
          disc("denim-snap", 200, 650, 5, "#dad2b9"),
          disc("denim-snap", 200, 677, 5, "#dad2b9")
        );
        break;
    }
  }
  function drawBust({ neck, shirt, person, create, layer: layer2 }) {
    const {
      left,
      right,
      outerLeft,
      outerRight,
      shoulderDropL,
      shoulderDropR,
      outfitKind,
      kind,
      collarY,
      collarL,
      collarR,
      stripeBow,
      stripeTilt,
      drape
    } = bustGeometry(person);
    const path = (name, d, fill, attrs = {}) => layer2(create("path", { d, fill, ...attrs }), name);
    const outline = { stroke: ink2, "stroke-width": 4, "stroke-linejoin": "round" };
    const seam = { stroke: ink2, "stroke-width": 3, "stroke-linecap": "round" };
    neck.removeAttribute("transform");
    shirt.removeAttribute("transform");
    neck.replaceChildren(
      path("neck-skin", `M${left - 8} 413 Q200 398 ${right + 8} 413
      C${right - 3} 470 ${right - 8} 516 ${right + 4} 537
      Q${right + 14} 554 ${right + 52 + drape * 0.2} 569 L${right + 61 + drape * 0.25} 645 H${left - 61 + drape * 0.25}
      L${left - 52 + drape * 0.2} 569 Q${left - 14} 554 ${left - 4} 537
      C${left + 8} 516 ${left + 3} 470 ${left - 8} 413 Z`, person.skin, outline),
      path("under-chin-shadow", `M${left + 1} 453 Q200 480 ${right - 1} 451
      L${right - 7} 497 Q${right - 13} 520 ${right - 4} 534
      C${right - 37} 507 ${left + 26} 551 ${left + 5} 503 Z`, "#5d3c3a", { opacity: 0.24 }),
      path("neck-light", `M${left + 13} 508 C${left + 22} 540 174 552 190 557
      Q169 563 ${left + 15} 543 Q${left + 23} 526 ${left + 13} 508 Z`, "#fff2db", { opacity: 0.18 })
    );
    const opening = neckline(kind, collarL, collarR, collarY);
    shirt.replaceChildren(
      path("shirt-fabric", `${opening}
      C${right + 41} ${554 + shoulderDropR * 0.25} ${right + 110} ${561 + shoulderDropR} ${outerRight - 49} ${603 + shoulderDropR * 1.1}
      Q${outerRight - 15} ${626 + shoulderDropR * 0.6} ${outerRight} ${654 + shoulderDropR * 0.35} L${outerRight + 7} 752 H${outerLeft - 7}
      L${outerLeft} ${654 + shoulderDropL * 0.35} Q${outerLeft + 15} ${626 + shoulderDropL * 0.6} ${outerLeft + 49} ${603 + shoulderDropL * 1.1}
      C${left - 110} ${561 + shoulderDropL} ${left - 41} ${554 + shoulderDropL * 0.25} ${collarL} ${collarY} Z`, person.top, outline),
      path(
        "collar-trim",
        neckline(kind, collarL, collarR, collarY, 8),
        "none",
        { ...seam, opacity: 0.38 }
      ),
      path("shoulder-light", `M${collarL - 8} 556 Q${left - 86} ${569 + shoulderDropL * 0.35} ${outerLeft + 68} ${599 + shoulderDropL}
      Q${left - 70} ${580 + shoulderDropL * 0.45} ${collarL - 3} 566 Z`, "#fff2db", { opacity: 0.12 }),
      path(
        "fabric-fold",
        `M${outerRight - 71} 614 Q${outerRight - 91 - drape * 0.25} ${644 + shoulderDropR} ${outerRight - 91 - drape * 0.25} 688
      M${outerLeft + 78} 621 Q${outerLeft + 103 + drape * 0.2} ${650 + shoulderDropL} ${outerLeft + 106 + drape * 0.2} 689`,
        "none",
        { ...seam, opacity: 0.18 }
      )
    );
    if (outfitKind) {
      addOutfit({ shirt, person, create, layer: layer2, path, collarL, collarR, outerLeft, outerRight, stripeBow, stripeTilt });
    } else if (kind === "crew" && person.build === "slim") {
      shirt.append(
        path("shirt-placket", "M191 581 V625 Q200 630 209 625 V581", "none", { ...seam, opacity: 0.32 }),
        layer2(create("circle", { cx: 200, cy: 605, r: 2.5, fill: "#fff2db", opacity: 0.43 }), "shirt-button")
      );
    }
  }

  // studio/render/svg/portrait-geometry.js
  var locks = {
    crop: [
      "M78 192 Q122 102 222 108 Q135 128 78 192 M140 175 Q202 97 285 138 Q199 125 140 175",
      "M81 209 Q139 163 186 166 Q120 187 107 215 M214 194 Q289 162 328 206 Q273 183 214 207"
    ],
    bob: [
      "M58 249 Q54 112 202 87 Q82 135 58 249 M117 185 Q188 86 264 117 Q177 123 117 185 M279 138 Q365 216 329 356 Q345 211 279 138",
      "M95 374 Q34 225 142 122 Q68 239 95 374 M234 108 Q335 220 378 218 Q314 235 234 108"
    ],
    ponytail: [
      "M46 300 Q62 122 199 83 Q91 143 46 300 M115 201 Q137 106 250 98 Q160 126 115 201 M250 111 Q330 163 354 287 Q299 150 250 111",
      "M38 278 Q136 221 162 119 Q139 249 38 278 M253 119 Q281 251 368 307 Q279 274 253 119"
    ]
  };
  function hairTexture(hair3, type, id, create, layer2) {
    const gradient2 = hair3.querySelector("linearGradient");
    if (gradient2) {
      gradient2.id = id + "-fade";
      hair3.querySelector("path").style.fill = "url(#" + gradient2.id + ")";
    }
    const clip = create("clipPath", { id: id + "-locks" });
    for (const path of hair3.querySelectorAll("path")) {
      clip.append(create("path", { d: path.getAttribute("d") }));
    }
    const detail = layer2(create("g", { "clip-path": "url(#" + clip.id + ")" }), "hair-detail");
    if (type === "buzz") {
      let seed = 173;
      const random = () => {
        seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
        return seed / 4294967296;
      };
      const d = Array.from({ length: 900 }, () => {
        const x = Math.round(50 + random() * 300);
        const y = Math.round(95 + random() * 215);
        return "M" + x + " " + y + "l" + Math.round((200 - x) / 75) + " -3";
      }).join("");
      detail.append(create("path", { d, stroke: "#241b18", "stroke-width": 2, opacity: 0.35 }));
    } else {
      const [light, dark] = locks[type];
      detail.append(
        create("path", { d: light, fill: "#ffe5bf", opacity: 0.32 }),
        create("path", { d: dark, fill: "#130c13", opacity: 0.38 })
      );
    }
    hair3.append(clip, detail);
    return detail;
  }
  function prepareGeometry({ skinShape, silhouette: silhouette2, nose, hair: hair3, person, id, create, layer: layer2, highlights }) {
    const detail = highlights ?? hairTexture(hair3, person.hair, id, create, layer2);
    const noseBase = nose.getAttribute("transform") || "";
    const { cranialShape, cheekShape, jawAngle, chinShape, cant, faceLength } = person.anatomy ?? anatomyFor(person);
    const cheekWidth = 0.018 * cranialShape + 0.027 * cheekShape;
    const chinTaper = 0.073 * chinShape;
    let samples, previousJaw, previousDrop;
    const frames = /* @__PURE__ */ new Map();
    function jawPath(width, drop) {
      if (!samples) {
        const length = skinShape.getTotalLength();
        const raw = Array.from({ length: 256 }, (_, i) => skinShape.getPointAtLength(i * length / 256));
        samples = raw.map((point, i) => {
          const softness = Math.max(0, Math.min(1, (point.y - 352) / 68));
          let { x, y } = point;
          if (softness) for (let d = -7; d <= 7; d++) {
            const neighbor = raw[(i + d + 256) % 256];
            const distance = Math.hypot(neighbor.x - point.x, neighbor.y - point.y);
            const nearby = Math.max(0, Math.min(1, (48 - distance) / 14));
            const amount2 = softness * nearby * (8 - Math.abs(d)) / 64;
            x += amount2 * (neighbor.x - point.x);
            y += amount2 * (neighbor.y - point.y);
          }
          const t = Math.max(0, Math.min(1, (y - 326) / 110));
          const weight = Math.max(0, Math.min(1, (point.y - 348) / 152));
          const cheek = Math.exp(-Math.pow((y - 378) / 37, 2));
          const lower3 = Math.max(0, Math.min(1, (y - 365) / 100));
          const chin = Math.max(0, Math.min(1, (y - 410) / 70));
          const center = Math.max(0, 1 - Math.abs(x - 200) / 42);
          return {
            x,
            y,
            weight: weight * weight,
            offset: (x - 200) * t * t * (3 - 2 * t),
            cheek,
            lower: lower3,
            chin,
            center
          };
        });
      }
      return "M" + samples.map(({ x, y, weight, offset, cheek, lower: lower3, chin, center }) => {
        const profile = 1 + cheekWidth * cheek + (jawAngle + 0.04 * cranialShape) * lower3 * (1 - lower3 * 0.55) + chinTaper * chin;
        const asym = cant * lower3;
        const round = 4 * chinShape * chin * center;
        return ((x - 200) * profile + 200 + asym + (width - 1) * offset).toFixed(2) + " " + (y + (drop + faceLength) * weight + round).toFixed(2);
      }).join("L") + "Z";
    }
    function moveJaw(width, opening) {
      const drop = Math.round(opening * 0.44) / 2;
      if (width === previousJaw && drop === previousDrop) return;
      if (width !== previousJaw) frames.clear();
      if (!frames.has(drop)) frames.set(drop, jawPath(width, drop));
      const path = frames.get(drop);
      skinShape.setAttribute("d", path);
      silhouette2.setAttribute("d", path);
      previousJaw = width;
      previousDrop = drop;
    }
    function applyStyle({ nose: scale, hairDetail }) {
      nose.setAttribute("transform", noseBase + ` scale(${scale} ${1 + (scale - 1) * 0.65})`);
      detail.setAttribute("opacity", hairDetail);
    }
    return { moveJaw, applyStyle };
  }

  // studio/render/svg/portrait-details.js
  var clamp14 = (value, min, max) => Math.min(max, Math.max(min, value));
  var nextMouthClip = 0;
  function colorMix(color, target2, amount2) {
    const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(color ?? "");
    const source = hex ? hex[1].length === 3 ? [...hex[1]].map((value) => parseInt(value + value, 16)) : [0, 2, 4].map((index) => parseInt(hex[1].slice(index, index + 2), 16)) : [190, 145, 128];
    const mix4 = clamp14(amount2, 0, 1);
    return `#${source.map((value, index) => Math.round(value * (1 - mix4) + target2[index] * mix4).toString(16).padStart(2, "0")).join("")}`;
  }
  function lipPalette(person) {
    const phase = Number.isFinite(person.identity?.phase) ? person.identity.phase : 0.5;
    const hue = Math.sin(phase * Math.PI * 2);
    const warmth = Math.cos(phase * Math.PI * 2);
    const base = [112 + hue * 9, 48 + warmth * 5, 58 + hue * 6];
    const light = [171 + hue * 7, 94 + warmth * 8, 99 + hue * 5];
    return {
      upper: colorMix(person.skin, base, 0.54),
      lower: colorMix(person.skin, base.map((value, index) => value + [22, 16, 16][index]), 0.48),
      light: colorMix(person.skin, light, 0.46),
      shade: colorMix(person.skin, [77 + hue * 5, 37 + warmth * 3, 43 + hue * 4], 0.56),
      seam: colorMix(person.skin, [62, 33, 37], 0.66),
      tooth: colorMix(person.skin, [253, 244, 224], 0.82),
      toothShade: colorMix(person.skin, [182, 152, 137], 0.47)
    };
  }
  function lipArc(half, left, middle, right, rounding, bow = 0) {
    const outer = 200 - half;
    const inner = half * 0.42;
    const shoulder = half * (0.35 - rounding * 0.29);
    return {
      start: `M${outer} ${left}`,
      forward: `C${outer + shoulder} ${left + (middle - left) * 0.54} ${200 - inner} ${middle + bow} 200 ${middle}
      C${200 + inner} ${middle + bow} ${200 + half - shoulder} ${right + (middle - right) * 0.54} ${200 + half} ${right}`,
      reverse: `C${200 + half - shoulder} ${right + (middle - right) * 0.54} ${200 + inner} ${middle + bow} 200 ${middle}
      C${200 - inner} ${middle + bow} ${outer + shoulder} ${left + (middle - left) * 0.54} ${outer} ${left}`
    };
  }
  var between2 = (top, bottom) => `${top.start} ${top.forward} ${bottom.reverse} Z`;
  function addMouth(lips, person, create, layer2) {
    const path = (name, fill, attrs = {}) => layer2(create("path", { fill, ...attrs }), name);
    const clipId = `portrait-mouth-${++nextMouthClip}`;
    const colors3 = lipPalette(person);
    const phase = Number.isFinite(person.identity?.phase) ? person.identity.phase : 0.5;
    const trait = Math.sin(phase * Math.PI * 2);
    const defs = create("defs");
    const gradient2 = (id, stops2, x2 = "0%", y2 = "100%") => {
      const node = create("linearGradient", { id, x1: "0%", y1: "0%", x2, y2 });
      for (const [offset, color, opacity = 1] of stops2) {
        node.append(create("stop", { offset, "stop-color": color, "stop-opacity": opacity }));
      }
      defs.append(node);
      return `url(#${id})`;
    };
    const upperFill = gradient2(`${clipId}-upper`, [["0%", colors3.light, 0.72], ["44%", colors3.upper], ["100%", colors3.shade]]);
    const lowerFill = gradient2(`${clipId}-lower`, [["0%", colors3.shade, 0.9], ["43%", colors3.lower], ["100%", colors3.light, 0.88]]);
    const toothFill = gradient2(`${clipId}-teeth`, [["0%", colors3.toothShade, 0.58], ["19%", colors3.tooth], ["50%", "#fff8e9"], ["81%", colors3.tooth], ["100%", colors3.toothShade, 0.58]], "100%", "0%");
    const clip = create("clipPath", { id: clipId });
    const opening = create("path");
    clip.append(opening);
    const highlightClip = create("clipPath", { id: `${clipId}-highlight` });
    const lowerLipBounds = create("path");
    highlightClip.append(lowerLipBounds);
    const clipped = { "clip-path": `url(#${clipId})` };
    const upperLip = path("upper-lip", upperFill);
    const lowerLip = path("lower-lip", lowerFill);
    const cavity = path("mouth-interior", "#43282d");
    const teeth3 = path("upper-teeth", toothFill, clipped);
    const tongue = path("tongue", "#c47376", clipped);
    const shine = path("lower-lip-volume", "none", {
      "stroke-linecap": "round",
      "stroke-width": 2.4,
      "clip-path": `url(#${clipId}-highlight)`
    });
    const seam = path("lip-seam", "none", { "stroke-linecap": "round" });
    const corners = [-1, 1].map((sign, index) => path(`mouth-corner-${index ? "right" : "left"}`, "none", {
      "stroke-linecap": "round",
      "stroke-linejoin": "round"
    }));
    lips.replaceChildren(defs, clip, highlightClip, upperLip, lowerLip, cavity, tongue, teeth3, shine, seam, ...corners);
    return (pose, style) => {
      const { tension = 0, teeth: toothPose = 75 } = pose;
      const lipAmount = clamp14(style.lips ?? 0, 0, 1);
      const gape = clamp14((pose.open ?? 0) / 100, 0, 1);
      const { closure: closure2, rounding, biteAmount, tongueAmount, half, left, right, gap, upperMid, lowerMid } = mouthLandmarks(pose, style);
      const cornerLift = trait * 0.62;
      const leftY = left + cornerLift;
      const rightY = right - cornerLift * 0.7;
      const cupidBow = 0.9 + Math.cos(phase * Math.PI * 2) * 0.75;
      const upper3 = lipArc(half, leftY, upperMid, rightY, rounding, cupidBow);
      const lower3 = lipArc(half, leftY, lowerMid, rightY, rounding);
      const thickness = (1 - clamp14(tension / 100, 0, 1) * 0.55) * (1 - closure2 * 0.42);
      const fullness = 1 + trait * 0.055;
      const upperOuter = lipArc(half, leftY, upperMid - (4.4 + fullness * 0.65) * thickness, rightY, rounding, -2.7 * thickness);
      const lowerDepth = (6.4 + rounding * 1.8 - biteAmount * 1.8) * thickness * fullness;
      const lowerOuter = lipArc(half, leftY, lowerMid + lowerDepth, rightY, rounding, lowerDepth * 0.08);
      upperLip.setAttribute("d", between2(upperOuter, upper3));
      const lowerLipPath = between2(lower3, lowerOuter);
      lowerLip.setAttribute("d", lowerLipPath);
      lowerLipBounds.setAttribute("d", lowerLipPath);
      upperLip.setAttribute("opacity", lipAmount * 0.82);
      lowerLip.setAttribute("opacity", lipAmount * 0.77);
      const hasGap = gap > 0.15;
      const interior = hasGap ? between2(upper3, lower3) : "";
      opening.setAttribute("d", interior);
      cavity.setAttribute("d", interior);
      cavity.setAttribute("opacity", Number(hasGap));
      seam.setAttribute("d", `${upper3.start} ${upper3.forward}`);
      seam.setAttribute("stroke", colors3.seam);
      seam.setAttribute("stroke-width", (1.45 + closure2 * 0.48 + lipAmount * 0.38) * (style.outline ?? 1));
      seam.setAttribute("opacity", (1 - clamp14(gap / 8, 0, 1)) * (0.68 + lipAmount * 0.18));
      const toothHalf = Math.min(half * (0.74 - rounding * 0.23), 33);
      const toothTop = Math.max(upperMid + 1.8, 421 + (1 - gape) * 8);
      const toothEdge = Math.min(lowerMid - 1.4, upperMid + gap * (0.3 + biteAmount * 0.34 - tongueAmount * 0.08));
      const toothHeight = Math.max(0, toothEdge - toothTop);
      const toothInset = Math.min(2.4, toothHeight * 0.42);
      teeth3.setAttribute("d", toothHeight > 0.7 ? `M${200 - toothHalf + 1.8} ${toothTop}
      Q200 ${toothTop - 0.8} ${200 + toothHalf - 1.8} ${toothTop}
      C${200 + toothHalf} ${toothTop + toothHeight * 0.3} ${200 + toothHalf - toothInset} ${toothEdge - toothInset} ${200 + toothHalf - toothInset} ${toothEdge}
      Q200 ${toothEdge + 0.65} ${200 - toothHalf + toothInset} ${toothEdge}
      C${200 - toothHalf + toothInset} ${toothEdge - toothInset} ${200 - toothHalf} ${toothTop + toothHeight * 0.3} ${200 - toothHalf + 1.8} ${toothTop} Z` : "");
      teeth3.setAttribute("opacity", hasGap ? clamp14(toothPose / 100, 0, 1) * clamp14(gap / 8, 0, 1) * (1 - rounding * 0.94) * (1 - tongueAmount * 0.38) : 0);
      const tongueHalf = half * (0.37 + tongueAmount * 0.11);
      const tongueTip = lowerMid - gap * (0.27 + tongueAmount * 0.45);
      tongue.setAttribute("d", `M${200 - tongueHalf} ${lowerMid + 1}
      Q${200 - tongueHalf * 0.66} ${tongueTip} 200 ${tongueTip}
      Q${200 + tongueHalf * 0.69} ${tongueTip} ${200 + tongueHalf} ${lowerMid + 1} Z`);
      tongue.setAttribute("opacity", hasGap ? tongueAmount * clamp14(gap / 6, 0, 1) * 0.84 : 0);
      const highlightArc = lipArc(
        half * 0.34,
        lowerMid + lowerDepth * 0.41,
        lowerMid + lowerDepth * 0.58,
        lowerMid + lowerDepth * 0.41,
        0
      );
      shine.setAttribute("d", `${highlightArc.start} ${highlightArc.forward}`);
      shine.setAttribute("stroke", colors3.light);
      shine.setAttribute("stroke-width", 1.55 + fullness * 0.42);
      shine.setAttribute("opacity", lipAmount * thickness * 0.32);
      for (let index = 0; index < corners.length; index++) {
        const sign = index ? 1 : -1;
        const node = corners[index];
        const x = 200 + sign * half;
        const y = index ? rightY : leftY;
        const turn = (pose.smile ?? 0) * sign + (index ? pose.cornerR ?? 0 : pose.cornerL ?? 0);
        const rise = clamp14(turn * -0.018, -1.5, 1.5) + (index ? -cornerLift * 0.12 : cornerLift * 0.12);
        node.setAttribute("d", `M${x - sign * 2.2} ${y + rise * 0.28} Q${x} ${y + rise + 1.1} ${x + sign * 3.2} ${y + rise + 0.5}`);
        node.setAttribute("stroke", colors3.seam);
        node.setAttribute("stroke-width", 1.15 * (style.outline ?? 1));
        node.setAttribute("opacity", lipAmount * (0.4 + closure2 * 0.22) * (1 - clamp14(gap / 22, 0, 0.75)));
      }
    };
  }
  function addDetails({ eyes: eyes2, lips, person, create, layer: layer2 }) {
    const eyelids = eyes2.map(({ lid, paths }, i) => {
      const side = i ? "right" : "left";
      const shade = layer2(create("path", {
        transform: "translate(0 8) scale(.9 1)",
        opacity: 0
      }), `lower-eye-shade-${side}`);
      const fold = layer2(create("path", {
        transform: "translate(0 -9) scale(.79 .86)",
        fill: "none",
        "stroke-width": 3.6,
        "stroke-linecap": "round",
        opacity: 0
      }), `eyelid-fold-${side}`);
      paths[1].before(shade);
      lid.append(fold);
      return { shade, fold, contour: paths[1], upper: paths[2] };
    });
    const mouth3 = addMouth(lips, person, create, layer2);
    return (pose, style, blink = 0) => {
      const { lids = 0 } = pose;
      const lidAmount = style.eyelid ?? 0;
      const ink3 = style.ink ?? "#382622";
      for (const { shade, fold, contour, upper: upper3 } of eyelids) {
        const visible = lidAmount * (1 - blink);
        shade.setAttribute("opacity", visible * (0.15 + Math.max(0, -lids) * 16e-4));
        fold.setAttribute("opacity", visible * 0.55);
        if (visible <= 0) continue;
        shade.setAttribute("fill", ink3);
        shade.setAttribute("d", contour.getAttribute("d"));
        fold.setAttribute("stroke", ink3);
        fold.setAttribute("d", upper3.getAttribute("d"));
      }
      mouth3(pose, style);
    };
  }

  // studio/facesjs.generated.js
  var __create = Object.create;
  var __defProp2 = Object.defineProperty;
  var __getOwnPropDesc2 = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames2 = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp2 = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames2(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps2 = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames2(from))
        if (!__hasOwnProp2.call(to, key) && key !== except)
          __defProp2(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc2(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target2) => (target2 = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps2(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp2(target2, "default", { value: mod, enumerable: true }) : target2,
    mod
  ));
  var require_dlv_umd = __commonJS({
    "node_modules/dlv/dist/dlv.umd.js"(exports, module) {
      !(function(t, n) {
        "object" == typeof exports && "undefined" != typeof module ? module.exports = function(t2, n2, e, i, o) {
          for (n2 = n2.split ? n2.split(".") : n2, i = 0; i < n2.length; i++) t2 = t2 ? t2[n2[i]] : o;
          return t2 === o ? e : t2;
        } : "function" == typeof define && define.amd ? define(function() {
          return function(t2, n2, e, i, o) {
            for (n2 = n2.split ? n2.split(".") : n2, i = 0; i < n2.length; i++) t2 = t2 ? t2[n2[i]] : o;
            return t2 === o ? e : t2;
          };
        }) : t.dlv = function(t2, n2, e, i, o) {
          for (n2 = n2.split ? n2.split(".") : n2, i = 0; i < n2.length; i++) t2 = t2 ? t2[n2[i]] : o;
          return t2 === o ? e : t2;
        };
      })(exports);
    }
  });
  var require_path_parse = __commonJS({
    "node_modules/svgpath/lib/path_parse.js"(exports, module) {
      "use strict";
      var paramCounts = { a: 7, c: 6, h: 1, l: 2, m: 2, r: 4, q: 4, s: 4, t: 2, v: 1, z: 0 };
      var SPECIAL_SPACES = [
        5760,
        6158,
        8192,
        8193,
        8194,
        8195,
        8196,
        8197,
        8198,
        8199,
        8200,
        8201,
        8202,
        8239,
        8287,
        12288,
        65279
      ];
      function isSpace(ch) {
        return ch === 10 || ch === 13 || ch === 8232 || ch === 8233 || // Line terminators
        // White spaces
        ch === 32 || ch === 9 || ch === 11 || ch === 12 || ch === 160 || ch >= 5760 && SPECIAL_SPACES.indexOf(ch) >= 0;
      }
      function isCommand(code) {
        switch (code | 32) {
          case 109:
          case 122:
          case 108:
          case 104:
          case 118:
          case 99:
          case 115:
          case 113:
          case 116:
          case 97:
          case 114:
            return true;
        }
        return false;
      }
      function isArc(code) {
        return (code | 32) === 97;
      }
      function isDigit(code) {
        return code >= 48 && code <= 57;
      }
      function isDigitStart(code) {
        return code >= 48 && code <= 57 || /* 0..9 */
        code === 43 || /* + */
        code === 45 || /* - */
        code === 46;
      }
      function State(path) {
        this.index = 0;
        this.path = path;
        this.max = path.length;
        this.result = [];
        this.param = 0;
        this.err = "";
        this.segmentStart = 0;
        this.data = [];
      }
      function skipSpaces(state) {
        while (state.index < state.max && isSpace(state.path.charCodeAt(state.index))) {
          state.index++;
        }
      }
      function scanFlag(state) {
        var ch = state.path.charCodeAt(state.index);
        if (ch === 48) {
          state.param = 0;
          state.index++;
          return;
        }
        if (ch === 49) {
          state.param = 1;
          state.index++;
          return;
        }
        state.err = "SvgPath: arc flag can be 0 or 1 only (at pos " + state.index + ")";
      }
      function scanParam(state) {
        var start = state.index;
        var index = start;
        var max = state.max;
        var zeroFirst = false;
        var hasCeiling = false;
        var hasDecimal = false;
        var hasDot = false;
        var ch;
        if (index >= max) {
          state.err = "SvgPath: missed param (at pos " + index + ")";
          return;
        }
        ch = state.path.charCodeAt(index);
        if (ch === 43 || ch === 45) {
          index++;
          ch = index < max ? state.path.charCodeAt(index) : 0;
        }
        if (!isDigit(ch) && ch !== 46) {
          state.err = "SvgPath: param should start with 0..9 or `.` (at pos " + index + ")";
          return;
        }
        if (ch !== 46) {
          zeroFirst = ch === 48;
          index++;
          hasCeiling = true;
          ch = index < max ? state.path.charCodeAt(index) : 0;
          if (zeroFirst && index < max) {
            if (ch && isDigit(ch)) {
              state.err = "SvgPath: numbers started with `0` such as `09` are illegal (at pos " + start + ")";
              return;
            }
          }
          while (index < max && isDigit(state.path.charCodeAt(index))) {
            index++;
            hasCeiling = true;
          }
          ch = index < max ? state.path.charCodeAt(index) : 0;
        }
        if (ch === 46) {
          hasDot = true;
          index++;
          while (isDigit(state.path.charCodeAt(index))) {
            index++;
            hasDecimal = true;
          }
          ch = index < max ? state.path.charCodeAt(index) : 0;
        }
        if (ch === 101 || ch === 69) {
          if (hasDot && !hasCeiling && !hasDecimal) {
            state.err = "SvgPath: invalid float exponent (at pos " + index + ")";
            return;
          }
          index++;
          ch = index < max ? state.path.charCodeAt(index) : 0;
          if (ch === 43 || ch === 45) {
            index++;
          }
          if (index < max && isDigit(state.path.charCodeAt(index))) {
            while (index < max && isDigit(state.path.charCodeAt(index))) {
              index++;
            }
          } else {
            state.err = "SvgPath: invalid float exponent (at pos " + index + ")";
            return;
          }
        }
        state.index = index;
        state.param = parseFloat(state.path.slice(start, index)) + 0;
      }
      function finalizeSegment(state) {
        var cmd, cmdLC;
        cmd = state.path[state.segmentStart];
        cmdLC = cmd.toLowerCase();
        var params = state.data;
        if (cmdLC === "m" && params.length > 2) {
          state.result.push([cmd, params[0], params[1]]);
          params = params.slice(2);
          cmdLC = "l";
          cmd = cmd === "m" ? "l" : "L";
        }
        if (cmdLC === "r") {
          state.result.push([cmd].concat(params));
        } else {
          while (params.length >= paramCounts[cmdLC]) {
            state.result.push([cmd].concat(params.splice(0, paramCounts[cmdLC])));
            if (!paramCounts[cmdLC]) {
              break;
            }
          }
        }
      }
      function scanSegment(state) {
        var max = state.max;
        var cmdCode, is_arc, comma_found, need_params, i;
        state.segmentStart = state.index;
        cmdCode = state.path.charCodeAt(state.index);
        is_arc = isArc(cmdCode);
        if (!isCommand(cmdCode)) {
          state.err = "SvgPath: bad command " + state.path[state.index] + " (at pos " + state.index + ")";
          return;
        }
        need_params = paramCounts[state.path[state.index].toLowerCase()];
        state.index++;
        skipSpaces(state);
        state.data = [];
        if (!need_params) {
          finalizeSegment(state);
          return;
        }
        comma_found = false;
        for (; ; ) {
          for (i = need_params; i > 0; i--) {
            if (is_arc && (i === 3 || i === 4)) scanFlag(state);
            else scanParam(state);
            if (state.err.length) {
              finalizeSegment(state);
              return;
            }
            state.data.push(state.param);
            skipSpaces(state);
            comma_found = false;
            if (state.index < max && state.path.charCodeAt(state.index) === 44) {
              state.index++;
              skipSpaces(state);
              comma_found = true;
            }
          }
          if (comma_found) {
            continue;
          }
          if (state.index >= state.max) {
            break;
          }
          if (!isDigitStart(state.path.charCodeAt(state.index))) {
            break;
          }
        }
        finalizeSegment(state);
      }
      module.exports = function pathParse(svgPath) {
        var state = new State(svgPath);
        var max = state.max;
        skipSpaces(state);
        while (state.index < max && !state.err.length) {
          scanSegment(state);
        }
        if (state.result.length) {
          if ("mM".indexOf(state.result[0][0]) < 0) {
            state.err = "SvgPath: string should start with `M` or `m`";
            state.result = [];
          } else {
            state.result[0][0] = "M";
          }
        }
        return {
          err: state.err,
          segments: state.result
        };
      };
    }
  });
  var require_matrix = __commonJS({
    "node_modules/svgpath/lib/matrix.js"(exports, module) {
      "use strict";
      function combine(m1, m2) {
        return [
          m1[0] * m2[0] + m1[2] * m2[1],
          m1[1] * m2[0] + m1[3] * m2[1],
          m1[0] * m2[2] + m1[2] * m2[3],
          m1[1] * m2[2] + m1[3] * m2[3],
          m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
          m1[1] * m2[4] + m1[3] * m2[5] + m1[5]
        ];
      }
      function Matrix() {
        if (!(this instanceof Matrix)) {
          return new Matrix();
        }
        this.queue = [];
        this.cache = null;
      }
      Matrix.prototype.matrix = function(m) {
        if (m[0] === 1 && m[1] === 0 && m[2] === 0 && m[3] === 1 && m[4] === 0 && m[5] === 0) {
          return this;
        }
        this.cache = null;
        this.queue.push(m);
        return this;
      };
      Matrix.prototype.translate = function(tx, ty) {
        if (tx !== 0 || ty !== 0) {
          this.cache = null;
          this.queue.push([1, 0, 0, 1, tx, ty]);
        }
        return this;
      };
      Matrix.prototype.scale = function(sx, sy) {
        if (sx !== 1 || sy !== 1) {
          this.cache = null;
          this.queue.push([sx, 0, 0, sy, 0, 0]);
        }
        return this;
      };
      Matrix.prototype.rotate = function(angle, rx, ry) {
        var rad, cos, sin;
        if (angle !== 0) {
          this.translate(rx, ry);
          rad = angle * Math.PI / 180;
          cos = Math.cos(rad);
          sin = Math.sin(rad);
          this.queue.push([cos, sin, -sin, cos, 0, 0]);
          this.cache = null;
          this.translate(-rx, -ry);
        }
        return this;
      };
      Matrix.prototype.skewX = function(angle) {
        if (angle !== 0) {
          this.cache = null;
          this.queue.push([1, 0, Math.tan(angle * Math.PI / 180), 1, 0, 0]);
        }
        return this;
      };
      Matrix.prototype.skewY = function(angle) {
        if (angle !== 0) {
          this.cache = null;
          this.queue.push([1, Math.tan(angle * Math.PI / 180), 0, 1, 0, 0]);
        }
        return this;
      };
      Matrix.prototype.toArray = function() {
        if (this.cache) {
          return this.cache;
        }
        if (!this.queue.length) {
          this.cache = [1, 0, 0, 1, 0, 0];
          return this.cache;
        }
        this.cache = this.queue[0];
        if (this.queue.length === 1) {
          return this.cache;
        }
        for (var i = 1; i < this.queue.length; i++) {
          this.cache = combine(this.cache, this.queue[i]);
        }
        return this.cache;
      };
      Matrix.prototype.calc = function(x, y, isRelative) {
        var m;
        if (!this.queue.length) {
          return [x, y];
        }
        if (!this.cache) {
          this.cache = this.toArray();
        }
        m = this.cache;
        return [
          x * m[0] + y * m[2] + (isRelative ? 0 : m[4]),
          x * m[1] + y * m[3] + (isRelative ? 0 : m[5])
        ];
      };
      module.exports = Matrix;
    }
  });
  var require_transform_parse = __commonJS({
    "node_modules/svgpath/lib/transform_parse.js"(exports, module) {
      "use strict";
      var Matrix = require_matrix();
      var operations = {
        matrix: true,
        scale: true,
        rotate: true,
        translate: true,
        skewX: true,
        skewY: true
      };
      var CMD_SPLIT_RE = /\s*(matrix|translate|scale|rotate|skewX|skewY)\s*\(\s*(.+?)\s*\)[\s,]*/;
      var PARAMS_SPLIT_RE = /[\s,]+/;
      module.exports = function transformParse(transformString) {
        var matrix = new Matrix();
        var cmd, params;
        transformString.split(CMD_SPLIT_RE).forEach(function(item) {
          if (!item.length) {
            return;
          }
          if (typeof operations[item] !== "undefined") {
            cmd = item;
            return;
          }
          params = item.split(PARAMS_SPLIT_RE).map(function(i) {
            return +i || 0;
          });
          switch (cmd) {
            case "matrix":
              if (params.length === 6) {
                matrix.matrix(params);
              }
              return;
            case "scale":
              if (params.length === 1) {
                matrix.scale(params[0], params[0]);
              } else if (params.length === 2) {
                matrix.scale(params[0], params[1]);
              }
              return;
            case "rotate":
              if (params.length === 1) {
                matrix.rotate(params[0], 0, 0);
              } else if (params.length === 3) {
                matrix.rotate(params[0], params[1], params[2]);
              }
              return;
            case "translate":
              if (params.length === 1) {
                matrix.translate(params[0], 0);
              } else if (params.length === 2) {
                matrix.translate(params[0], params[1]);
              }
              return;
            case "skewX":
              if (params.length === 1) {
                matrix.skewX(params[0]);
              }
              return;
            case "skewY":
              if (params.length === 1) {
                matrix.skewY(params[0]);
              }
              return;
          }
        });
        return matrix;
      };
    }
  });
  var require_a2c = __commonJS({
    "node_modules/svgpath/lib/a2c.js"(exports, module) {
      "use strict";
      var TAU4 = Math.PI * 2;
      var TINY_LAMBDA = Math.pow(Math.sin(Math.PI / 2e6), 2);
      function unit_vector_angle(ux, uy, vx, vy) {
        var sign = ux * vy - uy * vx < 0 ? -1 : 1;
        var dot = ux * vx + uy * vy;
        if (dot > 1) {
          dot = 1;
        }
        if (dot < -1) {
          dot = -1;
        }
        return sign * Math.acos(dot);
      }
      function get_arc_center(x1, y1, x2, y2, fa, fs, rx, ry, sin_phi, cos_phi) {
        var x1p = cos_phi * (x1 - x2) / 2 + sin_phi * (y1 - y2) / 2;
        var y1p = -sin_phi * (x1 - x2) / 2 + cos_phi * (y1 - y2) / 2;
        var rx_sq = rx * rx;
        var ry_sq = ry * ry;
        var x1p_sq = x1p * x1p;
        var y1p_sq = y1p * y1p;
        var radicant = rx_sq * ry_sq - rx_sq * y1p_sq - ry_sq * x1p_sq;
        if (radicant < 0) {
          radicant = 0;
        }
        radicant /= rx_sq * y1p_sq + ry_sq * x1p_sq;
        radicant = Math.sqrt(radicant) * (fa === fs ? -1 : 1);
        var cxp = radicant * rx / ry * y1p;
        var cyp = radicant * -ry / rx * x1p;
        var cx = cos_phi * cxp - sin_phi * cyp + (x1 + x2) / 2;
        var cy = sin_phi * cxp + cos_phi * cyp + (y1 + y2) / 2;
        var v1x = (x1p - cxp) / rx;
        var v1y = (y1p - cyp) / ry;
        var v2x = (-x1p - cxp) / rx;
        var v2y = (-y1p - cyp) / ry;
        var theta1 = unit_vector_angle(1, 0, v1x, v1y);
        var delta_theta = unit_vector_angle(v1x, v1y, v2x, v2y);
        if (fs === 0 && delta_theta > 0) {
          delta_theta -= TAU4;
        }
        if (fs === 1 && delta_theta < 0) {
          delta_theta += TAU4;
        }
        return [cx, cy, theta1, delta_theta];
      }
      function approximate_unit_arc(theta1, delta_theta) {
        var alpha = 4 / 3 * Math.tan(delta_theta / 4);
        var x1 = Math.cos(theta1);
        var y1 = Math.sin(theta1);
        var x2 = Math.cos(theta1 + delta_theta);
        var y2 = Math.sin(theta1 + delta_theta);
        return [x1, y1, x1 - y1 * alpha, y1 + x1 * alpha, x2 + y2 * alpha, y2 - x2 * alpha, x2, y2];
      }
      module.exports = function a2c(x1, y1, x2, y2, fa, fs, rx, ry, phi) {
        var sin_phi = Math.sin(phi * TAU4 / 360);
        var cos_phi = Math.cos(phi * TAU4 / 360);
        var x1p = cos_phi * (x1 - x2) / 2 + sin_phi * (y1 - y2) / 2;
        var y1p = -sin_phi * (x1 - x2) / 2 + cos_phi * (y1 - y2) / 2;
        if (x1p === 0 && y1p === 0) {
          return [];
        }
        if (rx === 0 || ry === 0) {
          return [];
        }
        rx = Math.abs(rx);
        ry = Math.abs(ry);
        var lambda = x1p * x1p / (rx * rx) + y1p * y1p / (ry * ry);
        if (lambda > 1) {
          rx *= Math.sqrt(lambda);
          ry *= Math.sqrt(lambda);
        }
        if (!fa && lambda < TINY_LAMBDA) {
          return [];
        }
        var cc = get_arc_center(x1, y1, x2, y2, fa, fs, rx, ry, sin_phi, cos_phi);
        var result = [];
        var theta1 = cc[2];
        var delta_theta = cc[3];
        var segments = Math.max(Math.ceil(Math.abs(delta_theta) / (TAU4 / 4)), 1);
        delta_theta /= segments;
        for (var i = 0; i < segments; i++) {
          result.push(approximate_unit_arc(theta1, delta_theta));
          theta1 += delta_theta;
        }
        var last_curve = result[result.length - 1];
        return result.map(function(curve) {
          for (var i2 = 0; i2 < curve.length; i2 += 2) {
            var x = curve[i2 + 0];
            var y = curve[i2 + 1];
            x *= rx;
            y *= ry;
            var xp = cos_phi * x - sin_phi * y;
            var yp = sin_phi * x + cos_phi * y;
            curve[i2 + 0] = xp + cc[0];
            curve[i2 + 1] = yp + cc[1];
          }
          if (curve === last_curve) {
            curve[6] = x2;
            curve[7] = y2;
          }
          return curve;
        });
      };
    }
  });
  var require_ellipse = __commonJS({
    "node_modules/svgpath/lib/ellipse.js"(exports, module) {
      "use strict";
      var epsilon = 1e-10;
      var torad = Math.PI / 180;
      function Ellipse(rx, ry, ax) {
        if (!(this instanceof Ellipse)) {
          return new Ellipse(rx, ry, ax);
        }
        this.rx = rx;
        this.ry = ry;
        this.ax = ax;
      }
      Ellipse.prototype.transform = function(m) {
        var c = Math.cos(this.ax * torad);
        var s = Math.sin(this.ax * torad);
        var ma = [
          this.rx * (m[0] * c + m[2] * s),
          this.rx * (m[1] * c + m[3] * s),
          this.ry * (-m[0] * s + m[2] * c),
          this.ry * (-m[1] * s + m[3] * c)
        ];
        var J = ma[0] * ma[0] + ma[2] * ma[2];
        var K = ma[1] * ma[1] + ma[3] * ma[3];
        var D = ((ma[0] - ma[3]) * (ma[0] - ma[3]) + (ma[2] + ma[1]) * (ma[2] + ma[1])) * ((ma[0] + ma[3]) * (ma[0] + ma[3]) + (ma[2] - ma[1]) * (ma[2] - ma[1]));
        var JK = (J + K) / 2;
        if (D < epsilon * JK) {
          this.rx = this.ry = Math.sqrt(JK);
          this.ax = 0;
          return this;
        }
        var L = ma[0] * ma[1] + ma[2] * ma[3];
        D = Math.sqrt(D);
        var l1 = JK + D / 2;
        var l2 = JK - D / 2;
        this.ax = Math.abs(L) < epsilon && Math.abs(l1 - K) < epsilon ? 90 : Math.atan(
          Math.abs(L) > Math.abs(l1 - K) ? (l1 - J) / L : L / (l1 - K)
        ) * 180 / Math.PI;
        if (this.ax >= 0) {
          this.rx = Math.sqrt(l1);
          this.ry = Math.sqrt(l2);
        } else {
          this.ax += 90;
          this.rx = Math.sqrt(l2);
          this.ry = Math.sqrt(l1);
        }
        return this;
      };
      Ellipse.prototype.isDegenerate = function() {
        return this.rx < epsilon * this.ry || this.ry < epsilon * this.rx;
      };
      module.exports = Ellipse;
    }
  });
  var require_svgpath = __commonJS({
    "node_modules/svgpath/lib/svgpath.js"(exports, module) {
      "use strict";
      var pathParse = require_path_parse();
      var transformParse = require_transform_parse();
      var matrix = require_matrix();
      var a2c = require_a2c();
      var ellipse = require_ellipse();
      function SvgPath2(path) {
        if (!(this instanceof SvgPath2)) {
          return new SvgPath2(path);
        }
        var pstate = pathParse(path);
        this.segments = pstate.segments;
        this.err = pstate.err;
        this.__stack = [];
      }
      SvgPath2.from = function(src) {
        if (typeof src === "string") return new SvgPath2(src);
        if (src instanceof SvgPath2) {
          var s = new SvgPath2("");
          s.err = src.err;
          s.segments = src.segments.map(function(sgm) {
            return sgm.slice();
          });
          s.__stack = src.__stack.map(function(m) {
            return matrix().matrix(m.toArray());
          });
          return s;
        }
        throw new Error("SvgPath.from: invalid param type " + src);
      };
      SvgPath2.prototype.__matrix = function(m) {
        var self = this;
        var i;
        if (!m.queue.length) {
          return;
        }
        this.iterate(function(s, index, x, y) {
          var p, result, name, isRelative;
          switch (s[0]) {
            // Process 'assymetric' commands separately
            case "v":
              p = m.calc(0, s[1], true);
              result = p[0] === 0 ? ["v", p[1]] : ["l", p[0], p[1]];
              break;
            case "V":
              p = m.calc(x, s[1], false);
              result = p[0] === m.calc(x, y, false)[0] ? ["V", p[1]] : ["L", p[0], p[1]];
              break;
            case "h":
              p = m.calc(s[1], 0, true);
              result = p[1] === 0 ? ["h", p[0]] : ["l", p[0], p[1]];
              break;
            case "H":
              p = m.calc(s[1], y, false);
              result = p[1] === m.calc(x, y, false)[1] ? ["H", p[0]] : ["L", p[0], p[1]];
              break;
            case "a":
            case "A":
              var ma = m.toArray();
              var e = ellipse(s[1], s[2], s[3]).transform(ma);
              if (ma[0] * ma[3] - ma[1] * ma[2] < 0) {
                s[5] = s[5] ? 0 : 1;
              }
              p = m.calc(s[6], s[7], s[0] === "a");
              if (s[0] === "A" && s[6] === x && s[7] === y || s[0] === "a" && s[6] === 0 && s[7] === 0) {
                result = [s[0] === "a" ? "l" : "L", p[0], p[1]];
                break;
              }
              if (e.isDegenerate()) {
                result = [s[0] === "a" ? "l" : "L", p[0], p[1]];
              } else {
                result = [s[0], e.rx, e.ry, e.ax, s[4], s[5], p[0], p[1]];
              }
              break;
            case "m":
              isRelative = index > 0;
              p = m.calc(s[1], s[2], isRelative);
              result = ["m", p[0], p[1]];
              break;
            default:
              name = s[0];
              result = [name];
              isRelative = name.toLowerCase() === name;
              for (i = 1; i < s.length; i += 2) {
                p = m.calc(s[i], s[i + 1], isRelative);
                result.push(p[0], p[1]);
              }
          }
          self.segments[index] = result;
        }, true);
      };
      SvgPath2.prototype.__evaluateStack = function() {
        var m, i;
        if (!this.__stack.length) {
          return;
        }
        if (this.__stack.length === 1) {
          this.__matrix(this.__stack[0]);
          this.__stack = [];
          return;
        }
        m = matrix();
        i = this.__stack.length;
        while (--i >= 0) {
          m.matrix(this.__stack[i].toArray());
        }
        this.__matrix(m);
        this.__stack = [];
      };
      SvgPath2.prototype.toString = function() {
        var result = "";
        var prevCmd = "";
        var cmdSkipped = false;
        this.__evaluateStack();
        for (var i = 0, len = this.segments.length; i < len; i++) {
          var segment = this.segments[i];
          var cmd = segment[0];
          if (cmd !== prevCmd || cmd === "m" || cmd === "M") {
            if (cmd === "m" && prevCmd === "z") result += " ";
            result += cmd;
            cmdSkipped = false;
          } else {
            cmdSkipped = true;
          }
          for (var pos = 1; pos < segment.length; pos++) {
            var val = segment[pos];
            if (pos === 1) {
              if (cmdSkipped && val >= 0) result += " ";
            } else if (val >= 0) result += " ";
            result += val;
          }
          prevCmd = cmd;
        }
        return result;
      };
      SvgPath2.prototype.translate = function(x, y) {
        this.__stack.push(matrix().translate(x, y || 0));
        return this;
      };
      SvgPath2.prototype.scale = function(sx, sy) {
        this.__stack.push(matrix().scale(sx, !sy && sy !== 0 ? sx : sy));
        return this;
      };
      SvgPath2.prototype.rotate = function(angle, rx, ry) {
        this.__stack.push(matrix().rotate(angle, rx || 0, ry || 0));
        return this;
      };
      SvgPath2.prototype.skewX = function(degrees) {
        this.__stack.push(matrix().skewX(degrees));
        return this;
      };
      SvgPath2.prototype.skewY = function(degrees) {
        this.__stack.push(matrix().skewY(degrees));
        return this;
      };
      SvgPath2.prototype.matrix = function(m) {
        this.__stack.push(matrix().matrix(m));
        return this;
      };
      SvgPath2.prototype.transform = function(transformString) {
        if (!transformString.trim()) {
          return this;
        }
        this.__stack.push(transformParse(transformString));
        return this;
      };
      SvgPath2.prototype.round = function(d) {
        var contourStartDeltaX = 0;
        var contourStartDeltaY = 0;
        var deltaX = 0;
        var deltaY = 0;
        var l;
        d = d || 0;
        this.__evaluateStack();
        this.segments.forEach(function(s) {
          var isRelative = s[0].toLowerCase() === s[0];
          switch (s[0]) {
            case "H":
            case "h":
              if (isRelative) {
                s[1] += deltaX;
              }
              deltaX = s[1] - s[1].toFixed(d);
              s[1] = +s[1].toFixed(d);
              return;
            case "V":
            case "v":
              if (isRelative) {
                s[1] += deltaY;
              }
              deltaY = s[1] - s[1].toFixed(d);
              s[1] = +s[1].toFixed(d);
              return;
            case "Z":
            case "z":
              deltaX = contourStartDeltaX;
              deltaY = contourStartDeltaY;
              return;
            case "M":
            case "m":
              if (isRelative) {
                s[1] += deltaX;
                s[2] += deltaY;
              }
              deltaX = s[1] - s[1].toFixed(d);
              deltaY = s[2] - s[2].toFixed(d);
              contourStartDeltaX = deltaX;
              contourStartDeltaY = deltaY;
              s[1] = +s[1].toFixed(d);
              s[2] = +s[2].toFixed(d);
              return;
            case "A":
            case "a":
              if (isRelative) {
                s[6] += deltaX;
                s[7] += deltaY;
              }
              deltaX = s[6] - s[6].toFixed(d);
              deltaY = s[7] - s[7].toFixed(d);
              s[1] = +s[1].toFixed(d);
              s[2] = +s[2].toFixed(d);
              s[3] = +s[3].toFixed(d + 2);
              s[6] = +s[6].toFixed(d);
              s[7] = +s[7].toFixed(d);
              return;
            default:
              l = s.length;
              if (isRelative) {
                for (var i = 1; i < l; i++) {
                  s[i] += i % 2 ? deltaX : deltaY;
                }
              }
              deltaX = s[l - 2] - s[l - 2].toFixed(d);
              deltaY = s[l - 1] - s[l - 1].toFixed(d);
              s.forEach(function(val, i2) {
                if (!i2) {
                  return;
                }
                s[i2] = +s[i2].toFixed(d);
              });
              return;
          }
        });
        return this;
      };
      SvgPath2.prototype.iterate = function(iterator, keepLazyStack) {
        var segments = this.segments;
        var replacements = {};
        var needReplace = false;
        var lastX = 0;
        var lastY = 0;
        var countourStartX = 0;
        var countourStartY = 0;
        var i, j, newSegments;
        if (!keepLazyStack) {
          this.__evaluateStack();
        }
        segments.forEach(function(s, index) {
          var res = iterator(s, index, lastX, lastY);
          if (Array.isArray(res)) {
            replacements[index] = res;
            needReplace = true;
          }
          var isRelative = s[0] === s[0].toLowerCase();
          switch (s[0]) {
            case "m":
            case "M":
              lastX = s[1] + (isRelative ? lastX : 0);
              lastY = s[2] + (isRelative ? lastY : 0);
              countourStartX = lastX;
              countourStartY = lastY;
              return;
            case "h":
            case "H":
              lastX = s[1] + (isRelative ? lastX : 0);
              return;
            case "v":
            case "V":
              lastY = s[1] + (isRelative ? lastY : 0);
              return;
            case "z":
            case "Z":
              lastX = countourStartX;
              lastY = countourStartY;
              return;
            default:
              lastX = s[s.length - 2] + (isRelative ? lastX : 0);
              lastY = s[s.length - 1] + (isRelative ? lastY : 0);
          }
        });
        if (!needReplace) {
          return this;
        }
        newSegments = [];
        for (i = 0; i < segments.length; i++) {
          if (typeof replacements[i] !== "undefined") {
            for (j = 0; j < replacements[i].length; j++) {
              newSegments.push(replacements[i][j]);
            }
          } else {
            newSegments.push(segments[i]);
          }
        }
        this.segments = newSegments;
        return this;
      };
      SvgPath2.prototype.abs = function() {
        this.iterate(function(s, index, x, y) {
          var name = s[0];
          var nameUC = name.toUpperCase();
          var i;
          if (name === nameUC) {
            return;
          }
          s[0] = nameUC;
          switch (name) {
            case "v":
              s[1] += y;
              return;
            case "a":
              s[6] += x;
              s[7] += y;
              return;
            default:
              for (i = 1; i < s.length; i++) {
                s[i] += i % 2 ? x : y;
              }
          }
        }, true);
        return this;
      };
      SvgPath2.prototype.rel = function() {
        this.iterate(function(s, index, x, y) {
          var name = s[0];
          var nameLC = name.toLowerCase();
          var i;
          if (name === nameLC) {
            return;
          }
          if (index === 0 && name === "M") {
            return;
          }
          s[0] = nameLC;
          switch (name) {
            case "V":
              s[1] -= y;
              return;
            case "A":
              s[6] -= x;
              s[7] -= y;
              return;
            default:
              for (i = 1; i < s.length; i++) {
                s[i] -= i % 2 ? x : y;
              }
          }
        }, true);
        return this;
      };
      SvgPath2.prototype.unarc = function() {
        var segments = this.segments;
        this.iterate(function(s, index, x, y) {
          var new_segments, nextX, nextY;
          var result = [];
          var name = s[0];
          var next;
          if (name !== "A" && name !== "a") {
            return null;
          }
          if (name === "a") {
            nextX = x + s[6];
            nextY = y + s[7];
          } else {
            nextX = s[6];
            nextY = s[7];
          }
          new_segments = a2c(x, y, nextX, nextY, s[4], s[5], s[1], s[2], s[3]);
          if (new_segments.length === 0) {
            return [[s[0] === "a" ? "l" : "L", s[6], s[7]]];
          }
          new_segments.forEach(function(s2) {
            result.push(["C", s2[2], s2[3], s2[4], s2[5], s2[6], s2[7]]);
          });
          if (index + 1 < segments.length) {
            next = segments[index + 1];
            if (next[0] === "S") {
              segments[index + 1] = ["C", nextX, nextY, next[1], next[2], next[3], next[4]];
            } else if (next[0] === "s") {
              segments[index + 1] = ["c", 0, 0, next[1], next[2], next[3], next[4]];
            }
          }
          return result;
        });
        return this;
      };
      SvgPath2.prototype.unshort = function() {
        var segments = this.segments;
        var prevControlX, prevControlY, prevSegment;
        var curControlX, curControlY;
        this.iterate(function(s, idx, x, y) {
          var name = s[0];
          var nameUC = name.toUpperCase();
          var isRelative;
          if (!idx) {
            return;
          }
          if (nameUC === "T") {
            isRelative = name === "t";
            prevSegment = segments[idx - 1];
            if (prevSegment[0] === "Q") {
              prevControlX = prevSegment[1] - x;
              prevControlY = prevSegment[2] - y;
            } else if (prevSegment[0] === "q") {
              prevControlX = prevSegment[1] - prevSegment[3];
              prevControlY = prevSegment[2] - prevSegment[4];
            } else {
              prevControlX = 0;
              prevControlY = 0;
            }
            curControlX = -prevControlX;
            curControlY = -prevControlY;
            if (!isRelative) {
              curControlX += x;
              curControlY += y;
            }
            segments[idx] = [
              isRelative ? "q" : "Q",
              curControlX,
              curControlY,
              s[1],
              s[2]
            ];
          } else if (nameUC === "S") {
            isRelative = name === "s";
            prevSegment = segments[idx - 1];
            if (prevSegment[0] === "C") {
              prevControlX = prevSegment[3] - x;
              prevControlY = prevSegment[4] - y;
            } else if (prevSegment[0] === "c") {
              prevControlX = prevSegment[3] - prevSegment[5];
              prevControlY = prevSegment[4] - prevSegment[6];
            } else {
              prevControlX = 0;
              prevControlY = 0;
            }
            curControlX = -prevControlX;
            curControlY = -prevControlY;
            if (!isRelative) {
              curControlX += x;
              curControlY += y;
            }
            segments[idx] = [
              isRelative ? "c" : "C",
              curControlX,
              curControlY,
              s[1],
              s[2],
              s[3],
              s[4]
            ];
          }
        });
        return this;
      };
      module.exports = SvgPath2;
    }
  });
  var require_svgpath2 = __commonJS({
    "node_modules/svgpath/index.js"(exports, module) {
      "use strict";
      module.exports = require_svgpath();
    }
  });
  var override = (obj, overrides) => {
    if (!overrides || !obj) {
      return;
    }
    for (const [key, value] of Object.entries(overrides)) {
      if (key === "__proto__") {
        continue;
      }
      if (typeof value === "boolean" || typeof value === "string" || typeof value === "number" || Array.isArray(value)) {
        obj[key] = value;
      } else if (Object.hasOwn(obj, key)) {
        override(obj[key], value);
      }
    }
  };
  var override_default = override;
  var svgs_default = { "accessories": { "eye-black": '<path d="m100 356 6-6h47l6 6v9l-6 5h-47l-6-6zm148 14-6-6v-8l6-6h47l6 6v8l-6 6z" style="fill:#000"/>', "hat": '<g fill="$[secondary]" stroke="#000"><path stroke-width="2" d="M199.8 82c3.4 0 7.2.6 8.8 1.5 1.6.8 2.9 2 2.9 2.5s.2 1.7.5 2.5c.4 1.3-1.3 1.5-12 1.5s-12.4-.2-12-1.5c.3-.8.4-1.9.3-2.5-.1-.5 1.1-1.6 2.7-2.4 1.5-.9 5.4-1.5 8.8-1.6z"/><path stroke-width="6" d="M197.8 90.1c13.3-.1 23 .5 34.6 1.9 8.8 1.1 20.8 3 26.6 4.1s15.5 3.3 21.6 5c6 1.6 14.4 4.3 18.7 6 4.2 1.7 10.2 4.5 13.3 6.2 3.1 1.8 7.4 5 9.5 7.2 2.3 2.3 5.3 7.1 7.1 11.3 2 4.7 4 12 5.6 21 1.4 7.5 3.5 17.8 4.7 22.7s3.2 11.7 4.3 15c1.2 3.3 3 11.8 4 19 .9 7.2 1.7 17.9 1.7 24s-.3 11.8-.7 12.7c-.6 1.5-1.1 1.4-4.9-1.1-2.4-1.5-8.9-5.3-14.4-8.4-5.6-3-16.4-8.3-24-11.7-7.7-3.5-20.8-8.6-29.3-11.5-8.4-3-21.8-6.7-29.7-8.4-7.9-1.6-18.6-3.5-23.7-4.1-5.2-.5-15.4-1-22.8-1s-17.6.5-22.8 1c-5.1.6-15.8 2.5-23.7 4.1-7.9 1.7-22 5.7-31.2 8.9s-22.4 8.3-29.2 11.5c-6.9 3.1-17.9 8.6-24.5 12.2s-13.2 7.4-14.6 8.4c-2.3 1.6-2.7 1.7-3.1.4-.3-.8-.5-6.1-.5-11.7 0-5.7.6-15.5 1.3-21.8.8-6.3 1.9-13.5 2.5-16 .7-2.5 2.4-8.3 3.9-13s3.8-14.6 5.1-22 3.1-16.4 4-20 2.7-8.9 4.1-11.9 4.3-7.3 6.5-9.5c2.1-2.3 7.3-6 11.5-8.2 4.2-2.3 10.8-5.3 14.8-6.7s11.5-3.7 16.8-5.1 13.5-3.3 18.2-4.2 15.8-2.7 24.5-3.9c11.2-1.6 21.1-2.3 34.2-2.4z"/><path stroke-width="4" d="M69.6 237.7c-6.6 3.6-13.2 7.4-14.7 8.4-2.2 1.6-2.7 1.7-3.1.4-.2-.8-.4-6.1-.4-11.7-.1-5.7.6-15.5 1.3-21.8s1.9-13.5 2.5-16 2.4-8.3 3.9-13 3.8-14.6 5.1-22c0 0 12 72.1 5.4 75.7zM336.8 162c1.3 7.4 3.6 17.3 5.1 22s3.2 10.5 3.9 13c.6 2.5 1.7 9.7 2.5 16 .7 6.3 1.3 16.1 1.3 21.8 0 5.6-.2 10.9-.5 11.7-.4 1.3-.8 1.2-3.1-.4-1.4-1-8-4.8-14.6-8.4s5.4-75.7 5.4-75.7z"/><path stroke-width="6" d="M196.2 197c9.2 0 20.8.3 25.9.7 5 .4 13.6 1.5 19.1 2.4 5.6 1 14.4 2.8 19.7 4.1s13.7 3.7 18.7 5.2c5 1.6 14.7 5.1 21.6 7.9 6.8 2.7 17 7.3 22.5 10 5.6 2.8 14.9 7.9 20.6 11.2 5.8 3.4 12.4 7.5 14.6 9.2 3.2 2.4 4.1 3.6 4.1 5.6 0 1.6-.7 3.3-1.9 4.2-1.1.9-3.2 1.6-4.8 1.6-2.1 0-5.1-1.4-10.8-5.1-4.3-2.8-13.3-8-19.9-11.6s-19.3-9.5-28.3-13.1c-8.9-3.7-20.6-8-25.9-9.6-5.2-1.5-13.4-3.7-18.2-4.9-4.7-1.1-14.9-2.9-22.5-4-11.3-1.7-17.1-2-30.7-2s-19.4.3-30.7 2c-7.6 1.1-17.8 2.9-22.5 4-4.8 1.2-13 3.4-18.2 4.9-5.3 1.6-17 5.9-25.9 9.6-9 3.6-21.7 9.5-28.3 13.1s-15.6 8.8-19.9 11.6c-6.3 4.1-8.6 5.1-11.3 5.1-1.8 0-4-.5-4.8-1.2-.8-.6-1.4-2.4-1.4-4 0-2.2.8-3.4 3.8-5.9 2.1-1.8 7.4-5.3 11.7-7.8s12.8-7.2 18.9-10.4 17.6-8.4 25.5-11.7c7.9-3.2 18.7-7.2 24-8.8 5.3-1.7 14.7-4.2 21.1-5.7 6.3-1.5 17.3-3.6 24.4-4.6 10.3-1.5 16.5-2 29.8-2z"/></g>', "hat2": '<g stroke="#000"><path fill="$[primary]" stroke-width="2" d="M199.8 82c3.4 0 7.2.6 8.8 1.5 1.6.8 2.9 2 2.9 2.5s.2 1.7.5 2.5c.4 1.3-1.3 1.5-12 1.5s-12.4-.2-12-1.5c.3-.8.4-1.9.3-2.5-.1-.5 1.1-1.6 2.7-2.4 1.5-.9 5.4-1.5 8.8-1.6z"/><path fill="$[secondary]" stroke-width="6" d="M197.8 90.1c13.3-.1 23 .5 34.6 1.9 8.8 1.1 20.8 3 26.6 4.1s15.5 3.3 21.6 5c6 1.6 14.4 4.3 18.7 6 4.2 1.7 10.2 4.5 13.3 6.2 3.1 1.8 7.4 5 9.5 7.2 2.3 2.3 5.3 7.1 7.1 11.3 2 4.7 4 12 5.6 21 1.4 7.5 3.5 17.8 4.7 22.7s3.2 11.7 4.3 15c1.2 3.3 3 11.8 4 19 .9 7.2 1.7 17.9 1.7 24s-.3 11.8-.7 12.7c-.6 1.5-1.1 1.4-4.9-1.1-2.4-1.5-8.9-5.3-14.4-8.4-5.6-3-16.4-8.3-24-11.7-7.7-3.5-20.8-8.6-29.3-11.5-8.4-3-21.8-6.7-29.7-8.4-7.9-1.6-18.6-3.5-23.7-4.1-5.2-.5-15.4-1-22.8-1s-17.6.5-22.8 1c-5.1.6-15.8 2.5-23.7 4.1-7.9 1.7-22 5.7-31.2 8.9s-22.4 8.3-29.2 11.5c-6.9 3.1-17.9 8.6-24.5 12.2s-13.2 7.4-14.6 8.4c-2.3 1.6-2.7 1.7-3.1.4-.3-.8-.5-6.1-.5-11.7 0-5.7.6-15.5 1.3-21.8.8-6.3 1.9-13.5 2.5-16 .7-2.5 2.4-8.3 3.9-13s3.8-14.6 5.1-22 3.1-16.4 4-20 2.7-8.9 4.1-11.9 4.3-7.3 6.5-9.5c2.1-2.3 7.3-6 11.5-8.2 4.2-2.3 10.8-5.3 14.8-6.7s11.5-3.7 16.8-5.1 13.5-3.3 18.2-4.2 15.8-2.7 24.5-3.9c11.2-1.6 21.1-2.3 34.2-2.4z"/><path fill="$[secondary]" stroke-width="4" d="M69.6 237.7c-6.6 3.6-13.2 7.4-14.7 8.4-2.2 1.6-2.7 1.7-3.1.4-.2-.8-.4-6.1-.4-11.7-.1-5.7.6-15.5 1.3-21.8s1.9-13.5 2.5-16 2.4-8.3 3.9-13 3.8-14.6 5.1-22c0 0 12 72.1 5.4 75.7zM336.8 162c1.3 7.4 3.6 17.3 5.1 22s3.2 10.5 3.9 13c.6 2.5 1.7 9.7 2.5 16 .7 6.3 1.3 16.1 1.3 21.8 0 5.6-.2 10.9-.5 11.7-.4 1.3-.8 1.2-3.1-.4-1.4-1-8-4.8-14.6-8.4s5.4-75.7 5.4-75.7z"/><path fill="$[primary]" stroke-width="6" d="M196.2 197c9.2 0 20.8.3 25.9.7 5 .4 13.6 1.5 19.1 2.4 5.6 1 14.4 2.8 19.7 4.1s13.7 3.7 18.7 5.2c5 1.6 14.7 5.1 21.6 7.9 6.8 2.7 17 7.3 22.5 10 5.6 2.8 14.9 7.9 20.6 11.2 5.8 3.4 12.4 7.5 14.6 9.2 3.2 2.4 4.1 3.6 4.1 5.6 0 1.6-.7 3.3-1.9 4.2-1.1.9-3.2 1.6-4.8 1.6-2.1 0-5.1-1.4-10.8-5.1-4.3-2.8-13.3-8-19.9-11.6s-19.3-9.5-28.3-13.1c-8.9-3.7-20.6-8-25.9-9.6-5.2-1.5-13.4-3.7-18.2-4.9-4.7-1.1-14.9-2.9-22.5-4-11.3-1.7-17.1-2-30.7-2s-19.4.3-30.7 2c-7.6 1.1-17.8 2.9-22.5 4-4.8 1.2-13 3.4-18.2 4.9-5.3 1.6-17 5.9-25.9 9.6-9 3.6-21.7 9.5-28.3 13.1s-15.6 8.8-19.9 11.6c-6.3 4.1-8.6 5.1-11.3 5.1-1.8 0-4-.5-4.8-1.2-.8-.6-1.4-2.4-1.4-4 0-2.2.8-3.4 3.8-5.9 2.1-1.8 7.4-5.3 11.7-7.8s12.8-7.2 18.9-10.4 17.6-8.4 25.5-11.7c7.9-3.2 18.7-7.2 24-8.8 5.3-1.7 14.7-4.2 21.1-5.7 6.3-1.5 17.3-3.6 24.4-4.6 10.3-1.5 16.5-2 29.8-2z"/></g>', "hat3": '<g stroke="#000"><path fill="$[accent]" stroke-width="2" d="M199.8 82c3.4 0 7.2.6 8.8 1.5 1.6.8 2.9 2 2.9 2.5s.2 1.7.5 2.5c.4 1.3-1.3 1.5-12 1.5s-12.4-.2-12-1.5c.3-.8.4-1.9.3-2.5-.1-.5 1.1-1.6 2.7-2.4 1.5-.9 5.4-1.5 8.8-1.6z"/><path fill="$[secondary]" stroke-width="6" d="M197.8 90.1c13.3-.1 23 .5 34.6 1.9 8.8 1.1 20.8 3 26.6 4.1s15.5 3.3 21.6 5c6 1.6 14.4 4.3 18.7 6 4.2 1.7 10.2 4.5 13.3 6.2 3.1 1.8 7.4 5 9.5 7.2 2.3 2.3 5.3 7.1 7.1 11.3 2 4.7 4 12 5.6 21 1.4 7.5 3.5 17.8 4.7 22.7s3.2 11.7 4.3 15c1.2 3.3 3 11.8 4 19 .9 7.2 1.7 17.9 1.7 24s-.3 11.8-.7 12.7c-.6 1.5-1.1 1.4-4.9-1.1-2.4-1.5-8.9-5.3-14.4-8.4-5.6-3-16.4-8.3-24-11.7-7.7-3.5-20.8-8.6-29.3-11.5-8.4-3-21.8-6.7-29.7-8.4-7.9-1.6-18.6-3.5-23.7-4.1-5.2-.5-15.4-1-22.8-1s-17.6.5-22.8 1c-5.1.6-15.8 2.5-23.7 4.1-7.9 1.7-22 5.7-31.2 8.9s-22.4 8.3-29.2 11.5c-6.9 3.1-17.9 8.6-24.5 12.2s-13.2 7.4-14.6 8.4c-2.3 1.6-2.7 1.7-3.1.4-.3-.8-.5-6.1-.5-11.7 0-5.7.6-15.5 1.3-21.8.8-6.3 1.9-13.5 2.5-16 .7-2.5 2.4-8.3 3.9-13s3.8-14.6 5.1-22 3.1-16.4 4-20 2.7-8.9 4.1-11.9 4.3-7.3 6.5-9.5c2.1-2.3 7.3-6 11.5-8.2 4.2-2.3 10.8-5.3 14.8-6.7s11.5-3.7 16.8-5.1 13.5-3.3 18.2-4.2 15.8-2.7 24.5-3.9c11.2-1.6 21.1-2.3 34.2-2.4z"/><path fill="$[primary]" stroke-width="4" d="M69.6 237.7c-6.6 3.6-13.2 7.4-14.7 8.4-2.2 1.6-2.7 1.7-3.1.4-.2-.8-.4-6.1-.4-11.7-.1-5.7.6-15.5 1.3-21.8s1.9-13.5 2.5-16 2.4-8.3 3.9-13 3.8-14.6 5.1-22c0 0 12 72.1 5.4 75.7zM336.8 162c1.3 7.4 3.6 17.3 5.1 22s3.2 10.5 3.9 13c.6 2.5 1.7 9.7 2.5 16 .7 6.3 1.3 16.1 1.3 21.8 0 5.6-.2 10.9-.5 11.7-.4 1.3-.8 1.2-3.1-.4-1.4-1-8-4.8-14.6-8.4s5.4-75.7 5.4-75.7z"/><path fill="$[accent]" stroke-width="6" d="M196.2 197c9.2 0 20.8.3 25.9.7 5 .4 13.6 1.5 19.1 2.4 5.6 1 14.4 2.8 19.7 4.1s13.7 3.7 18.7 5.2c5 1.6 14.7 5.1 21.6 7.9 6.8 2.7 17 7.3 22.5 10 5.6 2.8 14.9 7.9 20.6 11.2 5.8 3.4 12.4 7.5 14.6 9.2 3.2 2.4 4.1 3.6 4.1 5.6 0 1.6-.7 3.3-1.9 4.2-1.1.9-3.2 1.6-4.8 1.6-2.1 0-5.1-1.4-10.8-5.1-4.3-2.8-13.3-8-19.9-11.6s-19.3-9.5-28.3-13.1c-8.9-3.7-20.6-8-25.9-9.6-5.2-1.5-13.4-3.7-18.2-4.9-4.7-1.1-14.9-2.9-22.5-4-11.3-1.7-17.1-2-30.7-2s-19.4.3-30.7 2c-7.6 1.1-17.8 2.9-22.5 4-4.8 1.2-13 3.4-18.2 4.9-5.3 1.6-17 5.9-25.9 9.6-9 3.6-21.7 9.5-28.3 13.1s-15.6 8.8-19.9 11.6c-6.3 4.1-8.6 5.1-11.3 5.1-1.8 0-4-.5-4.8-1.2-.8-.6-1.4-2.4-1.4-4 0-2.2.8-3.4 3.8-5.9 2.1-1.8 7.4-5.3 11.7-7.8s12.8-7.2 18.9-10.4 17.6-8.4 25.5-11.7c7.9-3.2 18.7-7.2 24-8.8 5.3-1.7 14.7-4.2 21.1-5.7 6.3-1.5 17.3-3.6 24.4-4.6 10.3-1.5 16.5-2 29.8-2z"/></g>', "headband": '<g stroke="#000"><path fill="$[primary]" stroke-width="4" d="M350 280c-10 0-30-50-150-50S60 280 50 280c-10-10-10-40 0-50 0 0 30-50 150-50s150 50 150 50c10 10 10 40 0 50Z"/><path fill="$[secondary]" d="M45 260v-10s35-50 155-50 155 50 155 50v10c-5 0-35-50-155-50S50 260 45 260Z"/></g>', "headband-high": '<g stroke="#000"><path fill="$[primary]" stroke-width="4" d="M350 280c-10 0-30-90-150-90S60 280 50 280c-10-10-10-40 0-50 0 0 30-90 150-90s150 90 150 90c10 10 10 40 0 50Z"/><path fill="$[secondary]" d="M45 260v-10s35-90 155-90 155 90 155 90v10c-5 0-35-90-155-90S50 260 45 260Z"/></g>', "none": "", "santa-hat": '<g style="stroke-width:4;stroke-dasharray:none;stroke:#000"><path fill="#e50002" d="M210.302 12.127c33.962-.449 74.165 21.715 96.886 50.098 35.58 44.448 63.433 139.868 43.336 165.217s-44.596-28.294-30.34-9.74c5.914 15.483 20.71 25.676 27.952 40.693-7.385.514-15.843-17.059-22.335-24.424-3.538-7.178-18.318-20.987-16.578-22.264 11.866 9.686-13.758-22.245-20.367-19.574-17.918 3.163-24.641 6.982-40.936.686-38.69-11.123-47.144-9.669-86.77-3.695-20.011-2.74-60.806 21.726-73.69 36.922-57.504 11.899-43.306-24.158-37.765-44.737 18.825-50.137 40.94-111.97 65.296-133.088 24.355-21.118 61.86-35.652 95.311-36.094Z"/><path d="M185.019 45.506c48.877 23.716 93.819 93.79 134.333 99.782-46.296-23.73-79.838-81.05-128.746-97.07l-2.8-1.326z"/><path fill="#eeeaef" d="M355.13 213.936c12.118 15.651 15.823 49.169-5.005 56.377-18.72 6.479-89.612-25.79-150.125-26.02s-132.353 33.561-150.126 26.02c-17.678-7.501-17.123-40.726-5.005-56.377 30.274-39.1 102.936-30.73 155.862-30.69 52.447.04 124.125-8.41 154.399 30.69z"/><ellipse cx="336.541" cy="162.972" rx="53.325" ry="47.113" style="fill:#eeeaef;fill-opacity:1;stroke:#0000008"/></g>' }, "body": { "body": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M10 600s0-50 60-70 70-50 70-50l60-180 60 180s10 30 70 50 60 70 60 70"/>', "body2": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M10 600s-10-65 50-65c5 0 25-15 70-35l70-200 70 200c45 20 65 35 70 35 60 0 50 65 50 65"/>', "body3": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M10 600s-10-70 50-70c10 0 0-10 60-20 0 0 50-210 80-210s80 210 80 210c60 10 50 20 60 20 60 0 50 70 50 70"/><path d="M71 545s46.9-3 82.1 10M329 545s-46.9-3-82.1 10m77.1-18s5.5-7.5 22-7m-271 7s-5.5-7.5-22-7"/>', "body4": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M20 600s-5-60 40-70c15 0 45-15 90-35l50-195 50 195c45 20 75 35 90 35 45 10 45 70 45 70"/>', "body5": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M5 600s-5-60 35-70c0 0 40 0 90-30l70-200 70 200c50 30 90 30 90 30 40 10 35 70 35 70"/>' }, "ear": { "ear1": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M43 13S23 3 13 3 3 23 3 33s3 20 13 30 27-10 27-10z"/>', "ear2": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M40 14S10-1 5 4s0 30 5 40-5 25 30 20z"/>', "ear3": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M43 8S3-12 3 28c0 45 40 30 40 30z"/>' }, "eye": { "eye1": '<path d="M63 43s-5 10-35 10S3 43 3 43 3 3 33 3s30 40 30 40Z" style="fill:#fff;stroke:#000;stroke-width:5"/><path d="M33 38c-10 0-10-20 0-20s10 20 0 20Z" style="fill:#000;stroke:#000;stroke-width:5"/>', "eye10": '<path d="M259.01 349.54c-13.866-.398-24.71-6.089-24.71-19.05 10.7-18.063 40.386-18.358 51.25-.275 4.415 12.208-11.607 19.753-26.54 19.325" style="fill:#fff;stroke:#000;stroke-linecap:round;stroke-linejoin:round;stroke-width:5"/><path d="M259.552 325.177c-10 0-10 15 0 15s10-15 0-15" style="fill:#000;stroke:#000;stroke-linecap:round;stroke-linejoin:round;stroke-width:4"/>', "eye11": '<path d="M259.01 349.54c-13.866-.398-24.58-15.35-24.58-28.312 14.975.007 34.492.1 51.25-.275.204 12.79-11.737 29.015-26.67 28.587" style="fill:#fff;stroke:#000;stroke-linecap:round;stroke-linejoin:round;stroke-width:5"/><path d="M259.552 325.177c-10 0-10 15 0 15s10-15 0-15" style="fill:#000;stroke:#000;stroke-linecap:round;stroke-linejoin:round;stroke-width:4"/>', "eye12": '<path d="M5.55 33.46S17.01 4.81 39.93 4.81s28.65 28.65 28.65 28.65-5.73 11.46-28.65 11.46S5.55 33.46 5.55 33.46" style="fill:#f5f3ee"/><path d="M5.55 33.46C2.68 30.6 17.08 4.1 40 4.1s31.44 26.5 28.58 29.36c-2.87 2.87-5.73-17.19-28.65-17.19S8.41 36.33 5.55 33.46" style="fill:#000"/><path d="M39.93 38.04c-6.34 0-11.46-5.12-11.46-11.46 0-6.33 5.12-11.46 11.46-11.46s11.46 5.13 11.46 11.46c0 6.34-5.12 11.46-11.46 11.46" style="fill:#000"/>', "eye13": '<path d="M5.55 28.46S17.08 11.77 40 11.77s28.58 16.69 28.58 16.69-5.73 11.46-28.65 11.46S5.55 28.46 5.55 28.46" style="fill:#f5f3ee"/><path d="M5.55 28.46C2.68 25.6 17.08 9.77 40 9.77S71.44 25.6 68.58 28.46C65.71 31.33 62.92 16.27 40 16.27S8.41 31.33 5.55 28.46" style="fill:#000"/><path d="M39.93 33.04c-6.34 0-11.46-5.12-11.46-11.46 0-6.33 5.12-11.46 11.46-11.46s11.46 5.13 11.46 11.46c0 6.34-5.12 11.46-11.46 11.46" style="fill:#000"/>', "eye14": '<path d="M5 20s12.08-8.23 35-8.23S70 30 70 30s-7.15 9.92-30.07 9.92S5 20 5 20" style="fill:#f5f3ee"/><path d="M5 20c-2.87-2.87 12.2-9.55 35-11.9C70 5 72.87 27.13 70 30s-7.08-13.73-30-13.73S7.87 22.87 5 20"/><path d="M39.93 33.04c-6.34 0-11.46-5.12-11.46-11.46 0-6.33 5.12-11.46 11.46-11.46s11.46 5.13 11.46 11.46c0 6.34-5.12 11.46-11.46 11.46"/>', "eye15": '<path d="M5 35S17.08 5 40 5s30 30 30 30-7.15 7.92-30.07 7.92S5 35 5 35" style="fill:#f5f3ee"/><path d="M5 35.6C2.13 32.73 17.08 1.88 40 1.88S72.87 32.13 70 35 62.92 6.73 40 6.73 7.87 38.46 5 35.6" style="fill:#000"/><path d="M39.93 33.78c-4.53 0-8.2-3.66-8.2-8.2 0-4.53 3.67-8.19 8.2-8.19s8.19 3.66 8.19 8.19c0 4.54-3.66 8.2-8.19 8.2" style="fill:#000"/>', "eye16": '<path d="m5 35 5-15s4.24-5 19.3-5c30 0 35.7 5 35.7 5l5 15z" style="fill:#f5f3ee"/><path d="M37.93 33.78c-4.53 0-8.2-3.66-8.2-8.2 0-4.53 3.67-8.19 8.2-8.19s8.19 3.66 8.19 8.19c0 4.54-3.66 8.2-8.19 8.2" style="fill:#000"/><path d="M5 35s0-10 5-15 55 0 55 0l5 15" style="fill:none;stroke:#000;stroke-width:6"/>', "eye17": '<path d="m6.19 40.49-.83-22.07s2.27-3.87 17.09.22c29.93 8.26 42.45 4.47 42.45 4.47l6.04 11.72s-7.05.61-29.88 2.61c-22.84 2-34.87 3.05-34.87 3.05" style="fill:#f5f3ee"/><path d="M38.86 36.14c-4.51.39-8.55-3.74-9.03-9.25s2.83-7.08 7.34-7.48c4.52-.39 8.51.54 8.99 6.05s-2.78 10.28-7.3 10.68" style="fill:#000"/><path d="M6.19 40.49S2.41 12.46 9.05 15.75c10.49 5.2 55.85 7.36 55.85 7.36l6.04 11.72" style="fill:none;stroke:#000;stroke-width:6"/>', "eye18": '<path d="M10 35 5 20s15-10 30-10 35 15 35 15l-5 10z" style="fill:#f5f3ee"/><path d="M37.93 32.78c-4.53 0-8.2-3.66-8.2-8.2 0-4.53 3.67-8.19 8.2-8.19s8.19 3.66 8.19 8.19c0 4.54-3.66 8.2-8.19 8.2" style="fill:#000"/><path d="M10 35 5 20.72S25 10 35 10s35 15 35 15l-5 10" style="fill:none;stroke:#000;stroke-width:6"/>', "eye19": '<path d="M10 35 5 20s15-5 30-5 35 10 35 10l-5 10z" style="fill:#f5f3ee"/><path d="M37.93 32.78c-4.53 0-8.2-3.66-8.2-8.2 0-4.53 3.67-8.19 8.2-8.19s8.19 3.66 8.19 8.19c0 4.54-3.66 8.2-8.19 8.2" style="fill:#000"/><path d="M10 35 5 20.72S25 15 35 15s35 10 35 10l-5 10" style="fill:none;stroke:#000;stroke-width:6"/>', "eye2": '<path d="M55.37 34.72S58.4 2.3 28.53 5.07C-1.35 7.83 7.21 35.16 7.21 35.16" style="fill:#fff;stroke:#000;stroke-width:5"/><path d="M30.74 28.97c-3.31.3-6.22-2.12-6.53-5.43a5.985 5.985 0 0 1 5.42-6.52 5.987 5.987 0 0 1 6.53 5.42c.3 3.3-2.12 6.22-5.42 6.53Z" style="fill:#000;stroke:#000;stroke-width:5"/>', "eye3": '<path d="M265 360c-13.8 0-25-11.2-25-25s11.2-25 25-25 25 11.2 25 25-11.2 25-25 25" style="fill:none;stroke:#000;stroke-width:5;stroke-linecap:round;stroke-linejoin:round"/><path d="M265 360c-13.8 0-25-11.2-25-25v-5h50v5c0 13.8-11.2 25-25 25" style="fill:#fff;stroke:#000;stroke-width:5;stroke-linecap:round;stroke-linejoin:round"/><path d="M265 330c-10 0-10 15 0 15s10-15 0-15" style="stroke:#000;stroke-width:4;stroke-linecap:round;stroke-linejoin:round"/>', "eye4": '<path d="M68.08 23.19s1.89 14.88-27.87 18.67C15.41 45.02 6.66 15.89 6.03 10.93 25.87 8.4 65.55 3.35 68.08 23.19Z" style="fill:#fff;stroke:#000;stroke-width:5"/><path d="M39.04 16.81c9.92-1.27 11.81 13.61 1.89 14.88-9.92 1.26-11.81-13.62-1.89-14.88" style="fill:#000;stroke:#000;stroke-linecap:round;stroke-linejoin:round;stroke-width:4"/>', "eye5": '<path d="M73.67 39.73c3.92-10.47 2.35-25.38 2.35-25.38s-35.86-6.27-45.8-5.22c-9.95 1.04-24.34 7.59-24.34 7.59s-1.44 10.21 7.6 24.34z" style="fill:#fff"/><path d="M45.8 37.65c-4.13.43-8.17-5.88-9.04-14.13s1.76-15.27 5.89-15.71c4.12-.43 8.16 5.88 9.03 14.13s-1.76 15.27-5.88 15.71" style="fill:#000"/><path d="M73.67 39.73c4.45-5.49 2.35-25.38 2.35-25.38s-35.86-6.27-45.8-5.22c-9.95 1.04-24.34 7.59-24.34 7.59s1.57 14.92 7.6 24.34" style="fill:none;stroke:#000;stroke-width:5"/>', "eye6": '<path d="M73.63 30.14S62.25 5.74 32.3 7.42C12.33 8.54 7.9 18.8 7.9 18.8l5.83 14.7c30.23 3.31 59.9-3.36 59.9-3.36" style="fill:#fff"/><path d="M40.63 30.99a9.99 9.99 0 0 0 9.42-10.55 9.985 9.985 0 0 0-10.54-9.42 10 10 0 0 0-9.43 10.54c.31 5.52 5.03 9.74 10.55 9.43" style="fill:#000"/><path d="M73.63 30.14S72.51 10.17 32.3 7.42C12.33 8.54 7.9 18.8 7.9 18.8l5.83 14.7" style="fill:none;stroke:#000;stroke-width:5"/>', "eye7": '<path d="M74 18 69 3H4l5 15z" style="fill:#fff;stroke:#000;stroke-width:5"/><path d="M38.5 18a7.49 7.49 0 0 1-7.5-7.5C31 6.35 34.35 3 38.5 3S46 6.35 46 10.5 42.65 18 38.5 18Z" style="fill:#000;stroke:#000;stroke-width:5"/>', "eye8": '<path d="M67 35c0-4 6-32-24-32S3 15 3 23s12 20 24 20 40-4 40-8Z" style="fill:#fff;stroke:#000;stroke-width:5"/><path d="M39 29c-3.32 0-6-2.68-6-6s2.68-6 6-6 6 2.68 6 6-2.68 6-6 6Z" style="fill:#000;stroke:#000;stroke-width:5"/>', "eye9": '<path d="M240 340c0-4-6-20 24-20 20 0 36 8 36 12s-12 12-20 12c-4 0-40 0-40-4Z" style="fill:#fff;stroke:#000;stroke-width:5"/><path d="M268 340c-3.32 0-6-3.58-6-8s2.68-8 6-8 6 3.58 6 8-2.68 8-6 8Z" style="fill:#000;stroke:#000;stroke-width:5"/>', "female1": '<path d="M208 315.3s-5 10-35 10-25-10-25-10 0-40 30-40 30 40 30 40z" style="fill:#fff;stroke:#000;stroke-width:5"/><path d="M178 310.3c-10 0-10-20 0-20s10 20 0 20z" style="stroke:#000;stroke-width:5"/><path d="M132.4 309.7c1.5 1.3 3.5 2.7 6 4 3.5 1.8 6.7 2.6 9 3m-9-24c1.1 1.8 2.2 3.1 3 4 2.1 2.5 4 4.2 5.3 5.3 1.2 1 2.2 1.9 3 2.4" style="fill:#fff;stroke:#000;stroke-width:5"/>', "female10": '<path d="M182.8 349.5c.6-1.5 5.9-15.2-2.5-25.3-2.9-3.5-6.7-5.6-7.7-6.2-2.9-1.5-8.9-4.1-16.6-3.5-7.6.6-12.7 4-14.5 5.2-12.5 8.5-12.1 23.4-12.1 25.3" style="fill:#fff;stroke:#000;stroke-width:5;stroke-miterlimit:10"/><path d="M151.4 345.8c-7.5-1.1-14.9-2.2-22.4-3.3" style="fill:#fff;stroke:#000;stroke-width:5;stroke-miterlimit:10"/><ellipse cx="163.3" cy="333.8" rx="11.9" ry="10.4" style="stroke:#000;stroke-width:5;stroke-miterlimit:10"/><path d="M113.5 322.3c6 2.8 12.1 5.7 18.1 8.5m-20.6 4.6 18.3 3m-3.4-28.4c4 4.2 7.9 8.4 11.9 12.7" style="fill:#fff;stroke:#000;stroke-width:5;stroke-miterlimit:10"/>', "female11": '<circle cx="151.3" cy="330.5" r="23" style="fill:#fff;stroke:#000;stroke-width:5;stroke-miterlimit:10"/><circle cx="151.3" cy="330.5" r="11" style="stroke:#000;stroke-width:5;stroke-miterlimit:10"/><path d="M124.3 311.5c2 1.3 4 2.7 6 4m-10 6c3 1.3 6 2.7 9 4" style="stroke:#000;stroke-width:5;stroke-miterlimit:10"/>', "female12": '<circle cx="147.5" cy="279.5" r="23" style="fill:#fff;stroke:#000;stroke-width:5;stroke-miterlimit:10"/><circle cx="147.5" cy="279.5" r="11" style="stroke:#000;stroke-width:5;stroke-miterlimit:10"/><path d="M120.5 260.5c2 1.3 4 2.7 6 4m-10 6c3 1.3 6 2.7 9 4" style="stroke:#000;stroke-width:5;stroke-miterlimit:10"/><ellipse cx="147.5" cy="280.9" rx="23" ry="24.6" style="stroke:#000;stroke-width:5;stroke-miterlimit:10;fill:none"/><ellipse cx="147.3" cy="282.2" rx="23" ry="25.3" style="stroke:#000;stroke-width:5;stroke-miterlimit:10;fill:none"/>', "female13": '<path d="M174.4 258.5c48.8 6.4 58.7 10.5 58.6 13-.2 5.6-50.1 15.5-57.8-4-1.4-3.5-1.1-7.2-.8-9z" style="fill:#fff;stroke:#000;stroke-width:5;stroke-miterlimit:10"/><path d="M161.5 256.5c4 .7 8 1.3 12 2m-11.1 12c4.1-1.1 8.2-2.1 12.4-3.2" style="fill:none;stroke:#000;stroke-width:5;stroke-miterlimit:10"/><ellipse cx="204.8" cy="270.6" rx="7" ry="12.9" style="stroke:#000;stroke-width:5;stroke-miterlimit:10" transform="rotate(-84.215 204.838 270.577)"/>', "female14": '<path d="M188.3 273.4c-11.7 3.2-27.1-21.7-25.1-24 1.1-1.3 6.5 5.4 18.8 8 8.6 1.8 13.2.1 14.7 2.9 1.7 3.5-2.7 11.5-8.4 13.1z" style="stroke:#000;stroke-miterlimit:10"/><path d="M232.9 281c.8-2.3-1.8-5.2-7.1-10.9-4.8-5.2-7.2-7.7-10-9.4-10.7-6.5-22.3-3.6-27.9-2.2-4.4 1.1-8.2 2.1-9.3 5.1-1.4 4.1 3.3 9.1 5.7 11.6 7.4 7.8 16.7 9.7 19.3 10.2 3.9.7 8 .2 16.4-.7 11.6-1.3 12.6-2.9 12.9-3.7z" style="fill:#fff;stroke:#000;stroke-width:5;stroke-miterlimit:10"/><ellipse cx="206" cy="268.2" rx="8.8" ry="8.5" style="stroke:#000;stroke-width:5;stroke-miterlimit:10"/>', "female15": '<path d="M212.9 211.3c-.5 4.1-4.5 7.6-8 9.1-5.4 2.3-8-.8-18.5-1.7-11.3-.9-14.7 2.1-19.7-1.2-3.3-2.2-6.4-6.6-5.9-10.8 1-8.4 15.8-14.7 27.8-13.6 14.4 1.3 25.3 9.4 24.3 18.2z" style="fill:#fff;stroke:#000;stroke-width:5;stroke-miterlimit:10"/><path d="M161.5 211.5c-2.6 1.6-5.1 3.2-7.7 4.8m11.6-.2c-2.4 2.1-4.9 4.2-7.3 6.3" style="fill:#fff;stroke:#000;stroke-width:5;stroke-miterlimit:10"/><ellipse cx="189.6" cy="205.3" rx="11" ry="13.9" style="stroke:#000;stroke-width:5;stroke-miterlimit:10" transform="rotate(-78.399 189.57 205.263)"/>', "female16": '<path d="M209.3 209.3c-.3 2.7-2.3 16.9-10.9 20.3-1.4.6-2.9.8-17-2.9-13-3.4-14.9-4.3-16.4-6.5-3.1-4.6-2-11-.7-15.2" style="fill:#fff;stroke:#000;stroke-width:5;stroke-miterlimit:10"/><path d="M212 209.3c-17.3-1.7-34.5-3.4-51.8-5.1" style="stroke:#000;stroke-width:5;stroke-miterlimit:10"/><path d="M153.4 197c.1.7.6 3.1 2.7 5.1 2.2 2.1 4.8 2.2 5.5 2.2m-10.6 1.8c.4.8 1.7 3.5 4.7 5.1 3.2 1.7 6.1.9 6.9.7" style="fill:#fff;stroke:#000;stroke-width:5;stroke-miterlimit:10"/><path d="m189.8 226.1-8.3-1.3c-2.9-.5-4.9-3.2-4.4-6.1l1-6.3c.5-2.9 3.2-4.9 6.1-4.4l8.3 1.3c2.9.5 4.9 3.2 4.4 6.1l-1 6.3c-.5 2.9-3.2 4.8-6.1 4.4z" style="stroke:#000;stroke-width:5;stroke-miterlimit:10"/>', "female2": '<path d="M207.5 315.9s3-32.4-26.8-29.6c-29.9 2.8-21.3 30.1-21.3 30.1" style="fill:#fff;stroke:#000;stroke-width:5"/><path d="M182.9 310.2c-3.3.3-6.2-2.1-6.5-5.4s2.1-6.2 5.4-6.5 6.2 2.1 6.5 5.4-2.1 6.2-5.4 6.5z" style="stroke:#000;stroke-width:5"/><path d="M137.5 310.5c1 1.2 3.3 3.6 7 5 .9.3 3.5 1.2 7 1 3.2-.2 5.7-1.3 7-2m-17-21c.6 2.2 1.4 3.8 2 5 .7 1.3 1.5 2.6 3 4 .2.2 1.4 1.2 3 2 3.7 1.8 7.5 1.3 9 1" style="fill:none;stroke:#000;stroke-width:5"/>', "female3": '<path d="M265 360c-13.8 0-25-11.2-25-25s11.2-25 25-25 25 11.2 25 25-11.2 25-25 25" style="fill:none;stroke:#000;stroke-width:5;stroke-linecap:round;stroke-linejoin:round"/><path d="M265 360c-13.8 0-25-11.2-25-25v-5h50v5c0 13.8-11.2 25-25 25" style="stroke:#000;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;fill:#fff"/><path d="M265 330c-10 0-10 15 0 15s10-15 0-15" style="stroke:#000;stroke-width:4;stroke-linecap:round;stroke-linejoin:round"/><path d="M217.7 324.9c1 1.5 3.4 4.7 7.5 6 2.7.9 5.2.6 7.1.5 2.2-.2 4.1-.7 5.4-1.1" style="fill:none;stroke:#000;stroke-width:5;stroke-linecap:round;stroke-linejoin:round"/>', "female4": '<path d="M230.8 299.3s1.9 14.9-27.9 18.7c-24.8 3.2-33.6-26-34.2-30.9 19.9-2.6 59.6-7.6 62.1 12.2z" style="fill:#fff;stroke:#000;stroke-width:5"/><path d="M201.8 293c9.9-1.3 11.8 13.6 1.9 14.9-9.9 1.2-11.8-13.7-1.9-14.9" style="stroke:#000;stroke-width:4;stroke-linecap:round;stroke-linejoin:round"/><path d="M149.5 276.5c3.9 5.5 6.9 9.9 9 13 2.2 3.2 3.1 4.7 5 7 2 2.4 4 4.3 8 8 3.7 3.5 5.6 5.2 6 5 1.4-.8-12.8-18.5-9-23 1.4-1.7 4.5-.4 12 0 7.2.4 8.6-.9 16-1 3.5-.1 8.7.1 15 1" style="stroke:#000"/>', "female5": '<path d="M232.2 315.6c3.9-10.5 2.3-25.4 2.3-25.4s-35.9-6.3-45.8-5.2c-9.9 1-24.3 7.6-24.3 7.6s-1.4 10.2 7.6 24.3z" style="fill:#fff"/><path d="M204.4 313.5c-4.1.4-8.2-5.9-9-14.1-.9-8.2 1.8-15.3 5.9-15.7s8.2 5.9 9 14.1c.8 8.3-1.8 15.3-5.9 15.7"/><path d="M232.2 315.6c4.4-5.5 2.3-25.4 2.3-25.4s-35.9-6.3-45.8-5.2c-9.9 1-24.3 7.6-24.3 7.6s1.6 14.9 7.6 24.3" style="fill:none;stroke:#000;stroke-width:5"/><path d="M140.5 287.5c2.1 1.5 5.8 3.8 11 5 5.7 1.3 10.4.6 13 0m3 13c-2 .8-5.1 1.8-9 2-.9 0-4.5.2-9-1-3.9-1-6.9-2.6-9-4" style="fill:none;stroke:#000;stroke-width:5;stroke-miterlimit:10"/>', "female6": '<path d="M232.6 309.6s-11.4-24.4-41.3-22.7c-20 1.1-24.4 11.4-24.4 11.4l5.8 14.7c30.3 3.3 59.9-3.4 59.9-3.4" style="fill:#fff"/><path d="M199.6 310.5c5.5-.3 9.7-5 9.4-10.5s-5-9.7-10.5-9.4-9.7 5-9.4 10.5 5 9.7 10.5 9.4"/><path d="M232.6 309.6s-1.1-20-41.3-22.7c-20 1.1-24.4 11.4-24.4 11.4l5.8 14.7" style="fill:none;stroke:#000;stroke-width:5"/><path d="M151.5 289.5c.2.7 1.3 5.4 6 8 4.1 2.3 8.2 1.2 9 1m-17 6c.8.9 3.8 4.2 9 5 5.1.8 9-1.4 10-2" style="fill:none;stroke:#000;stroke-width:5;stroke-miterlimit:10"/>', "female7": '<path d="M229.6 340.2c-1.5-15-9.7-27.1-21.2-30.9-8.4-2.8-15.9-.4-19.1.7-20.3 6.8-26.8 30.1-27.6 33" style="fill:#fff;stroke:#000;stroke-width:5;stroke-miterlimit:10"/><path d="M151 321.9c5.4 2.6 10.9 5.1 16.3 7.7m-19.8 2.9c5.2 1.9 10.4 3.7 15.6 5.6" style="stroke:#000;stroke-width:5;stroke-miterlimit:10;fill:none"/><ellipse cx="202" cy="325.6" rx="18.2" ry="14.9" style="stroke:#000;stroke-width:5;stroke-miterlimit:10"/><path d="M160.9 342.1c23.4-.9 46.7-1.9 70.1-2.8" style="fill:#fff;stroke:#000;stroke-width:5;stroke-miterlimit:10"/>', "female8": '<path d="M230 309.5c-.6-1.7-5.3-16-19.2-21-7.9-2.8-17.7-2.3-24.6 3-4.6 3.5-8.2 9-8.2 9-1.7 2.5-2.5 4.4-3.2 5.8 0 0-.2.2-2.3 3.2" style="fill:#fff;stroke:#000;stroke-width:5;stroke-miterlimit:10"/><ellipse cx="204.9" cy="300" rx="9.6" ry="10.5" style="stroke:#000;stroke-width:5;stroke-miterlimit:10"/><path d="M162 300c.2.9 1.6 6.4 5.7 8.8 2.5 1.4 4.7 1.1 5.7.8" style="fill:none;stroke:#000;stroke-width:5;stroke-miterlimit:10"/>', "female9": '<path d="M224 379.5c-.9-2.3-2.7-6-6.2-9-4.3-3.8-8.6-4.4-13.2-5-11.9-1.6-21.1 2.7-23.8 4-5.4 2.7-9.4 6.1-12.3 9" style="fill:none;stroke:#000;stroke-width:5;stroke-miterlimit:10"/><ellipse cx="200.2" cy="379.5" rx="11.5" ry="13" style="stroke:#000;stroke-width:5;stroke-miterlimit:10"/><path d="M161.5 368.5c2.7 2.3 5.3 4.7 8 7m0-15c3 3.3 6 6.7 9 10" style="stroke:#000;stroke-width:5;stroke-miterlimit:10"/>' }, "eyeLine": { "line1": '<path fill="none" stroke="#000" stroke-width="2" d="M220 270s-10 0-10-20m-30 20s10 0 10-20"/>', "line2": '<path fill="none" stroke="#000" stroke-width="2" d="M300 320s5 5 10 5m-13.25-2.47S300 335 305 335m-205-15s-5 5-10 5m13.25-2.47S100 335 95 335"/>', "line3": '<path fill="none" stroke="#000" stroke-width="2" d="M240 340s10 10 25 10m-105-10s-10 10-25 10"/>', "line4": '<path fill="none" stroke="#000" stroke-width="2" d="M240 340s25 10 40 0m-120 0s-25 10-40 0"/>', "line5": '<path fill="none" stroke="#000" stroke-width="2" d="M240 355s20-10 45 0m-125 0s-20-10-45 0"/>', "line6": '<path fill="none" stroke="#000" stroke-width="2" d="M235 285s10-10 45-10m-115 10s-10-10-45-10"/>', "none": "" }, "eyebrow": { "eyebrow1": '<path fill="$[hairColor]" stroke="#000" d="M83 13C83 3 73 3 73 3 48-2 17.46 8.36 3 18c40-5 50 5 75 5 0 0 5 0 5-10Z"/>', "eyebrow10": '<path fill="$[hairColor]" stroke="#000" d="M71 17c8-8 0-12 0-12S43 9 35 9C25 9 7 1 7 1S-5 5 7 17c8 8 8 8 28 8s33-5 36-8Z"/>', "eyebrow11": '<path fill="$[hairColor]" stroke="#000" d="M73 13c8-8 0-12 0-12S45 5 37 5H1s20 12 40 12c12 0 28 0 32-4Z"/>', "eyebrow12": '<path fill="$[hairColor]" stroke="#000" d="M66 13c4-4 0-8 0-8H30C14 5 2 1 2 1s-4 0 8 12l-4 8h32c20 0 24-4 28-8Z"/>', "eyebrow13": '<path fill="$[hairColor]" stroke="#000" d="M72.888 12.598c5.271-4.016 2.566-8.267 2.566-8.267-1.018-.86-27.007.663-35.814.759-9.087.098-35.151 9.7-38.194 12.84-.01 2.629 27.698-1.318 40.149-1.733 9.802-.326 26.406.125 31.293-3.6z"/>', "eyebrow14": '<path fill="$[hairColor]" stroke="#000" d="M12.93 8.33C11.42 9.56 8.75 12.57 6.99 15s-3.38 5.16-3.61 6.06c-.22.91-.16 1.77.13 1.92.3.14 4.44-.51 9.21-1.46s11.58-1.96 15.13-2.23c3.55-.28 11.63-.52 17.94-.53 6.32-.02 14.56.22 18.32.53 3.75.31 8.39.47 10.29.36 1.91-.11 4.56-.5 5.89-.87 2.09-.59 2.33-.97 1.84-2.91-.42-1.66-1.74-2.85-5.18-4.66-2.54-1.34-7.86-3.18-11.83-4.09-3.97-.92-10.99-2.21-15.6-2.87-4.62-.66-11.91-1.33-16.22-1.49-6.13-.21-8.91.12-12.73 1.52-2.69.99-6.13 2.81-7.64 4.05Z"/>', "eyebrow15": '<path fill="$[hairColor]" stroke="#000" d="M12.93 15.05c-1.51.67-4.18 2.29-5.94 3.61s-3.38 2.8-3.61 3.29c-.22.49-.16.96.13 1.04.3.08 4.44-.28 9.21-.79 4.77-.52 11.58-1.06 15.13-1.21s11.63-.28 17.94-.29c6.32-.01 14.56.12 18.32.29 3.75.17 8.39.25 10.29.19 1.91-.05 4.56-.27 5.89-.47 2.09-.32 2.33-.53 1.84-1.57-.42-.91-1.74-1.55-5.18-2.53-2.54-.73-7.86-1.72-11.83-2.22-3.97-.49-10.99-1.19-15.6-1.55-4.62-.36-11.91-.72-16.22-.81-6.13-.11-8.91.06-12.73.83-2.69.53-6.13 1.52-7.64 2.19Z"/>', "eyebrow16": '<path fill="$[hairColor]" stroke="#000" d="M25.63 10.05c-1.19.67-3.29 2.29-4.68 3.61s-2.66 2.8-2.84 3.29-.13.96.1 1.04 3.5-.28 7.26-.79c3.76-.52 9.13-1.06 11.92-1.21 2.8-.15 9.17-.28 14.14-.29 4.98-.01 11.48.12 14.44.29s6.61.25 8.12.19c1.5-.05 3.59-.27 4.63-.47 1.65-.32 1.85-.53 1.46-1.57-.33-.91-1.38-1.55-4.09-2.53-2-.73-6.19-1.72-9.32-2.22-3.13-.49-8.67-1.19-12.3-1.55-3.64-.36-9.39-.72-12.78-.81-4.83-.11-7.02.06-10.04.83-2.12.53-4.83 1.52-6.02 2.19Z"/><path d="M0 10h5v5H0z" style="fill:none"/>', "eyebrow17": '<path fill="$[hairColor]" stroke="#000" d="M22.1 6.48c-.96.74-2.71 2.33-3.9 3.5-1.23 1.17-2.47 2.63-2.7 3.13-.23.52-.26.96-.05.96.2 0 3.06-1.05 6.01-1.65 2.72-.11 6.42.27 8.3.66 1.87.43 6.07 1.67 9.35 2.77 3.39 1.08 7.94 2.5 10.06 3.19 2.23.61 5.3 1.02 6.7.99 1.43-.06 3.53-.35 4.62-.61 1.68-.41 1.9-.62 1.72-1.65-.12-.91-.85-1.63-2.76-2.9-1.36-1-4.3-2.66-6.56-3.72-2.26-1.13-6.33-3.1-9.03-4.35-2.71-1.31-7.02-3.02-9.57-3.73-3.6-.81-5.24-.65-7.53.51-1.61.77-3.71 2.09-4.66 2.9Z"/><path d="M0 10h5v5H0z" style="fill:none"/>', "eyebrow18": '<path fill="$[hairColor]" stroke="#000" d="M79 12.9c0-6.11-7.5-6.11-7.5-6.11-18.75-3.05-41.65 3.28-52.5 9.16C49 12.9 56.5 19 75.25 19c0 0 3.75 0 3.75-6.1Z"/><path d="M0 10h5v5H0z" style="fill:none"/>', "eyebrow19": '<path fill="$[hairColor]" stroke="#000" d="M76.4 16.1c2.85-2.24-.05-6.36-.05-6.36s-16.86.54-26.27-.02c-9.49-.6-35.33-.86-35.33-.86s-2.2 6.65.57 7.62c2.68.61 24.54-1.45 34.09-.89 9.6.59 24.04 2.16 26.99.51Z"/><path d="M0 10h5v5H0z" style="fill:none"/>', "eyebrow2": '<path fill="$[hairColor]" stroke="#000" d="m235 280 65 5-5-12.45-55 2.45z"/>', "eyebrow20": '<path fill="$[hairColor]" stroke="#000" d="M74.17 18.39c5.31-3.87-1.66-7.27-1.66-7.27s-20.66-2.78-26.56-3.1c-7.56-.72-22.76-1.1-22.76-1.1S10.98 10 18.3 16.95c10.59 2.96 14.71-1.32 31.19-.91 16.85.28 21.74 4.37 24.68 2.35Z"/><path d="M0 10h5v5H0z" style="fill:none"/>', "eyebrow3": '<path fill="$[hairColor]" stroke="#000" d="M73 13c4.85-1.21 0-10-10-10S3 8 3 8s50 10 70 5Z"/>', "eyebrow4": '<path fill="$[hairColor]" stroke="#000" d="M61 16V6L31 1 1 6v10l30-5z"/>', "eyebrow5": '<path fill="$[hairColor]" stroke="#000" d="M65 16c3-3 0-10 0-10S45 1 35 1 3 11 3 11s-3 7 0 10 22-8 32-8 27 6 30 3Z"/>', "eyebrow6": '<path fill="$[hairColor]" stroke="#000" d="M67 17c3-3 0-12 0-12H39C29 5 3 1 3 1S0 14 3 17s26 0 36 0 25 3 28 0Z"/>', "eyebrow7": '<path fill="$[hairColor]" stroke="#000" d="M71 21c8-8 0-12 0-12S43 5 35 5C25 5 7 1 7 1S-5 5 7 17c16 4 8 0 28 0 32 0 33 7 36 4Z"/>', "eyebrow8": '<path fill="$[hairColor]" stroke="#000" d="M71 25c8-8 0-16 0-16S43 1 35 1C25 1 7 5 7 5s-12 8 0 20c16 8 16-4 36-4s24 8 28 4Z"/>', "eyebrow9": '<path fill="$[hairColor]" stroke="#000" d="M73 21c8-8 0-16 0-16S45 1 37 1C27 1 1 17 1 17s20-4 40-4c12 0 28 12 32 8Z"/>', "female1": '<path d="M100.82 273.11c15.6-15.4 34-18 53-7 7.7 4.5 14.7 10 22 15v1c-1.8-.3-3.8-.2-5.4-.9a103.37 103.37 0 0 0-59.3-8.2c-1.6.3-3.1 1.3-4.7 1.4a36 36 0 0 1-5.6-.3Zm7.1-2.8c18.8-3.4 36.2-1.1 53.9 4-17.1-15-37.6-16.6-53.9-4"/><path fill="$[hairColor]" d="M107.92 270.31c16.3-12.6 36.9-11 53.9 4-17.82-5.1-35.1-7.4-53.9-4"/>', "female10": '<path fill="$[hairColor]" stroke="#000" d="M154.4 146.6c-.2-1.7-.3-2.7 0-3.4.8-2.2 5.8-2 9.2-2 4.6 0 8.9-.3 15.1 0 10 .4 19.5.5 22.3 3.4 2.6 2.7 2.6 5.5 2.6 5.5s.2.6 1.3 4.8c-1.2.1-3.1.1-5.3 0-4.2-.3-6.5-1.1-10.5-2-6-1.4-10.8-1.9-13.1-2-10.1-.7-15.1-1-17.1-.7-.7.1-2.9.5-3.9-.7-.3-.7-.4-1.5-.6-2.9zm-4.6-2.1c.3.3.2.7.4 1.8.1 1.2.2 1.3.3 1.6.4 2.1.7 2.3.7 2.7-.3 1.4-3.7 1.2-6.6 2-6.1 1.7-8.3 7.4-9.2 6.8-.8-.5.8-6.5 5.3-10.9 3-2.9 7.6-5.3 9.1-4z"/>', "female2": '<path fill="$[hairColor]" stroke="#000" d="M99.84 276.69c1.33-1.3 2.43-3.09 4-3.82 6.19-2.85 12.34-6 18.85-7.88a131 131 0 0 1 44.31-4.81c1 .06 2.22-.09 2.87.43 2 1.63 3.78 3.54 5.64 5.34-2.08.92-4.11 2.45-6.26 2.65-15.64 1.42-31.34 2.27-46.95 4-6.09.67-12 3.12-18 4.73-1.15.31-2.31.54-3.47.8Z"/>', "female3": '<path d="M169.63 281.29c-16.3-9.2-34.2-9.9-52.2-9.6-4 .1-7.9.6-11.9.8-1.3.1-2.7-.5-4-.7-.1-.5-.3-1.1-.4-1.6 3.4-1.7 6.7-4.3 10.2-4.9a148.2 148.2 0 0 1 50.6-.5 17.75 17.75 0 0 1 7.2 3.1c8.2 5.3 8.3 6.7 1.4 13.5a2.5 2.5 0 0 0-.9-.1m1.1-4.8c.2-.7.3-1.3.5-2-7.8-7.1-17.6-5.8-27-6 4.6 1.4 9.3 2.1 13.8 3.4 4.3 1.2 8.5 3.11 12.7 4.6"/><path fill="$[hairColor]" d="M170.73 276.49c-4.2-1.6-8.4-3.4-12.7-4.6-4.6-1.3-9.3-2-13.8-3.4 9.4.2 19.2-1.1 27 6a15 15 0 0 1-.5 2"/>', "female4": '<path fill="$[hairColor]" stroke="#000" d="M212.2 211.3c0 2-1.6 3.4-2.9 4.5-3.1 2.8-6.5 2.4-7.4 2.3-3.9-.5-6.5-3.5-7.4-4.5-3.1-3.6-2.8-6.3-5.7-8.3-2.7-1.9-5.1-.9-5.1-1.5-.1-1 5.9-3.9 12.5-3 3.3.5 5.6 1.7 8 3 3.7 1.9 8 4.3 8 7.5z"/><path d="M152.2 200.6c-.5.3-1.4 1-2 2-.8 1.3-1 2.6-1 3.2"/>', "female5": '<path fill="$[hairColor]" stroke="#000" d="M229 193.1c.3 3.1.3 7.8-2.1 9.9-2.6 2.2-6.8.1-8.6-.8-1.3-.6-24.5-11.6-37.9-8.1-11.7 3-17.2 17.3-17.8 16.7-.4-.4 2-5.1 14.4-24.7m0-.1c17.4 2.4 34.7 4.7 52.1 7.1"/>', "female6": '<path fill="$[hairColor]" stroke="#000" d="M178.5 145.6c6.5.4 6.1 3.9 15 5.9 4.3.9 10.2.6 22 0 3.2-.2 5.5-.4 8-1 1.6-.4 2.2-.7 4-1 3-.5 3.8-.2 4.3-1 1-1.5-1-4.8-1.8-5.8-.7-1-1.8-1.7-3.6-2.2-6.8-1.7-24.9.9-34.4.7-6.3-.1-7.8-1.8-10.6-2.2 0 0-1.4-.2-3.1.1-5.6.8-19.8 12.2-19 13.7.8 1.2 8.2-7.8 19.2-7.2z"/>', "female7": '<path fill="$[hairColor]" stroke="#000" d="M231.4 124.3c1.5 1.9-.6 5.3-.9 5.9-.9 1.4-2 2.4-2.8 2.9-6.5.1-11.4-.7-14.8-1.5-1-.2-3.8-.9-9.2-2.2-9.9-2.4-11.2-2.8-13.9-2.9-1.3-.1-5.3-.2-10.2.7-7.1 1.4-11.7 4.4-13.9 5.9-6.1 4.1-7.7 7.6-8.3 7.4-1.2-.5 3.3-13.3 15.7-22.1 3.9-2.8 8-4.7 8.3-4.4s-2.6 2.4-5.5 6.6c-1.7 2.4-2 2.8-1.8 2.9.8.6 6.9-6.4 15.7-6.6.8 0 2.4.2 5.5.7 4.2.7 6.9 1.3 11.1 2.2 8.5 1.9 12.8 2.8 13.9 2.9 6.8.9 9.8-.1 11.1 1.6z"/>', "female8": '<path d="M228.6 172.3c1.9 0 1.9-3 0-3-2 0-2 3 0 3m-7.1-5.9c-.1 0-.2 0-.3-.1q-.3-.15-.6 0c-.2 0-.4.1-.6.2s-.3.2-.4.4c-.1.1-.2.3-.3.5 0 .1 0 .3-.1.4 0 .3.1.5.2.8.1.1.2.2.2.3.2.2.4.3.7.4.1 0 .2 0 .3.1q.3.15.6 0c.2 0 .4-.1.6-.2s.3-.2.4-.4c.1-.1.2-.3.3-.5 0-.1 0-.3.1-.4 0-.3-.1-.5-.2-.8-.1-.1-.2-.2-.2-.3-.2-.2-.4-.3-.7-.4m-11.9-.3c1.9 0 1.9-3 0-3-2 0-2 3 0 3m-13.5-1.9c1.9 0 1.9-3 0-3s-1.9 3 0 3m-13.4 1.3c0 .1 0 .2-.1.3q-.15.3 0 .6c0 .2.1.4.2.6s.2.3.4.4c.1.1.3.2.5.3.1 0 .3 0 .4.1.3 0 .5-.1.8-.2.1-.1.2-.2.3-.2.2-.2.3-.4.4-.7 0-.1 0-.2.1-.3q.15-.3 0-.6c0-.2-.1-.4-.2-.6s-.2-.3-.4-.4c-.1-.1-.3-.2-.5-.3-.1 0-.3 0-.4-.1-.3 0-.5.1-.8.2-.1.1-.2.2-.3.2-.2.3-.3.5-.4.7m-7.4 2.7c-.1 0-.2 0-.3-.1q-.3-.15-.6 0c-.2 0-.4.1-.6.2s-.3.2-.4.4c-.1.1-.2.3-.3.5 0 .1 0 .3-.1.4 0 .3.1.5.2.8.1.1.2.2.2.3.2.2.4.3.7.4.1 0 .2 0 .3.1q.3.15.6 0c.2 0 .4-.1.6-.2s.3-.2.4-.4c.1-.1.2-.3.3-.5 0-.1 0-.3.1-.4 0-.3-.1-.5-.2-.8-.1-.1-.2-.2-.2-.3-.2-.2-.4-.4-.7-.4m-8.7 7.4c1.9 0 1.9-3 0-3s-1.9 3 0 3"/>', "female9": '<path stroke="#000" d="M219.5 190.5c-2.4-6.4-6.1-10.2-8.2-12 0 0-10-8.8-25.1-7.4-1.4.1-2.8.4-2.8.4s-5.2 1-9.9 4c-7.7 4.8-11.4 13.6-12 15"/>' }, "facialHair": { "beard-point": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M200 410c55 0 55 15 55 30 70 0 85-35 85-140h10c0 130-13.03 137.37-30 160-30 40-110 120-120 120s-90-80-120-120c-16.97-22.63-30-30-30-160h10c0 105 15 140 85 140 0-15 0-30 55-30Zm-45 30c0 20 5 30 25 30 10 0 10-10 20-10s10 10 20 10c20 0 25-10 25-30s-15-20-45-20-45 0-45 20Z"/>', "beard1": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M200 410c45 0 50 10 50 10 30 0 90-15 90-120h10c0 130-30 150-40 160s-60 60-110 60-100-50-110-60-40-30-40-160h10c0 105 60 120 90 120 0 0 5-10 50-10Zm-45 30c0 20 5 30 25 30 10 0 10-10 20-10s10 10 20 10c20 0 25-10 25-30s-15-20-45-20-45 0-45 20Z"/>', "beard2": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M200 410c55 0 55 15 55 30 70 0 85-35 85-140h10c0 130-30 150-40 160s-60 60-110 60-100-50-110-60-40-30-40-160h10c0 105 15 140 85 140 0-15 0-30 55-30Zm-45 30c0 20 5 30 25 30 10 0 10-10 20-10s10 10 20 10c20 0 25-10 25-30s-15-20-45-20-45 0-45 20Z"/>', "beard3": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M200 410c55 0 55 15 55 30 70 0 85-35 85-140h10c0 85.955-6.62 123.276-13.03 142.306-3.286 9.75-6.333 14.677-7.138 19.4-1.068 6.257-8.838 9.629-10.958 17.543-3.017 11.263-8.556 10.735-10.665 17.834-2.637 8.883-7.952 7.494-9.426 12.682-2.075 7.307-10.412 7.821-13.197 13.6-3.548 7.362-10.63 5.887-14.533 10.156-6.3 6.892-15.088 3.937-20.9 8.56-4.793 3.812-10.78 1.493-15.71 3.422-10.582 4.14-20.605 2.066-30.024 2.066-8.633 0-19.018 1.295-28.214-1.692-5.696-1.85-12.198 1.078-17.972-3.64-5.88-4.804-15.908-.87-21.481-8.598-3.316-4.597-11.258-2.689-14.29-9.82-2.193-5.155-10.92-4.418-12.121-12.146-1.034-6.647-11.694-8.405-13.307-15.405-1.694-7.352-10.13-11.094-11.95-17.176-3.054-10.198-8.921-11.446-9.594-18.569-.468-4.949-5.392-10.959-9.558-21.057C58.247 420.836 50 384.304 50 300h10c0 105 15 140 85 140 0-15 0-30 55-30zm-45 30c0 20 5 30 25 30 10 0 9.702-5.833 19.702-5.833S210 470 220 470c20 0 25-10 25-30s-15-20-45-20-45 0-45 20z"/>', "beard4": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M200 410c55 0 55 15 55 40 0 0 30 0 45-20 0 60-35 70-45 75s-40 10-55 10-45-5-55-10-45-15-45-75c15 20 45 20 45 20 0-25 0-40 55-40Zm-45 30c0 20 5 30 25 30 10 0 0-20 20-20s10 20 20 20c20 0 25-10 25-30s-15-20-45-20-45 0-45 20Z"/>', "beard5": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 30 55 90 55 10-10 0-45-10-55s-30 0-60-30c-20-20-20-70-20-100Zm261 100c-30 30-50 20-60 30s-20 45-10 55c60 0 80-35 90-55 20-60 10-130 10-130h-10c0 30 0 80-20 100Z"/><path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M200 405c55 0 65 20 65 35s1.12 46.94-15 55c-10 5-20 5-30 25v30l-5 10-5-10-5 15s-4.86-9.65-5-9.99c-.02.34-5 9.99-5 9.99s-5-15.32-5-15-5 10-5 10l-5-10v-30c-10-20-20-20-30-25-16.12-8.06-15-40-15-55s10-35 65-35Zm0 150.01V555zM150 440c5 20 10 30 30 30 10 0 10-15 20-15s10 15 20 15c20 0 25-10 30-30 4.85-19.4-20-20-50-20s-54.85.6-50 20Z"/><path fill="$[primary]" stroke="#000" d="M180 520h40v20h-40z"/>', "beard6": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 30 55 90 55 10-10 0-45-10-55s-30 0-60-30c-20-20-20-70-20-100Zm261 100c-30 30-50 20-60 30s-20 45-10 55c60 0 80-35 90-55 20-60 10-130 10-130h-10c0 30 0 80-20 100Z"/><path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M200 405c55 0 65 20 65 35s0 40-10 55c-5 10-5 15-5 15v30l-5 10-5-10-5 10-5-10v-30h-15v30l-5 10-5-10-5 15-5-15-5 10-5-10v-30h-15v30l-5 10-5-10-5 10-5-10v-30s0-5-5-15c-8.06-16.12-10-40-10-55s10-35 65-35Zm-50 35c5 20 10 30 30 30 10 0 10-15 20-15s10 15 20 15c20 0 25-10 30-30 4.85-19.4-20-20-50-20s-54.85.6-50 20Z"/><path fill="$[primary]" stroke="#000" d="M150 510h20v20h-20zm35 0h30v20h-30zm45 0h20v20h-20z"/>', "chin-strap": '<path fill="$[hairColor]" stroke="#000" d="M341.86 329.762c-18.78 98.415-39.492 102.786-40.731 106.121-16.86 17.717-52.855 38.72-62.486 41.411-18.05 5.044-27.166 6.53-27.222 4.596-.084-2.842 0-14.947 0-14.947s-7.232-.02-11.188 0c-3.985.02-11.47 0-11.47 0s.03 11.263 0 14.947c-.022 2.551-15.622-.996-29.079-4.596-9.66-2.585-48.654-24.496-61.946-42.674-2.083-2.473-22.699-13.454-39.524-104.858h-10c6.25 93.092 30.023 116.409 32.351 120.951 0 0 44.861 57.484 119.668 57.548 75 .065 117.788-57.548 117.788-57.548 2.596-5.716 23.22-21.704 33.84-120.951z"/>', "chin-strapStache": '<path fill="$[hairColor]" stroke="#000" d="M341.86 329.762c-18.78 98.415-39.492 102.786-40.731 106.121-16.86 17.717-52.855 38.72-62.486 41.411-18.05 5.044-27.166 6.53-27.222 4.596-.084-2.842 0-14.947 0-14.947s-7.232-.02-11.188 0c-3.985.02-11.47 0-11.47 0s.03 11.263 0 14.947c-.022 2.551-15.622-.996-29.079-4.596-9.66-2.585-48.654-24.496-61.946-42.674-2.083-2.473-22.699-13.454-39.524-104.858h-10c6.25 93.092 30.023 116.409 32.351 120.951 0 0 44.861 57.484 119.668 57.548 75 .065 117.788-57.548 117.788-57.548 2.596-5.716 23.22-21.704 33.84-120.951z"/><path fill="$[hairColor]" stroke="#000" d="M150 425c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "fullgoatee": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M200 410c55 0 55 15 55 30 0 0 5 40-5 55-5 5-35 15-50 15s-46.67-10-50-15c-10-15-5-55-5-55 0-15 0-30 55-30Zm-45 30c0 20 5 30 25 30 10 0 10-10 20-10s10 10 20 10c20 0 25-10 25-30s-15-20-45-20-45 0-45 20Z"/>', "fullgoatee2": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M200 405c55 0 65 20 65 35s-5 40-15 55c-5 5-35 15-50 15s-46.67-10-50-15c-10-15-15-40-15-55s10-35 65-35Zm-50 35c5 20 10 30 30 30 10 0 10-15 20-15s10 15 20 15c20 0 25-10 30-30 4.85-19.4-20-20-50-20s-54.85.6-50 20Z"/>', "fullgoatee3": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M200 405c55 0 75 20 75 35s-15 40-25 55c-5 5-35 15-50 15s-46.67-10-50-15c-10-15-25-40-25-55s20-35 75-35Zm-55 35c5 20 15 30 35 30 10 0 10-15 20-15s10 15 20 15c20 0 30-10 35-30 4.85-19.4-25-20-55-20s-59.85.6-55 20Z"/>', "fullgoatee4": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M200 405c55 0 65 20 65 35s1.12 46.94-15 55c-10 5-30 15-50 45-20-30-40-40-50-45-16.12-8.06-15-40-15-55s10-35 65-35Zm-50 35c5 20 10 30 30 30 10 0 10-15 20-15s10 15 20 15c20 0 25-10 30-30 4.85-19.4-20-20-50-20s-54.85.6-50 20Z"/>', "fullgoatee5": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M200 405c55 0 65 20 65 35s1.12 46.94-15 55c-10 5-20 5-30 25v30l-5 10-5-10-5 15s-4.86-9.65-5-9.99c-.02.34-5 9.99-5 9.99s-5-15.32-5-15-5 10-5 10l-5-10v-30c-10-20-20-20-30-25-16.12-8.06-15-40-15-55s10-35 65-35Zm0 150.01V555zM150 440c5 20 10 30 30 30 10 0 10-15 20-15s10 15 20 15c20 0 25-10 30-30 4.85-19.4-20-20-50-20s-54.85.6-50 20Z"/><path fill="$[primary]" stroke="#000" d="M180 520h40v20h-40z"/>', "fullgoatee6": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M200 405c55 0 65 20 65 35s0 40-10 55c-5 10-5 15-5 15v30l-5 10-5-10-5 10-5-10v-30h-15v30l-5 10-5-10-5 15-5-15-5 10-5-10v-30h-15v30l-5 10-5-10-5 10-5-10v-30s0-5-5-15c-8.06-16.12-10-40-10-55s10-35 65-35Zm-50 35c5 20 10 30 30 30 10 0 10-15 20-15s10 15 20 15c20 0 25-10 30-30 4.85-19.4-20-20-50-20s-54.85.6-50 20Z"/><path fill="$[primary]" stroke="#000" d="M150 510h20v20h-20zm35 0h30v20h-30zm45 0h20v20h-20z"/>', "goatee-thin": '<path stroke="#000" stroke-width="3" d="M165 470v25m10-30v35m10-40v40m10-40v40m10 0v-40m10 0v40m10-35v35m10-30v25"/>', "goatee-thin-stache": '<path stroke="#000" stroke-width="3" d="m205.17 408-.17 12m10-15v16.28m10-13.26V420m10-10v11.28M194.83 408l.17 12m-10-15v16.28m-10-13.26V420m-10-10v11.53m0 48.47v25m10-30v35m10-40v40m10-40v40m10 0v-40m10 0v40m10-35v35m10-30v25"/>', "goatee1": '<path fill="$[hairColor]" stroke="#000" d="m200 457.82 10 2.18s0 20 10 20 30-5 30 0c0 20-30 30-50 30s-50-10-50-30c0-5 20 0 30 0s10-20 10-20z"/>', "goatee1-stache": '<path fill="$[hairColor]" stroke="#000" d="m200 457.82 10 2.18s0 20 10 20 30-5 30 0c0 20-30 30-50 30s-50-10-50-30c0-5 20 0 30 0s10-20 10-20zM150 425c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "goatee10": '<path fill="$[hairColor]" stroke="#000" d="M188 454c2-4 22-4 24 0 4.12 8.25-12 21-12 21s-16.12-12.75-12-21Zm62 31c-10 15-23.68 21.84-30 25-10 5-20 15-20 15s-10-10-20-15c-6.32-3.16-20-10-30-25 5-5 10 10 40 10 5 0 5-15 10-15s5 15 10 15c30 0 35-15 40-10Z"/>', "goatee11": '<path fill="$[hairColor]" stroke="#000" d="M188 454c2-4 22-4 24 0 4.12 8.25-12 21-12 21s-16.12-12.75-12-21Zm62 31c-10 15-23.68 21.84-30 25-10 5-20 15-20 15s-10-10-20-15c-6.32-3.16-20-10-30-25 5-5 10 10 40 10 5 0 5-15 10-15s5 15 10 15c30 0 35-15 40-10Zm-100-60c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "goatee12": '<path fill="$[hairColor]" stroke="#000" d="M200 458.02 190 460c-10 10-20 40-20 40s10 10 30 10 30-10 30-10-10-30-20-40zM150 425c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "goatee15": '<path fill="$[hairColor]" stroke="#000" d="M175 485s10-5 25-5 25 5 25 5c-15 30-15 45-15 45l-5-10-5 20-5-20-5 10s0-15-15-45Zm-25-60c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "goatee16": '<path fill="$[hairColor]" stroke="#000" d="M175 485s10-5 25-5 25 5 25 5c-15 30-15 45-15 45l-5-10-5 20-5-20-5 10s0-15-15-45Zm-25-60c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Zm38 33c2-2 22-2 24 0s-8 16-12 16-14-14-12-16Z"/>', "goatee17": '<path fill="$[hairColor]" stroke="#000" d="M175 485s10-5 25-5 25 5 25 5c-15 30-15 45-15 45l-5-10-5 20-5-20-5 10s0-15-15-45Zm13-27c2-2 22-2 24 0s-8 16-12 16-14-14-12-16Z"/>', "goatee18": '<path fill="$[hairColor]" stroke="#000" d="M220 480c10 0 30-5 30 0 0 20-30 30-50 30s-50-10-50-30c0-5 20 0 30 0zm-32-22c2-2 22-2 24 0s-8 16-12 16-14-14-12-16Z"/>', "goatee19": '<path fill="$[hairColor]" stroke="#000" d="M220 480c10 0 30-5 30 0 0 20-30 30-50 30s-50-10-50-30c0-5 20 0 30 0zm-32-22c2-2 22-2 24 0s-8 16-12 16-14-14-12-16Zm-38-33c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "goatee2": '<path fill="$[hairColor]" stroke="#000" d="M200 458.02 190 460c-10 10-20 40-20 40s10 10 30 10 30-10 30-10-10-30-20-40z"/>', "goatee3": '<path fill="$[hairColor]" stroke="#000" d="M175 485s10-5 25-5 25 5 25 5c-15 30-15 45-15 45l-5-10-5 20-5-20-5 10s0-15-15-45Z"/>', "goatee4": '<path fill="$[hairColor]" stroke="#000" d="M220 480c10 0 30-5 30 0 0 20-30 30-50 30s-50-10-50-30c0-5 20 0 30 0z"/>', "goatee4-stache": '<path fill="$[hairColor]" stroke="#000" d="m200.542 480.142 10.053.096S210 480 220 480s30-5 30 0c0 20-30 30-50 30s-50-10-50-30c0-5 20 0 30 0s11.295.185 11.295.185zM150 425c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5z"/>', "goatee5": '<path fill="$[hairColor]" stroke="#000" d="M200 460c10 0 10 20 20 20s20-20 20-20 10 0 10 5c0 40-10 50-50 50s-50-10-50-50c0-5 10-5 10-5s10 20 20 20 10-20 20-20Z"/>', "goatee6": '<path fill="$[hairColor]" stroke="#000" d="M188 454c2-2 22-2 24 0s-8 16-12 16-14-14-12-16Zm12 21c10 0 10 5 20 5s20-20 20-20 10 0 10 5c0 40-10 50-50 50s-50-10-50-50c0-5 10-5 10-5s10 20 20 20 10-5 20-5Zm-50-50c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "goatee7": '<path fill="$[hairColor]" stroke="#000" d="M250 485c-10 20-30 20-50 20s-40 0-50-20c5-5 10 10 50 10s45-15 50-10Z"/>', "goatee8": '<path fill="$[hairColor]" stroke="#000" d="M188 454c2-2 22-2 24 0s-8 16-12 16-14-14-12-16Zm62 31c-10 20-30 20-50 20s-40 0-50-20c5-5 10 10 50 10s45-15 50-10Z"/>', "goatee9": '<path fill="$[hairColor]" stroke="#000" d="M188 454c-2.15-1.84 26.15-1.84 24 0-7 6-12 26-12 26s-5-20-12-26Zm62 31c-10 20-30 20-50 20s-40 0-50-20c5-5 35 20 50-5 15 25 45 0 50 5Z"/>', "harley1": '<path fill="$[hairColor]" stroke="#000" d="M205 420c-4 0-5-5-.8-10 5.8-5 15.8-5 15.8-5 15 0 35 15 35 25 0 30 10 55 5 60s-15 5-20 0 5-40 5-55-15-15-40-15Zm-10 0c4 0 5-5 0-10s-15-5-15-5c-16 0-35 15-35 25 0 30-10 55-5 60s15 5 20 0-5-40-5-55 15-15 40-15Z"/>', "harley1-sb-1": '<path fill="$[hairColor]" stroke="#000" d="M205 420c-4 0-5-5-.8-10 5.8-5 15.8-5 15.8-5 15 0 35 15 35 25 0 30 10 55 5 60s-15 5-20 0 5-40 5-55-15-15-40-15Zm-10 0c4 0 5-5 0-10s-15-5-15-5c-16 0-35 15-35 25 0 30-10 55-5 60s15 5 20 0-5-40-5-55 15-15 40-15ZM60 300H50s-3.85 100.38 25 110c15 5 35 15 40 10 20-20-5-25-5-25s-50-20-50-95Zm280 0h10s3.85 100.38-25 110c-15 5-35 15-40 10-20-20 5-25 5-25s50-20 50-95Z"/>', "harley1-sb-2": '<path fill="$[hairColor]" stroke="#000" d="M205 420c-4 0-5-5-.8-10 5.8-5 15.8-5 15.8-5 15 0 35 15 35 25 0 30 10 55 5 60s-15 5-20 0 5-40 5-55-15-15-40-15Zm-10 0c4 0 5-5 0-10s-15-5-15-5c-16 0-35 15-35 25 0 30-10 55-5 60s15 5 20 0-5-40-5-55 15-15 40-15ZM60 300H50s-8.85 85.38 20 95c15 5 0-34.1 0-34.1S65 355 60 300Zm279 0h10s8.85 85.38-20 95c-15 5 0-34.1 0-34.1s5-5.9 10-60.9Z"/>', "harley2": '<path fill="$[hairColor]" stroke="#000" d="M205 420c-4 0-5-5-.8-10 5.8-5 15.8-5 15.8-5 15 0 35 15 35 25 0 30 10 55 5 60s-15 5-20 0 5-40 5-55-15-15-40-15Zm-10 0c4 0 5-5 0-10s-15-5-15-5c-16 0-35 15-35 25 0 30-10 55-5 60s15 5 20 0-5-40-5-55 15-15 40-15Zm-7 38c2-2 22-2 24 0s-8 16-12 16-14-14-12-16Z"/>', "harley2-sb-1": '<path fill="$[hairColor]" stroke="#000" d="M205 420c-4 0-5-5-.8-10 5.8-5 15.8-5 15.8-5 15 0 35 15 35 25 0 30 10 55 5 60s-15 5-20 0 5-40 5-55-15-15-40-15Zm-10 0c4 0 5-5 0-10s-15-5-15-5c-16 0-35 15-35 25 0 30-10 55-5 60s15 5 20 0-5-40-5-55 15-15 40-15Zm-7 38c2-2 22-2 24 0s-8 16-12 16-14-14-12-16ZM60 300H50s-3.85 100.38 25 110c15 5 35 15 40 10 20-20-5-25-5-25s-50-20-50-95Zm280 0h10s3.85 100.38-25 110c-15 5-35 15-40 10-20-20 5-25 5-25s50-20 50-95Z"/>', "harley2-sb-2": '<path fill="$[hairColor]" stroke="#000" d="M205 420c-4 0-5-5-.8-10 5.8-5 15.8-5 15.8-5 15 0 35 15 35 25 0 30 10 55 5 60s-15 5-20 0 5-40 5-55-15-15-40-15Zm-10 0c4 0 5-5 0-10s-15-5-15-5c-16 0-35 15-35 25 0 30-10 55-5 60s15 5 20 0-5-40-5-55 15-15 40-15Zm-7 38c2-2 22-2 24 0s-8 16-12 16-14-14-12-16ZM60 300H50s-8.85 85.38 20 95c15 5 0-34.1 0-34.1S65 355 60 300Zm279 0h10s8.85 85.38-20 95c-15 5 0-34.1 0-34.1s5-5.9 10-60.9Z"/>', "harly3": '<path fill="$[hairColor]" stroke="#000" d="M205 420c-4 0-5-5-.8-10 5.8-5 15.8-5 15.8-5 15 0 35 15 35 25 0 30 10 55 5 60s-15 5-20 0 5-40 5-55-15-15-40-15Zm-10 0c4 0 5-5 0-10s-15-5-15-5c-16 0-35 15-35 25 0 30-10 55-5 60s15 5 20 0-5-40-5-55 15-15 40-15Zm5 38.02L190 460c-10 10-20 40-20 40s10 10 30 10 30-10 30-10-10-30-20-40z"/>', "harly3-sb-1": '<path fill="$[hairColor]" stroke="#000" d="M205 420c-4 0-5-5-.8-10 5.8-5 15.8-5 15.8-5 15 0 35 15 35 25 0 30 10 55 5 60s-15 5-20 0 5-40 5-55-15-15-40-15Zm-10 0c4 0 5-5 0-10s-15-5-15-5c-16 0-35 15-35 25 0 30-10 55-5 60s15 5 20 0-5-40-5-55 15-15 40-15Zm5 38.02L190 460c-10 10-20 40-20 40s10 10 30 10 30-10 30-10-10-30-20-40zM60 300H50s-3.85 100.38 25 110c15 5 35 15 40 10 20-20-5-25-5-25s-50-20-50-95Zm280 0h10s3.85 100.38-25 110c-15 5-35 15-40 10-20-20 5-25 5-25s50-20 50-95Z"/>', "harly3-sb-2": '<path fill="$[hairColor]" stroke="#000" d="M205 420c-4 0-5-5-.8-10 5.8-5 15.8-5 15.8-5 15 0 35 15 35 25 0 30 10 55 5 60s-15 5-20 0 5-40 5-55-15-15-40-15Zm-10 0c4 0 5-5 0-10s-15-5-15-5c-16 0-35 15-35 25 0 30-10 55-5 60s15 5 20 0-5-40-5-55 15-15 40-15Zm5 38.02L190 460c-10 10-20 40-20 40s10 10 30 10 30-10 30-10-10-30-20-40zM60 300H50s-8.85 85.38 20 95c15 5 0-34.1 0-34.1S65 355 60 300Zm279 0h10s8.85 85.38-20 95c-15 5 0-34.1 0-34.1s5-5.9 10-60.9Z"/>', "honest-abe": '<path fill="$[hairColor]" stroke="#000" d="M340 300c0 105-85 140-85 140s-5 30-15 30c-30 0-30-10-40-10s-10 10-40 10c-10 0-15-30-15-30s-85-35-85-140H50c0 105 20 140 20 140s55 80 130 80 130-80 130-80 20-35 20-140z"/>', "honest-abe-stache": '<path fill="$[hairColor]" stroke="#000" d="M340 300c0 105-85 140-85 140s-5 30-15 30c-30 0-30-10-40-10s-10 10-40 10c-10 0-15-30-15-30s-85-35-85-140H50c0 105 20 140 20 140s55 80 130 80 130-80 130-80 20-35 20-140zM150 425c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "logan": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 60 70 120 70 10 0-30-28.8-30-50 0-20 10-20 10-30s-30 30-70-10c-20-20-30-80-30-110Zm250 110c-40 40-70 0-70 10s10 10 10 30c0 21.2-40 50-30 50 60 0 110-50 120-70 20-60 10-130 10-130h-10c0 30-10 90-30 110Z"/>', "loganGoatee2": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 60 70 120 70 10 0-30-28.8-30-50 0-20 10-20 10-30s-30 30-70-10c-20-20-30-80-30-110Zm250 110c-40 40-70 0-70 10s10 10 10 30c0 21.2-40 50-30 50 60 0 110-50 120-70 20-60 10-130 10-130h-10c0 30-10 90-30 110Z"/><path fill="$[hairColor]" stroke="#000" d="M200 458.02 190 460c-10 10-20 40-20 40s10 10 30 10 30-10 30-10-10-30-20-40z"/>', "loganGoatee2Stache": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 60 70 120 70 10 0-30-28.8-30-50 0-20 10-20 10-30s-30 30-70-10c-20-20-30-80-30-110Zm250 110c-40 40-70 0-70 10s10 10 10 30c0 21.2-40 50-30 50 60 0 110-50 120-70 20-60 10-130 10-130h-10c0 30-10 90-30 110Z"/><path fill="$[hairColor]" stroke="#000" d="M200 458.02 190 460c-10 10-20 40-20 40s10 10 30 10 30-10 30-10-10-30-20-40zM150 425c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "loganGoatee3": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 60 70 120 70 10 0-30-28.8-30-50 0-20 10-20 10-30s-30 30-70-10c-20-20-30-80-30-110Zm250 110c-40 40-70 0-70 10s10 10 10 30c0 21.2-40 50-30 50 60 0 110-50 120-70 20-60 10-130 10-130h-10c0 30-10 90-30 110Z"/><path fill="$[hairColor]" stroke="#000" d="M175 485s10-5 25-5 25 5 25 5c-15 30-15 45-15 45l-5-10-5 20-5-20-5 10s0-15-15-45Z"/>', "loganGoatee3soul": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 60 70 120 70 10 0-30-28.8-30-50 0-20 10-20 10-30s-30 30-70-10c-20-20-30-80-30-110Zm250 110c-40 40-70 0-70 10s10 10 10 30c0 21.2-40 50-30 50 60 0 110-50 120-70 20-60 10-130 10-130h-10c0 30-10 90-30 110Z"/><path fill="$[hairColor]" stroke="#000" d="M175 485s10-5 25-5 25 5 25 5c-15 30-15 45-15 45l-5-10-5 20-5-20-5 10s0-15-15-45Zm13-27c2-2 22-2 24 0s-8 16-12 16-14-14-12-16Z"/>', "loganGoatee3soulStache": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 60 70 120 70 10 0-30-28.8-30-50 0-20 10-20 10-30s-30 30-70-10c-20-20-30-80-30-110Zm250 110c-40 40-70 0-70 10s10 10 10 30c0 21.2-40 50-30 50 60 0 110-50 120-70 20-60 10-130 10-130h-10c0 30-10 90-30 110Z"/><path fill="$[hairColor]" stroke="#000" d="M175 485s10-5 25-5 25 5 25 5c-15 30-15 45-15 45l-5-10-5 20-5-20-5 10s0-15-15-45Zm13-27c2-2 22-2 24 0s-8 16-12 16-14-14-12-16Zm-38-33c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "loganSoul": '<path fill="$[hairColor]" stroke="#000" d="M188 458c2-2 22-2 24 0s-8 16-12 16-14-14-12-16ZM60 300H50s-10 70 10 130c10 20 60 70 120 70 10 0-30-28.8-30-50 0-20 10-20 10-30s-30 30-70-10c-20-20-30-80-30-110Zm250 110c-40 40-70 0-70 10s10 10 10 30c0 21.2-40 50-30 50 60 0 110-50 120-70 20-60 10-130 10-130h-10c0 30-10 90-30 110Z"/>', "mustache-thin": '<path stroke="#000" stroke-width="3" d="m205.17 408-.17 12m10-15v16.28m10-13.26V420m10-10v11.28M194.83 408l.17 12m-10-15v16.28m-10-13.26V420m-10-10v11.53"/>', "mustache1": '<path fill="$[hairColor]" stroke="#000" d="M150 425c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "mustache1SB1": '<path fill="$[hairColor]" stroke="#000" d="M150 425c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5ZM60 300H50s-3.85 100.38 25 110c15 5 35 15 40 10 20-20-5-25-5-25s-50-20-50-95Zm280 0h10s3.85 100.38-25 110c-15 5-35 15-40 10-20-20 5-25 5-25s50-20 50-95Z"/>', "mustache1SB2": '<path fill="$[hairColor]" stroke="#000" d="M150 425c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5ZM60 300H50s-8.85 85.38 20 95c15 5 0-34.1 0-34.1S65 355 60 300Zm279 0h10s8.85 85.38-20 95c-15 5 0-34.1 0-34.1s5-5.9 10-60.9Z"/>', "mutton": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 30 55 90 55 10-10 0-45-10-55s-30 0-60-30c-20-20-20-70-20-100Zm261 100c-30 30-50 20-60 30s-20 45-10 55c60 0 80-35 90-55 20-60 10-130 10-130h-10c0 30 0 80-20 100Z"/>', "muttonGoatee1": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 30 55 90 55 10-10 0-45-10-55s-30 0-60-30c-20-20-20-70-20-100Zm261 100c-30 30-50 20-60 30s-20 45-10 55c60 0 80-35 90-55 20-60 10-130 10-130h-10c0 30 0 80-20 100Z"/><path fill="$[hairColor]" stroke="#000" d="m200 457.82 10 2.18s0 20 10 20 30-5 30 0c0 20-30 30-50 30s-50-10-50-30c0-5 20 0 30 0s10-20 10-20z"/>', "muttonGoatee1Stache": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 30 55 90 55 10-10 0-45-10-55s-30 0-60-30c-20-20-20-70-20-100Zm261 100c-30 30-50 20-60 30s-20 45-10 55c60 0 80-35 90-55 20-60 10-130 10-130h-10c0 30 0 80-20 100Z"/><path fill="$[hairColor]" stroke="#000" d="m200 457.82 10 2.18s0 20 10 20 30-5 30 0c0 20-30 30-50 30s-50-10-50-30c0-5 20 0 30 0s10-20 10-20zM150 425c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "muttonGoatee2": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 30 55 90 55 10-10 0-45-10-55s-30 0-60-30c-20-20-20-70-20-100Zm261 100c-30 30-50 20-60 30s-20 45-10 55c60 0 80-35 90-55 20-60 10-130 10-130h-10c0 30 0 80-20 100Zm-121 58.02L190 460c-10 10-20 40-20 40s10 10 30 10 30-10 30-10-10-30-20-40z"/>', "muttonGoatee2Stache": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 30 55 90 55 10-10 0-45-10-55s-30 0-60-30c-20-20-20-70-20-100Zm261 100c-30 30-50 20-60 30s-20 45-10 55c60 0 80-35 90-55 20-60 10-130 10-130h-10c0 30 0 80-20 100Zm-121 58.02L190 460c-10 10-20 40-20 40s10 10 30 10 30-10 30-10-10-30-20-40zM150 425c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "muttonGoatee5": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 30 55 90 55 10-10 0-45-10-55s-30 0-60-30c-20-20-20-70-20-100Zm261 100c-30 30-50 20-60 30s-20 45-10 55c60 0 80-35 90-55 20-60 10-130 10-130h-10c0 30 0 80-20 100Z"/><path fill="$[hairColor]" stroke="#000" d="M200 460c10 0 10 20 20 20s20-20 20-20 10 0 10 5c0 40-10 50-50 50s-50-10-50-50c0-5 10-5 10-5s10 20 20 20 10-20 20-20Z"/>', "muttonGoatee5Stache": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 30 55 90 55 10-10 0-45-10-55s-30 0-60-30c-20-20-20-70-20-100Zm261 100c-30 30-50 20-60 30s-20 45-10 55c60 0 80-35 90-55 20-60 10-130 10-130h-10c0 30 0 80-20 100Z"/><path fill="$[hairColor]" stroke="#000" d="M200 460c10 0 10 20 20 20s20-20 20-20 10 0 10 5c0 40-10 50-50 50s-50-10-50-50c0-5 10-5 10-5s10 20 20 20 10-20 20-20Zm-50-35c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "muttonSoul": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 30 55 90 55 10-10 0-45-10-55s-30 0-60-30c-20-20-20-70-20-100Zm261 100c-30 30-50 20-60 30s-20 45-10 55c60 0 80-35 90-55 20-60 10-130 10-130h-10c0 30 0 80-20 100Z"/><path fill="$[hairColor]" stroke="#000" d="M188 458c2-2 22-2 24 0s-8 16-12 16-14-14-12-16Z"/>', "muttonStache": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 30 55 90 55 10-10 0-45-10-55s-30 0-60-30c-20-20-20-70-20-100Zm261 100c-30 30-50 20-60 30s-20 45-10 55c60 0 80-35 90-55 20-60 10-130 10-130h-10c0 30 0 80-20 100Zm-171 25c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "muttonStacheSoul": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-10 70 10 130c10 20 30 55 90 55 10-10 0-45-10-55s-30 0-60-30c-20-20-20-70-20-100Zm261 100c-30 30-50 20-60 30s-20 45-10 55c60 0 80-35 90-55 20-60 10-130 10-130h-10c0 30 0 80-20 100Zm-171 25c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Zm38 33c2-2 22-2 24 0s-8 16-12 16-14-14-12-16Z"/>', "neckbeard": '<path fill="$[hairColor]" stroke="#000" d="M200 450c20 0 10 30 20 30s35-5 45-15c20-20 30-30 40-30 0 70-65 80-105 80S95 505 95 435c10 0 20 10 40 30 10 10 35 15 45 15s0-30 20-30Z"/>', "neckbeard2": '<path fill="$[hairColor]" stroke="#000" d="M200 450c20 0 10 30 20 30s35-5 45-15c20-20 30-30 40-30 0 70-65 80-105 80S95 505 95 435c10 0 20 10 40 30 10 10 35 15 45 15s0-30 20-30Zm-50-25c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "neckbeard2SB1": '<path fill="$[hairColor]" stroke="#000" d="M200 450c20 0 10 30 20 30s35-5 45-15c20-20 30-30 40-30 0 70-65 80-105 80S95 505 95 435c10 0 20 10 40 30 10 10 35 15 45 15s0-30 20-30Zm-50-25c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/><path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-3.85 100.38 25 110c15 5 35 15 40 10 20-20-5-25-5-25s-50-20-50-95Zm280 0h10s3.85 100.38-25 110c-15 5-35 15-40 10-20-20 5-25 5-25s50-20 50-95Z"/>', "neckbeard2SB2": '<path fill="$[hairColor]" stroke="#000" d="M200 450c20 0 10 30 20 30s35-5 45-15c20-20 30-30 40-30 0 70-65 80-105 80S95 505 95 435c10 0 20 10 40 30 10 10 35 15 45 15s0-30 20-30Zm-50-25c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/><path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-8.85 85.38 20 95c15 5 0-34.1 0-34.1S65 355 60 300Zm279 0h10s8.85 85.38-20 95c-15 5 0-34.1 0-34.1s5-5.9 10-60.9Z"/>', "neckbeardSB1": '<path fill="$[hairColor]" stroke="#000" d="M200 450c20 0 10 30 20 30s35-5 45-15c20-20 30-30 40-30 0 70-65 80-105 80S95 505 95 435c10 0 20 10 40 30 10 10 35 15 45 15s0-30 20-30Z"/><path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-3.85 100.38 25 110c15 5 35 15 40 10 20-20-5-25-5-25s-50-20-50-95Zm280 0h10s3.85 100.38-25 110c-15 5-35 15-40 10-20-20 5-25 5-25s50-20 50-95Z"/>', "neckbeardSB2": '<path fill="$[hairColor]" stroke="#000" d="M200 450c20 0 10 30 20 30s35-5 45-15c20-20 30-30 40-30 0 70-65 80-105 80S95 505 95 435c10 0 20 10 40 30 10 10 35 15 45 15s0-30 20-30Z"/><path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-8.85 85.38 20 95c15 5 0-34.1 0-34.1S65 355 60 300Zm279 0h10s8.85 85.38-20 95c-15 5 0-34.1 0-34.1s5-5.9 10-60.9Z"/>', "none": "", "sideburns1": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-5 105 25 110c29.59 4.93 40 10 40 10s-55-45-55-120Zm280-10h10s5 105-25 110c-29.59 4.93-40 10-40 10s55-45 55-120Z"/>', "sideburns2": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-3.85 100.38 25 110c15 5 35 15 40 10 20-20-5-25-5-25s-50-20-50-95Zm280 0h10s3.85 100.38-25 110c-15 5-35 15-40 10-20-20 5-25 5-25s50-20 50-95Z"/>', "sideburns3": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M60 300H50s-8.85 85.38 20 95c15 5 0-34.1 0-34.1S65 355 60 300Zm279 0h10s8.85 85.38-20 95c-15 5 0-34.1 0-34.1s5-5.9 10-60.9Z"/>', "soul": '<path fill="$[hairColor]" stroke="#000" d="M188 458c2-2 22-2 24 0s-8 16-12 16-14-14-12-16Z"/>', "soul-stache": '<path fill="$[hairColor]" stroke="#000" d="M188 458c2-2 22-2 24 0s-8 16-12 16-14-14-12-16Zm-38-33c-5-5 25-20 35-20 5 0 10 5 15 5s10-5 15-5c10 0 40 15 35 20s-5-5-50-5-45 10-50 5Z"/>', "wilt": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M200 405c55 0 55 20 55 35 0 0 5 40-5 55-5 5-35 15-50 15s-46.67-10-50-15c-10-15-5-55-5-55 0-15 0-35 55-35Zm-45 35c0 5 5 5 25 5 10 0 10-5 20-5s10 5 20 5c20 0 25 0 25-5 0-20-15-15-45-15s-45-5-45 15Z"/>', "wilt-sideburns-long": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M200 405c55 0 55 20 55 35 0 0 5 40-5 55-5 5-35 15-50 15s-46.67-10-50-15c-10-15-5-55-5-55 0-15 0-35 55-35Zm-45 35c0 5 5 5 25 5 10 0 10-5 20-5s10 5 20 5c20 0 25 0 25-5 0-20-15-15-45-15s-45-5-45 15ZM60 300H50s-3.85 100.38 25 110c15 5 35 15 40 10 20-20-5-25-5-25s-50-20-50-95Zm280 0h10s3.85 100.38-25 110c-15 5-35 15-40 10-20-20 5-25 5-25s50-20 50-95Z"/>', "wilt-sideburns-short": '<path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" d="M200 405c55 0 55 20 55 35 0 0 5 40-5 55-5 5-35 15-50 15s-46.67-10-50-15c-10-15-5-55-5-55 0-15 0-35 55-35Zm-45 35c0 5 5 5 25 5 10 0 10-5 20-5s10 5 20 5c20 0 25 0 25-5 0-20-15-15-45-15s-45-5-45 15ZM60 300H50s-8.85 85.38 20 95c15 5 0-34.1 0-34.1S65 355 60 300Zm279 0h10s8.85 85.38-20 95c-15 5 0-34.1 0-34.1s5-5.9 10-60.9Z"/>' }, "glasses": { "facemask": '<g stroke-width="2"><path fill="rgba(150,150,175,.5)" fill-rule="evenodd" stroke="#000" d="M200 190c50 0 100 10 110 20s20 80 20 80 0 60-10 70-50 10-80 10c-10 0-20-10-40-10s-30 10-40 10c-30 0-70 0-80-10s-10-70-10-70 10-70 20-80 60-20 110-20Zm-70 90q-45 0-45 30c0 25 15 30 45 30s60-5 60-30-30-30-60-30Zm140 60c30 0 45-5 45-30q0-30-45-30c-30 0-60 5-60 30s30 30 60 30Z"/><path fill="#333" stroke="#000" d="M350 315v-30h-20v30zm-280 0v-30H50v30z"/><path fill="none" stroke="#fff" d="m260 270 10-30m0 35 10-30m-160 25 10-30m0 35 10-30m120 115 5-15m0 20 5-15m-150 10 5-15m0 20 5-15"/></g>', "glasses1-primary": '<path fill="#333" stroke="#000" stroke-width="2" d="M195 285h10s35-10 65-10 50 10 50 10 0 5 10 5v30c-10 0-10 5-10 5s-20 20-50 20c-60 0-65-35-65-35 0-5-10-5-10 0 0 0-5 35-65 35-30 0-50-20-50-20s0-5-10-5v-30c10 0 10-5 10-5s20-10 50-10 65 10 65 10ZM90 295c0 20 0 40 40 40 50 0 50-30 50-30v-10s-20-10-50-10c-40 0-40 10-40 10Zm130 10s0 30 50 30c40 0 40-20 40-40 0 0 0-10-40-10-30 0-50 10-50 10z"/><path fill="rgba(150,150,175,.5)" d="M90 295s0-10 40-10c30 0 50 10 50 10v10s0 30-50 30c-40 0-40-20-40-40m180 40c-50 0-50-30-50-30v-10s20-10 50-10c40 0 40 10 40 10 0 20 0 40-40 40"/><path fill="$[primary]" stroke="#000" stroke-width="2" d="M350 320v-30h-20v30zm-280 0v-30H50v30z"/><path fill="none" stroke="#fff" stroke-width="2" d="m280 315 10-20m0 20 10-20m-160 20 10-20m0 20 10-20"/>', "glasses1-secondary": '<path fill="#333" stroke="#000" stroke-width="2" d="M195 285h10s35-10 65-10 50 10 50 10 0 5 10 5v30c-10 0-10 5-10 5s-20 20-50 20c-60 0-65-35-65-35 0-5-10-5-10 0 0 0-5 35-65 35-30 0-50-20-50-20s0-5-10-5v-30c10 0 10-5 10-5s20-10 50-10 65 10 65 10ZM90 295c0 20 0 40 40 40 50 0 50-30 50-30v-10s-20-10-50-10c-40 0-40 10-40 10Zm130 10s0 30 50 30c40 0 40-20 40-40 0 0 0-10-40-10-30 0-50 10-50 10z"/><path fill="rgba(150,150,175,.5)" d="M90 295s0-10 40-10c30 0 50 10 50 10v10s0 30-50 30c-40 0-40-20-40-40m180 40c-50 0-50-30-50-30v-10s20-10 50-10c40 0 40 10 40 10 0 20 0 40-40 40"/><path fill="$[secondary]" stroke="#000" stroke-width="2" d="M350 320v-30h-20v30zm-280 0v-30H50v30z"/><path fill="none" stroke="#fff" stroke-width="2" d="m280 315 10-20m0 20 10-20m-160 20 10-20m0 20 10-20"/>', "glasses2-black": '<path fill="#333" stroke="#000" stroke-width="2" d="M50 285h30s20-10 50-10 65 10 65 10h10s35-10 65-10 50 10 50 10h30v10l-30 5s-20-15-50-15-60 10-60 10-5 15 0 25c0 0-5-10-10-10s-10 10-10 10c5-10 0-25 0-25s-30-10-60-10-50 15-50 15l-30-5z"/><path fill="rgba(150,150,175,.5)" fill-rule="lens" d="M155 340c35 0 35 5 35-20 5-10 0-25 0-25s-30-10-60-10-50 15-50 15-5 40 5 45 40-5 70-5m160 5c10-5 5-45 5-45s-20-15-50-15-60 10-60 10-5 15 0 25c0 25 0 20 35 20 30 0 60 10 70 5"/><path fill="none" stroke="#fff" stroke-width="2" d="m275 330 15-35m-5 35 15-35m-165 35 15-35m-5 35 15-35"/>', "glasses2-primary": '<path fill="$[primary]" stroke="#000" stroke-width="2" d="M50 285h30s20-10 50-10 65 10 65 10h10s35-10 65-10 50 10 50 10h30v10l-30 5s-20-15-50-15-60 10-60 10-5 15 0 25c0 0-5-10-10-10s-10 10-10 10c5-10 0-25 0-25s-30-10-60-10-50 15-50 15l-30-5z"/><path fill="rgba(150,150,175,.5)" fill-rule="lens" d="M155 340c35 0 35 5 35-20 5-10 0-25 0-25s-30-10-60-10-50 15-50 15-5 40 5 45 40-5 70-5m160 5c10-5 5-45 5-45s-20-15-50-15-60 10-60 10-5 15 0 25c0 25 0 20 35 20 30 0 60 10 70 5"/><path fill="none" stroke="#fff" stroke-width="2" d="m275 330 15-35m-5 35 15-35m-165 35 15-35m-5 35 15-35"/>', "glasses2-secondary": '<path fill="$[secondary]" stroke="#000" stroke-width="2" d="M50 285h30s20-10 50-10 65 10 65 10h10s35-10 65-10 50 10 50 10h30v10l-30 5s-20-15-50-15-60 10-60 10-5 15 0 25c0 0-5-10-10-10s-10 10-10 10c5-10 0-25 0-25s-30-10-60-10-50 15-50 15l-30-5z"/><path fill="rgba(150,150,175,.5)" fill-rule="lens" d="M155 340c35 0 35 5 35-20 5-10 0-25 0-25s-30-10-60-10-50 15-50 15-5 40 5 45 40-5 70-5m160 5c10-5 5-45 5-45s-20-15-50-15-60 10-60 10-5 15 0 25c0 25 0 20 35 20 30 0 60 10 70 5"/><path fill="none" stroke="#fff" stroke-width="2" d="m275 330 15-35m-5 35 15-35m-165 35 15-35m-5 35 15-35"/>', "none": "" }, "hair": { "afro": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M60 310H50s-40 0-40-50C10 120 80 70 200 70s190 50 190 190c0 50-40 50-40 50h-10v-20c0-5-10-20-15-25s-10-45-15-55c-6.32-12.65-60-10-110-10s-103.68-2.65-110 10c-5 10-10 50-15 55s-15 20-15 25zM200 70"/>', "afro2": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M198.27 56.61c-1 1.31-1.41 3.32-1.35 6.68.06 3.65.66 5.87 2.56 9.35 1.37 2.51 2.24 4.75 1.93 4.98-.3.23-1.51.41-2.69.39-1.18-.01-3.36-.95-4.84-2.08-1.48-1.12-3.16-1.79-3.73-1.48s-2.46 1.71-4.2 3.11c-2.67 2.14-3.29 2.34-3.93 1.29-.42-.68-.77-2.45-.78-3.94l-.01-2.69c-10.31-1.17-11.31-1.58-12.79-3.62-.95-1.3-3.22-3.13-5.04-4.07-1.83-.94-4.35-2.49-5.61-3.45l-2.29-1.74c-9.11 4.5-12.09 6.27-12.51 6.84-.51.7 1.65 5.32 6.71 14.31 4.1 7.31 7.27 13.47 7.04 13.7-.23.22-4.24-1.78-8.91-4.46-4.68-2.68-10-5.33-11.82-5.89-1.83-.56-3.79-.79-4.36-.53-.57.27-1.05.96-1.06 1.53-.02.57 1.28 2.71 2.89 4.77 1.61 2.05 2.92 3.92 2.93 4.15 0 .23-4.01.41-8.91.41-8.24-.01-9.4.2-15.15 2.69-3.42 1.48-6.97 2.7-7.88 2.7s-2.86.47-4.33 1.03c-2.39.92-2.94.83-5.18-.84-1.39-1.03-3.17-1.85-3.97-1.84-.8.02-3.51 1.82-6.02 4.01-2.51 2.18-5.03 4.21-5.6 4.52s-4.21-.57-8.09-1.94c-3.87-1.37-8.35-2.49-9.95-2.49s-2.9.18-2.9.41.58 1.82 1.29 3.53c.72 1.71 3.69 6.29 6.61 10.17 2.91 3.88 5.31 7.7 5.33 8.5.02 1.29-.93 1.45-8.69 1.45l-8.71-.01c-26.05 13.64-35.66 18.9-38.17 20.49s-5.6 3.88-6.87 5.09c-1.26 1.2-2.29 2.47-2.28 2.81s1.23.61 2.71.59c1.49-.01 5.5-1.12 8.92-2.45 3.43-1.33 6.3-2.35 6.4-2.25.09.1-1.69 2.88-3.95 6.19S16.9 163.2 16.9 164c-.01 1.31.62 1.39 6.63.83 3.66-.34 6.67-.34 6.68 0 .02.35-1.56 2.13-3.52 3.97s-7.3 5.91-11.87 9.05c-4.56 3.14-9.88 6.95-11.82 8.47-2.26 1.77-3.54 3.43-3.55 4.63-.02 1.02.82 2.7 1.86 3.71 1.04 1.02 2.54 1.86 3.34 1.87s4.06-1.66 7.26-3.71 5.98-3.63 6.19-3.52c.2.11.62 1.33.92 2.7.53 2.43.33 2.62-9.72 8.85-5.64 3.49-11.85 7.5-13.79 8.91-2.79 2.02-3.52 3.06-3.52 5.03-.01 1.75.67 3 2.27 4.21 1.26.94 3.12 1.87 4.15 2.07s2.71.55 3.73.79c1.03.23 3.08 1.53 4.57 2.9l2.69 2.49c-4.18 3.48-7.16 6.19-9.31 8.26-2.89 2.78-3.93 4.41-3.97 6.25-.04 1.37.7 3.52 1.62 4.77.97 1.3 2.49 2.29 3.56 2.3 1.02.01 2.35.29 2.95.62.8.46.26 1.68-2.14 4.76-1.78 2.28-3.67 4.98-4.2 6.01-.54 1.03-.98 2.43-.98 3.11 0 .99 1.2 1.25 5.81 1.25 3.19 0 5.79.28 5.78.62-.02.35-.75 2.68-1.64 5.19-.88 2.51-1.62 5.21-1.63 6.01-.02.8.9 1.83 2.04 2.29 1.14.45 2.08 1.11 2.09 1.45 0 .34-.55 2.49-1.24 4.77s-1.25 4.8-1.26 5.6c-.01.85.61 1.45 1.48 1.45.83 0 1.95-.47 2.51-1.04.8-.82 1-.69.96.63-.02.91.72 2.68 1.65 3.94.96 1.3 2.49 2.29 3.55 2.3 1.03 0 2.35.28 2.95.62.81.45.26 1.67-2.14 4.76-1.78 2.28-3.67 4.98-4.2 6.01-.54 1.02-.97 2.42-.97 3.11-.01.99 1.24 1.24 6.22 1.25h6.22l-3.33 9.54c3.54 3.57 5.12 4.59 5.81 4.58.68-.01 4.98-3.71 9.54-8.21 5.21-5.13 9.39-8.53 11.21-9.12 1.6-.52 4.68-.94 6.85-.93l3.94.01c-.03-22.79-.03-22.82 2.87-28.62 1.59-3.19 5.03-8.6 7.64-12.02s5.26-7.71 5.9-9.54c.63-1.82 2.07-9.85 3.2-17.83 1.12-7.99 2.98-18.25 4.12-22.82 1.14-4.56 2.91-9.95 3.93-11.98s2.97-4.36 4.34-5.18c1.37-.81 5.29-2.11 8.72-2.89 5.66-1.28 14.65-1.4 99.97-1.34 71.98.05 95.09.31 99.55 1.12 3.2.58 7.28 1.86 9.08 2.85 2.14 1.18 3.92 3.09 5.18 5.54 1.06 2.05 2.84 7.47 3.97 12.03 1.12 4.56 2.96 14.83 4.07 22.82 1.12 7.98 2.55 16.01 3.18 17.84.63 1.82 3.28 6.12 5.88 9.54 2.61 3.43 6.04 8.84 7.63 12.04 2.89 5.8 2.9 5.82 2.87 17.21l-.03 11.41c7.07 0 9.96.44 10.99.97s5.78 4.64 10.57 9.13 9.36 8.17 10.16 8.17 2.42-.84 3.61-1.86l2.15-1.87c-2.06-7.07-2.65-9.41-2.65-9.75.01-.34 2.62-.62 5.82-.62 4.61.01 5.81-.25 5.81-1.24 0-.68-.44-2.08-.97-3.11-.54-1.03-2.42-3.73-4.2-6.02-2.39-3.08-2.94-4.3-2.13-4.76.59-.33 1.92-.61 2.95-.62 1.06 0 2.59-.99 3.56-2.29.92-1.25 1.67-2.75 1.66-3.32-.02-.74.69-.85 2.48-.41 2.16.54 2.5.4 2.48-1.03-.02-.92-.55-3.53-1.18-5.81s-.9-4.55-.61-5.04c.3-.49 1.19-1.14 1.99-1.45s1.46-1.22 1.47-2.01c0-.8-.75-3.7-1.67-6.44-.93-2.73-1.68-5.07-1.67-5.18.01-.12 2.63-.21 5.82-.21 4.61.01 5.81-.25 5.81-1.24 0-.68-.44-2.08-.97-3.11-.53-1.02-2.42-3.73-4.19-6.01-2.4-3.09-2.95-4.31-2.14-4.76.6-.34 1.93-.62 2.95-.62 1.07-.01 2.6-1 3.56-2.3.93-1.25 1.68-3.12 1.66-4.14-.01-1.03-.4-2.62-.86-3.53-.45-.91-3.44-3.9-6.63-6.64l-5.8-4.98c5.56-4.61 7.93-5.82 9.13-5.8 1.14.02 3.38-.82 4.98-1.87 2.19-1.45 2.95-2.57 3.11-4.59.18-2.29-.29-3.03-3.32-5.22-1.93-1.4-8.13-5.42-13.77-8.93-10.05-6.24-10.25-6.42-9.71-8.86.3-1.37.72-2.58.93-2.69.21-.12 2.99 1.47 6.18 3.53 3.19 2.05 6.46 3.74 7.26 3.76.8.01 2.28-.83 3.3-1.87s1.86-2.73 1.87-3.75c.01-1.22-1.2-2.82-3.51-4.63-1.94-1.52-7.25-5.34-11.81-8.49-4.57-3.14-9.9-7.22-11.86-9.06-1.95-1.85-3.54-3.63-3.52-3.97.02-.35 3.03-.34 6.68 0 6.01.57 6.64.49 6.64-.83-.01-.79-1.87-4.25-4.15-7.67l-4.15-6.23c10.29 3.87 14.39 4.99 15.76 4.99s2.51-.28 2.53-.62-1.38-1.95-3.11-3.57c-1.73-1.61-5.76-4.42-8.95-6.22-3.19-1.81-11.96-6.48-19.49-10.37-12.53-6.49-13.66-7.26-13.43-9.14.14-1.12 2.63-5.22 5.55-9.1 2.91-3.87 5.88-8.44 6.6-10.15.71-1.71 1.3-3.3 1.3-3.53s-1.31-.41-2.91-.42c-1.59 0-6.07 1.12-9.95 2.49-3.88 1.36-7.52 2.23-8.09 1.92-.57-.3-3.09-2.34-5.6-4.53-2.51-2.18-5.21-3.99-6.01-4.01s-2.6.81-4.01 1.83c-1.55 1.14-3.59 1.81-5.19 1.72-1.44-.07-5.43-1.45-8.85-3.04-3.42-1.6-8.08-3.37-10.36-3.94-2.66-.66-6.46-.83-10.58-.49-3.54.3-6.43.26-6.42-.08 0-.34 1.33-2.3 2.94-4.36 1.62-2.05 2.82-4.29 2.67-4.97-.15-.73-1.12-1.21-2.32-1.17-1.13.04-3.08.32-4.33.62-2.04.48-2.24.34-1.92-1.32.21-1.03.58-3.27.84-4.98.32-2.18.15-3.12-.58-3.13-.57-.01-2.02 1.02-3.22 2.28s-2.74 3.42-3.41 4.79c-.68 1.36-1.75 2.71-2.38 2.98-.64.28-3.77-.12-6.96-.88l-5.81-1.37c-18.65 6.17-24.72 7.96-25.51 7.96-.81-.01-3.3-2.41-5.6-5.4-3.47-4.52-4.55-5.4-6.63-5.4-1.37 0-3.33-.38-4.36-.85-1.03-.46-3.36-2.78-5.18-5.15-1.82-2.38-4.99-7.48-7.05-11.35-2.05-3.87-4.14-7.17-4.66-7.34-.51-.16-1.57.55-2.36 1.59Z"/>', "bald": "", "blowoutFade": '<defs><linearGradient id="a" x1="200" x2="200" y1="100" y2="310" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="rgba(0,0,0,.5)"/><stop offset="1" stop-color="rgba(0,0,0,.25)"/></linearGradient></defs><path d="M60 310H50v-10c0-140 50-200 150-200s150 60 150 200v10h-10v-20c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z" style="fill:url(#a);stroke:none"/><path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M198.45 65.22c-.9 1.22-1.58 3.59-1.5 5.25.07 1.67.82 4.83 1.66 7.03s1.72 4.79 1.96 5.75c.28 1.16-.16 1.76-1.32 1.77-.96.01-2.65-.65-3.75-1.47s-2.68-1.52-3.5-1.55c-.82-.04-2.4.86-3.5 2s-2.56 2.05-3.25 2.03-1.36-1.48-1.5-3.26c-.23-2.99-.58-3.28-4.75-4.01-2.49-.43-5.62-1.84-7-3.15-1.37-1.3-4.42-3.65-6.77-5.23-3.84-2.59-4.54-2.75-7-1.61-1.5.69-4.02 2.27-5.59 3.5l-2.86 2.23C159.25 93.49 161.55 99 161 99s-4.71-2.02-9.25-4.48-9.04-4.49-10-4.5-1.96.32-2.21.73.65 2.44 2 4.5S144 99.22 144 99.5s-3.15.5-7 .5c-4.79 0-8.66.67-12.25 2.1-2.89 1.16-7.28 2.72-9.75 3.47-3.87 1.17-4.81 1.16-6.75-.1-1.24-.81-2.81-1.46-3.5-1.45s-3.39 1.81-6 4L94 112c-8.91-3.12-12.96-4.02-14.75-4.02L76 108c2.91 5.81 5.6 10.42 7.86 14s3.89 6.84 3.62 7.25c-.26.41-3.74.76-7.73.77l-7.25.03c-26.19 15.07-35.64 21.12-37.9 23.16l-4.1 3.71c4.26.06 7.75-.82 10.5-1.92s5-1.55 5-1-1.36 3.14-3.01 5.75c-1.66 2.61-3.01 5.31-3 6 .01.91 1.51 1.11 5.51.75 3.02-.28 5.52-.16 5.54.25s-1.91 2.55-4.3 4.75c-2.4 2.2-8.26 7.04-13.05 10.75-5.77 4.49-8.69 7.42-8.69 8.75 0 1.1.68 2.68 1.5 3.5s2.06 1.51 2.75 1.51c.69.01 3.39-1.34 6-3 2.61-1.65 5.2-3.01 5.75-3.01s1.01.79 1.03 1.75c.01.96-1 2.69-2.25 3.85-1.26 1.15-6.47 4.97-11.59 8.5-5.12 3.52-9.51 7.19-9.75 8.15s.01 2.65.56 3.75c.57 1.14 3.05 2.63 5.75 3.46 2.61.81 5.65 2.4 6.75 3.54l2 2.07c-9.94 9.89-11.48 12.17-11.49 14.18-.01 1.85.89 3.42 2.74 4.79 1.51 1.12 3.2 2.16 3.75 2.32.55.15-.45 2.5-2.23 5.21-1.77 2.71-3.23 5.72-3.25 6.68-.02 1.41.85 1.75 4.48 1.75 3.33 0 4.5.39 4.5 1.5 0 .82-.56 3.51-1.25 5.98-1.15 4.11-1.09 4.59.75 5.9 1.83 1.3 1.9 1.83.84 6.27-.64 2.67-.98 5.19-.75 5.6.22.41 1.31.52 2.41.25 1.52-.38 2.12.1 2.5 2 .33 1.67 13.5 2.5 13.5 2.5s0-30 20-50c10-10 13.87-20.43 14.92-24 1.08-3.65 3.16-7.87 4.75-9.62 1.72-1.9 4.99-3.82 8.33-4.89 5.08-1.64 12.59-1.79 97.5-2.01 50.8-.14 95.14.16 99 .66 3.85.5 9.02 1.91 11.48 3.13 2.47 1.23 5.26 3.58 6.22 5.23.95 1.65 2.65 6.6 3.78 11C317.1 223.9 320 230 330 240c20 20 19.45 51.1 20 50s15.9-4 17-4c1.84 0 1.95-.46 1.38-5.75-.49-4.62-.29-6 1-7 1.48-1.14 1.49-1.7.06-6.5-1.28-4.29-1.33-5.38-.25-5.98.72-.41 3-.75 5.06-.75 3.41-.02 3.69-.23 3.11-2.27-.35-1.24-1.92-4.16-3.5-6.5-1.57-2.34-2.75-4.38-2.61-4.55.14-.16 1.49-.84 3-1.5s3.13-2.21 3.6-3.45.61-3.15.32-4.25c-.3-1.1-2.93-4.36-5.86-7.25L367 225c5.04-3.75 7.63-5.1 9-5.42 1.38-.32 3.31-1.36 4.29-2.33 1-.98 1.66-2.84 1.5-4.22-.22-1.88-2.9-4.27-11.29-10.07-8.94-6.18-11.05-8.11-11.25-10.28-.14-1.47.09-2.67.5-2.66.41.02 2.89 1.37 5.5 3 2.61 1.64 5.48 2.87 6.38 2.73s2.24-1.15 2.99-2.25c1.13-1.67 1.13-2.33.02-4-.73-1.1-6.01-5.65-11.73-10.11-5.73-4.46-11.31-9.09-12.41-10.28l-2-2.18c10.58.06 11.5-.21 11.47-1.68-.01-.96-1.36-3.89-3-6.5-1.63-2.61-2.63-4.76-2.22-4.77.41 0 3.45.9 6.75 2.01s6.36 1.68 6.81 1.26c.45-.41-1.19-2.55-3.64-4.75s-10.45-7.37-17.78-11.5c-7.32-4.12-14.23-8.24-15.35-9.15-1.97-1.6-1.98-1.76-.31-5 .95-1.84 3.55-6.27 5.77-9.85s4.03-7.06 4.02-7.75-1.03-1.25-2.27-1.26c-1.24 0-5.18.93-8.75 2.09l-6.5 2.09c-7.36-6.33-9.95-8.17-10.5-8.17s-2.19.79-3.64 1.75c-2.23 1.48-3.2 1.57-6.25.6-1.99-.63-6.31-2.31-9.61-3.72-4.44-1.91-7.75-2.59-12.75-2.61-3.71-.01-6.74-.36-6.73-.77s.9-1.87 1.98-3.25c1.08-1.37 1.97-3.29 1.98-4.25.02-1.47-.59-1.65-3.73-1.14l-3.75.61c1.16-7.15 1.16-9.23.75-9.25-.41-.01-1.71 1-2.88 2.25-1.16 1.26-2.63 3.29-3.25 4.53-.75 1.51-2.02 2.25-3.87 2.25-1.51 0-4.1-.41-5.75-.92-2.44-.75-5.1-.19-14.25 3-6.19 2.16-11.7 3.7-12.25 3.42s-2.46-2.52-4.25-4.98c-2.4-3.31-4.1-4.62-6.5-5-2.11-.34-4.22-1.72-6-3.93-1.51-1.88-4.57-7.06-6.8-11.5-2.22-4.45-4.34-8.09-4.7-8.09s-1.39 1-2.3 2.22Z"/>', "cornrows": '<defs><linearGradient id="a" x1="200" x2="200" y1="100" y2="310" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="rgba(0,0,0,.3)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></linearGradient></defs><path d="M60 310H50v-10c0-140 50-200 150-200s150 60 150 200v10h-10v-20c0-5-10-20-15-25s-5-45-15-55-60 0-110 0-100-10-110 0-10 50-15 55-15 20-15 25z" style="fill:url(#a);stroke:none"/><path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M195 200h-10V100h10zm10 0h10V100h-10v100m20 0h10V100h-10v100m20 0h10v-95h-10zm20-5h10v-85h-10zm20 0h10v-75h-10zm20-5h10v-50h-10zm20 5h10v-20h-10v20m-150 5h-10V100h10zm-20 0h-10v-95.13h10zm-20-5v-85.15h-10V195zm-20 0v-75h-10v75zm-20-5H85v-50h10zm-20 5H65v-20h10z"/>', "crop": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M200 95c120 0 140 90 140 115-20 0-20 5-25 0s-15-15-50-15c-15 0-40 5-65 5s-50-5-65-5c-35 0-45 10-50 15s-5 0-25 0c0-25 25-115 140-115Z"/>', "crop-fade": '<defs><linearGradient id="a" x1="200" x2="200" y1="100" y2="310" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="rgba(0,0,0,.25)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></linearGradient></defs><path d="M60 310H50v-10c0-140 50-200 150-200s150 60 150 200v10h-10v-20c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z" style="fill:url(#a);stroke:none"/><path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M200 95c120 0 140 90 140 115-20 0-20 5-25 0s-15-15-50-15c-15 0-40 5-65 5s-50-5-65-5c-35 0-45 10-50 15s-5 0-25 0c0-25 25-115 140-115Z"/>', "crop-fade2": '<defs><linearGradient id="a" x1="200" x2="200" y1="100" y2="310" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="rgba(0,0,0,.25)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></linearGradient></defs><g style="opacity:1;stroke-width:1;stroke-miterlimit:4;stroke-dasharray:none"><path d="M60 310H50v-10c0-140 50-200 150-200s150 60 150 200v10h-10v-20c0-5-10-20-15-25s-5-55-15-65c-40-40-56.429-38.095-106.429-38.095S130 160 90 200c-10 10-10 60-15 65s-15 20-15 25z" style="fill:url(#a);stroke:none;stroke-width:1;stroke-miterlimit:4;stroke-dasharray:none"/></g><path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M200 95c120 0 140 90 140 115-20 0-20 5-25 0s-14.444-11.112-49.444-11.112c-15 0-39.96-.317-64.96-.317s-50.04.317-65.04.317C100.556 198.888 90 205 85 210s-5 0-25 0c0-25 25-115 140-115Z"/>', "curly": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M182.42 68.88c-.3 1.02-.72 3.3-.94 5.06-.4 3.11-.51 3.17-6.13 2.9-3.15-.15-6.6.2-7.67.78-1.06.58-1.89 1.75-1.84 2.62s1.47 2.86 3.15 4.43 3.91 4.48 4.97 6.46c1.05 1.97 1.94 4.27 1.99 5.11.05.98-1.1 1.63-3.2 1.82-1.8.17-3.81.86-4.48 1.51-.67.67-1.46.87-1.75.45-.3-.41-.15-2.23.31-4.05.45-1.82.75-4.35.66-5.62-.08-1.28-1.22-2.99-2.52-3.82-2.06-1.32-2.6-1.32-4.28 0-1.06.82-2.38 1.49-2.94 1.49-.55-.01-1.52-1.04-2.15-2.3-.76-1.56-2.47-2.58-5.21-3.15-3.71-.76-4.29-.56-6.67 2.27-2.29 2.71-3.14 3.03-6.69 2.56-2.83-.38-4.05-.15-4.03.75.01.71 1 2.56 2.2 4.11 1.19 1.54 2.21 3.16 2.25 3.57.03.42-.84 1.67-1.95 2.78-1.12 1.1-1.76 2.57-1.43 3.27.34.69-.4 1.93-1.63 2.76-1.23.82-2.81 1.47-3.52 1.47-.7-.02-1.07-.69-.82-1.52.26-.83-.16-2.88-.93-4.58-1.1-2.49-1.82-2.99-3.65-2.56-1.69.4-2.41.02-2.84-1.49-.34-1.19-1.42-2.04-2.61-2.06-1.11-.01-2.91.89-3.99 1.99-1.41 1.43-2.77 1.82-4.78 1.39-2.05-.46-3.34-.07-4.79 1.44-1.09 1.15-1.66 2.65-1.27 3.34.4.72-.76 2.86-2.7 4.97-1.88 2.02-3.42 4.13-3.41 4.67.01.55-.67.98-1.52.97s-1.76-.47-2.06-1.02c-.29-.55-1.33-1-2.31-.99-.98 0-2.34.76-3.01 1.68-.68.92-1.23 2.9-1.23 4.39 0 1.96-.72 2.98-2.56 3.66l-2.55.94c4.8 4.65 6.2 6.44 6.2 6.98 0 .53.93.99 2.06 1.01s2.3.81 2.6 1.75c.29.94.3 1.82.01 1.95s-1.34-.16-2.33-.65c-1.09-.53-2.83-.51-4.37.06-1.41.52-4.31.85-6.42.75-2.11-.11-3.85.24-3.84.78 0 .54-.81.72-1.8.38-1.3-.42-2.56.55-4.65 3.58-1.57 2.29-2.62 4.71-2.3 5.38.3.68 2.19 2.03 4.19 3 2.54 1.24 3.54 2.31 3.32 3.6-.17 1.01-1.09 2.3-2.05 2.88-1.33.8-2.21.64-3.84-.69-2-1.67-2.23-1.65-5.22.39-2.12 1.45-2.94 2.68-2.56 3.85.32.94-.13 2.24-1 2.89-.86.66-1.56 1.74-1.53 2.41.02.67.96 1.77 2.09 2.45 1.8 1.1 1.86 1.39.5 2.43-1.18.91-1.5 2.88-1.33 8.24.19 6.12-.09 7.4-2.16 9.88-1.79 2.19-3.24 2.89-6.01 2.97-2.56.07-4.18.78-5.46 2.39-1.27 1.6-1.63 3.16-1.21 5.2.33 1.6 1.36 3.48 2.3 4.18.94.69 1.56 2 1.39 2.91-.18.9-.07 2.61.24 3.81.3 1.19 1.21 2.17 2.03 2.16.87 0 1.47.89 1.47 2.17 0 1.2-.75 3.26-1.65 4.59-1.29 1.9-1.5 3.6-1 7.96.39 3.47.26 5.53-.35 5.54-.53 0-1.19 1.1-1.45 2.42-.32 1.62-1.13 2.42-2.4 2.44-1.54.02-1.84.54-1.54 2.67.21 1.45-.16 4.82-.82 7.48-.65 2.65-1.12 8.36-1.04 12.68.06 4.31.47 8.19.9 8.63.42.42 1.16.02 1.64-.91.46-.93 1.28-1.71 1.8-1.71.51-.01.95.95.95 2.14.01 1.19-.58 3.89-1.31 6.02-1.03 2.96-1.14 5.52-.52 11.03.45 3.95 1.34 9.05 1.98 11.34.65 2.3 1.69 4.55 2.32 5.01.78.57 1.47.13 2.15-1.33.68-1.49 1.63-2.07 3.02-1.85 1.65.27 2.39-.51 3.94-4.13 1.06-2.45 2.26-4.46 2.64-4.47.39-.01.92 1.08 1.15 2.39.24 1.33 1.07 2.4 1.86 2.4.78-.01 1.43-.35 1.45-.75.03-.39.7-1.6 1.49-2.67 1.44-1.94 1.46-1.93 2.82.21.76 1.19 1.91 2.17 2.57 2.18.66.02 1.74-1.2 2.42-2.69.67-1.49 1.66-5.57 2.19-9.03.52-3.45.96-10.08.94-14.71-.01-5.63.53-9.9 1.66-12.98.95-2.58 1.48-5.92 1.2-7.67-.27-1.7.04-4.93.71-7.17s1.64-4.83 2.16-5.75c.53-.93.98-2.11.99-2.64.02-.52 1.97-3.44 4.34-6.48 3.87-4.92 4.27-5.92 3.77-9.3-.4-2.64-.16-3.99.79-4.48.75-.37 2.53-.47 3.95-.19 1.62.3 3.19-.07 4.19-1.01.88-.82 2.78-1.73 4.22-2.01 1.46-.29 4.56-2.22 6.91-4.31 3.95-3.49 4.75-3.8 10.09-3.86 3.21-.04 6.54-.46 7.42-.94 1.12-.6 1.98-.39 2.82.69 1.04 1.32 3.27 1.55 14.31 1.45 11.35-.11 13.53.12 16.23 1.7 2.25 1.33 5.18 1.88 10.59 1.98 4.1.09 9.37.22 11.7.29 2.33.08 12.07-.26 21.6-.76 9.48-.47 18.93-.82 21.05-.78 2.47.05 5.06-.68 7.2-2.03 2.94-1.87 4.7-2.13 15.95-2.36 9.32-.18 12.8-.58 13.89-1.59 1.16-1.08 3.12-1.23 9.46-.73 7.44.61 8.1.84 11.54 4.16 1.98 1.94 4.34 3.54 5.24 3.56.9 0 2.89.88 4.42 1.93s3.6 1.71 4.61 1.46 2.65-.23 3.65.05c1.54.42 1.73 1.02 1.25 4.03-.53 3.2-.18 4.09 3.66 9.3 2.29 3.19 4.75 7.31 5.47 9.17.72 1.87 1.7 4.47 2.17 5.8s1.09 5.45 1.37 9.16c.25 3.71 1.13 8.08 1.97 9.71 1.1 2.13 1.38 4.68 1.04 9.24-.31 3.72.03 9.54.82 14.18.73 4.34 1.39 9.22 1.48 10.85.08 1.63.9 3.75 1.82 4.72 1.61 1.68 1.75 1.66 3.36-.68.91-1.33 1.96-2.41 2.34-2.4.37.01 1.28 1.35 2 2.99.72 1.61 1.76 2.73 2.3 2.47.53-.25 1.07-1.56 1.19-2.9.11-1.33.52-2.43.89-2.42s1.54 2.04 2.6 4.52c1.56 3.57 2.36 4.37 3.86 3.95 1.4-.38 2.15.16 2.96 2.15 1.07 2.53 1.16 2.57 2.19.74.58-1.05 1.47-7.51 1.94-14.35.67-10.34.58-12.98-.47-15.62-.7-1.76-1.22-4.49-1.17-6.07.05-1.59.45-2.87.89-2.84.45.02.88.56.98 1.2.1.63.63.88 1.19.54.74-.44.99-3.08.92-9.5-.06-4.9-.48-9.91-.94-11.13s-.8-3.95-.76-6.07c.06-2.84-.27-4-1.25-4.42-.74-.31-1.75-1.67-2.26-3.02s-1.19-2.46-1.51-2.49c-.32-.02-.4-2.08-.18-4.58.31-3.59-.03-5.54-1.6-9.22l-2.02-4.65c3.03-2.56 4.54-5.7 5.57-9.2 1.28-4.42 1.55-6.51.99-7.96-.42-1.08-1.47-2.41-2.33-2.97-.88-.55-2.49-1.02-3.61-1.05-1.11-.02-2.21-.48-2.43-1.02-.22-.53.33-1.16 1.23-1.42.9-.25 1.64-1.21 1.65-2.14.01-.92.48-3.05 1.04-4.72.86-2.55.83-3.32-.18-4.72-.67-.93-2.53-2.4-4.14-3.28-2.26-1.23-3.26-2.6-4.32-5.93-.76-2.4-1.87-5.76-2.46-7.48-.59-1.73-1.47-3.14-1.96-3.14-.48.01-1.53-.75-2.35-1.67-1.41-1.61-1.6-1.61-3.99.02-2.14 1.45-2.52 1.49-2.56.25-.02-.78-.86-1.64-1.86-1.91-1-.26-1.64-1-1.42-1.67.21-.67 1.79-1.98 3.51-2.92 1.71-.94 3.3-2.38 3.52-3.18.22-.79-.66-3.41-1.99-5.79-1.68-3.01-3.22-4.51-4.99-4.92-1.41-.31-4.02-.27-5.8.08-3.11.63-3.29.51-4.84-3.31l-1.63-3.97c4.56-4.08 5.87-5.6 5.85-6-.03-.4-.69-.72-1.47-.71-.77.01-1.9-1.07-2.5-2.42-1-2.28-1.39-2.39-5.59-1.71-2.48.4-5.96 1.79-7.74 3.09-1.77 1.29-4.19 2.35-5.39 2.35-1.2-.01-2.19-.22-2.21-.49-.02-.28.5-2.16 1.15-4.19.67-2.09 2.42-4.48 4-5.48 1.54-.98 2.78-2.33 2.75-3.02-.02-.68-.98-2.01-2.13-2.95-1.78-1.47-1.93-2.03-1-3.8.93-1.78.79-2.29-.96-3.52-1.13-.8-3.04-1.43-4.26-1.41s-2.83 1.07-3.59 2.33l-1.37 2.27c-3.88-4.5-5.65-5.47-7.42-5.46-1.49.01-3.57.47-4.62 1.04-1.04.57-2.47 2.4-3.15 4.07s-1.17 3.93-1.09 5.03c.1 1.22-.51 2.02-1.56 2.06-1.04.03-3.2-2.05-5.41-5.21l-3.69-5.32c4.28-4.77 5.48-6.97 5.41-7.96-.07-1.08-1.24-2.14-2.91-2.65-1.56-.48-4.33-.44-6.22.07-2.62.73-3.79.58-5.03-.63-.88-.85-1.96-1.58-2.37-1.59-.41-.02-1.56 1.03-2.56 2.32l-1.81 2.33c-4.59-4.37-6.94-5.65-8.18-5.66s-2.53.73-2.87 1.64c-.34.9-2.39 1.97-4.56 2.36-3.58.65-3.94 1.03-3.93 4.07.01 1.88-.63 3.56-1.45 3.85-.8.29-1.93.3-2.5.01-.58-.28-.9-2.01-.73-3.86.28-2.86-.09-3.59-2.44-4.92-2.25-1.27-3.11-1.32-4.61-.25-1.56 1.1-1.96 1.02-2.62-.52-.43-1-.37-3.72.14-6.04.82-3.8.7-4.38-1.02-5.6-1.07-.74-2.28-1.35-2.69-1.34s-.7.74-.63 1.63c.06.88-.57 1.6-1.39 1.6s-1.75-.48-2.07-1.07c-.33-.58-1.7-1.07-3.08-1.07-1.56 0-2.46.61-2.39 1.61.07.88-.55 1.83-1.35 2.13-.8.29-2.63-.18-4.07-1.07-1.44-.88-2.66-2.31-2.73-3.2-.06-.89-.79-1.61-1.62-1.61-.84 0-1.78.85-2.07 1.88Z"/>', "curly2": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M198.45 65.22c-.9 1.22-1.58 3.59-1.5 5.25.07 1.67.82 4.83 1.66 7.03s1.72 4.79 1.96 5.75c.28 1.16-.16 1.76-1.32 1.77-.96.01-2.65-.65-3.75-1.47s-2.68-1.52-3.5-1.55c-.82-.04-2.4.86-3.5 2s-2.56 2.05-3.25 2.03-1.36-1.48-1.5-3.26c-.23-2.99-.58-3.28-4.75-4.01-2.49-.43-5.62-1.84-7-3.15-1.37-1.3-4.42-3.65-6.77-5.23-3.84-2.59-4.54-2.75-7-1.61-1.5.69-4.02 2.27-5.59 3.5l-2.86 2.23C159.25 93.49 161.55 99 161 99s-4.71-2.02-9.25-4.48-9.04-4.49-10-4.5-1.96.32-2.21.73.65 2.44 2 4.5S144 99.22 144 99.5s-3.15.5-7 .5c-4.79 0-8.66.67-12.25 2.1-2.89 1.16-7.28 2.72-9.75 3.47-3.87 1.17-4.81 1.16-6.75-.1-1.24-.81-2.81-1.46-3.5-1.45s-3.39 1.81-6 4L94 112c-8.91-3.12-12.96-4.02-14.75-4.02L76 108c2.91 5.81 5.6 10.42 7.86 14s3.89 6.84 3.62 7.25c-.26.41-3.74.76-7.73.77l-7.25.03c-26.19 15.07-35.64 21.12-37.9 23.16l-4.1 3.71c4.26.06 7.75-.82 10.5-1.92s5-1.55 5-1-1.36 3.14-3.01 5.75c-1.66 2.61-3.01 5.31-3 6 .01.91 1.51 1.11 5.51.75 3.02-.28 5.52-.16 5.54.25s-1.91 2.55-4.3 4.75c-2.4 2.2-8.26 7.04-13.05 10.75-5.77 4.49-8.69 7.42-8.69 8.75 0 1.1.68 2.68 1.5 3.5s2.06 1.51 2.75 1.51c.69.01 3.39-1.34 6-3 2.61-1.65 5.2-3.01 5.75-3.01s1.01.79 1.03 1.75c.01.96-1 2.69-2.25 3.85-1.26 1.15-6.47 4.97-11.59 8.5-5.12 3.52-9.51 7.19-9.75 8.15s.01 2.65.56 3.75c.57 1.14 3.05 2.63 5.75 3.46 2.61.81 5.65 2.4 6.75 3.54l2 2.07c-9.94 9.89-11.48 12.17-11.49 14.18-.01 1.85.89 3.42 2.74 4.79 1.51 1.12 3.2 2.16 3.75 2.32.55.15-.45 2.5-2.23 5.21-1.77 2.71-3.23 5.72-3.25 6.68-.02 1.41.85 1.75 4.48 1.75 3.33 0 4.5.39 4.5 1.5 0 .82-.56 3.51-1.25 5.98-1.15 4.11-1.09 4.59.75 5.9 1.83 1.3 1.9 1.83.84 6.27-.64 2.67-.98 5.19-.75 5.6.22.41 1.31.52 2.41.25 1.52-.38 2.12.1 2.5 2 .33 1.67 1.5 2.83 3.5 3.5 1.65.55 3 1.23 3 1.5s-1.3 2.41-2.89 4.75-3.05 5.15-3.25 6.25c-.32 1.77.25 2.03 4.89 2.25 2.89.14 5.26.36 5.27.5s-.64 2.05-1.44 4.25c-1.39 3.79-1.35 4.12.73 6.23 1.2 1.22 2.64 2.23 3.19 2.24s3.59-2.57 6.76-5.73l5.76-5.74L62 284c5.76-9.69 8.62-13.85 10.07-15.5s3.15-4.01 3.78-5.25 2.5-10.91 4.15-21.5c1.66-10.59 3.87-22.18 4.92-25.75 1.08-3.65 3.16-7.87 4.75-9.62 1.72-1.9 4.99-3.82 8.33-4.89 5.08-1.64 12.59-1.79 97.5-2.01 50.8-.14 95.14.16 99 .66 3.85.5 9.02 1.91 11.48 3.13 2.47 1.23 5.26 3.58 6.22 5.23.95 1.65 2.65 6.6 3.78 11 1.12 4.4 3.17 15.54 4.53 24.75 1.37 9.21 3.17 18.1 3.99 19.75s1.95 3.23 2.5 3.5 3.26 3.99 6.03 8.25l5.04 7.75-.09 24c8.93 8.9 12.2 11.49 13.02 11.51.82.01 2.32-.55 3.33-1.24 1.63-1.13 1.71-1.77.69-5.77-.91-3.59-.88-4.65.17-5.23.72-.41 3-.75 5.06-.75 2.32-.01 3.75-.5 3.76-1.27 0-.69-1.57-3.73-3.49-6.75l-3.51-5.5c4.64-1.94 6.44-3.4 6.99-4.5s1.9-2 3-2c1.84 0 1.95-.46 1.38-5.75-.49-4.62-.29-6 1-7 1.48-1.14 1.49-1.7.06-6.5-1.28-4.29-1.33-5.38-.25-5.98.72-.41 3-.75 5.06-.75 3.41-.02 3.69-.23 3.11-2.27-.35-1.24-1.92-4.16-3.5-6.5-1.57-2.34-2.75-4.38-2.61-4.55.14-.16 1.49-.84 3-1.5s3.13-2.21 3.6-3.45.61-3.15.32-4.25c-.3-1.1-2.93-4.36-5.86-7.25L367 225c5.04-3.75 7.63-5.1 9-5.42 1.38-.32 3.31-1.36 4.29-2.33 1-.98 1.66-2.84 1.5-4.22-.22-1.88-2.9-4.27-11.29-10.07-8.94-6.18-11.05-8.11-11.25-10.28-.14-1.47.09-2.67.5-2.66.41.02 2.89 1.37 5.5 3 2.61 1.64 5.48 2.87 6.38 2.73s2.24-1.15 2.99-2.25c1.13-1.67 1.13-2.33.02-4-.73-1.1-6.01-5.65-11.73-10.11-5.73-4.46-11.31-9.09-12.41-10.28l-2-2.18c10.58.06 11.5-.21 11.47-1.68-.01-.96-1.36-3.89-3-6.5-1.63-2.61-2.63-4.76-2.22-4.77.41 0 3.45.9 6.75 2.01s6.36 1.68 6.81 1.26c.45-.41-1.19-2.55-3.64-4.75s-10.45-7.37-17.78-11.5c-7.32-4.12-14.23-8.24-15.35-9.15-1.97-1.6-1.98-1.76-.31-5 .95-1.84 3.55-6.27 5.77-9.85s4.03-7.06 4.02-7.75-1.03-1.25-2.27-1.26c-1.24 0-5.18.93-8.75 2.09l-6.5 2.09c-7.36-6.33-9.95-8.17-10.5-8.17s-2.19.79-3.64 1.75c-2.23 1.48-3.2 1.57-6.25.6-1.99-.63-6.31-2.31-9.61-3.72-4.44-1.91-7.75-2.59-12.75-2.61-3.71-.01-6.74-.36-6.73-.77s.9-1.87 1.98-3.25c1.08-1.37 1.97-3.29 1.98-4.25.02-1.47-.59-1.65-3.73-1.14l-3.75.61c1.16-7.15 1.16-9.23.75-9.25-.41-.01-1.71 1-2.88 2.25-1.16 1.26-2.63 3.29-3.25 4.53-.75 1.51-2.02 2.25-3.87 2.25-1.51 0-4.1-.41-5.75-.92-2.44-.75-5.1-.19-14.25 3-6.19 2.16-11.7 3.7-12.25 3.42s-2.46-2.52-4.25-4.98c-2.4-3.31-4.1-4.62-6.5-5-2.11-.34-4.22-1.72-6-3.93-1.51-1.88-4.57-7.06-6.8-11.5-2.22-4.45-4.34-8.09-4.7-8.09s-1.39 1-2.3 2.22Z"/>', "curly3": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M180.58 65.5c-.32.83-3.05 2.63-6.08 4-3.03 1.38-7.13 2.5-9.13 2.5-2.82 0-4.42.79-7.13 3.5-2.77 2.77-4.29 3.5-7.3 3.5-2.09 0-4.5.67-5.37 1.5-1.4 1.34-1.79 1.28-3.57-.5-1.1-1.1-2.68-2-3.5-2s-1.78.4-2.12.88c-.35.49-2.71.88-5.25.88-2.55-.01-6.43.77-8.63 1.72l-4 1.72L120 94c-10.02-.48-10.52-.29-11.71 2.25-.88 1.88-1.68 2.48-2.54 1.89-.69-.48-2.49-1.15-4-1.5S99 95.33 99 94.5s-.69-1.84-1.53-2.25c-.99-.49-2.02-.06-2.97 1.25-.79 1.1-1.23 2.56-.97 3.25s.02 1.47-.53 1.75-.99 1.51-.97 2.75-.63 3.6-1.45 5.25c-.81 1.65-1.27 3.34-1.03 3.75.25.41-.11.78-.8.81s-3.05.26-5.25.5c-2.2.25-5.01 1.12-6.25 1.95-1.24.82-2.25 2.16-2.25 2.99s-1.46 2.46-3.25 3.64c-2.39 1.57-4.05 1.96-6.25 1.47s-4.19-.02-7.5 1.77c-2.48 1.34-5.06 3.16-5.75 4.03-1.01 1.29-.97 1.87.25 3.09 1.33 1.33 1.33 1.69-.01 3.25-.83.96-1.25 2.43-.94 3.25.41 1.05-1 2.35-4.74 4.35-2.92 1.57-7.03 4.49-9.12 6.5-2.1 2.01-4.64 5-5.64 6.65-1.01 1.65-3 3.34-4.44 3.75S25 159.68 25 160.5s.39 2.29.87 3.25 1.15 3.44 1.5 5.5c.6 3.59.52 3.73-1.87 3.25-2.15-.43-2.77.09-4.47 3.75-1.91 4.14-1.92 4.32-.12 6.75 1.01 1.38 2.57 3.06 3.46 3.75 1.45 1.11 1.46 1.42.13 2.75-.82.82-1.5 2.18-1.5 3s.9 1.72 2 2c1.52.38 2 1.33 2 4 0 1.93-.45 3.5-1 3.5s-1.5 1.01-2.1 2.25c-.82 1.66-.8 2.77.08 4.25.96 1.64.71 3.12-1.4 8.25-2.37 5.74-2.46 6.45-1.08 8.75.82 1.38 2.59 3.06 3.93 3.75 2.33 1.2 2.36 1.34.75 3.59-1.15 1.6-1.33 2.54-.58 3 .6.36 1.05 1.45 1 2.41-.06.96-.66 1.75-1.35 1.75-.8 0-.99.63-.53 1.75.58 1.39.38 1.6-1 1-1.21-.53-2.02-.15-2.72 1.25q-1.005 1.995 0 7.5c.7 3.87 1.67 5.95 3.25 7.01 1.24.83 3.26 1.5 4.5 1.5 1.24-.01 2.48.44 2.75.99s.05 1.23-.5 1.5-1 2.52-1 5c0 4.3.12 4.49 2.75 4.25 2.39-.22 2.72.08 2.51 2.25-.14 1.38.41 3.18 1.22 4 1.23 1.25 1.27 2.05.25 4.76-.68 1.79-1.79 3.25-2.48 3.25-.69-.01-1.51 1.23-1.83 2.74-.36 1.72.02 3.6 1 5 .87 1.24 2.82 2.82 4.33 3.51 1.73.79 2.86 2.18 3.06 3.75.22 1.77-.48 3.07-2.41 4.49-1.58 1.16-2.44 2.52-2.06 3.25.47.89 3.98 1.25 12.16 1.25H60c0-20.92.18-21.84 3.25-27.82 1.79-3.48 4.92-8.43 6.96-11 2.05-2.58 4.37-5.8 5.17-7.18.79-1.37 2.85-11.95 4.56-23.5s3.44-22.37 3.84-24.05c.39-1.67 2.52-4.65 4.72-6.62 2.2-1.96 6.36-4.75 9.25-6.2s8.06-3.31 11.5-4.13c3.44-.83 10.97-1.79 16.75-2.13 7.69-.46 16.53 0 33 1.7 14.91 1.55 28.74 2.33 41 2.33s26.09-.78 41-2.33c16.47-1.7 25.31-2.16 33-1.7 5.77.34 13.31 1.3 16.75 2.13 3.44.82 8.61 2.69 11.5 4.15s7.15 4.27 9.47 6.25c3.98 3.39 4.31 4.09 5.75 12.1.83 4.68 2.42 15.36 3.52 23.75 1.11 8.39 2.7 16.49 3.55 18 .84 1.51 3.32 5 5.52 7.75 2.19 2.75 5.21 7.48 6.71 10.5 2.42 4.87 2.76 6.8 2.98 16.75L340 310l20.5-.5c-.28-3.87-.61-6.24-.93-7.75-.49-2.39-.04-3.08 3.43-5.25 2.2-1.37 4.23-3.4 4.5-4.5s.27-2.9 0-4-1.06-2-1.75-1.99c-.69 0-1.8-1.46-2.48-3.25-1.02-2.72-.98-3.51.28-4.76 1.05-1.05 1.29-2.4.79-4.5-.71-2.95-.67-2.99 2.47-2.25l3.19.75c0-6.98-.45-9.23-1-9.5s-.77-.95-.5-1.5 1.51-1 2.75-.99c1.24 0 3.26-.67 4.5-1.5 1.58-1.06 2.55-3.14 3.25-7.01q1.005-5.505 0-7.5c-.7-1.4-1.51-1.78-2.72-1.25-1.38.6-1.58.39-1-1 .5-1.21.26-1.75-.78-1.75-.82 0-1.51-.34-1.52-.75s.56-1.3 1.25-1.97c.8-.77 2.33-.95 4.14-.5 2.65.66 2.84.52 2.5-1.78-.3-2.02-.95-2.51-3.37-2.54-1.65-.02-3.68-.4-4.5-.86-1.19-.65-.83-1.21 1.75-2.71 1.79-1.04 3.7-2.79 4.25-3.89.76-1.52.38-3.51-1.58-8.25-2.11-5.13-2.36-6.61-1.4-8.25.88-1.48.9-2.59.08-4.25-.6-1.24-1.55-2.25-2.1-2.25s-1-1.57-1-3.5c0-2.67.48-3.62 2-4 1.1-.28 2-1.18 2-2s-.68-2.18-1.5-3c-1.33-1.33-1.32-1.64.13-2.75.89-.69 2.47-2.49 3.5-4 1.79-2.64 1.8-2.88.12-5.8-1-1.75-2.94-3.35-4.52-3.75-2.55-.64-2.72-.98-2.12-4.2.36-1.93 1.04-4.29 1.52-5.25s.87-2.43.87-3.25-1.17-1.84-2.61-2.25-3.43-2.1-4.44-3.75c-1-1.65-3.54-4.64-5.64-6.65-2.09-2.01-6.17-4.82-9.06-6.25-4.61-2.28-5.19-2.9-4.75-5.1.36-1.78.07-2.5-1-2.5-.82 0-1.79-.56-2.15-1.25s.2-1.82 1.25-2.53c1.42-.96 1.65-1.67.9-2.87-.55-.88-3.12-2.78-5.71-4.22-4.01-2.24-5.01-2.44-6.75-1.38-1.68 1.03-2.69.94-5.79-.5-2.06-.96-4.05-2.2-4.41-2.75-.37-.55-.48-1.56-.25-2.25.22-.69-.83-2-2.34-2.92-1.97-1.2-3.81-1.49-6.5-1-3.52.63-3.87.45-5.75-2.83-1.63-2.85-1.91-4.71-1.5-10l.5-6.5c-6.41.4-8.01 1-8 1.75 0 .69-1.24 1.54-2.75 1.89s-3.31 1.02-4 1.5c-.86.59-1.65-.01-2.53-1.89-.81-1.72-2.02-2.71-3.25-2.64-1.09.06-3.32.29-4.97.5l-3 .39.54-11c-6.87-3.24-10.09-3.91-12.76-3.75-2.35.14-4.51-.2-4.78-.75s-1.18-1-2-1-2.4.9-3.5 2c-1.81 1.81-2.17 1.85-3.75.48-1.4-1.22-3.02-1.37-8.01-.75l-6.27.77c.03-5.29-.24-5.48-3.6-5.25-2.14.15-3.86.87-4.18 1.75-.3.83-1.03 1.83-1.62 2.23-.59.41-1.63.75-2.32.75-.69.01-2.15-1.78-3.25-3.98s-2-4.67-2-5.5-.68-2.62-1.5-4c-.82-1.37-2.18-2.5-3-2.5s-2.29.9-3.25 2.01c-.96 1.1-2.2 2-2.75 2-.55-.01-1.56.88-2.25 1.99-.69 1.1-1.93 2-2.75 2s-1.5-.45-1.5-1-1.83-1.93-4.08-3.06c-2.68-1.36-4.99-1.85-6.75-1.44-1.89.45-2.89.18-3.42-.93S189.56 64 186.08 64c-3.44 0-5.09.45-5.5 1.5Z"/>', "curlyFade1": '<defs><linearGradient id="a" x1="200" x2="200" y1="100" y2="310" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="rgba(0,0,0,.25)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></linearGradient></defs><path d="M60 310H50v-10c0-140 50-200 150-200s150 60 150 200v10h-10v-20c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z" style="fill:url(#a);stroke:none"/><path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M179.59 87.23c-1.3.91-3.19 1.7-4.18 1.74-.99.05-1.94.43-2.1.86-.16.42-2.14.88-4.39 1.01-2.72.17-4.17.58-4.35 1.27-.15.56-1.26 1.47-2.47 2.02-1.2.55-3.66 1.08-5.45 1.17s-3.47.51-3.73.94c-.29.48-1.24.39-2.4-.22-1.54-.81-3.12-.8-8.12.02-3.42.54-7.34 1.45-8.72 2.02-2.18.9-2.5 1.38-2.41 3.67.08 1.48-.16 3.1-.55 3.59-.38.49-2.55.91-4.81.93-3.62.03-4.16.24-4.53 1.81-.32 1.41-.85 1.73-2.44 1.47-1.11-.19-2.74-.32-3.62-.31-.88.02-1.72-.68-1.86-1.54-.15-.85-.87-1.53-1.62-1.51-.74.02-1.75.83-2.23 1.8-.47.98-.9 2.03-.96 2.32s-.45.84-.88 1.21c-.43.38-.85 1.41-.92 2.3-.07.9-.73 2.87-1.46 4.39-1.05 2.26-2.01 2.96-5.01 3.65-2.05.47-4.66 1.54-5.81 2.37-1.15.84-2.13 2.21-2.18 3.04-.04.84-1.44 2.56-3.11 3.83-2.07 1.59-3.66 2.17-5.06 1.83-1.59-.39-2.98.41-6.2 3.56-2.27 2.26-4.12 4.74-4.12 5.49 0 .76.51 1.51 1.13 1.67.89.23.87.78-.11 2.54-.68 1.24-.99 2.77-.68 3.41.33.68-1.52 3.22-4.48 6.16-3.86 3.84-5.7 6.62-7.74 11.65-1.55 3.64-3.43 7.13-4.13 7.74-.7.62-1.29 1.55-1.32 2.08-.02.53.55 2.79 1.26 5.03 1.03 3.45.98 4.24-.29 5.28-.83.67-1.95 2.68-2.52 4.46-.89 2.64-.72 3.62.96 5.23 1.13 1.1 1.92 2.42 1.74 2.95-.18.52.09 1.79.59 2.83s.84 1.25.75.47.41-.36 1.1.94c.69 1.29.95 3.09.59 4-.54 1.31.17 1.65 3.5 1.67 2.31.02 7.23.54 10.94 1.17l6.8 1.14c9.98-6.52 15.16-9.44 18.07-10.67 2.89-1.24 8.61-2.97 12.71-3.83 4.09-.87 11.79-1.85 17.12-2.17 6.86-.4 15.72.08 30.35 1.69 7.2.8 13.87 1.38 20.38 1.77 6.53.39 12.89.6 19.5.64 6.62.05 12.99-.07 19.52-.37s13.21-.77 20.45-1.43c15.33-1.35 23.43-1.6 30.98-1.01 5.62.45 13.34 1.51 17.16 2.36 3.83.84 9.3 2.49 12.17 3.67 2.89 1.16 8.07 3.85 11.56 5.94 3.94 2.22 7.32 3.53 8.48 3.39 1.05-.13 4.25-.6 7.1-1.05 2.84-.44 6.6-.77 8.38-.76 2.02.02 4.19-.71 5.84-1.97 1.45-1.11 2.48-2.46 2.29-2.99-.18-.53.81-1.46 2.19-2.06 2.28-.99 2.38-1.36 1.11-4.14-.71-1.72-1.98-3.66-2.84-4.29-1.35-.99-1.33-1.71.12-5.19.97-2.27 1.73-4.56 1.66-5.07s-.89-1.43-1.84-2.05c-.94-.63-2.48-3.48-3.39-6.37-1.02-3.46-3.06-7.34-5.83-11.08-2.33-3.18-4.83-6.28-5.57-6.89-.84-.68-1.12-1.83-.75-3.07.39-1.28.03-2.69-1.01-3.93-1.43-1.7-1.47-2.2-.35-4.09 1.19-2 .99-2.46-3.01-6.72-2.71-2.86-5.1-4.52-6.41-4.48-1.15.03-3.44-.65-5.09-1.51-1.85-.97-3.24-2.55-3.61-4.1-.34-1.39-1.33-3.36-2.21-4.37-.97-1.11-2.88-1.85-4.86-1.89-2.58-.05-3.72-.7-5.45-3.1-1.41-1.94-2.55-5.22-3.2-9.09l-1.1-5.98c-4.85-.09-6.38.42-6.52 1.07-.15.65-1.31 1.16-2.59 1.14-1.28-.01-2.44.5-2.58 1.15s-1.02-.21-1.97-1.91c-1.64-2.87-1.99-3.04-5.67-2.63-2.56.28-4.2.03-4.69-.71-.42-.63-.85-2.39-.98-3.9s-.59-3.21-1.02-3.79c-.42-.58-1.95-1.48-3.39-1.99s-5.46-1.31-8.92-1.76c-5.36-.67-6.45-.58-7.35.59-.96 1.25-1.28 1.26-3.23.09-1.19-.7-3.41-1.17-4.93-1.03-1.52.13-3.7.21-4.85.18-1.17-.03-2.11-.62-2.15-1.34-.03-.7-.8-1.45-1.7-1.66-.89-.21-2.35-.05-3.24.34-.89.4-1.79 1.2-2.01 1.79-.21.6-1.01 1.1-1.77 1.13-.77.03-2.36-.94-3.54-2.15-1.17-1.19-2.83-3.25-3.68-4.56-.85-1.29-2.2-2.4-3.02-2.46s-3.1 1.06-5.09 2.49l-3.64 2.61c-4.58-2.66-6.9-3.16-9.14-3.02-1.96.13-3.54-.03-3.53-.34.01-.32-2.12-.42-4.72-.23-3.36.24-5.42.83-7.1 2.01Z"/>', "curlyFade2": '<defs><linearGradient id="a" x1="200" x2="200" y1="100" y2="310" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="rgba(0,0,0,.25)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></linearGradient></defs><path d="M60 310H50v-10c0-140 50-200 150-200s150 60 150 200v10h-10v-20c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z" style="fill:url(#a);stroke:none"/><path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M177 76.08c-1.37 1.1-3.4 1.99-4.49 1.96-1.1-.02-2.11.41-2.25.96s-2.29 1-4.76 1c-3 0-4.56.45-4.69 1.34-.1.74-1.23 1.86-2.5 2.5S154.39 85 152.43 85s-3.76.45-4 1c-.26.61-1.32.43-2.68-.46-1.81-1.17-3.57-1.27-9-.5-3.71.53-7.93 1.52-9.36 2.21-2.27 1.08-2.55 1.71-2.09 4.75.29 1.92.22 4-.14 4.62-.36.61-2.69 1.06-5.16 1-3.97-.11-4.53.15-4.75 2.13-.2 1.77-.73 2.15-2.5 1.76-1.24-.26-3.04-.49-4-.5-.96 0-1.97-.91-2.25-2.01s-1.17-2-2-2-1.82 1.01-2.2 2.25c-.39 1.24-.72 2.55-.75 2.92-.03.36-.4 1.04-.83 1.5s-.77 1.73-.76 2.83-.54 3.49-1.22 5.31c-1 2.67-2 3.49-5.24 4.25-2.2.52-4.99 1.73-6.21 2.69-1.21.96-2.23 2.54-2.25 3.5s-1.5 2.91-3.29 4.33c-2.23 1.77-3.96 2.4-5.5 2-1.75-.45-3.26.43-6.75 3.92-2.47 2.47-4.5 5.18-4.5 6s.56 1.65 1.25 1.84c.98.26.95.86-.12 2.75-.76 1.32-1.09 2.97-.75 3.66.36.73-1.67 3.42-4.92 6.5-4.21 4-6.18 6.89-8.25 12.11-1.49 3.78-3.29 7.38-4 8-.72.63-1.27 1.59-1.24 2.14s.95 2.91 2.04 5.25c1.69 3.61 1.78 4.44.6 5.5-.77.69-1.56 2.77-1.75 4.63-.29 2.75.16 3.78 2.41 5.5 1.53 1.17 2.76 2.57 2.73 3.12-.02.55.68 1.9 1.56 3 .87 1.1 1.3 1.32.94.5s.3-.37 1.47 1c1.16 1.38 2.1 3.29 2.07 4.25-.03 1.39.83 1.76 4.21 1.79 2.34.02 7.49.58 11.46 1.25l7.21 1.21c8.2-6.82 12.83-9.84 15.58-11.11s8.38-3.03 12.5-3.9c4.13-.88 12-1.86 17.5-2.17 7.07-.4 16.29.11 31.5 1.75 14.91 1.6 27.47 2.31 41 2.31s26.08-.71 41-2.32c15.87-1.7 24.25-2.15 32-1.69 5.77.35 13.65 1.31 17.5 2.15 3.85.83 9.25 2.57 12 3.85s7.48 4.36 10.5 6.85c3.33 2.74 6.29 4.41 7.5 4.22 1.1-.16 4.48-.79 7.5-1.38 3.02-.6 6.96-1.08 8.75-1.07 2.04.01 4.55-1.01 6.75-2.74 1.92-1.51 3.5-3.31 3.5-4s1.35-1.93 3-2.75c2.73-1.36 2.95-1.84 2.44-5.25-.31-2.06-1.21-4.31-2-5-1.24-1.07-1.09-1.92 1.09-6 1.39-2.61 2.52-5.2 2.5-5.75-.01-.55-.81-1.49-1.78-2.1-.96-.6-2.4-3.52-3.19-6.5-.93-3.51-3.01-7.32-5.94-10.9-2.48-3.03-5.16-5.95-5.96-6.5-.92-.63-1.21-1.75-.8-3 .43-1.28.03-2.65-1.1-3.81-1.54-1.58-1.59-2.08-.37-4 1.29-2.04 1.07-2.48-3.25-6.44-2.91-2.66-5.48-4.19-6.89-4.08-1.24.09-3.7-.47-5.47-1.25-1.98-.87-3.45-2.38-3.83-3.92-.33-1.37-1.36-3.3-2.28-4.28-1.01-1.08-3.05-1.76-5.17-1.73-2.77.04-3.97-.58-5.75-2.97-1.44-1.93-2.52-5.27-3-9.27l-.75-6.25c-5.23 0-6.92.56-7.13 1.25-.2.69-1.49 1.25-2.87 1.25-1.37 0-2.65.56-2.84 1.25s-1.09-.21-2-2c-1.56-3.05-1.93-3.22-5.91-2.77-2.76.32-4.51.06-4.98-.75-.41-.67-.75-2.58-.77-4.23s-.36-3.53-.77-4.17c-.4-.65-1.97-1.66-3.48-2.25-1.51-.6-5.79-1.55-9.5-2.13-5.75-.89-6.94-.82-8 .5-1.13 1.4-1.47 1.4-3.5.01-1.24-.84-3.6-1.45-5.25-1.35-1.65.11-4.01.12-5.25.04-1.27-.08-2.25-.81-2.25-1.65 0-.83-.79-1.74-1.75-2.03-.96-.28-2.55-.17-3.54.25-.98.43-1.99 1.34-2.25 2.03-.25.69-1.14 1.25-1.96 1.25s-2.51-1.23-3.75-2.73-2.98-4.09-3.87-5.75-2.35-3.13-3.25-3.27c-.89-.14-3.43 1.1-5.63 2.75l-4 3c-5.03-3.68-7.6-4.5-10.08-4.5-2.15 0-3.92-.34-3.92-.75s-2.36-.74-5.25-.72c-3.72.03-5.98.62-7.75 2.05Z"/>', "dreads": '<defs><linearGradient id="a" x1="200" x2="200" y1="100" y2="310" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="rgba(0,0,0,.3)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></linearGradient></defs><path d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z" style="fill:url(#a);stroke:none"/><path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" stroke-width="4" d="M217.4 2.49c1.16.4 4.69 1.24 7.86 1.87 4.97.98 5.76 1.45 5.75 3.39-.01 1.28-.77 2.47-1.76 2.76-.96.28-1.42.84-1.03 1.25.4.41.29 1.53-.25 2.49-.88 1.59-1.2 1.61-3.47.25-1.78-1.07-2.38-1.14-2.08-.25.23.69.68 2.49 1 4 .48 2.27.15 2.92-1.92 3.75-2.18.87-2.36 1.29-1.4 3.25.88 1.81.68 3.03-1.02 6.25-1.25 2.37-3.33 4.51-5.09 5.25-2.61 1.09-2.99 1.76-2.99 5.25 0 2.89.42 4 1.5 4 .82 0 1.72-.45 2-1s1.85-1 3.5-1c2.67 0 3.06-.39 3.5-3.5.36-2.55 1.11-3.66 2.75-4.11 1.24-.33 2.59-.56 3-.5s.75-.56.75-1.39c0-1.18.81-1.37 3.75-.87 3.39.56 3.67.44 2.97-1.25-.42-1.04-.53-2.67-.25-3.63.29-.96.98-1.52 1.53-1.25s1 .05 1-.5 1.34-.89 2.98-.75c1.65.14 3.21-.31 3.5-1 .28-.69.86-1.2 1.27-1.13.41.06 1.31.06 2 0 .69-.07 1.47-1.02 1.75-2.12.45-1.8.83-1.88 3.75-.87 2.75.96 3.37.88 4-.5.41-.9 1.65-1.63 2.75-1.63s2 .34 2.01.75c0 .41.86.75 1.9.75 1.05 0 2.29-.31 2.75-.7.46-.38 1.52-.43 2.34-.1s1.95-.03 2.5-.8c.56-.77 1.57-1.51 2.25-1.65.69-.14 1.94.31 2.79 1s1.3 2.04 1 3-.09 1.98.46 2.25 1.68.05 2.5-.5 1.68-.66 1.91-.25c.22.41.22 3.23-.01 6.25s-.98 5.83-1.66 6.23c-.71.42-1.8-.01-2.55-1-1.24-1.63-1.38-1.63-2.5-.02-.66.94-1.75 1.73-2.44 1.75S270.1 35.1 269 34s-2-2.45-2-3-1.24-1.19-2.75-1.43-4.44-.69-6.5-1c-3.34-.51-3.78-.33-4 1.68-.19 1.67-1.37 2.64-4.58 3.75-3.75 1.29-4.26 1.81-3.75 3.75.45 1.75.03 2.47-1.92 3.25-1.37.55-2.5 1.45-2.5 2s.79 2.65 1.75 4.66c1.32 2.76 1.44 3.75.5 4-.81.22-.37 1.22 1.25 2.84 1.38 1.38 3.06 2.5 3.75 2.49.69 0 2.04.9 3 2 .96 1.11 2.43 2.01 3.25 2.01s1.73.79 2.01 1.75.84 1.42 1.25 1.01c.41-.4 1.27.05 1.91 1 .89 1.33.89 2.05 0 3.03-.9 1-.88 1.29.08 1.25.69-.02 2.38-.49 3.75-1.04 1.93-.77 2.73-.66 3.5.5.69 1.04.61 2.01-.25 3.15-.69.9-1.11 2.82-.93 4.25.24 1.91-.3 2.91-2 3.77-1.28.65-3.22.95-4.32.67-1.12-.28-2.66.2-3.5 1.09-1.21 1.29-1.75 1.35-2.79.33-.72-.69-1.28-2.05-1.25-3.01.02-1.12-.5-1.57-1.46-1.25-.82.28-2.18.28-3 0s-1.49-1.29-1.47-2.25c.01-.96-.21-1.97-.5-2.25s-2.21.02-4.28.66c-2.06.64-3.75 1.81-3.75 2.6s-.5 2.07-1.11 2.84-1.17 3.09-1.25 5.15-.36 4.2-.64 4.75-1.29.77-2.25.49c-1.3-.39-1.94.25-2.5 2.5-.62 2.47-1.21 2.97-3.31 2.76-1.41-.14-2.76.09-3 .5S222.1 96 221 96c-1.45 0-1.85.48-1.45 1.75.31.96.76 4.79 1 8.5.44 6.65.41 6.75-2.05 6.75-1.83 0-2.5.53-2.5 2 0 1.76-.45 1.92-3.75 1.36-2.06-.36-3.86-1.03-4-1.5s-.7-.86-1.25-.86-.99.56-.97 1.25-1 2.53-2.25 4.09c-1.81 2.25-2.8 2.7-4.78 2.18-1.67-.43-3-.12-4 .93-.97 1.02-2.15 1.31-3.34.81-1.2-.49-1.63-1.37-1.25-2.51.39-1.15.08-1.75-.91-1.75-.82 0-1.79.56-2.15 1.25-.48.93-.93.82-1.75-.43-.61-.92-2-1.69-3.1-1.7-1.1-.02-3.69-.05-5.75-.07-3.27-.04-3.83-.41-4.34-2.8-.32-1.51-1.11-4.33-1.74-6.25s-1.16-3.95-1.18-4.5-.7-2.51-1.51-4.36c-1.32-2.99-1.85-3.32-4.82-3-2.42.26-3.59-.12-4.25-1.39-.5-.96-1.92-2.26-3.16-2.89-1.24-.62-1.91-.73-1.5-.25.42.49-.03 1.68-1 2.64-1.66 1.66-1.91 1.64-5-.25-1.79-1.1-3.7-1.78-4.25-1.5s-1 1.63-1 3c0 1.6-.63 2.61-1.75 2.8-.96.17-2.54.17-3.5 0-1.32-.23-1.75-1.27-1.75-4.3 0-3.62-.22-3.96-2.25-3.54-1.3.26-3.01-.27-4.03-1.25-.98-.94-1.77-2.27-1.75-2.96s-.53-1.43-1.22-1.65c-.78-.25-1.06-1.46-.75-3.18.28-1.57 1.33-3.03 2.4-3.35 1.04-.31 2.28-1.58 2.75-2.82.54-1.43 1.94-2.43 3.85-2.75 1.65-.28 3-.95 3-1.5s.68-1 1.5-1 2.29 1.11 3.25 2.47c1.74 2.46 1.76 2.46 6.75-1.35l-2.73-2.81c-1.5-1.55-2.73-3.93-2.74-5.31 0-1.37-.57-3.03-1.26-3.69-.7-.65-1.83-.99-2.52-.75s-1.95-.12-2.79-.81c-.85-.69-1.53-2.71-1.46-7.75l-4.25.62c-3.88.56-4.36.38-5.5-2-1.14-2.39-1.03-2.73 1.28-3.87 1.39-.69 2.53-1.7 2.53-2.25s-.24-1.34-.53-1.75-1.66-.19-3.04.5c-2.19 1.09-2.69 1-3.96-.75-.82-1.13-1.17-2.87-.81-4 .35-1.1.72-3.12.83-4.5.11-1.37.25-3.06.32-3.75s.93-1.25 1.9-1.25c1.03 0 2.29-1.26 3-3 1-2.44 1.65-2.88 3.48-2.38 1.24.35 3.15 1.53 4.25 2.64 1.75 1.76 1.83 2.28.66 4.13-1.13 1.76-1.13 2.23 0 2.86.74.42 3.14 1.3 5.34 1.97 2.2.66 4.45 1.68 5 2.27.55.58 1.15 1.72 1.33 2.53.18.82 1.08 2.3 2 3.3 1.61 1.75 1.71 1.75 2.89 0 .82-1.23.9-2.38.25-3.57-.54-.96-.97-2.87-.97-4.25 0-1.37.72-2.84 1.59-3.25.97-.46 1.36-1.43 1-2.5-.39-1.15.01-1.93 1.16-2.27.96-.29 2.2-.09 2.75.44.63.61 1.83.62 3.25.02 1.76-.73 2.52-.54 3.5.89.94 1.38 1.99 1.68 7.25.6l-4.27-1.97c-3.19-1.47-4.26-2.53-4.25-4.21.01-1.24.47-2.48 1.02-2.75s.76-1.06.46-1.75.39-2.15 1.53-3.25 2.06-2.68 2.05-3.5 1.21-2.07 2.72-2.76 3.3-1.26 3.99-1.25 1.36 1.02 1.5 2.26 1.26 2.7 2.5 3.25 2.26 1.79 2.25 2.75c0 .96-.52 1.86-1.15 2-.87.19-.87.8 0 2.5.87 1.69 1.77 2.13 3.65 1.75 1.99-.4 2.78.07 3.86 2.25.75 1.51 2.1 3.09 3 3.5s1.48 1.31 1.28 2-.64 2.15-.98 3.25c-.52 1.67-.16 2 2.11 1.98 1.5-.01 3.29-.35 3.98-.75.76-.44 1.25-2.89 1.25-11.73l5.25-2.38c2.89-1.3 5.55-2.99 5.93-3.75.43-.87-.21-1.83-1.75-2.62-1.89-.97-2.26-1.72-1.68-3.35.6-1.68 1.3-1.98 3.5-1.5 2.16.47 2.64.28 2.25-.9-.28-.83.18-1.72 1-2s1.57-1.23 1.65-2.12c.11-1.19.71-1.42 2.25-.89Zm-62.91 51.76c1.37.69 2.6 1.98 2.75 2.87.2 1.24 1.51 1.65 5.51 1.75 2.89.07 5.26-.21 5.27-.62.02-.41-1.11-1.76-2.5-3-1.38-1.24-3.2-2.02-4.02-1.75s-2.06-.1-2.75-.83-2.26-1.85-3.5-2.5c-1.24-.64-2.47-1.17-2.75-1.17s-.5.9-.5 2c0 1.13 1.08 2.54 2.49 3.25Zm78.34-.58c.11.87.95 1.13 2.42.74 1.38-.36 2.52-.07 2.94.75.39.74.95 1 1.25.59.31-.41-.23-1.65-1.19-2.76-.96-1.1-2.24-2-2.83-2-.6.01-1.46.31-1.92.68-.46.36-.76 1.26-.67 2ZM224 72c1.33 0 1.75-.42 1.27-1.25-.41-.69-.86-1.59-1-2-.15-.41-.27-1.2-.27-1.75s-.45-1-1-1-1 1.35-1 3c0 2.33.44 3 2 3Zm-53.5.09c.55 0 1.58-.7 2.28-1.55.7-.84.86-1.54.36-1.54s-1.53.7-2.28 1.54c-.75.85-.91 1.55-.36 1.55Z"/><path fill="$[hairColor]" fill-rule="evenodd" stroke="#000" stroke-width="4" d="M176.78 95.02c2.48.02 4.48.76 6 2.25 1.27 1.25 2.26 1.68 2.25.98-.02-.69.65-1.25 1.47-1.25s1.5.67 1.5 1.5.89 1.5 2 1.5c1.1 0 2.68-1.12 3.5-2.5.82-1.37 2.06-2.51 2.75-2.52s2.26.89 3.5 2c1.34 1.2 2.9 1.76 3.86 1.37.99-.41 1.95-.02 2.5 1 .49.91 1.34 1.43 1.89 1.15s1.15.4 1.32 1.5c.18 1.1.63 2 1 2 .38 0 1.57-.56 2.65-1.25 1.73-1.1 2.4-.82 5.42 2.25 3.37 3.41 3.47 3.44 4.03 1.25.32-1.24.36-2.7.08-3.25s.29-1.44 1.25-1.97 1.3-.98.75-.98c-.55-.01-.1-.66 1-1.45 1.53-1.1 2.3-1.16 3.29-.27.72.64 1.28 1.73 1.25 2.42-.02.69.18 1.25.46 1.25s2.53-1.35 5-3 5.18-2.78 6-2.5 1.5 1.17 1.5 2-.45 1.72-1 2-1 .95-1 1.5 1.13 1 2.5 1c1.38 0 2.55.56 2.62 1.25.06.69.06 1.81 0 2.5-.07.69.56 1.25 1.38 1.25s1.94.79 2.48 1.75c.86 1.53 1.11 1.56 1.98.25.55-.83.78-2.29.52-3.25-.27-.96-.03-1.97.52-2.25s1-1.4 1-2.5c0-1.8.53-1.96 5.25-1.58 2.89.23 6.04.46 7 .5s1.99.87 2.29 1.83c.3 1.01-.12 2.07-1 2.5-.85.41-1.54 1.42-1.54 2.25s.68 1.72 1.5 2 1.48 1.06 1.46 1.75c-.03.69.67 1.92 1.54 2.75 1.13 1.07 1.58 1.14 1.54.25-.02-.69.97-1.24 2.21-1.22 1.24.01 2.93.71 3.75 1.55 1.02 1.04 2.55 1.36 4.75.98 1.79-.31 3.25-1.01 3.25-1.56s1.46-1 3.25-1c2.26-.01 3.71.68 4.75 2.25.82 1.24 1.5 4.05 1.5 6.25 0 3.55.27 4 2.39 4 1.76 0 2.76.87 3.75 3.25.75 1.79 1.7 3.24 2.11 3.22.41-.01 1.28 1 1.93 2.25.92 1.76.92 2.56 0 3.49-.91.93-.91 1.56.01 2.75.66.85 1.67 1.54 2.25 1.54s1.51-1.12 2.06-2.5c.6-1.5 1.8-2.5 3-2.5 1.33 0 2.17.83 2.5 2.5.27 1.38 1.18 2.5 2 2.5s1.61 1.01 1.75 2.25c.18 1.65.98 2.32 3 2.5 1.79.16 2.92.95 3.25 2.25q.495 1.995-1.5 3c-1.84.92-1.88 1.18-.47 3.25.83 1.24 1.44 2.7 1.33 3.25-.1.55.37 2.35 1.05 4 1.16 2.8 1.04 3.16-1.81 5.5-1.68 1.38-3.06 2.95-3.07 3.5s1.32 2.57 2.97 4.5c1.64 1.93 3.4 3.5 3.91 3.5s1.19.34 1.51.75-.1 2.1-.92 3.75-1.16 3.11-.74 3.25.65 2.84.5 6c-.22 4.87-.72 6.21-3.26 8.75-1.65 1.65-3 3.45-3 4s-.45 1.22-1 1.5-1.74-.06-2.64-.75c-.91-.69-2.93-1.14-4.5-1-1.82.16-3.04-.29-3.36-1.25-.27-.82-.27-1.95 0-2.5s1.06-.98 1.75-.96c.69.03 1.81-.53 2.5-1.25.75-.77.95-2.03.5-3.13-.5-1.24-1.4-1.66-2.75-1.3-1.1.3-4.25.07-7-.52s-5.56-1.47-6.25-1.96c-.86-.6-.95-1.43-.3-2.63.69-1.27.48-2.17-.75-3.27-.94-.83-2.49-1.4-3.45-1.25s-1.74-.07-1.72-.48c.01-.41-1.11-1.31-2.5-2s-2.64-2.23-2.78-3.42c-.14-1.2-.93-2.41-1.75-2.69-1.16-.4-1.33-.03-.75 1.67.62 1.81.12 2.58-2.85 4.44-2.41 1.51-3.82 1.89-4.25 1.15-.36-.61-1.66-1.62-2.9-2.25-1.57-.8-2.05-1.68-1.59-2.9.38-1 .27-1.43-.25-1.01-.5.41-1.47.3-2.16-.25-.69-.54-2.6-.77-4.25-.49-2.66.44-2.94.81-2.46 3.25.34 1.7.05 3.03-.75 3.48-.71.41-3.2.75-5.54.75-2.78.01-4.8-.58-5.86-1.73-1.51-1.65-1.76-1.65-4.25-.06-1.45.92-3.32 2.63-4.14 3.79-1.4 1.97-1.35 2.11.75 2.07 1.35-.03 2.25.55 2.25 1.45 0 .82-.68 1.72-1.5 2s-2.74.51-4.25.51c-1.51.01-4.27-.33-6.12-.75-1.86-.42-3.77-1.55-4.25-2.51-.62-1.23-.27-2.57 1.15-4.5 1.12-1.51 2.02-3.09 2-3.5-.01-.41-1.6-.75-3.53-.75-2.44 0-3.5.45-3.5 1.5 0 .82.34 1.5.75 1.51.41 0 .68 1.01.58 2.25-.09 1.23-.2 2.58-.25 2.99-.04.41-1.09.87-2.33 1.02-1.41.18-2.11.83-1.88 1.75.21.82.54 2.27.75 3.23.28 1.27-.52 1.99-2.87 2.63-1.79.48-4.55.6-6.14.25-1.72-.37-3.24-1.55-3.75-2.88-.47-1.24-1.31-2.47-1.86-2.75s-1-1.85-1-3.5-.45-3.22-1-3.5c-.67-.33-.67-1.17 0-2.5.55-1.1 1.79-1.98 2.75-1.96 1.56.04 1.59-.12.25-1.54-.82-.87-2.06-1.57-2.75-1.54-.69.02-1.7.94-2.25 2.04s-1 2.9-1 4-.45 2-1 2-.83.79-.63 1.75c.21.96-.25 2.65-1.01 3.75-.77 1.1-1.39 2.79-1.38 3.75s.47 1.75 1.02 1.75 1 .68 1 1.5-1.01 1.71-2.25 1.97-3.15.57-4.25.69-2.9-.08-4-.45c-1.31-.45-2.09-1.71-2.25-3.69-.19-2.28.18-3.04 1.5-3.1 1.39-.06 1.44-.19.25-.63-.82-.31-2.08-1.06-2.78-1.67-1.03-.89-.82-1.57 1-3.34 1.83-1.79 2.03-2.47 1.02-3.5-.69-.7-1.34-2.85-1.44-4.78-.15-2.71-.83-3.84-3-5-1.54-.82-2.58-2.06-2.3-2.75.27-.69-.18-1.25-1-1.25s-1.72.45-2 1 .18 2.35 1 4c.87 1.75 1.22 3.94.83 5.25-.37 1.24-1.39 2.77-2.25 3.41-.87.64-1.92.98-2.33.75-.41-.22-1.41.38-2.21 1.34s-1.23 2.43-.96 3.25-.08 2.01-.79 2.64c-.71.62-3.09 1.45-5.29 1.85-2.53.45-4.92.26-9-1.73l2.5-1.77c1.74-1.23 2.27-2.26 1.75-3.38-.49-1.06-2.03-1.61-4.5-1.61-2.67-.01-4.11.57-5 2-.81 1.3-1.95 1.82-3.25 1.5-1.1-.28-2.68-.05-3.5.5s-2.62.78-4 .5c-1.43-.29-2.57-1.25-2.65-2.25-.09-.96-.2-2.33-.25-3.04-.06-.7-.78-1.71-1.6-2.23s-2.74-.96-4.25-.96c-1.51-.01-2.75-.47-2.75-1.02s-.45-1-1-1-1.22.9-1.5 2-1.29 2.06-2.25 2.14-2.65.17-3.75.2-3.58-.76-5.5-1.75-4.29-1.52-5.25-1.19-1.73 1.39-1.71 2.35c.03.96-.72 2.43-1.66 3.25-.96.84-3.71 1.52-6.29 1.56-2.53.03-5.26.43-6.09.89-1.29.72-1.26.95.25 1.69.96.47 1.75 1.76 1.75 2.86s-.45 2.22-1 2.5-1.45 1.63-2 3c-.6 1.5-1.8 2.5-3 2.5-1.1 0-2.79.9-3.75 2.01-.97 1.11-2.98 2-4.5 2-1.51-.01-2.97-.46-3.25-1.01-.3-.6-1.21-.39-2.25.52-1.42 1.24-1.99 1.29-3 .25-.69-.7-1.03-2.06-.75-3.02.31-1.08-.17-1.99-1.25-2.37-.96-.34-3.66-1.47-6-2.5-3.09-1.37-4.43-2.63-4.9-4.63-.36-1.51-.13-3.99.5-5.5.88-2.11.86-3.27-.1-5-.69-1.24-1.7-2.56-2.25-2.93-.65-.45-.56-1.58.25-3.25.9-1.86 1.73-2.38 3-1.89.96.38 3.1.66 4.75.62 1.65-.03 3.33.45 3.73 1.07.49.75.73.62.71-.37-.02-.82.67-2.18 1.53-3s1.67-2.62 1.79-3.99c.16-1.61.95-2.61 2.24-2.82 1.1-.19 2.33.26 2.73.99.55.99.74 1.01.75.07.01-.69-.99-1.92-2.23-2.75-2.12-1.4-2.17-1.72-.91-5.25 1.2-3.33 1.14-4.12-.5-7.11-1.83-3.34-1.83-3.36.46-5 1.26-.9 2.27-2.43 2.25-3.39-.03-.96.85-2.2 1.95-2.75s3.13-1 4.5-1c1.38 0 2.72-.68 3-1.5.33-1 1.33-1.33 3-1 2.06.41 2.39.19 1.85-1.25-.36-.96-1.59-2.78-2.75-4.05-1.67-1.83-1.87-2.64-.97-4 .62-.93 2.09-1.7 3.25-1.7 1.17 0 2.35-.79 2.62-1.75.28-.96.95-1.75 1.5-1.75s1.67 1.01 2.48 2.25c.87 1.32 1.24 3.28.89 4.75-.38 1.6-.1 2.75.77 3.2.76.39 2.15-.06 3.14-1 .98-.94 1.54-2.49 1.25-3.45s.37-3.33 1.47-5.25c1.19-2.07 1.59-3.7 1-4-.63-.31-.54-1.1.25-2.13.69-.9 2.15-2.02 3.25-2.5s2.9-1.43 4-2.12 2.22-1.6 2.5-2.03c.28-.42 1.29-.54 2.25-.25 1.16.35 1.75 1.54 1.75 3.53 0 2.5.33 2.92 2 2.5 1.13-.28 3.2.39 4.75 1.53 1.51 1.12 3.43 1.99 4.25 1.94.96-.07.67-.53-.8-1.29-1.27-.65-2.17-1.85-1.99-2.68.17-.83 1.21-1.61 2.3-1.75s2.55-1.38 3.24-2.75c.69-1.38 1.03-2.95.75-3.5s.2-1.56 1.04-2.25c.85-.69 1.53-1.81 1.5-2.5-.02-.69.75-1.24 1.71-1.23.96 0 2.26.34 2.88.75.63.4 1.3 1.58 1.5 2.62.26 1.34 1.4 2.01 3.87 2.26 2.85.3 3.69-.06 4.54-1.89.57-1.24 1.47-2.2 2-2.13.53.08 2.09.5 3.46.93 2.11.67 2.38.53 1.75-.89-.49-1.1-.24-1.84.75-2.17.82-.28 1.5-1.17 1.5-2 0-1 .67-1.33 2-1q1.995.495 3.03-1.5c.75-1.46 2.02-1.99 4.75-1.98Zm76.05 21.02c.09.53 1.41 1.8 2.92 2.83s3.65 2.16 4.75 2.51c1.59.52 2.14.09 2.69-2.12.5-2 .22-3.12-1-4.08-.93-.73-1.58-1.74-1.44-2.25s-.65-1.1-1.75-1.32c-1.1-.21-2.98.48-4.17 1.54s-2.09 2.36-2 2.89Zm-104.49 2.52c-.65 1.09-.81 2.6-.36 3.44.44.83 1.3 1.16 1.91.75s1.11-1.87 1.11-3.25c0-2 .5-2.5 2.5-2.5s2.5-.5 2.5-2.5c0-1.37-.38-2.5-.85-2.5-.46 0-1.93 1.04-3.25 2.31s-2.92 3.18-3.56 4.25ZM233 117c0 .55.68 1 1.5 1s1.5.45 1.5 1 .5.89 1.12.75 1.52-1.26 2-2.5c.63-1.62.53-2.21-.37-2.11-.69.07-2.26.3-3.5.5s-2.25.81-2.25 1.36Zm-53 5c.55 0 1-.67 1-1.5s-.45-1.5-1-1.5-1 .67-1 1.5.45 1.5 1 1.5Zm99.25 1.45c.69.25 1.6.13 2.03-.25.43-.39.76-1.49.75-2.45-.02-.96-.39-1.75-.83-1.75s-1.34.9-2 2c-.94 1.57-.93 2.1.05 2.45ZM245.5 125c1.02.96 1.66 1.1 1.78.37.1-.62-.49-1.69-1.31-2.37-.83-.68-1.63-.85-1.78-.37s.44 1.54 1.31 2.37Zm-43 4c1.38.55 2.72 1 3 1s.11-.79-.37-1.75-1.88-2.05-3.12-2.41c-1.61-.46-2.22-.25-2.13.75.06.78 1.25 1.86 2.62 2.41Zm-62.68.47c.1.29.74.72 1.43.95.69.24 2-.44 2.92-1.5.92-1.05 1.37-1.89 1-1.86-.37.04-1.76.47-3.1.97s-2.35 1.15-2.25 1.44ZM153 139c-.55 0-.75.56-.44 1.25.3.69-.15 1.81-1 2.5-1.11.88-2.14.96-3.56.25-1.33-.67-2.17-.67-2.5 0-.28.55.51 1.86 1.75 2.91s2.47 1.54 2.75 1.08c.28-.45 1.63-1.1 3-1.45 2.19-.55 2.5-1.17 2.5-5 0-2.41-.35-4.75-.78-5.21-.43-.45-.76.18-.75 1.42.02 1.24-.42 2.25-.97 2.25Zm14.25 7.75c-1.42.16-2.42 1.08-2.7 2.5-.25 1.24-.02 2.7.5 3.25.53.55.73 1.79.45 2.75-.36 1.28-1.11 1.58-2.75 1.1-1.97-.57-2.09-.44-1 1 .69.91.95 2.44.59 3.4s-.59 2.09-.5 2.5-.96 1.65-2.34 2.75c-1.37 1.1-2.5 2.9-2.5 4s.45 2.22 1 2.5 1.39 1.51 1.86 2.75c.49 1.29 1.97 2.46 3.48 2.75 1.87.36 2.64.07 2.68-1 .04-.82-.51-2.01-1.23-2.62-.71-.62-1.63-2.08-2.04-3.25-.61-1.73.02-2.74 3.36-5.38 3.32-2.63 4.01-3.73 3.61-5.75-.28-1.4.21-3.6 1.12-5 .89-1.37 1.88-2.72 2.21-3s.9-1.29 1.27-2.25c.45-1.17-.15-2.58-1.82-4.25-2.26-2.26-2.35-2.67-1-4.25.83-.96 1.17-2.1.75-2.53-.41-.43-1.23-.76-1.81-.75-.58.02-1.03 1.94-1 4.28.05 3.69-.24 4.28-2.19 4.5ZM278.5 143c.82 0 1.27-.45 1-1s-.95-1-1.5-1-1 .45-1 1 .68 1 1.5 1Zm-75 3.5c.82.28 1.95.28 2.5 0s1-.95 1-1.5-.88-1-1.95-1-2.2.45-2.5 1 .13 1.22.95 1.5Zm98.36 2c.59.55 1.76.66 2.6.25 1.25-.61 1.31-1.04.29-2.29-.69-.85-1.57-1.53-1.95-1.5-.39.02-1 .6-1.36 1.29s-.17 1.7.42 2.25ZM235 152c1.65 0 3-.45 3-1s-1.01-1.68-2.25-2.51-2.59-1.5-3-1.5c-.41.01-.75 1.14-.75 2.51 0 2.11.47 2.5 3 2.5Zm-141.4.79c1.55 1.05 1.96 1.05 2.24 0 .19-.71.07-1.85-.25-2.54S94.57 149 94.05 149s-1.27.56-1.65 1.25c-.4.72.11 1.8 1.2 2.54Zm15.16-.72c.13.51.91 1.15 1.74 1.43s1.95.5 2.5.5.89-.63.75-1.4c-.14-.78-.52-1.58-.86-1.79-.33-.21-1.45-.22-2.49-.03-1.04.2-1.77.78-1.64 1.29Zm77.17 4c.04.51 1.31.64 2.82.29s2.97-.81 3.25-1.02c.28-.22-.19-1.08-1.04-1.94-1.38-1.39-1.71-1.38-3.32.1-.98.9-1.75 2.06-1.71 2.57Zm34.08 5.43c2.37 3.2 2.72 4.26 1.73 5.29-.99 1.04-.94 1.29.26 1.27.9-.01 1.8-1.44 2.25-3.54.41-1.94.5-4.08.2-4.77s-2.19-1.98-4.2-2.87c-2.31-1.03-3.57-1.21-3.42-.5.12.61 1.56 2.92 3.18 5.12Zm-16.65.5c1.29 1.31 1.3 1.95.06 5-1.28 3.17-1.25 3.61.33 4.64.96.63 2.36.86 3.1.5.83-.39 1.17-1.61.87-3.14-.28-1.37-.05-3.4.49-4.5.72-1.45.55-2.9-.61-5.25-.88-1.79-2.25-3.25-3.05-3.25-.79 0-1.72 1.01-2.06 2.25-.38 1.38-.04 2.83.87 3.75Zm35.14 0c.82 0 1.68-.34 1.9-.75.23-.41-.78-.81-2.23-.89-1.46-.08-2.31.25-1.91.75.41.49 1.42.89 2.24.89Zm79.3 25.7c.12 1.43.86 2.31 1.95 2.33.96.01 2.24-1 2.85-2.25.6-1.25.94-2.84.75-3.53s-.93-1.25-1.65-1.25-1.93.54-2.7 1.2-1.31 2.24-1.2 3.5Z"/>', "emo": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M60 310H50v-10c0-133.375 45.38-194.143 136.14-199.595Q192.902 100 200 100c100 0 150 60 150 200v10h-10c-5.865-19.535-9.397-26.984-15-45-2.917-4.702-25.536-47.024-35.536-57.024s-53.452 7.5-84.107 19.107c-10.733 4.064-108.964 32.475-119.957 32.19 0 0-7.086 5.755-10.4 5.727-5 5-15 20-15 25z"/>', "faux-hawk": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M185.17 46.93c-1.3.97-2.87 2.36-3.49 3.08-.62.74-2.49 2.24-4.17 3.33-1.69 1.1-3.77 3.18-4.64 4.62-.86 1.43-2.6 3.21-3.88 3.97s-4.32 2.88-6.77 4.69c-2.48 1.8-5.35 4.43-6.36 5.87-1.02 1.42-2.86 3.33-4.11 4.25-1.24.9-2.78 1.52-3.4 1.38-.62-.15-2.47.71-4.12 1.89s-3.75 2.53-4.66 3c-.9.47-2.76 1.87-4.15 3.1-1.39 1.22-2.82 2.27-3.17 2.34-.34.07-1.72 1.14-3.06 2.37-1.34 1.21-2.59 2.23-2.76 2.26-.18.03-1.92 1.35-3.88 2.91-1.96 1.55-4.46 3.77-5.54 4.94-1.08 1.16-2.43 3.03-2.98 4.15-.96 1.9-1.22 2.04-4.54 2.41-2.98.38-4.01.82-6.48 2.76-1.98 1.55-3.23 3.03-3.84 4.55-.49 1.23-1.98 4.28-3.31 6.77-2.06 3.89-3.32 5.36-9.2 10.83-3.71 3.43-8.25 7.6-10.1 9.27-2.41 2.17-3.69 3.84-4.55 5.93-.65 1.6-1.86 4.77-2.68 7.05s-1.59 4.56-1.73 5.08c-.13.52-1.61 2.22-3.27 3.78-2.42 2.32-3.02 3.26-3.38 5.28-.23 1.35-.43 2.86-.45 3.36-.01.49-.9 1.82-1.95 2.95s-2.15 2.63-2.46 3.33c-.3.69-1.03 3.61-1.59 6.46-.55 2.87-1.05 6.42-1.14 7.91-.13 2.28-.6 3.47-2.92 7.48-1.44 2.61-2.76 5.69-2.98 6.85-.22 1.18-.2 3.57.05 5.36.4 2.96.34 3.47-.58 5.85-.54 1.43-.99 3.6-1.01 4.84-.02 1.22.2 3.03.48 4 .45 1.56.39 2.06-.54 4.5-.56 1.49-1.02 3.46-1.02 4.36-.01.91.17 2.38.4 3.27s.68 2.02 1.01 2.51c.38.58.63 2.63.72 5.97.08 2.88-.08 6.26-.37 7.79-.36 1.87-.39 3.06-.1 3.89.24.66.26 1.6.07 2.1-.2.5-.49 2.71-.66 4.93-.19 2.53-.12 4.55.18 5.39.28.78.45 4.14.39 7.94-.08 5.04.09 7.26.77 9.57.51 1.66 1.08 4.36 1.26 6.01.19 1.64.75 3.48 1.24 4.08.51.6 1.49 1.11 2.17 1.13.69 0 2.36-.76 3.7-1.72 1.34-.95 2.7-1.73 3.02-1.72.33 0 1.17-.65 1.88-1.47.7-.81 1.23-1.97 1.17-2.55-.06-.59.83-2.28 1.96-3.77 1.14-1.5 2.16-3.2 2.27-3.79s.51-1.07.9-1.05c.39.01 1.7-1.37 2.9-3.06 1.22-1.71 2.29-3.88 2.38-4.81s.49-1.82.89-1.98c.4-.15 1.15-.79 1.68-1.41.57-.68 1.01-2.56 1.11-4.69.1-1.96.65-4.67 1.21-6.05.56-1.37.9-2.84.75-3.27-.14-.42.54-1.96 1.55-3.44 1.5-2.16 1.8-3.06 1.47-4.53-.22-1.02-.37-2.26-.36-2.77.02-.51.2-1.91.4-3.1.2-1.2.59-3.44.85-4.97.29-1.6 1.2-3.57 2.09-4.57.91-1.02 1.65-2.57 1.71-3.63.07-1.02-.24-2.89-.68-4.13-.44-1.26-.76-2.64-.72-3.06.04-.43.87-1.65 1.84-2.72 1.31-1.41 1.85-2.64 2.03-4.57.15-1.64.68-3.02 1.39-3.63.64-.54 1.23-1.76 1.33-2.7s-.05-2.19-.33-2.77c-.33-.73 0-2.05 1.08-4.25.87-1.74 2.74-4.42 4.15-5.95 2.25-2.41 2.84-2.72 4.42-2.45 1.01.18 1.99.41 2.16.5.18.09 1.3-.15 2.51-.54 1.21-.38 2.86-.86 3.66-1.04.81-.18 2.64-.69 4.08-1.12 1.45-.44 3.5-1.17 4.56-1.63 1.66-.73 2.28-.68 4.31.35 1.48.75 3.11 1.06 4.29.81 1.05-.21 4.04-.04 6.65.4 4.23.68 5.19 1.14 7.89 3.74 2.22 2.1 4.04 3.12 6.36 3.54 2.36.44 3.89.42 5.51-.09 1.23-.39 3.29-1.38 4.57-2.2 1.7-1.1 2.67-1.36 3.65-.97.74.3 2.76.7 4.49.91 1.75.2 3.53.53 3.94.75.43.22 2.4.56 4.38.78s4.87.64 6.41.95c2 .4 3.75.33 6.1-.25 1.8-.44 4.56-.95 6.14-1.15 2.21-.27 3.19-.07 4.43.88.88.66 3.06 1.37 4.85 1.57 2.22.24 4.11.05 5.91-.59 1.45-.52 3.27-1.73 4.04-2.69.9-1.11 2.05-1.73 3.2-1.72 1 0 1.94.2 2.12.45.18.24 1.53.61 3.03.82 1.71.23 4.23-.01 6.85-.65 2.27-.56 4.56-1.01 5.11-.99.53.01 2.17-.86 3.61-1.93 2.26-1.7 2.86-1.88 4.58-1.34 1.09.34 2.85.57 3.91.52 1.05-.06 3.79.63 6.08 1.51 2.29.9 5.01 1.64 6.06 1.67 1.05.02 2.63-.24 3.53-.58.9-.33 2.64-1.32 3.87-2.18 1.25-.88 2.66-1.4 3.19-1.17.54.23 3.62.56 6.84.72 4.6.26 6.21.13 7.78-.65 1.67-.84 2.26-.88 3.83-.23 1.03.41 3 1.08 4.39 1.47 1.37.4 3.14.84 3.91 1.01s2.35.59 3.51.93c1.15.35 2.24.56 2.41.48.17-.09 1.11-.3 2.09-.47 1.53-.28 2.08.01 4.21 2.19 1.33 1.38 3.07 3.82 3.87 5.43.99 2.01 1.28 3.21.93 3.89-.28.53-.46 1.68-.39 2.54s.61 1.98 1.21 2.47c.68.57 1.15 1.83 1.25 3.34.11 1.79.59 2.93 1.82 4.24.92 1 1.69 2.14 1.72 2.54.02.4-.33 1.68-.81 2.84s-.86 2.9-.83 3.86c.02 1.01.69 2.48 1.55 3.45.85.97 1.67 2.86 1.89 4.37.21 1.49.5 3.65.66 4.82.15 1.15.27 2.52.26 3.02 0 .49-.22 1.71-.48 2.7-.39 1.44-.13 2.34 1.28 4.52.97 1.5 1.61 3.07 1.43 3.49-.17.42.11 1.92.63 3.33s.94 4.22.95 6.24c0 2.22.37 4.19.94 4.92.52.67 1.28 1.35 1.69 1.53.41.17.8 1.13.84 2.12.05.98 1.08 3.32 2.3 5.17 1.22 1.86 2.57 3.37 2.98 3.36.43-.01.85.51.94 1.14.09.64 1.13 2.49 2.31 4.13 1.19 1.61 2.11 3.45 2.02 4.08s.47 1.87 1.24 2.75c.78.87 1.71 1.57 2.06 1.55s1.85.78 3.34 1.76c1.51.95 3.41 1.68 4.2 1.63.8-.05 1.94-.62 2.53-1.26.57-.63 1.24-2.52 1.46-4.2.22-1.66.89-4.38 1.47-6.02.77-2.28.97-4.48.86-9.49-.07-3.77.11-7.1.42-7.83.33-.8.39-2.8.17-5.32-.2-2.23-.52-4.48-.75-5-.21-.53-.19-1.45.07-2.07.31-.78.28-1.98-.11-3.9-.32-1.57-.51-4.96-.43-7.83.08-3.33.34-5.36.75-5.89.35-.44.83-1.53 1.06-2.41s.41-2.47.38-3.56c-.02-1.09-.52-3.14-1.12-4.54-1.01-2.35-1.06-2.72-.54-4.47.31-1.04.53-2.87.5-4.04-.03-1.18-.52-3.36-1.09-4.84-.96-2.44-1.01-2.97-.61-6 .23-1.86.24-4.33 0-5.54-.23-1.19-1.57-4.3-3.03-6.88-2.32-3.95-2.79-5.13-2.94-7.47-.11-1.53-.65-5.16-1.22-8.08-.59-2.93-1.35-5.89-1.66-6.58s-1.4-2.1-2.42-3.13c-1.04-1.03-1.91-2.31-1.94-2.83-.02-.52-.25-2.1-.51-3.51-.4-2.2-.97-3-3.89-5.58-1.93-1.68-3.61-3.49-3.71-4.02-.11-.55-.7-1.65-1.34-2.46s-1.67-2.97-2.33-4.8c-.78-2.24-1.91-4.06-3.35-5.4-1.22-1.16-2.63-3.25-3.24-4.82-.58-1.54-1.87-3.53-2.83-4.42s-2.66-2.03-3.77-2.52c-1.11-.51-2.4-1.71-2.89-2.68-.48-.98-1.86-2.57-3.06-3.54-1.21-.99-2.98-1.8-3.94-1.79-.95-.01-2.17-.46-2.69-1.01-.53-.55-1.44-2.05-2.03-3.33-.58-1.29-2.72-3.99-4.74-6.03-2.03-2.06-5.34-5.62-7.37-7.91-2.03-2.32-4.3-4.5-5.03-4.81-.75-.31-2.86-2.35-4.71-4.58a31.2 31.2 0 0 0-7.77-6.86c-2.41-1.52-5.5-3.2-6.87-3.71-1.38-.51-3.64-1.46-5.02-2.12-1.38-.65-3.34-2.34-4.36-3.77-1.01-1.44-2.16-2.65-2.55-2.68-.4-.03-1.83-2.03-3.18-4.48-1.34-2.47-3.19-5.22-4.13-6.08-.94-.87-3.32-1.63-5.34-1.69-3.6-.07-3.7-.14-6.67-5.19-2.37-4.2-3.26-5.19-4.62-5.01-1.34.18-2.14-.71-4.05-4.6-1.92-4.07-2.64-4.9-4.33-4.9-1.4.02-2.44.92-3.37 2.87-1.35 2.75-1.37 2.76-2.08.47-.4-1.27-1.98-3.47-3.52-4.86l-2.76-2.51-4.82 5.56c-4.32-3.67-5.38-3.83-7.64-2.84-1.58.68-3.69.94-4.7.56-1.23-.43-2.61-.07-4.19 1.12Z"/>', "fauxhawk-fade": '<defs><linearGradient id="a" x1="200" x2="200" y1="100" y2="310" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="rgba(0,0,0,.25)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></linearGradient></defs><g style="display:inline"><path d="M60 310H50v-10c0-140 50-200 150-200s150 60 150 200v10h-10v-20c0-5-10-20-15-25s-5-55-15-65c-40-40-56.429-38.095-106.429-38.095S130 160 90 200c-10 10-10 60-15 65s-15 20-15 25z" style="display:inline;opacity:1;fill:url(#a);stroke:none;stroke-width:1;stroke-miterlimit:4;stroke-dasharray:none"/></g><path fill="$[hairColor]" stroke="#000" stroke-width="4.001" d="M186.574 63.308c-1.38.914-3.048 2.224-3.706 2.902-.658.697-2.644 2.11-4.428 3.137-1.795 1.036-4.004 2.996-4.928 4.352-.913 1.347-2.761 3.024-4.12 3.74-1.36.716-4.378 3.134-6.98 4.84-2.633 1.695-3.698 3.69-4.77 5.047-1.083 1.338-1.985 2.085-3.313 2.952-1.316.848-2.349 2.437-2.349 2.437-.547.603-3.464.794-5.216 1.906s-2.509 3.225-3.475 3.668c-.956.443-2.931 1.762-4.408 2.92-1.476 1.15-2.994 2.139-3.366 2.205-.361.066-1.827 1.074-3.25 2.232-1.423 1.14-2.75 2.101-2.93 2.13-.192.028-2.04 1.271-4.121 2.74 1.206.294-4.29 2.363-5.437 3.465-1.147 1.093-3.027 2.11-3.61 3.166-1.02 1.79-2.04 1.624-5.566 1.972-3.165.358-2.247 2.16-4.87 3.988-2.103 1.46-3.654 2.458-4.302 3.89-.52 1.159-2.102 4.032-3.515 6.378-2.188 3.664-1.961 5.05-8.206 10.202-3.94 3.231-2.727 4.186-4.691 5.76-2.56 2.043-3.919 3.617-4.832 5.586-.69 1.507-1.53 5.237-2.4 7.385s-1.688 4.296-1.837 4.786c-.138.49-1.71 2.091-3.473 3.56-2.57 2.186-3.207 3.072-3.59 4.975-.244 1.272-.456 2.694-.477 3.165-.01.462-.212 2.012-1.327 3.077-13.917 26.93.055 20.434 20.174 19.793 6.615-2.296 23.167-11.049 33.226-13.355 24.884-5.704 49.903-4.276 77.7-4.133 25.588.131 50.833-.518 75.14 4.693 13.99 2.998 30.483 11.738 39.346 13.955 20.81.15 27.744 1.091 26.427-2.908-.116-1.442-1.2-5.16-1.805-7.91-.606-2.678-1.04-2.932-2.061-6.347-.209-.699-1.487-1.979-2.57-2.95-1.104-.97-2.028-2.175-2.06-2.665-.021-.49-.266-1.978-.542-3.307-.425-2.072-1.476-2.677-4.577-5.108-2.05-1.582-.9-5.269-1.007-5.768-.116-.518-.743-1.554-1.423-2.317s-1.773-2.798-2.474-4.522c-.828-2.11-2.028-3.825-3.558-5.087-1.295-1.093-2.793-3.062-3.44-4.541-.616-1.45-.945-3.772-1.964-4.61s.385-.414-.794-.876c-1.179-.48-2.548-1.61-3.069-2.524-.51-.924-1.975-2.421-3.25-3.335l-1.23-2.44c-.562-.518-1.529-1.93-2.155-3.137-.616-1.215-2.889-3.759-5.034-5.68-2.156-1.941-2.69-5.195-4.846-7.353-2.156-2.185-4.567-4.239-5.342-4.53-.796-.293-3.037-2.215-5.002-4.316-2.368-2.58-1.744-4.223-4.899-5.966-2.559-1.432-5.84-3.015-7.295-3.495-1.466-.48-3.122-1.97-4.587-2.593-1.466-.612-3.696-1.906-4.78-3.253-1.072-1.357-2.888-2.2-3.303-2.228-.424-.028-1.943-1.912-3.377-4.22-1.423-2.327-3.387-4.918-4.386-5.728-.998-.82-3.525-1.535-5.67-1.592-3.824-.066-3.93-.132-7.084-4.889-2.517-3.957-3.462-4.89-4.906-4.72-1.423.17-2.273-.669-4.301-4.333-2.04-3.834-2.804-4.616-4.599-4.616-1.486.019-2.59.866-3.578 2.703-1.434 2.591-1.455 2.6-2.21.443-.424-1.196-2.102-3.269-3.738-4.578l-3.526-2.067c-3.753 1.148-3.364 2.987-4.97 4.494-4.587-3.458-5.267-3.162-7.667-2.23-1.678.641-3.918.886-4.991.528-1.306-.405-2.772-.066-4.45 1.055z"/>', "female1": '<g fill="$[hairColor]" stroke="#000" stroke-width="4"><path d="M84.6 349.3c-2.9-2.7-5.7-5.4-8.7-8-19.6-16.4-25.8-36.4-20.6-59.4 1.4-6.3 2.3-12.7 4.2-18.8 1-2.4 3.1-4.5 5.9-5.6 5.1-1.7 6.9.1 7.5 4.8 3.4 26.2 3 52.9 10.4 78.8.7 2.6 1.5 5.2 2.3 7.8zM78.4 337c-9.2-20-9.1-41.4-13.2-62.2h-1.3l-3.3 24.5c-2.5-5.8.8-26.7 5.5-30.9 2.5 16 5 31.5 7.4 46.9.8-.5 1-1 1-1.3-1.1-17.2-2.2-34.5-3.4-51.8-.1-1-.7-2.6-1.4-2.8-1.3-.3-3.4-.2-4.2.5-1.7 1.7-3.6 3.6-4.1 5.7-1.3 5.2-1.2 10.8-2.8 15.8-2.7 8.6-2.2 17-.8 25.5 2.1 12.1 9.5 22.9 20.6 30.1z"/><path d="M78.4 337c-11.2-7.2-18.6-17.9-20.5-30-1.5-8.5-1.9-17 .8-25.5 1.6-5.2 1.5-10.6 2.8-15.8.5-2.1 2.4-4 4.1-5.7.8-.7 2.9-.9 4.2-.5.7.2 1.3 1.8 1.4 2.8 1.2 17.3 2.3 34.5 3.4 51.8 0 .6-.4 1.1-1 1.3-2.4-15.5-4.9-30.9-7.4-46.9-4.7 4.2-8 25-5.5 30.9l3.2-24.5h1.3c4.1 20.6 4 42 13.2 62.1z"/></g><g fill="$[hairColor]" stroke="#000" stroke-width="4"><path d="M378.1 263.2c-8.6-27.1-18.2-53.9-27.4-80.9-6.7-20-19.4-38.5-36.9-53.7-15.5-13.6-32.6-25.6-52.1-35.3-12.5-6.1-25.3-11.3-40.7-10.8-12.4.4-24.9.3-37.3 0-11.3-.4-22.6 1.7-32.6 5.9-16.5 7-31.6 15.8-45 26-10.2 7.7-20.5 15.5-28.9 24.5-12.5 13.6-20.9 29-27.1 45.3-15.8 41.1-30.9 82.4-35.8 125.4-1.2 10.3-2.8 20.8 2.4 30.9 2.2 4.5 4.8 8.9 7 13.4 1.6 3 3.8 6.2 4.1 9.3.5 4.3 2.6 7 7 9.5 11.5 6.5 22.3 13.7 33.9 20 5.4 3 8.8 6.5 11.7 11 6.4 9.9 14.5 19.3 24.2 27.4 1.3.9 2.8 1.7 4.2 2.4-2.7-6.1-5.7-11.5-7.5-17.1-2-5.8-2.9-11.9-4.3-17.8-.3-1-.7-2.7-1.2-4.8-10.7-44.8-7.3-81-5.7-89.3 2.7-14 5.4-27.9 8.9-41.8 2.2-8.6 5.6-16.9 8.5-25.3 4.5.7 8 1.1 11.6 1.8 2.8.6 5.4 1.4 7.9 2.4 4 1.7 7.7 4.5 12 5.1 18.7 2.8 37.4 4.9 56.9 7.3 1.8-7.8 3.4-14.8 5.3-22.2 1.7 7.9 3.2 14.9 4.7 21.7.8.2 1.5.3 2.3.3 13.5-1.2 26.9-2.2 40.3-4 7.8-1.1 16.5-2.4 22.9-5.8 7.2-3.9 14.8-4.3 22.6-6.3.6 1.7 1.2 3 1.7 4.3 8 21.1 13.5 43 16.4 65.1 4.9 37-2.3 67.3-6.4 87.2q-.6 2.7-.9 4.2c-3.5 12.3-3.1 24.6-12.3 35.1 1.7-.2 3.4-1 4.5-2 8-8.9 16.3-17.6 23.6-26.8 3.7-4.7 7.2-8.9 13.2-12 12.9-7 25.1-14.8 37.5-22.3.8-.7 1.2-1.5 1.3-2.4.6-6.9 5.1-12.5 8-18.7 3.2-6.9 7.5-14.2 7.6-21.4.4-22-3.4-43.6-10.1-64.8zM26.4 351.6l-1.1.3c-.6-1.1-1.3-2.2-2-3.3-9.4-15.3-9.1-31.4-6.2-47.8 6.2-35.8 17.6-70.6 30.7-105 3.6-9.3 7.4-18.5 11.2-27.8-16.2 60.7-34.8 121.1-32.6 183.6zm74.5 71.2-1.9.4c-3.7-4.6-7.8-9.2-11.4-14-6.8-9.3-14.1-18.5-20.1-28.2-10.7-17.2-12.3-35.9-11.1-54.8 1.3-20.4 9.5-39.5 16.1-58.8 3.7-10.7 7.5-21.3 11.3-32 .6-1.6 1.3-3.1 2-4.9l20.5 6.6c-27.4 61.3-25.8 123.4-5.4 185.7zm203.5-1.8c-.8.9-1.7 1.5-2.9 1.9 19.3-62.3 21.4-124.3-5.7-185.9l20.8-6.6c4.1 11.6 8.4 22.9 12.1 34.4 5.2 16.6 10.6 33.3 14.9 50.1 3.5 14.4 3.4 29.2-.4 43.4-2.1 8.2-4.8 16.8-9.7 24.1-8.7 13.3-19.3 25.8-29.1 38.6zm66.6-54.7q-.6 1.5-2.1 2.4c-4.1 2.7-8.3 5.5-12.7 8.1-8.2 4.9-16.4 9.6-25.5 14 1.8-2.8 3.8-5.5 5.4-8.4 2.3-4.1 5.2-8 6.4-12.2 6-21.4 7.2-43 .9-64.2-7.3-24-15.8-47.8-24-71.6-1.1-3.3-1.3-5 3.1-6.5 5.4-1.9 5.6-3.6 4.1-9.9-3.8-15.4-12-29.2-21.8-42.6-11.4-15.5-24.5-29.8-44.1-39.2-15.1-7.2-30.8-14-48.5-16.4-13.2-1.8-26.8-.6-39 3.6-.5.3-.9.6-1.3 1 6.9-1.2 13.9-2.9 20.9-3.6 13-1.3 25.7-.5 37.6 4.8 11.3 4.8 23.3 8.6 33.8 14.2 20.4 10.8 33.1 27.1 44.8 43.8 7.8 11.2 12.1 23.5 16.1 35.9.4 1.7.7 3.5.8 5.2-10.6 3.1-21.1 6.2-31.6 9.3-3.4.9-6.6 2.3-10 3.2-3.9 1-6-.3-7-3.6-6.1-19.3-14.7-38.2-25.7-56-1.9-3-4-6-6.3-8.9 5.6 10.5 11.8 20.8 16.6 31.6 5.2 11.9 9.1 24.2 13.6 36.3 1 2.7-1.6 3.6-3.7 4.6-8.4 4.1-17.8 6.1-27.6 6.9-11.5.9-22.9 1.8-34.3 2.6-1.1 0-2.1 0-3.1-.2-1.8-13.5-3.8-26.9-5.6-40.4h-.7l-5.4 40.6c-8.9-.6-17.2-1-25.6-1.7-13.1-1.1-26.4-1.7-38.2-7.4-4-1.9-5.3-3.5-4.3-7.5 4.9-19.5 14.2-37.8 24-56 1.7-3.1 3.9-6.2 5.3-9.6-1.1 1.1-2 2.3-2.8 3.4-12.2 18.8-21.8 38.7-28.6 59.2-2.3 6.8-4.6 7.7-12.7 4.8-3.8-1.3-7.5-2.5-11.3-3.7-7.6-2.7-15.3-5.1-22.8-7.9-1-.5-1.8-2.5-1.5-3.6 3.7-15.6 10.7-30.5 20.9-44.1 11.7-15.4 24.7-29.9 44.3-39.6 8.4-4.2 17.8-7.3 26.7-11.1 1.3-.6 2.5-1.3 3.7-2.1-25.2 7-46.8 18.3-62.8 36-12.4 13.5-22.3 28.1-29.5 43.7-2.5 5.5-3.8 11.3-5.5 17-1 3.3.4 5.7 4.4 7.1 1.6.4 3.2 1.2 4.9 1.9-2.7 7.4-5.5 14.5-8 21.7-5.2 14.6-10.7 29.2-15.4 44.1-8.3 26-8.8 52.3-.3 78.4 1.7 5.4 6.4 10 9.7 14.9.4.6.7 1.2 1.6 2.9-2.7-1.4-4.4-2.3-5.9-3.2-9.9-5.9-19.9-11.8-29.9-17.7-3.7-2.2-5.4-4.8-5.7-8.6-3.5-38.1 1.2-75.8 10.5-113.2 5.2-21.1 11.4-42.3 16.5-63.2 2.7-11.4 6.4-22.5 12.5-33.1 7.1-12.2 18.4-21.6 30-30.6 18-14 37.2-26.6 60.8-34.1 5.2-1.8 10.6-2.7 16.2-2.9 16.2-.3 32.5 0 48.7 0 12.3 0 22.8 4.6 32.9 9.4 26 12.2 48.6 28.4 66.6 47.8 9.4 10.4 14.7 22.4 18 35.1 7.5 29.6 15.5 59 22.4 88.5 6.9 29.1 7.7 58.6 8.1 88.1 0 4.2-1.2 8.3-2 12.5zm6.4-15.7c-.1.1-.6.2-1.9.5 1.2-62.8-16.1-123.3-32.9-184.2 2 5.3 4.2 10.6 6.1 15.9 6.3 16.8 12.9 33.5 18.5 50.5 9.5 28.5 17.6 57.3 19.6 86.8.8 10.9-4.1 20.8-9.4 30.5z"/><path d="M172.4 123.8c-25.4 7-46.9 18.3-62.8 35.9-12.3 13.4-22.2 28.1-29.5 43.7-2.4 5.4-3.8 11.4-5.5 17-1 3.3.4 5.7 4.4 7.1 1.6.6 3.1 1.2 4.9 1.9-2.8 7.3-5.4 14.5-8 21.7-5.2 14.7-10.8 29.4-15.4 44.1-8.2 26.1-8.8 52.4-.3 78.4 1.7 5.3 6.4 9.9 9.7 14.9.3.6.6 1.1 1.6 2.9-2.8-1.6-4.4-2.4-5.9-3.2-10-5.9-19.9-11.9-29.9-17.7-3.8-2.2-5.4-4.7-5.7-8.6-3.5-38.2 1.2-75.9 10.5-113.3 5.3-21.2 11.4-42.3 16.5-63.6 2.8-11.5 6.4-22.6 12.5-33.1 7-12.1 18.4-21.4 30-30.6 17.9-13.9 37.2-26.5 60.8-34.1 5.2-1.7 10.6-2.6 16.2-2.9 16.2-.3 32.4-.1 48.7 0 12.3 0 22.8 4.6 32.9 9.4 26 12.2 48.5 28.4 66.5 47.8 9.6 10.3 14.9 22.5 18 35.1 7.5 29.5 15.5 58.8 22.4 88.5 6.7 29.1 7.6 58.6 8.1 88.1.1 4.2-1.1 8.3-2 12.5q-.6 1.5-2.1 2.4c-4.2 2.8-8.4 5.5-12.7 8.1-8.2 4.9-16.4 9.6-25.5 14 1.8-2.8 3.8-5.5 5.4-8.4 2.3-4 5.2-7.9 6.4-12.2 6-21.2 7.2-42.8.9-64.2-7.1-24-15.7-47.7-24-71.6-1.1-3.1-1.3-5 3.1-6.5 5.4-1.8 5.6-3.6 4.1-9.9-3.8-15.4-12-29.3-21.8-42.6-11.3-15.5-24.5-29.8-44.1-39.2-15.2-7.3-30.9-14-48.5-16.4-13.2-1.8-26.7-.5-39 3.7-.5.2-.9.6-1.3 1z"/><path d="M172.1 123.9c6.9-1.2 13.9-2.9 20.9-3.6 13.1-1.3 25.7-.5 37.6 4.8 11.1 4.9 23.3 8.7 33.8 14.2 20.3 10.8 33 27.1 44.8 43.8 7.9 11.4 12.1 23.5 16.1 35.9.4 1.7.6 3.4.8 5.2-10.5 3.1-21.1 6.1-31.6 9.3-3.4 1-6.5 2.4-10 3.2-4 1.1-6-.2-7-3.6-6.1-19.3-14.7-38-25.7-56-1.9-3-4-6-6.3-8.9 5.6 10.5 11.8 20.9 16.6 31.6 5.2 11.9 9.1 24.1 13.6 36.3 1 2.8-1.5 3.6-3.7 4.6-8.5 4.2-17.8 6.1-27.6 6.9-11.4.9-22.8 1.7-34.3 2.6-1 0-2-.1-3.1-.2-1.9-13.5-3.8-27-5.6-40.4h-.8l-5.5 40.6c-8.8-.6-17.2-.9-25.6-1.7-13.2-1.1-26.4-1.7-38.2-7.4-4-1.8-5.3-3.5-4.3-7.5 4.9-19.6 14.2-37.9 24-56 1.7-3.1 3.9-6.2 5.3-9.6-1 1-1.9 2.2-2.8 3.4-12.1 18.8-21.7 38.7-28.6 59.2-2.2 6.7-4.7 7.7-12.7 4.8-3.7-1.3-7.5-2.4-11.3-3.7-7.6-2.5-15.3-5-22.8-7.9-1-.4-1.8-2.4-1.5-3.6 3.8-15.6 10.9-30.5 21.1-44.1 11.6-15.5 24.7-29.9 44.3-39.6 8.6-4.2 17.8-7.4 26.7-11.1 1.3-.6 2.5-1.4 3.8-2.1zM295.8 237l20.7-6.8c4.1 11.7 8.5 23.2 12.1 34.5 5.3 16.6 10.6 33.3 14.9 50.1 3.5 14.3 3.4 29.1-.4 43.4-2 8.2-4.9 16.8-9.7 24.1-8.8 13.2-19.3 25.8-29.1 38.6-.7.8-1.6 1.6-2.9 1.9 19.4-62.1 21.6-124.1-5.6-185.8zM99 423.2c-3.8-4.6-7.9-9.1-11.4-13.9-6.9-9.3-14.1-18.5-20.1-28.2-10.7-17.3-12.3-35.8-11.1-54.9 1.3-20.4 9.5-39.5 16.1-58.9 3.7-10.7 7.5-21.3 11.3-32 .6-1.6 1.2-3.1 2-4.9l20.5 6.7c-27.4 61.3-25.7 123.3-5.4 185.7zM59 168c-16.1 60.8-34.7 121.1-32.5 183.8l-1.1.3c-.7-1.1-1.4-2.2-2-3.3-9.4-15.3-9.1-31.5-6.2-47.8 6.2-35.8 17.6-70.5 30.7-105 3.4-9.5 7.3-18.7 11.1-28zm316.5 183.1c1.2-62.9-16.1-123.5-32.7-184.2 2 5.3 4.2 10.6 6.1 15.9 6.2 16.9 12.8 33.6 18.5 50.5 9.5 28.5 17.4 57.3 19.6 86.8.8 10.9-4.1 20.7-9.4 30.5-.3.3-.7.3-2.1.5z"/></g>', "female10": '<g fill="$[hairColor]" stroke="#000" stroke-width="4"><path d="M151 122.5c-.7-4-3.3-16.3-13-22.2-10.4-6.3-22.5-1.3-33 3.2-17.6 7.4-28.4 19-40 31.7-2.5 2.8-13.6 15-25 33.8-5.7 9.3-13 21.5-19 39-5.5 15.9-7.6 29.6-9 39-1.5 10.2-.9 10.3-3 26.4-2.3 17.8-3.4 26.6-6 35.9-4.2 15.2-6.8 14.2-13 32.7-4 12-7.3 22.1-8 35.9-.8 16.7 2.8 29.4 5 36.9 2.9 10 6.9 23.8 18 36.9 8.8 10.4 18.4 16.1 27 21.1 10.8 6.3 15.5 6.9 29 15.8 5.7 3.8 8.3 6 9 5.3 1.7-1.8-13.5-19.4-32-47.5-1-1.5-23.2-35.3-20-38 1.3-1.2 5.9 4.6 16 8.4 4.3 1.7 14.8 6.2 17 3.2 2.9-3.9-12-13.7-17-34.8-2.2-9.6-1.7-18.3-1-30.6.3-5.6.8-13.5 3-23.2 3.6-16.3 9.6-26.8 13-33.8 16.2-33 3.6-46.3 18-77 3.1-6.5 5.7-10.3 31-39 13.1-14.8 31-35 53-59.1z"/><path d="M128 167.9c1.2 2.2-18.3 11.8-39 36.9-8.8 10.6-15.6 19.2-19 32.7-3.6 14.6-1.2 27 1 38 2.4 12.1 4.3 12.6 14 41.1 8.2 24.2 9.5 31.7 10 34.8 2.8 17.7 1.3 30 1 32.7-.8 6.1-2.5 12.2-6 24.3-3.5 12.3-5.5 16.4-9 20-4.1 4.2-10.7 8.3-13 6.3-2.8-2.4 4.1-11.3 5-28.5.2-4.3-.2-8.5-1-16.9-1.5-15.2-2.2-22.7-5-29.5-2.5-6.2-3.8-5.5-18-23.2-14.5-18.1-16.2-22.7-17-25.3-2.1-6.8-1.7-13-1-25.3 1.1-18.6 4.9-32.3 6-35.9 3.1-10.5 5.9-20 13-30.6 5.8-8.5 12.3-14 18-19 5.4-4.7 10.8-8.7 17-12.7 18.7-11.9 41.7-22.3 43-19.9zm198 27.4c8.5 30.6 18.5 53.9 26 69.6 9.7 20.1 31.6 61.3 36 69.6 11.4 21.4 13.9 25.6 16 34.8 5.1 22.1.8 41.1-4 62.3-1 4.3-5.7 24.5-17 49.6-6 13.2-14.1 31.3-29 51.7-6.5 8.9-15.5 19.9-23 36.9-4.3 9.7-6 16.7-5 24.3 1.2 9.1 5.7 14.2 4 15.8-2.1 2.1-12.4-3.8-20-12.7-9.7-11.2-9.7-20.7-15-21.1-4.7-.4-9.1 6.8-14 14.8-5.4 8.8-4.5 14.4-7 14.8-4.2.6-9.3-13.5-14-26.4-5.3-14.6-8-22.1-8-31.7 0-6.5 1.3-12.2 4-23.2 3.4-14.1 5-21.5 9-30.6 4.9-11.1 7.4-11.3 16-27.4 3.9-7.4 5.7-11.7 10-21.1 13.2-29.2 15.8-31.9 21-44.3 9.7-23.1 13.2-42.8 15-53.8 2.8-16.7 3.1-29.3 2-70.7-.6-22-1.5-49.4-3-81.2z"/><path d="M99 153.1c3.8-23.9 32.9-38.1 50-46.4 19.9-9.7 42-20.5 73-17.9 10.8.9 48.7 5.5 77 36.9 15.8 17.5 21.9 35.8 31 63.3 4 12.1 10.7 32.1 13 59.1 1.4 16 .3 23.3 3 45.4 2 16.3 4.7 29 6 34.8 1.8 8.2 5.6 24.8 13 45.4 7.3 20.2 10.5 23.5 11 34.8.5 12.6-3 22.7-5 28.5-4.2 12.2-9.9 20-16 28.5-7 9.6-12.3 17-15 15.8-4-1.8 5.8-18.9 2-44.3-2.7-17.8-9.1-20.1-11-41.1-.2-1.8-.5-6-2-6.3-3.7-.8-5.4 23.2-22 36.9-4.9 4.1-11.6 6.6-25 11.6-1.3.5-10 3.7-22 5.3-5.7.7-8.5 1.1-9 0-1.6-3.5 21.4-11.7 36-34.8 4.3-6.8 7.2-15.1 13-31.7 5.9-16.9 6.8-23.7 7-28.5.3-5.7-.1-12.7-3-24.3-3.1-12.5-7.6-23.8-20-47.5-12-22.9-18-34.3-26-44.3-6.5-8.1-16.8-20.7-31-27.4-.6-.3.1.1-21-7.4-5.3-1.9-7.4-2.6-10-2.1-7.9 1.5-7.9 13.2-14 17.9-5.8 4.5-17.5-1.3-40-11.6-10.1-4.6-15.6-7.8-20-10.6-11.2-7-17.5-11.1-21-19-3.7-8.3-2.4-16.4-2-19z"/><path d="M297 190.1c.5-1.4-21.9-16.2-52-20-18.4-2.4-32.3.3-41 2.1-17.1 3.5-24.2 8.4-27 10.6-8 6.1-13.3 14.7-14 15.8-2.7 4.3-4 6.5-4 7.4.2 3.1 9.1 7.5 17 5.3 7-2 6.9-9.5 14-16.9 5.6-5.8 11.5-7.6 21-10.6 14.6-4.6 27.8-4.9 38-4.2 29.3 1.7 47.5 11.7 48 10.5z"/><path d="M261 145.7c-9-5.1-25.1-12.5-46-12.7-6.4 0-20.3 0-36 7.4-5.5 2.6-15.3 7.3-24 17.9-4.3 5.2-9.7 11.8-11 22.2-1.5 12.2 6.2 19.9 4 22.2-3.3 3.3-21.3-3.6-28-16.9-11.8-23.6 11.7-68.9 42-87.6 35.7-21.9 87.9-11.1 131 26.4"/></g>', "female11": '<g fill="$[hairColor]" stroke="#000" stroke-width="4"><path d="M335.4 102c11.9 11.5 18.7 25.2 21.9 40.1 1.6 7.3 1.9 14.8 2.3 22.3.9 14.8 1.3 29.6 2.5 44.4.4 4.1 3.5 8 4.7 12.1 5.7 20.8 5.6 41.6.7 62.5-4.2 18-8.8 35.9-13 53.8-1.2 5.2-1.9 10.5-2.7 15.8-1.4 9.6-7.1 17.7-12.1 26.1-.7 1.1-2.5 1.7-3.7 2.6-.9-1.2-2.7-2.3-2.8-3.5-.3-5.8-.1-11.6.5-17.4 2.7-23.1 3.3-46.2-.4-69.3-.4-2-1.4-3.9-1.2-5.9s.7-4.2 2.1-5.5c4.3-4.2 4-9 2.8-13.7-4.3-17.3-13.9-32.5-26.5-46.3-7.2-7.9-16.7-13.1-29.2-13.4-5.1-.1-10.3-1.8-15.4-2.7-.4-.1-.8-.4-1.1-.3-6.9 1.9-10.2-3.4-14.9-5.7-11.4-5.5-24.2-8.6-37.3-8.9-9.7-.2-19.4.9-29.1 1.3-5.1.2-10.6-.5-15.4.6-9.6 2.3-19.5 4-27.4 10-2.2 1.7-6 2.2-9.2 2.8-8.3 1.5-17 2.1-25 4.3-5.7 1.6-10.8 4.4-14.8 8.2-6.7 6.6-11.3 14.6-17.7 21.4-9.6 10-11.2 22.4-16.5 33.8-4.8 10.4-2.7 20.4-1.5 30.8 2.2 18.4 3.7 36.8 5.8 55.2.8 6.6 2.5 13.1 3.6 19.7.2 1.7.2 3.5 0 5.2-.7.2-1.3.4-2 .6-1.3-1.6-2.4-3.2-3.4-4.9-8.1-17.4-14.7-35-18.1-53.6-2.5-13.8-6.1-27.5-10.7-40.9-5.6-16.6-3.6-33-1.5-49.6.8-6.4 1.5-12.6.1-19.2-1.3-6.2-.1-12.9.8-19.4 2.5-17.4 5-34.7 8.2-52 1.4-6.6 3.3-13 5.8-19.3 1.2-3 3.6-5.6 5.6-8.4l1.8.6c-2.6 8.8-5.1 17.6-7.7 26.3.5.1.9.3 1.5.4 3.6-8.2 8.1-16.2 10.5-24.6 4.1-13.7 11-25.6 23.2-35.1 1.1-.8 2.3-1.5 5-3.3-1.9 8.2-3.4 15-4.9 21.8.6.2 1.2.4 1.9.6 3.4-6.6 7.1-13.1 9.9-19.9 1.4-3.4 2.8-5.3 7.1-4.8 4.1.6 5.8-.9 6.7-4.4 1-4.4 2.9-8.6 5.5-12.5v5.7c25.4-6 51.6-7.7 77.5-9.7 7.4-.6 14.9 1.6 22.4 2.2 6 .4 12 .3 18 .4 16.8.2 33.7-1 49.7 5.6 8.8 3.6 13.9 9.9 20 15.7 2.3 2.2 4.4 4.4 6.5 6.7.6-.2 1.3-.3 1.9-.5-.7-5.9-1.3-11.7-2-17.6.4 0 .8-.1 1.2-.2 1.5 5 3 10.1 4.4 15.1.8 3 2 4.5 6.4 5 8.9 1 14.4 6.6 18.8 12.9-6.2-5.4-12.7-10.2-22.4-11.4.6 2.7.9 4.6 1.4 6.5-1.4-2.5-2.8-5.1-4.4-8.2-5.4 41.2-14.5 80.3-54.2 108.7 2.5.6 4.2.6 5.4-.2 6.5-4.1 12.6-8.9 19.5-12.5 18.8-9.6 28.7-24.6 35.1-41.5 2.7-7.1 3.2-15.1 2.8-22.6-.4-8.1-2.9-16-4.6-24 6.4 15.3 10.2 30.8 4.1 46.8-6.8 17.8-18.4 33-35.8 44.5-6.2 4.1-13 7.4-20.3 11.5 16.3 5.3 34.3 2.4 46.1 14.5q2.7-1.5 5.1-3.3c8.5-8.2 17.9-15.9 25.3-24.7 16-18.7 23.6-39 10.3-61.5-3-5.2-6.1-10.4-9.2-15.6-1.2-2.3-2.8-4.7-4.3-7.1zm-155 44.2c-3.3 11.9-5.8 23.9-4.9 37.1 5.4-4.5 10.5-8 11-14.2.8-10.5 7.5-18.7 14.2-26.9 4.6-5.6 9.6-10.9 13.5-16.9 13-19.7 15.3-39.6.5-59.5-2.6-3.5-5.6-6-10.5-6-10.6 0-21.4-.4-31.9.5-15.6 1.3-31.2 3.2-46.6 5.7-5.5.9-12.5 3.3-15.2 7-3.6 5.1-4.9 12-5 18.1-.2 21.8 5.5 42.6 18.3 61.7 8.1 12 16.1 23.9 28.2 33.4 4 3.1 7.8 4.1 12.3 1.1-5.8-21.9 4.7-45.8 21.2-47.6-1.6 1.9-3 3.6-4.6 5.3-1.5.7-3.4 1.2-4.6 2.2-8.8 8.5-12.3 18.7-12 29.9.1 3.3.9 6.6 1.4 9.8 5.3.3 6.5-2 6.8-4.9.2-3.3-.2-6.7.5-9.9 2.4-8.7 5-17.3 7.4-25.9zM215 61.8c2.1 3.3 3 4.9 4.1 6.4 9 13.8 11.6 28.5 4.9 43.3-4.2 9.3-10.5 18-16.5 26.8-4.3 6.3-9.8 12-13.9 18.4-2.3 3.6-3.2 7.9-4.7 11.9.5.2 1.1.4 1.5.6 10.9-10.9 22.4-20.9 38.3-26.6-15.6 12.5-28.4 26.8-40.3 42.3 6.8 0 14.6.7 19-2.2 19.3-12.6 37.7-26.2 56.3-39.7 13.7-10.2 24.8-22.7 32.6-36.7 8.6-15.1 8.3-14.8-3.5-28-9.6-10.6-22.1-15.7-37-16.4-13-.6-26.1-.1-40.8-.1zM255.3 195c14.5-12.9 30.2-26.2 37.5-45s14.9-47.6 13.5-55.8c-.4.6-.8 1.2-1.2 1.9-7.3 18.6-20.2 35.1-37.5 48-16.9 12.5-34.3 24.5-51.5 36.8-1.5 1.1-3 2.2-3.6 2.7 13.9 3.7 27.9 7.4 42.8 11.4zm-120.5 5.4c-1.6-1.1-3.2-2.3-4.7-3.6-5.6-5.9-13.2-11.1-16.3-17.9-10.6-22.8-17.9-46.5-15.2-71.5.9-9.1 2.8-18 4.4-27.4-3.2.3-6.3-2-8.5 2.6-4 8.8-8.7 17.4-14.1 25.6-3.5 5-5.3 10.7-5.1 16.5.9 27.3 16.5 49.5 33.7 71.1 4.8 6 11.1 8.5 19.5 5.5 1.3-.6 3.2-.5 6.3-.9zm-23 2.7c-13.5-11.9-22.1-27.3-30-42.8-4.8-9.3-7.4-19.6-9.5-29.7-1.5-7.4-1.6-15.1 1.5-22.6 2.6-5.9 3.6-12.4 5.6-19.5-1 .3-1.9.7-2.8 1.2q-1.65 1.5-3 3c-8.8 9.4-13 20.2-15.2 31.9-3.3 17.2-1.4 34 6.5 49.8 6.2 12.2 14.4 23.6 21.8 35.3.8 1.1 1.7 2.2 2.7 3.2 7.9-3.5 15.1-6.7 22.4-9.8zm223.7 174.3 2.5.3c2.7-7.2 6.1-14.3 7.9-21.7 4.6-17.9 7.8-36 12.5-53.8 5.3-20.4 9.9-40.8 8.3-61.8-.6-7.4-2-14.8-3-22.2-.6.1-1.1.1-1.6.2v2.5c.6 23.4-4.4 45.1-25.6 61.9-1.2.9-1.5 3.2-1.3 4.8.6 5.3 1.8 10.5 2.3 15.8 2.3 21.6.8 43.2-2 64.8-.4 3.1 0 6.2 0 9.2zM85.3 216.2c-21-11.5-41.4-23.4-46.1-46.7-2.2 10.1-3.6 20.1-5.7 30-3.4 16.4 2.8 29.1 18.9 38.3 2.7 1.6 5.3 3.5 7.8 5.2 1.5.8 3.1 1.6 4.7 2.2 6.9-9.9 13.5-19.2 20.4-29zm16.5-121.9c-.8 7.1-2.1 14.2-2.2 21.3-.4 21 6.7 40.8 14.7 60.3 3.7 8.9 11.4 15.4 20.1 21 1.3.8 4.1 1.2 5.4.6 5.1-2.2 9.9-4.9 14.5-7.3-30.4-26.7-48.7-58.2-52.5-95.9zm255.8 86h-1.2c-.4.7-.8 1.5-1.1 2.3-3.2 20-10.2 38.6-25.1 54.6-.7.8-1.3 2.3-.8 3.1 4.3 9.7 8.9 19.3 13.7 29.3 1.6-2.3 4.2-4.5 5.3-7.2 3.4-9.8 8.2-19.7 9-29.7 1.2-17.4.1-34.9.2-52.4zM58.3 365.1c.5-.1.9-.2 1.3-.3-.7-5.3-1.5-10.5-2-15.8-1.8-18.4-3-36.8-5-55.2-.6-5.9-1.5-12.4-4.8-17.4-6-9-10.2-18.3-11.4-28.5-.5-4-.9-8.1-1.4-12.1-2.6 13.7-3.9 27.4-.1 41 7 25.8 13.8 51.5 20.7 77.3 1 3.7 1.8 7.4 2.7 11zm297.4-198.4c-7.9 21-26.3 35.1-43.8 49.9 5 6.6 10.2 13.2 14.7 19.2 18.9-20.2 24.5-44.4 29.1-69.1zM53.2 134.9c-7.4 15.3-13.3 29.3-6.5 44.7 4.7 10.6 26.4 28.5 36.2 30-6-9.6-11.9-18.9-17.6-28.3-4.6-7.5-9-15.1-9.8-23.8-.8-7.1-1.5-14.1-2.3-22.6zm-11.9 99.9c-2.6 8.8 2.7 31.6 10 36.9 2.9-8 6-16 8.9-24.1-6.1-4.2-12.3-8.4-18.9-12.8zm158.8-70.6c-7.1 6.8-14.2 13.5-21.6 20.5 5.3.4 10-4.1 21.6-20.5z"/><path d="M181.2 145c1.5-1.7 2.9-3.4 4.6-5.3-16.5 1.9-27.1 25.8-21.2 47.6-4.6 3-8.4 2-12.3-1.1-12.1-9.5-20.2-21.4-28.2-33.4-12.8-19.1-18.6-39.8-18.3-61.7.1-6.1 1.4-13 5-18.1 2.6-3.7 9.6-6.1 15.2-7 15.4-2.5 31-4.4 46.6-5.7 10.5-.9 21.2-.5 31.9-.5 4.9 0 7.9 2.5 10.5 6 14.7 20 12.4 39.9-.5 59.5-3.9 5.9-8.9 11.3-13.5 16.9-6.8 8.2-13.4 16.4-14.2 26.9-.5 6.2-5.6 9.7-11 14.2-1.1-13.2 1.5-25.2 4.9-37.1 0-.4.2-.8.5-1.2z"/><path d="M215 61.8c14.7 0 27.8-.5 40.7.1 14.9.7 27.4 5.8 37 16.4 11.9 13.2 12.1 12.9 3.5 28-7.8 14-18.9 26.5-32.6 36.7-18.4 13.5-37 27.1-56.3 39.7-4.4 2.9-12.3 2.2-19 2.2 11.9-15.5 24.7-29.8 40.3-42.3-15.9 5.6-27.4 15.7-38.3 26.6-.5-.2-1.1-.4-1.5-.6 1.5-4 2.3-8.4 4.7-11.9 4.2-6.4 9.7-12.1 13.9-18.4 6-8.7 12.3-17.4 16.5-26.8 6.8-14.8 4.1-29.4-4.9-43.3-.9-1.5-1.9-3.1-4-6.4zM335.4 102c1.6 2.4 3.3 4.8 4.8 7.3 3.2 5.2 6.1 10.4 9.2 15.6 13.3 22.6 5.7 42.8-10.3 61.5-7.6 8.8-16.8 16.6-25.3 24.7q-2.4 1.8-5.1 3.3c-11.8-12.1-29.6-9.2-46.1-14.5 7.4-4.1 14.1-7.5 20.3-11.5 17.4-11.5 29.1-26.7 35.8-44.5 6.1-16 2.3-31.5-4.1-46.8l.1.2c-.4-1.9-.8-3.9-1.4-6.6 9.7 1.2 16.2 6 22.4 11.4-.1 0-.2 0-.3-.1z"/><path d="M255.3 195c-14.9-3.9-28.8-7.6-43-11.4.6-.5 2.1-1.6 3.6-2.7 17.2-12.2 34.7-24.3 51.5-36.8 17.3-12.9 30.2-29.4 37.5-48 .3-.7.7-1.3 1.2-1.9 1.4 8.2-6.2 36.9-13.5 55.8-7.2 18.8-22.8 32.1-37.3 45zm-120.5 5.4c-3 .4-4.9.3-6.4.9-8.4 3-14.7.6-19.5-5.5C91.7 174.2 76 152 75.1 124.7c-.2-5.8 1.6-11.5 5.1-16.5 5.4-8.2 10.1-16.8 14.1-25.6 2.1-4.6 5.4-2.3 8.5-2.6-1.5 9.4-3.4 18.4-4.4 27.4-2.7 25 4.7 48.7 15.2 71.5 3.2 6.8 10.7 12 16.3 17.9 1.2 1.1 2.6 1.9 4.9 3.6z"/><path d="M111.7 203.1c-7.2 3.2-14.5 6.4-22.3 9.8-1-1-1.9-2.1-2.7-3.2-7.4-11.7-15.6-23.1-21.8-35.3-7.9-15.8-9.8-32.6-6.5-49.8 2.2-11.8 6.4-22.6 15.2-31.9.9-1 2-2 3-3 .9-.5 1.8-.9 2.8-1.2-2 7.1-3 13.6-5.6 19.5-3.3 7.5-3.2 15.2-1.5 22.6 2.1 10.1 4.7 20.4 9.5 29.7 7.9 15.4 16.4 30.9 29.9 42.8zm223.8 174.3c0-3-.4-6.1 0-9.1 2.8-21.5 4.3-43.1 2-64.8-.6-5.3-1.8-10.5-2.3-15.8-.2-1.6.1-3.9 1.3-4.8 21.1-16.9 26.3-38.5 25.6-61.9v-2.5c.6-.1 1.1-.1 1.6-.2 1.1 7.4 2.5 14.8 3 22.2 1.6 21-3 41.4-8.3 61.8-4.7 17.8-7.9 35.9-12.5 53.8-1.9 7.4-5.3 14.5-7.9 21.7-.9-.1-1.7-.3-2.5-.4zM85.3 216.2c-6.9 9.8-13.5 19.1-20.4 28.9-1.8-.8-3.3-1.4-4.7-2.2-2.7-1.7-5.1-3.6-7.8-5.2-16.1-9.3-22.3-22-18.9-38.3 2.1-9.9 3.5-19.9 5.7-30 4.7 23.4 25 35.3 46.1 46.8zm16.5-121.9c3.7 37.7 22.1 69.2 52.5 96-4.6 2.3-9.3 5-14.5 7.3-1.8.5-3.8.3-5.4-.6-8.6-5.6-16.3-12.2-20.1-21-8.2-19.5-15.1-39.3-14.7-60.3.1-7.2 1.4-14.3 2.2-21.4zm212.6 2.8c1.6 8 4.1 16 4.6 24 .4 7.5-.1 15.5-2.8 22.6-6.4 16.9-16.3 31.9-35.1 41.5-7 3.5-13 8.4-19.5 12.5-1.2.7-3 .8-5.4.2 39.7-28.5 48.8-67.5 54.2-108.7 1.6 3.1 3 5.6 4.4 8.2-.2 0-.4-.1-.4-.3z"/><path d="M357.5 180.3c0 17.5 1.1 35-.5 52.4-.8 10-5.6 19.9-9 29.7-.9 2.7-3.5 4.9-5.3 7.2-4.7-10-9.2-19.6-13.7-29.3-.2-1.1.1-2.2.8-3.1 14.9-16 22.1-34.6 25.1-54.6.2-.8.6-1.6 1.1-2.3zM58.3 365.1c-.9-3.7-1.8-7.3-2.8-11-6.9-25.8-13.8-51.5-20.7-77.3-3.7-13.6-2.5-27.3.1-41 .5 4 .9 8.1 1.4 12.1 1.2 10.3 5.5 19.5 11.4 28.5 3.3 5 4.1 11.5 4.8 17.4 2 18.4 3.3 36.8 5 55.2.5 5.3 1.4 10.5 2 15.8-.3.2-.8.3-1.2.3z"/><path d="M355.7 166.7c-4.6 24.7-10.2 48.9-29.1 69.1-4.6-6-9.7-12.6-14.7-19.2 17.5-14.8 35.8-28.9 43.8-49.9zM53.2 134.9c.8 8.5 1.6 15.5 2.2 22.6.8 8.7 5.3 16.3 9.8 23.8 5.7 9.4 11.7 18.7 17.6 28.3-9.8-1.4-31.5-19.3-36.2-30-6.7-15.4-.8-29.5 6.6-44.7zm-11.9 99.9c6.7 4.5 12.8 8.6 19 12.8-3 8.1-6 16.1-8.9 24.1-7.6-5.4-12.7-28.1-10.1-36.9zM181.2 145c-.2.4-.6.8-.8 1.2-2.5 8.6-5 17.2-7.1 25.8-.8 3.2-.2 6.6-.5 9.9-.2 2.9-1.5 5.2-6.8 4.9-.5-3.1-1.4-6.5-1.4-9.8-.2-11.2 3.3-21.3 12-29.9 1.5-.8 3-1.5 4.6-2.1zm18.9 19.2c-11.6 16.4-16.5 20.8-21.6 20.5 7.4-6.9 14.5-13.7 21.6-20.5z"/></g>', "female12": '<g fill="$[hairColor]" stroke="#000" stroke-width="4"><path d="M9.4 262.8c.5-4.5.7-9 1.6-13.4 3.4-17.4 5.4-35 13.1-51.5 3.9-8.4 8.2-16.6 14-24.2.6-.8 1.2-1.8 1.5-2.7 5.4-16.4 16.1-30.1 28.7-42.7 14.3-14.4 30.5-26.8 48.3-37.5 16.1-9.7 34-15.1 53.1-17.7 3.2-.4 6.5-.6 9.8-.9.6-.1 1.2-.3 1.8-.5h1.5c8.8 1.8 16.9 5.1 24.6 9 3.4 1.7 5.7 2 9.1.4 2.9-1.4 6.3-2.1 9.6-2.4 10.9-.9 21.7-.7 32.3 2.2 13.7 3.8 26.4 9 37.2 17.6 2.9 2.3 6.1 4.4 9.3 6.4 8.1 5.2 14.3 11.8 19.8 19.1 6.2 8.3 12.7 16.4 19 24.6 1.8 2.3 3.6 4.7 5.2 7.2 12.5 19.8 22.7 40.6 29.8 62.5 5.2 15.8 7.7 31.9 8 48.4.4 21.7-.7 43.3-5.6 64.7-.8 3.5-1.9 7-3.7 10.1-8.4 14.5-19.4 27.2-33.9 37.3-3.6 2.5-6.7 5.4-10 8.2-8.4 6.9-18.1 11.2-29.9 10.6-.6 0-1.2.1-1.7-.2-3-1.6-5.4-.1-7.8 1.3-1.8 1-3.6 2-5.5 2.8-.8.3-2.4.5-2.8 0-.6-.6-.7-1.9-.5-2.7 1.9-5.6 4.5-11.1 5.7-16.9 2.3-10.8 4.4-21.6 5.6-32.5.6-5-.9-10.2-1.6-15.3-1-6.8-1.7-13.6-3.2-20.3-1.7-8-4.1-15.8-6.2-23.7-5.3-19.8-15.6-37.9-25.2-56.1-4.1-7.8-9.7-14.6-16.3-20.9-10.9-10.3-21.7-20.6-32.8-30.7-2.9-2.6-6.5-4.6-9.8-6.8-2.3-1.5-4.8-2.3-8.1-1.1-.1 1.6-.4 3.5-.4 5.4.1 11.7.2 23.4.5 35.1.4 17.3.7 34.6-.3 51.9-1.4 25.9.7 51.7 3.8 77.5 1.8 14.8 2.5 29.7 1.9 44.6 0 .7-.7 1.4-1.1 2.1-.4-.7-.9-1.4-1.1-2.1-.4-1.1-.4-2.3-.9-3.3-8.5-19.2-14-39-16.7-59.5-1.8-13.9-4.6-27.7-7-41.6-3.4-20.2-3.7-40.5-1.6-60.9.3-3.1 1.1-6.2 2.2-9.2 4.3-12.4 7.7-25.1 14.9-36.7-1.1 1.3-2.2 2.5-3.2 3.8-1.1 1.4-2 2.8-3.1 4.2-6.8 8.7-13.3 17.6-20.3 26.2-7.4 9-12.6 19-17.1 29.3-7.9 18.1-16.1 36.1-23.4 54.3-4 10-6.5 20.4-9.4 30.7-2.5 8.7-5.1 17.5-6.6 26.4-2.2 13.1-1.8 26.4 1.1 39.5 0 .1.1.3.1.4 1 3.1.7 3.5-2.8 2.5-6.9-1.9-13.9-3.6-20.3-6.2-2.9-1.2-5.6-2.2-8.7-2.6-9.9-1.5-17.2-6.4-22.8-13.5-4-5.1-7.7-10.5-11.8-15.5-5.4-6.5-7.7-14-10.5-21.5-1-2.8-3-5.3-4.7-7.9-4.7-7-7.3-14.7-9.3-22.6-2.8-11-4.6-22.1-5.1-33.4 0-.9-.3-1.7-.4-2.6.1-2.1.1-4.3.1-6.5zm293 132.1c5.8.4 11.1-.6 16.2-2.5 8.5-3.3 15.1-8.6 20.5-15.2.5-.6 1.1-1.2 1.6-1.7.1.1.3.1.4.2-.3 1.1-.5 2.1-.8 3.2.8-.7 1.3-1.6 1.4-2.5 1.6-9.4 3.4-18.8 4.5-28.2 2.7-22.3 1-44.4-5.4-66.2-5.4-18.7-13.6-36.5-22.5-54.1-2.9-5.8-6-11.6-9-17.4.4.2.7.5.8.8 6.9 13.6 14.3 27.1 20.7 40.9 16.8 36.2 21.6 73.6 14.1 112.2-.8 4.3-1.7 8.5-2.6 12.8h.6c.5-.3 1-.7 1.5-1.1 12.8-9.8 23.4-21.1 30.3-34.9.4-.8.8-1.8 1.5-2.2 1.8-.9 2.1-2.3 2.3-3.8 1.9-13 4.6-25.9 5.5-38.9.9-13.7.7-27.5 0-41.2-.7-14.9-4.9-29.4-9.9-43.7-7-20.2-17.3-39.1-29.2-57.3-5.4-8.3-12.3-15.7-18.5-23.6-3.2-4-6.2-8.2-9.6-12.1-7.3-8.4-33.2-26.2-44.2-30.3-13.4-5-27-8.7-41.9-7.7-6.6.4-12.8 1.5-18.5 4.5-1 .5-2.3.9-2.7 1.7-1.9 3.7-3.6 7.6-5.5 11.7 2.8-.7 4.9-1.3 7.1-1.7 10.2-1.5 20.3-.8 30.5.8 27.9 4.2 53.2 13.6 75.7 28.9 4.7 3.2 8.7 7.3 12.8 11 1 .9 1.5 2.1 2 2.9-4-3.5-7.8-7.5-12.3-10.8-10.9-7.9-22.8-14.4-35.7-19.4-15.6-6.1-31.8-10.2-48.7-12.3-10.1-1.2-20-1.3-29.9 1.5-1.5.5-2.4 1.1-2.7 2.4-1.1 4.8-2.8 9.6-3.3 14.5-1.6 17.2-2.8 34.4-4.1 51.5-.3 3.6-.2 3.6 3.6 4.9 5.9 2 10.7 5.4 15 9.2 9.2 8.1 18 16.4 26.9 24.8 7 6.5 14 13.1 18.8 21.1 9.5 15.9 18.2 32.1 24.4 49.1 4.2 11.6 7.3 23.5 10.2 35.4 2.1 8.5 3.2 17.2 4.2 25.9.7 5.3 1 10.7.6 16-.5 6.1-2.2 12.2-3.2 18.3-1.2 7.2-2.9 14.3-5.7 21.2-.8 1.8-1.4 3.8-2.2 6.1 5.4-2.5 9.7-5.7 14.8-7.6.2.2.3.4.5.6-.1.8-.4 1.4-.9 2.3zm-200-2.2c-.1-1.1-.2-1.9-.3-2.7-2.5-13.8-2.7-27.5.1-41.2 2.1-10.1 5.2-20.1 7.8-30.2 3.5-13.7 8.7-26.9 14.4-40 5.1-11.7 10.6-23.3 15.7-35 5.2-11.9 11.1-23.4 19.9-33.7 7.9-9.2 15.3-18.7 22.7-28.2 2.8-3.6 5.6-7.2 10.2-9.1.6-.3 1.2-1.2 1.2-1.8.4-7.2.6-14.4 1.2-21.6 1.1-13 2.4-26.1 3.9-39.1.5-4.4 2.3-8.7 3.5-13-.1 0-.2-.1-.4-.2-19-3.5-38-3.1-57 0-12 2-22.3 6.8-32.2 12.8-4.6 2.8-9.2 5.5-13.9 8.3-20.3 12-38.1 26.3-50.7 45.2-5.6 8.4-11.8 16.4-16.9 25-8.4 13.9-12.1 29.2-15.3 44.6-3.8 18.4-5.8 36.7-2.6 55.3 1.8 10.7 3.9 21.4 8.4 31.5 1.1 2.6 2.6 5 4 7.5-1.3-9.3-2.3-18.4-1.9-27.6.8 4.2 1.3 8.5 1.9 12.8 2.3 16.9 6 33.4 17.6 47.7 4.7 5.8 9.1 11.7 14.8 16.8 4 3.6 9.2 5.4 15.1 7.5-5.2-8.6-7.9-17.3-8.5-26.2-1.7-22.5.6-44.7 6.2-66.7 1.3-5.1 3.2-10 4.9-15.1-1 5.2-2.5 10.2-3.9 15.3-3.8 13.9-4.9 28.1-6.2 42.3-1.5 16.4-.4 32.5 7 47.9 1.1 2.3 2.3 3.1 5.2 3.1 1.2 0 2.5.3 3.4.8 6.2 3.6 13.4 4.9 20.7 7zm89.8-217.2c-.2-.1-.4-.2-.6-.2-1.5 2.3-3.1 4.5-4.4 6.9-5.8 10.4-8.9 21.7-12.7 32.7-.9 2.8-1.7 5.6-2 8.5-2.3 20.6-1.8 41.2 1.7 61.7 2.5 14.4 5.1 28.9 7.2 43.3 2.5 17.6 7.3 34.7 14 51.3.3.7.6 1.3.9 1.9.6-3.3.8-6.4.5-9.5-1.4-16.7-2.9-33.5-4.3-50.2-1.3-16-2.3-31.9-1.4-47.9 1-19.3 1.5-38.6.8-58-.5-12-.1-24.1-.1-36.2 0-1.3.2-2.8.4-4.3zm16.9-91.8c-3.9-2.8-18.5-8.7-24-8.9-5.9-.2-11.9.2-17.8.9-17.8 2.1-34.4 7.3-49.3 16.2-18.7 11.2-35.6 24.2-50.5 39.3-9.9 10-18 21.1-23.7 33.4-.4.8-.7 1.5-1 2.3 1.7-1.5 3-3.2 4.2-4.9 10.4-14.8 23.4-27.4 39.4-37.6 9.2-5.8 18.5-11.5 27.8-17.2 9.5-6 19.7-10.4 31.4-12.1 18.7-2.6 37.4-4.3 56 .4 1.5.4 2.2 0 2.7-1.3 1.5-3.4 3.1-6.8 4.8-10.5z"/><path d="M384 255c-.7-14.9-4.9-29.4-9.9-43.7-7-20.2-17.3-39.1-29.2-57.3-5.4-8.3-12.3-15.7-18.5-23.6-3.2-4-6.2-8.2-9.6-12.1-7.3-8.4-33.2-26.2-44.2-30.3-13.4-5-27-8.7-41.9-7.7-6.6.4-12.8 1.5-18.5 4.5-1 .5-2.3.9-2.7 1.7-1.9 3.7-3.6 7.6-5.5 11.7 2.8-.7 4.9-1.3 7.1-1.7 10.2-1.5 20.3-.8 30.5.8 27.9 4.2 53.2 13.6 75.7 28.9 4.7 3.2 8.7 7.3 12.8 11 1 .9 1.5 2.1 2 2.9-4-3.5-7.8-7.5-12.3-10.8-10.9-7.9-22.8-14.4-35.7-19.4-15.6-6.1-31.8-10.2-48.7-12.3-10.1-1.2-20-1.3-29.9 1.5-1.5.5-2.4 1.1-2.7 2.4-1.1 4.8-2.8 9.6-3.3 14.5-1.6 17.2-2.8 34.4-4.1 51.5-.3 3.6-.2 3.6 3.6 4.9 5.9 2 10.7 5.4 15 9.2 9.2 8.1 18 16.4 26.9 24.8 7 6.5 14 13.1 18.8 21.1 9.5 15.9 18.2 32.1 24.4 49.1 4.2 11.6 7.3 23.5 10.2 35.4 2.1 8.5 3.2 17.2 4.2 25.9.7 5.3 1 10.7.6 16-.5 6.1-2.2 12.2-3.2 18.3-1.2 7.2-2.9 14.3-5.7 21.2-.8 1.8-1.4 3.8-2.2 6.1 5.4-2.5 9.7-5.7 14.8-7.6.2.2.3.4.5.6-.4.6-.7 1.2-1.2 2.1 5.8.4 11.1-.6 16.2-2.5 8.5-3.3 15.1-8.6 20.5-15.2.5-.6 1.1-1.2 1.6-1.7.1.1.3.1.4.2-.3 1.1-.5 2.1-.8 3.2.8-.7 1.3-1.6 1.4-2.5 1.6-9.4 3.4-18.8 4.5-28.2 2.7-22.3 1-44.4-5.4-66.2-5.4-18.7-13.6-36.5-22.5-54.1-2.9-5.8-6-11.6-9-17.4.4.2.7.5.8.8 6.9 13.6 14.3 27.1 20.7 40.9 16.8 36.2 21.6 73.6 14.1 112.2-.8 4.3-1.7 8.5-2.6 12.8h.6c.5-.3 1-.7 1.5-1.1 12.8-9.8 23.4-21.1 30.3-34.9.4-.8.8-1.8 1.5-2.2 1.8-.9 2.1-2.3 2.3-3.8 1.9-13 4.6-25.9 5.5-38.9 1.2-13.5.9-27.3.3-41z"/><path d="M192.9 172.6c.6-.3 1.2-1.2 1.2-1.8.4-7.2.6-14.4 1.2-21.6 1.1-13 2.4-26.1 3.9-39.1.5-4.4 2.3-8.7 3.5-13-.1 0-.2-.1-.4-.2-19-3.5-38-3.1-57 0-12 2-22.3 6.8-32.2 12.8-4.6 2.8-9.2 5.5-13.9 8.3-20.3 12-38.1 26.3-50.7 45.2-5.6 8.4-11.8 16.4-16.9 25-8.4 13.9-12.1 29.2-15.3 44.6-3.8 18.4-5.8 36.7-2.6 55.3 1.8 10.7 3.9 21.4 8.4 31.5 1.1 2.6 2.6 5 4 7.5-1.3-9.3-2.3-18.4-1.9-27.6.8 4.2 1.3 8.5 1.9 12.8 2.3 16.9 6 33.4 17.6 47.7 4.7 5.8 9.1 11.7 14.8 16.8 4 3.6 9.2 5.4 15.1 7.5-5.2-8.6-7.9-17.3-8.5-26.2-1.7-22.5.6-44.7 6.2-66.7 1.3-5.1 3.2-10 4.9-15.1-1 5.2-2.5 10.2-3.9 15.3-3.8 13.9-4.9 28.1-6.2 42.3-1.5 16.4-.4 32.5 7 47.9 1.1 2.3 2.3 3.1 5.2 3.1 1.2 0 2.5.3 3.4.8 6.3 3.6 13.4 4.8 20.7 6.9-.1-1.1-.2-1.9-.3-2.7-2.5-13.8-2.7-27.5.1-41.2 2.1-10.1 5.2-20.1 7.8-30.2 3.5-13.7 8.7-26.9 14.4-40 5.1-11.7 10.6-23.3 15.7-35 5.2-11.9 11.1-23.4 19.9-33.7 7.9-9.2 15.3-18.7 22.7-28.2 2.8-3.5 5.5-7 10.2-9z"/><path d="M192.5 322c-1.3-16-2.3-31.9-1.4-47.9 1-19.3 1.5-38.6.8-58-.5-12-.1-24.1-.1-36.2 0-1.5.3-3 .4-4.5-.2-.1-.4-.2-.6-.2-1.5 2.3-3.1 4.5-4.4 6.9-5.8 10.4-8.9 21.7-12.7 32.7-.9 2.8-1.7 5.6-2 8.5-2.3 20.6-1.8 41.2 1.7 61.7 2.5 14.4 5.1 28.9 7.2 43.3 2.5 17.6 7.3 34.7 14 51.3.3.7.6 1.3.9 1.9.6-3.3.8-6.4.5-9.5-1.4-16.5-2.9-33.2-4.3-50zm-106-197.6c9.2-5.8 18.5-11.5 27.8-17.2 9.5-6 19.7-10.4 31.4-12.1 18.7-2.6 37.4-4.3 56 .4 1.5.4 2.2 0 2.7-1.3 1.5-3.5 3.1-7 4.7-10.6-3.9-2.8-18.5-8.7-24-8.9-5.9-.2-11.9.2-17.8.9-17.8 2.1-34.4 7.3-49.3 16.2C99.3 103 82.4 116 67.5 131.1c-9.9 10-18 21.1-23.7 33.4-.4.8-.7 1.5-1 2.3 1.7-1.5 3-3.2 4.2-4.9 10.4-14.7 23.4-27.4 39.5-37.5z"/></g>', "female2": '<g fill="$[hairColor]" stroke="#000" stroke-width="4"><path d="M410.1 326.4c-7 23.9-14.2 47.7-21 71.6-.9 3.6-1.3 7.2-1.4 11-.6 8.8 3.2 15.9 9.9 21.9 1.4 1.2 1.8 3.3 2.6 5-2 .4-4.4 1.6-6.3 1.3-9.5-1.5-18-6.6-23.5-14.1-3.1-4.3-6.9-8.2-11.1-11.7 3.9 7.9 7.5 15.9 11.6 23.9 1.9 3.8 4.5 7.4 6.6 11.1.5.9.2 2.1.3 3.1-1.1-.4-2.8-.4-3.4-1.2-4.8-7-9.3-14.2-14.1-21.2-11.3-16.4-21-33.6-24.8-53.2-.2-.6-.5-1.1-.9-1.6-8.9 9.8-13.8 21-14.4 33.7-.9 17.5.6 34.5 7.1 51.1.7 1.7.8 3.6.3 5.4-.8-.4-1.5-1-2.1-1.6-11.2-16.9-17.5-36.2-18.4-56.1-.9-20.7 5.9-39.5 18.1-56.6 1.1-1.5 1.3-3.9 1.1-5.8-.6-7-1.5-14-2.3-21.1-4.3 6.3-5.5 14.4-13.1 19.2 0-10.4.4-20.1-.1-29.7-.4-7-.9-14.3-2.9-21.1-2.3-7.8-6.3-15.3-9.9-22.7-1.2-2-3-3.6-5.3-4.6-26.1-12.4-50.6-27-72.3-45.5-6.1-5.2-11.7-11.1-17.3-16.3-25.6 27-57.3 46.4-91.7 62.4-2.4 1.2-4.7 2.8-6.5 4.8-4.7 4.5-9.1 9.2-13.3 14.2-2.5 3-4.4 6.6-5.4 10.4-3.5 14.9-3.1 30-2.8 45.2v4.1c-4.3-.3-5-3.3-5.6-6.2-2.2-11.3-4.3-22.5-6.6-33.7-1.9-9.6-4.3-19.2-6.5-28.8-.4-1.4-1.4-2.6-2.8-3.3.3 2.8.4 5.7.9 8.4 1.6 8.7-.1 16.9-3.5 25-4.9 11.7-9.8 23.4-14.4 35.2-.9 2.3-1 5.7.1 7.7 14.5 27.6 30.6 54.2 53.9 76.2.7.6 1.3 1.2 1.8 1.9.2.2.1.5.1.8-10.3 2.5-46-27.1-65.6-54.8-1.3 13.4-2 25.7 4 37.7 5.7 11.5 13.3 21.7 22 31.5l-.8 1c-9.3-5.7-18.8-11.4-28.2-17.2-8.8 7.4-18.9 12.1-32 12.4 1.5-1.2 2.2-1.8 3-2.3 7.9-5.8 9.2-13.8 8.6-22.5-1.1-17.9-7.5-34.5-15.8-50.3-4.6-8.8-6.8-17.7-6-27.1.9-12.5.5-25.1 4-37.6 3.1-11.1 8-21 16.3-29.2 9-9 18.5-17.6 27.6-26.4 1.2-1.2 2.5-3.1 2.4-4.7-.7-9.4 2.1-18.9 8.1-26.5 4.3-5.7 9.3-10.7 13.8-16.1 1.8-2.3 4-5 4.7-7.7 8.5-31.4 29-54.1 57.9-70.6 8.7-5 18.1-9.2 27.4-13.4 10.7-4.8 22.5-6.5 34.2-4.9 14.2 1.9 28.4 2.9 42.9 1 9.5-1.2 18.6 1.6 27.2 5.1 26.8 11.1 50.5 25.9 67.4 48.8 7.9 10.6 12.6 22.4 16.5 34.7 1.1 2.8 2.6 5.4 4.7 7.7 5.7 7.5 12.2 14.4 17.5 22.2 4.6 6.9 5.7 14.9 3.9 23-.7 3 .5 4.7 2.3 6.9 9.7 11.4 19.7 22.7 28.7 34.7 6.9 9.1 10.6 19.9 12 31.2.2.8.5 1.7.8 2.4-.2 3.8-.2 8.1-.2 12.5zM64.8 232.9c5.3-10 13.1-18.8 22.7-25.4 13-9 25.7-18.2 39.3-26.4 22.1-13.7 46.2-23.2 73.2-26.1.7-5.7 1.4-11.7 2.2-18.6-9.9 0-19.4-1-28.6.2-32.1 4.1-61.5 15.3-88.3 32.3-7.4 4.7-13.4 10.3-15.5 19.7-3.4 14.6-5.5 29.2-5 44.3.2 3.3.5 6.7.6 10 .1 4 2.3 5.3 6.1 4.3 5.7-1.5 11.7-2.5 16.9-5 12.7-5.7 25.9-10.7 37.4-18.2 24.3-15.9 47.6-33.2 71.3-50 1-.6 1.7-1.6 2-2.7.5-4.6.6-9.2.9-15.4-11.3 2.8-21.8 4.5-31.7 8-38.7 14.3-72.3 35.6-99.7 65.2-1.2 1.3-2.5 2.6-3.8 3.8zm237.3 33.8c3.8 10.8 9.1 21.3 11 32.5 1.8 11 .4 22.3.4 33.3 5-7 10.6-22.3 12.2-30.8 1.7-9.2 3.6-18.4 10.2-26.1 1.9-2.2 4.1-5 4.4-7.7.6-5 0-10.3-.6-15.2-.1-1-2.1-2.4-3.5-2.6-22.1-2.4-42.2-10.4-61.4-20.6-26.4-14-49.1-33.3-66.8-56.4-1.1-1.7-2.2-3.6-3.1-5.5 1.1.1 1.5 0 1.7.2.4.4.9.8 1.2 1.3 16 21.1 36.3 39.1 59.9 52.7 20.4 12 42 21.1 66.3 24.1 2.5.3 5.1.3 7 .4 4.4-10.4.4-17.2-8.1-23.6-14.1-10.8-28.6-20.8-44.7-29-22.7-11.6-45.6-22.6-70.5-29.6-4.7-1.3-9.5-1.6-14.9-2.4 0 9.2.1 17.5 0 25.7-.1 5.7 1.8 10.9 6.2 14.7 8.5 7.9 17 16 26.4 23 19.3 14.6 39.8 27.4 62.8 36.4l32.7 13c.3.1.5.6.6.9l-.6 1.2q-15-4.95-28.8-9.9zM203 159.5c27.3 2.6 50.5 15 74.1 26 23.7 11 45.7 24.6 65.5 43-.5-13.8-1.6-26.3-5.1-38.4-1.7-6.2-3.5-12.2-8.7-16.5-10.1-8.5-19.7-17.7-30.4-25.7-15.8-12-34.1-17.7-54.3-13.3-10.4 2.1-20.3 5.7-30.2 9.2-12 4.5-10.7 5.2-10.9 15.7zM359.2 252c3.1 2.5 6.1 4.7 8.6 7.1 16.1 15.5 27.5 49.8 5.2 74.7-6.2 6.8-12.7 13.3-19.6 19.5-4.1 3.7-5.9 7-4.6 12.3 1 4.3.7 8.7 1.3 13.1 1.3 10.7 3.1 21.2 11.2 29.7 6.2 6.6 12.1 13.5 18.8 19.6 4.1 3.7 9.2 6.8 15.5 5.9.1-.6.2-.8.1-.9-.4-.5-.8-.9-1.2-1.3-7.8-5.3-11.1-12.7-10.6-21.4.4-6.3.8-12.7 2.7-18.7 4.8-15.1 10.4-30.1 15.5-45.1 8.8-25.4 5.5-49.1-10.6-71.3-8-11.1-16.7-21.6-26.9-31.1-2 2.8-3.7 5.5-5.4 7.9zM80.3 323.7c.5-6.6.8-13.3 1.3-20 .7-11 2.9-21.2 12.6-28.8 2-1.6 3.6-4.1 5.4-6.1-8.1 1.8-15.4 5.1-23.4 5.7 2.4-1.4 5.2-2.1 7.7-3 27.7-9.5 53.9-22.9 77.5-39.7 13-9.2 24.7-20.2 36.8-30.4 1.7-1.6 2.7-3.9 2.8-6.2-.3-6.1-1.3-12.1-2.1-18.6-1.3 1-2.2 1.6-3.1 2.3-17 12.4-33.7 25.3-51.2 37.1-22.7 15.5-46.7 28.9-74.7 34.4-.9.2-1.7.8-2.2 1.6-2.9 6-1 15.8 2.4 19.2-.4 2.6-1.1 4.4-.8 5.7 3.4 15.7 7.3 31.2 11 46.8zM6.9 378c.4-4.4.5-8.7 1.1-13 1.8-11.1 8.1-20.4 14.1-29.9 2.5-4.1 4.7-7.7 4.6-13.2-.3-15.7 2.5-31.4 9.7-45.8 4.1-7.7 6.5-16.2 6.9-24.9.2-3.7-.7-7.5-1.1-11.2-.7-.2-1.3-.3-2-.4-11.5 12-23.2 23.7-34.2 35.9-3.5 3.9-5.6 9.1-7.5 14.1-6.9 18.4-6.9 37.4-6 56.4.2 1.9.8 3.8 1.7 5.5 4 8.8 8.4 17.4 12.7 26.5zm344.9-115.9c7.6 7.6 11.1 16.4 10.4 26.3-1.2 15.8-9.3 29.6-18.3 42.6-4.6 6.7-11 12.3-15.7 18.8-19.4 26.2-22.3 54.5-12.2 84.5.6 1.5.9 3 1.6 4.6.6 1.3 1.2 2.5 1.4 3-.6-10.3-1.1-21.1-1.7-32.1-.8-17.2 7.4-31.4 18.1-44 7.3-8.7 17.1-15.5 25.6-23.4 7.7-7.1 14.8-14.9 18.3-24.7 7-19.6 1.6-37.1-10.5-53.5-2.8-3.8-6.8-6.9-10.7-10.6-2.5 3.4-4.4 5.7-6.3 8.5zM54 260.8c1.9 17.1-4.7 31.5-12.7 45.5-6.4 11.3-13.1 22.3-19.9 33.4C15.3 349.8 9 360 9.3 372.1c.4 31.2 17.2 47.3 43.7 60.4 0-.1.1-.3 0-.3-1.1-1.6-2.2-3.1-3.5-4.7-17.6-21-21.4-44.7-13.2-69.8 5.1-16 11.3-31.7 18.4-47 6-12.8 7.5-25.5 5.8-39-.5-4.5-1.9-7.8-6.5-10.9zm20.7-86.7c27.2-21.7 58.4-33.5 92.1-40 11.7-2.3 23.3-1.3 35.7 1.5-.6-3.5.1-7.1-1.6-8.8-7.5-7.7-16.3-14.2-28-14.3-10.9-.1-21.8.4-32.7 1.4-4.5.3-9.6 1.2-13.2 3.6-9.7 6.3-19.1 13.2-27.9 20.6-11.2 9.6-18.9 21.7-24.4 36zm254.6-3.9c.3-.2.5-.3.7-.5-.1-.5-.3-1.1-.6-1.6-1-2-1.9-4-3.1-5.9-12.8-22.3-32.9-37.4-55.9-49.2-1.8-.8-3.8-1.3-5.8-1.3-20.5-.7-39.2 4.9-57 13.7-.6.3-1.1.9-1.2 1.6-.6 6.2-1.2 12.4-1.8 18.5 12.5-5.7 25.4-10.6 39.1-13.2 25.4-4.9 46.5 2.9 64.7 19.2zm.5 172.4c4.3-5.1 7.6-9 10.8-13.2.7-1.1 1-2.4.7-3.7-2-10.6.2-20.3 5.6-29.6 3-5.1 5.7-10.4 8-15.7 2.8-6.8 1.3-10.7-4.9-15.7-3 2.7-6.2 5.4-9.1 8.2-1.8 1.6-3.5 3.5-4.8 5.6-4.4 8.3-6.6 17.3-7.5 26.5-1.3 12.1-.6 24.1 1.2 37.6zm-288.7 4.3c-.9 3.3-2 6.8-3.2 10-2 5-1.1 9.2 1.7 13.7 11.4 18 27.1 33.2 45.9 44.4.3.2.7.2 1.1.2-7.9-11.1-16-21.8-23.6-33.1-7.6-11.5-14.5-23.1-21.9-35.2zm99-236.1c22.6-2.3 44.7-4.8 62.1 13.9.6-7.7 1.3-14.1 1.6-20.5 0-1-1.3-2.7-2.2-2.9-21.4-3.7-41.9-2.9-61.5 9.5zm66.2 11.4c8.7-3.2 17.1-7 25.9-9.3s18.2-3.3 26.8-5c-11-7.6-35.5-10.1-51.7-5-.3 6.5-.6 13.1-1 19.3zM51 256.6c-13.6 15.8-11.8 33.8-13.6 51.2 12.4-18.6 17.5-36.9 13.6-51.2zM345.5 361c-2 1.8-2.9 2.7-3.9 3.5-4.4 3-5.2 6.7-3.1 11.5 2 5 2.9 10.3 5.1 15 4.3 9.1 9 18.1 13.6 27 .6-.2 1.1-.4 1.8-.6-8.9-17.6-13.5-36.9-13.5-56.4zm13.1-80c-6.4 14-19 26.3-14.9 44.5 9.6-14.1 16.5-27.9 14.9-44.5zm-296-15.1c.6-.1 1.2-.3 1.8-.3 0-6.4.3-12.9-.1-19.3-.4-5.5-1.6-11-2.1-16.3-.2-2.6-.2-5.3-.1-7.8l-2.3-.3c-1.5 6.2-3.9 12.3-4.4 18.5-.5 6.1-1.9 12.7 4.2 18.6-2-.4-2.7-.6-4.2-1 2.6 2.9 4.9 5.5 7.2 7.9zm282.9-43.2c-.3 4.5-.2 8.8-.8 13-1.5 10-4.3 20.1-.4 30 11.2-9.1 9.2-34.4 1.2-43zM54.4 256.2c-.6-1.8-1-3.8-1.3-5.7-.8-9.7.5-19.3 5.8-27.9 2.9-4.7 3.9-7.9 2.6-13.7-7.5 8.1-12.7 16.6-14.3 27.6-1.1 7 .9 11.7 5 16.6.6.7 1 1.5 2.2 3.1zM12.8 401c1.4 11.2 3.1 22.4-6.4 31.8.4.3.6.6 1 .9 7.6-4.1 15.1-8.1 22.2-11.9-6-7.5-11.4-14.1-16.8-20.8zm332.4-190.9c.2 5.1-1.1 10.6 3.8 14.6 1.1 1 1.7 2.8 2 4.4 1.3 6.3 2.3 12.6 3.6 19 .3 1 .7 1.9 1.2 2.9 1-.7 2-1.4 2.9-2.2 2.9-3 .9-6.6.9-10-.1-11.9-6.3-20.6-14.4-28.7zM63.9 195.3c-16.3 15.1-24.5 32.8-18 43.9-.6-12 4.7-21.3 12.5-29.5 4.1-4.1 5.6-8.7 5.5-14.4zm279.8 1.1c-.5.2-.9.3-1.3.4 1.3 3.7 1.7 7.9 4.2 10.8 7.6 9 14.9 18.1 14.8 31 6.7-10.8-3.4-28.9-17.7-42.2zM29.1 323.1c3.7-5.1 6-9.2 5.7-14.6-.3-5 .6-10.3 1.2-15.2.4-3.7.9-7.1 1.5-10.7-6 12.6-7.5 26-8.4 40.5zm16.1-73.7c-.4 3.7-.7 6.8-1 9.9 2.5-2.9 6.6-5.9 1-9.9z"/><path d="M302.1 266.7c9.2 3.1 18.9 6.5 28.5 9.8l.6-1.2c-.2-.3-.4-.8-.6-.9l-32.7-12.9c-23-9-43.6-21.8-62.8-36.4-9.3-7.1-17.8-15.2-26.4-23-4.3-3.9-6.2-9-6.2-14.7.1-8.2 0-16.3 0-25.7 5.4.9 10.4 1.1 14.9 2.4 24.9 7 47.9 18.1 70.5 29.6 15.9 8.1 30.6 18.2 44.7 29 8.4 6.4 12.3 13.2 8.1 23.6-2.3 0-4.7-.2-7-.4-24.3-2.8-45.9-12.1-66.3-24.1-23.6-13.6-43.9-31.6-59.9-52.7-.4-.5-.8-.9-1.2-1.3-.2-.2-.6-.1-1.7-.2.9 1.9 1.9 3.8 3.1 5.5 17.7 23.1 40.5 42.3 66.8 56.4 19.2 10.4 39.3 18.2 61.4 20.6 1.3.2 3.4 1.6 3.5 2.6.6 5 1.1 10.3.6 15.2-.3 2.6-2.3 5.5-4.4 7.7-6.6 7.7-8.5 16.8-10.2 26.1-1.5 8.4-7.2 23.8-12.2 30.8 0-11 1.5-22.3-.4-33.3-1.6-11.1-7-21.6-10.7-32.5z"/><path d="M203 159.5c.2-10.6-1.2-11.3 10.9-15.7 9.8-3.7 19.9-7.1 30.2-9.2 20.3-4.3 38.6 1.3 54.3 13.3 10.6 8 20.2 17.1 30.4 25.7 5.3 4.5 7 10.4 8.7 16.5 3.4 12.3 4.6 24.7 5.1 38.4-19.8-18.5-41.7-32.1-65.5-43-23.7-10.8-46.8-23.3-74.1-26zm156.2 92.6c1.7-2.4 3.4-5 5.4-7.9 10.4 9.5 19 20.1 26.9 31.1 16 22.1 19.6 45.9 10.6 71.3-5.3 15-10.8 29.9-15.5 45.1-1.8 6-2.3 12.4-2.7 18.7-.5 8.7 2.8 16.1 10.6 21.4.5.4.9.8 1.2 1.3.1.1 0 .3-.1.9-6.4.8-11.6-2.3-15.5-5.9-6.8-6.1-12.7-13-18.8-19.6-8-8.4-9.8-19.1-11.2-29.7-.6-4.4-.2-8.9-1.3-13.1-1.3-5.3.6-8.6 4.6-12.3 6.9-6.1 13.5-12.6 19.6-19.5 22.3-24.9 11-59.2-5.2-74.7-2.5-2.5-5.4-4.6-8.6-7.1zM64.8 232.9c1.3-1.2 2.6-2.4 3.9-3.8 27.4-29.5 61.1-50.8 99.7-65.2 9.7-3.7 20.3-5.2 31.7-8-.4 6.2-.5 10.9-.9 15.4-.1 1-1.1 2-2 2.7-23.8 16.7-47 34.1-71.4 50-11.4 7.5-24.7 12.5-37.4 18.2-5.3 2.3-11.3 3.3-16.9 5-3.9 1-6-.3-6.1-4.3-.1-3.3-.3-6.6-.6-10z"/><path d="M64.9 232.9c-.5-15 1.5-29.7 4.9-44.5 2.1-9.4 8.1-14.9 15.5-19.7 26.8-16.9 56.2-28.2 88.3-32.3 9.2-1.1 18.6-.2 28.6-.2-.8 7-1.6 12.9-2.2 18.6-27.1 2.8-51.1 12.4-73.2 26.1-13.4 8.3-26.3 17.5-39.3 26.4-9.6 6.7-17.3 15.5-22.6 25.6zm15.4 90.9c-3.9-15.6-7.7-31.1-11.4-46.7-.4-1.4.4-3 .8-5.7-3.5-3.2-5.4-13.2-2.4-19.2.5-.8 1.3-1.3 2.2-1.6 28-5.6 52-19.1 74.7-34.4 17.5-11.9 34.1-24.8 51.2-37.1.9-.7 1.8-1.4 3.1-2.3.8 6.5 1.8 12.5 2.1 18.6-.1 2.3-1.1 4.6-2.8 6.2-12.1 10.4-23.9 21.2-36.8 30.4-23.6 16.7-49.6 30.1-77.5 39.7-2.6.7-5.3 1.7-7.7 3 8-.6 15.3-3.8 23.4-5.7-1.8 2-3.1 4.4-5.4 6.1-9.6 7.6-11.9 17.9-12.6 28.8-.1 6.6-.5 13.2-.9 19.9zM6.9 378c-4.4-8.9-8.6-17.7-12.8-26.5-.9-1.7-1.5-3.6-1.7-5.5-.9-19.1-.9-38.2 6-56.4 1.8-5 4-10.1 7.5-14.1 11.2-12.4 22.8-24.1 34.3-35.9.7.2 1.3.3 2 .4.4 3.7 1.2 7.5 1.1 11.2-.5 8.6-2.8 17.1-6.9 24.9-7.2 14.4-10.1 30-9.7 45.8.1 5.6-2.1 9.1-4.6 13.2C16.2 344.6 10 354 8 365c-.8 4.2-.8 8.6-1.1 13zm344.9-115.9c1.9-2.7 3.8-5.1 6.2-8.4 3.8 3.7 7.8 6.7 10.7 10.6 12 16.3 17.5 33.9 10.5 53.5-3.6 9.7-10.6 17.6-18.3 24.7-8.4 7.8-18.2 14.7-25.6 23.4-10.7 12.7-19 26.9-18.1 44 .6 11 1.1 21.8 1.7 32.1-.2-.4-.8-1.6-1.4-3-.6-1.5-1-3-1.6-4.6-10.2-29.9-7.2-58.5 12.2-84.5 4.9-6.5 11.3-12.1 15.7-18.8 8.9-13 17.1-26.8 18.3-42.6.8-9.9-2.7-18.8-10.3-26.4z"/><path d="M54 260.8c4.6 3.1 6 6.5 6.6 11 1.7 13.6.2 26.3-5.8 39-7.3 15.2-13.5 30.9-18.6 46.9-8.1 25.1-4.4 48.7 13.2 69.8 1.2 1.5 2.3 3 3.5 4.7.1.1 0 .3 0 .3-26.6-13.2-43.3-29.2-43.7-60.4-.2-12.1 6.1-22.3 12.2-32.4 6.8-11.1 13.5-22.1 19.9-33.4 8-14 14.7-28.4 12.7-45.5zm20.7-86.7c5.5-14.2 13.2-26.4 24.5-36 8.8-7.4 18.1-14.3 27.9-20.6 3.6-2.3 8.7-3.1 13.2-3.6 10.9-1 21.7-1.4 32.7-1.4 11.8.3 20.5 6.7 28 14.3 1.7 1.6 1 5.4 1.6 8.8-12.6-2.8-24.2-3.8-35.7-1.5-33.8 6.5-65 18.1-92.2 40zm254.6-3.9-20.9-18.9c-18.2-16.3-39.3-24.1-64.7-19.2-13.7 2.6-26.6 7.5-39.1 13.2.6-6.2 1.1-12.4 1.8-18.5.2-.6.6-1.2 1.2-1.6 17.9-8.8 36.7-14.4 57-13.7 2 0 4 .5 5.8 1.3 23 12 43.2 27 55.9 49.2 1.1 1.9 2 4 3.1 5.9.2.5.4 1 .6 1.6zm.4 172.4c-1.8-13.5-2.3-25.6-1-37.7 1-9.2 3.1-18.2 7.5-26.5 1.3-2 2.8-4 4.8-5.6 2.9-2.8 6.1-5.5 9.1-8.2 6.2 5 7.7 8.9 4.9 15.7-2.2 5.4-5 10.7-8 15.7-5.5 9.3-7.7 19.1-5.6 29.6.2 1.3 0 2.6-.7 3.7-3.3 4.3-6.8 8.3-11 13.3z"/><path d="M41.1 346.9c7.4 11.9 14.3 23.8 21.9 35 7.6 11.4 15.6 22.2 23.6 33.2-.4.1-.8 0-1.1-.2-18.9-11.1-34.6-26.3-45.9-44.4-2.8-4.5-3.8-8.8-1.7-13.7 1.3-3.1 2.3-6.5 3.2-9.9zm99-236.1c19.6-12.4 40.2-13.2 61.5-9.5.9.2 2.2 1.9 2.2 2.9-.3 6.4-.9 12.8-1.6 20.5-17.3-18.7-39.4-16.2-62.1-13.9zm66.2 11.4c.3-6.3.6-12.8.9-19.3 16.1-5.1 40.8-2.5 51.7 5-8.7 1.5-18.1 2.5-26.8 5-8.5 2.3-16.9 6.1-25.8 9.3zM51 256.6c4 14.3-1.2 32.7-13.6 51.1 1.8-17.3.1-35.3 13.6-51.1zM345.5 361c0 19.5 4.6 38.7 13.4 56.3-.6.2-1.1.4-1.8.6-4.6-9-9.3-17.9-13.6-27-2.2-4.8-3.1-10.1-5.1-15-1.9-4.8-1.1-8.3 3.1-11.5 1.1-.8 1.9-1.7 4-3.4zm13.1-80c1.6 16.3-5.4 30.3-14.9 44.5-4.1-18.2 8.5-30.4 14.9-44.5zm-296-15.1c-2.2-2.5-4.6-5-7.2-8 1.4.3 2 .4 4.2 1-6.1-5.9-4.6-12.5-4.2-18.6.5-6.3 2.8-12.4 4.4-18.5l2.3.3c-.2 2.6-.1 5.3.1 7.8.6 5.5 1.8 11 2.1 16.3.4 6.4.1 12.9.1 19.3-.6.2-1.2.3-1.8.4zm282.9-43.2c8 8.5 9.9 33.8-1.1 43-3.9-9.9-1.1-20 .4-30 .5-4.2.5-8.5.7-13z"/><path d="M54.4 256.2c-1.2-1.6-1.7-2.3-2.2-3-4.1-5-6.1-9.6-5-16.6 1.7-11 6.8-19.6 14.3-27.6 1.2 5.8.2 9-2.6 13.7-5.4 8.6-6.7 18.2-5.8 27.9.3 1.9.8 3.7 1.3 5.6zM12.8 401c5.5 6.8 10.8 13.3 16.9 20.8-7 3.8-14.6 7.8-22.2 11.9-.4-.3-.6-.6-1-.9 9.5-9.5 7.7-20.7 6.3-31.8zm332.4-190.9c8.1 8.2 14.3 16.9 14.3 28.6 0 3.5 1.9 7-.9 10-.9.8-1.8 1.5-2.9 2.2-.5-.9-.9-1.9-1.2-2.9-1.2-6.4-2.2-12.6-3.6-19-.3-1.5-.8-3.3-2-4.4-4.8-4.1-3.5-9.4-3.7-14.5z"/><path d="M63.9 195.3c.1 5.8-1.4 10.4-5.4 14.4-7.9 8.1-13.2 17.5-12.5 29.5-6.7-11.2 1.5-28.9 17.9-43.9zm279.8 1.1c14.3 13.2 24.3 31.4 17.6 42 .1-12.9-7.2-21.8-14.8-31-2.3-2.8-2.8-7.1-4.2-10.8.5.1 1 0 1.4-.2zM29.1 323.1c.8-14.5 2.3-28 8.4-40.6-.5 3.6-1.1 7.1-1.5 10.7-.6 5.1-1.5 10.3-1.2 15.2.2 5.5-2.1 9.7-5.7 14.7zm16.1-73.6c5.6 4.1 1.5 6.9-1 9.9.3-3.2.6-6.4 1-9.9z"/></g>', "female3": '<g fill="$[hairColor]" stroke="#000" stroke-width="4"><path d="M224.5 42.7c4.8.8 9.7 1.3 14.6 2.4 17 4 26.8 13.5 29.6 27.9.6 3.1 2.2 4.6 5.4 5.8 16.7 6.4 32 15 45.3 25.6 7 5.5 12.8 11.7 15.2 19.8q.75 2.1 2.1 3.9c13.9 19.7 22.5 40.9 24.3 63.6 3.1 36.7 4.9 73.3-2.6 109.8-1.5 7.4-1.6 14.4 1.3 21.5 5.7 14.3 4.2 28.7 1.8 43.2-3.1 18.2-6.3 36.5-8.9 54.8-1.3 9.2-1.3 18.4-1.9 27.6-.1 1.9-.9 3.6-2.3 5.1 0-13.7.6-27.6-.1-41.3-.8-13.9-2.9-27.9-4.5-42.6-1 1-1.7 1.4-1.9 1.9-8 25.2-13.6 50.7-7.1 76.7 2.8 10.7 6.4 21.1 9.2 31.8 1.9 7.3 2.9 14.9 4.2 22.3.1.6-.6 1.3-1.5 3.1-3.7-7.2-6.8-13.4-9.9-19.6-19.4-38.2-26.1-78.6-29.2-119.5-2.4-31.2-3.3-62.6-10.3-93.5-5.5-24.3-15.7-47.4-28-69.9-.8-1.4-3.7-2.8-5.7-3-11.5-.9-23 1.2-32.9 6.2-10.2 5.2-20.8 6.4-32.3 3.1-17-4.8-34.5-7.3-52.3-6.5-11.9.5-24.5 1.1-32.8 10.1-3.2 3.5-6.1 7.3-8.8 11.1-10.1 13.9-18.1 28.7-22.8 44.6-3 10.2-2.9 20.5-1 31.1 3.9 22.7 6.5 45.5.8 68.3-1 4.4-2.4 8.7-4.1 12.9-6.8 15.3-8.9 31.7-6.2 47.8 3.2 18.4 6.4 36.7 10.2 55.1 1.1 5.5 4.1 10.9 6.3 16.3.6 1.5.9 3.1 1.5 4.6-.6.2-1 .5-1.6.7-1-.9-1.9-1.8-2.6-2.9-16.5-28.7-21-59.1-19-90.6 1.1-17.8-.1-35.6.8-53.4.6-10-3.1-18.3-8.7-26.9-15.5-24.1-22.2-49.9-19.5-77.2 1.8-18.6 3.1-37.4 5.7-55.9 3.3-23.1 11.8-45.4 25-66 4.2-6.6 8.4-13.3 12.7-19.8 1.9-2.9 4-5.9 7-8.1 16.3-12.2 32.4-24.8 52.5-32.8 9.7-3.9 20.3-6.2 30.5-9.3 1.7-.5 3.9-.9 5-2 10.7-10.9 25.1-15.6 41.3-17.5.9-.2 1.9-.4 2.8-.7 1.1.3 2.3.4 3.4.3zm102.9 156.9c1.8-3 3.7-5.9 5.3-8.9 4.8-8.6 9.6-17.1 14.4-25.7 3.8-6.7-.7-11.9-3.7-17.9-4.2 13.9-11.9 25.8-21.7 36.7q-1.05 1.35-.6 3c1.9 4.3 4.2 8.5 6.3 12.8.8 1.7 1.4 3.5 2.1 5.3 8.8 20.1 17.5 40.4 20.6 61.8 1.6 10.9 2.4 21.9 3.7 32.7 6.9-44.8 8.8-89.4-2.2-135.2-6.2 9.8-11.4 18.4-17 26.9-2.1 3.2-4.9 5.8-7.2 8.5zM125.6 195c-.7-.9-1.4-1.8-1.9-2.8-6.4-14.3-9.4-29.2-7.2-44.5 3.3-24.2 12.5-47.6 27.1-68.8.9-1.2 1.6-2.6 2.4-3.9-4.6 1-8.9 2.6-12.7 4.9-11.9 7.3-23.6 15-35.5 22.4-17.9 11.2-23.3 29.6-16.7 46.5 4.6 11.9 8.9 24 14.1 35.7 3.4 7.9 7.9 15.5 12 23.1.7 1 1.4 1.9 2.3 2.8 6.4-3.4 12.4-6.6 18.8-10-1.2-1.8-2-3.5-2.7-5.4 1 1.5 2 2.9 3.2 4.2.8.9 2.3 1.9 3.3 1.8 8.3-.5 16.5-1.1 23.4-1.6-2.8-3.4-7.5-7.2-8.9-11.6-4-11.2-6.9-22.7-8.8-34.3-3.6-23.3 7.6-44.5 16.3-65.9.1-.4.7-.8 1.1-1-3 9-5.5 18.2-9.1 27-9.7 23.4-7.7 46.6.2 69.9 4.5 12.9 14 18.8 31 17.8-.3-.8-.6-1.5-.9-2.3-8.4-16.9-13.1-35-13.8-53.4-.7-14.8-.8-29.6-.6-44.4.1-9.1 1.5-18.2 2.2-27.3.6 0 1.1.1 1.6.1-.5 4.2-1.4 8.5-1.4 12.7-.1 19.9-.5 39.7.2 59.6.6 18 5.3 35.8 13.6 52.4.8 1.5 1.9 3.5 3.6 4 5.2 1.5 10.5 2.5 15.7 3.6.7-1 1.4-1.6 1.4-2.2.2-5 .8-10 .3-15-3.2-33.1-.5-66.8-13.5-99.1-3.1-7.7-4-16.1-6.1-24.8-3.9.7-7.7 1-11.2 2-2.6.8-4.8 2.4-7.2 3.6-.7-.5-1.5-1.6-1.9-1.4-4.6 1.1-9.3 2-11.6 6.2-6.8 12.6-14.7 24.8-20.2 37.8-7.8 18.5-12.8 37.7-8.7 57.6 1.9 8.2 4.6 16.1 6.8 24zm204.6 200c.3.1.6.1.9.2.5-1.4 1-2.9 1.4-4.4 3.1-11.7 5.4-23.6 9.3-35.1 4.4-12.8 6.7-26.1 7-39.4.5-24.5-.1-49.1-8.7-72.8-6.9-19.2-15.4-37.9-22.7-57-4-10-9.3-19.5-15.8-28.4-8.3-11.5-25-13.7-37.5-12.9-.9.1-1.8.4-2.6.8-30 13.5-48.4 34.8-60.2 60.8q-.3 1.05-.3 2.1c8.5.2 16.4-.3 24.2-3.1 8.7-3.1 17.6-5.8 26.7-7.9 4.1-1 8.8-.2 14-.2-2.5-5.2-4.7-9.5-6.9-13.9.6-.3 1.1-.5 1.7-.8 1.1 1.2 2.2 2.5 3.1 3.8 4.4 7.9 8.6 15.8 12.8 23.8 11.6 21.8 21 44.2 25.1 67.9 2.6 15.3 4.8 30.5 6.2 45.9 3.1 33.4 4.2 67 11.7 100.1 2.8 12.2 6.5 24.2 9.9 36.4l1.4-.3c-1-6.4-2.6-12.9-2.8-19.3-.3-11.7.8-23.5.5-35.2-1.1-35.1-2.5-70.2-4.1-105.4-.6-12.7 0-25.7-3-38-7.1-29.5-18.2-58-35.3-84.8q-.45-.75-.6-1.5l1.4-.6c2.5 3.6 5.6 7.2 7.3 11 14.8 32.5 31.4 64.5 31.5 100.3.1 20 1.6 40 2.4 60 .8 15.9 1.5 31.9 2 47.9zm-150-331.2c17.8 43.5 20.1 87.1 21.3 132.2.8-.8 1.6-1.6 2.3-2.5 8.9-17.8 22.4-32.8 41.6-44 1.4-1 2.3-2.4 2.5-3.9 2.1-24.3-1.1-48.2-8.5-71.8-.7-1.7-2.2-3.1-4.2-3.8-8.3-2.3-16.6-5-25.1-6-9.2-.9-18.5-.2-29.9-.2zM56.9 170h-1.6c-2.1 7.3-5.2 14.4-6.2 21.7-2.5 19.3-4.2 38.6-6.1 57.9-.1 2.4.2 4.8 1 7.1 4.2 13.7 11.3 26.8 20.9 38.5.9 1.1 1.7 2.4 2.5 3.5-.6.3-1.1.6-1.8.9-4.5-6.2-9.3-12.3-13.2-18.8s-6.8-13.2-10.2-20c-5.2 15.7 11.2 68.1 24.1 77 2.6-16.6 6-33.2 7.8-49.9 1.6-16.3 6.7-32.2 15-47-20.6-21.3-32-44.2-32.2-70.9zm33 68.3c5.7-8 10.8-14.8 15.2-21.7.9-1.3.3-3.8-.5-5.4-4.2-8.3-9.1-16.4-13.1-24.8-3.9-8.1-6.4-16.6-10.5-24.6-4-7.7-6.2-16-6.4-24.4 0-1-.5-2.2-.8-4.2-10.9 15.6-16.7 30.7-14.2 48.1 2.5 17.2 11.8 32.1 20.2 47.2 2 3.5 6.3 6.3 10.1 9.8zM281 140.8c1.9-13.4 4.1-27.9 6.3-42.5 1-7.3-1.8-12.4-10.9-14.8-6-1.6-11.5-4.2-17.3-6.2-5.5-1.9-11.2-3.4-17.9-5.5 8 24.9 12.2 49.2 10 72.8 9.3-1.2 18.3-2.3 29.8-3.8zm24.9 18c1.4-1.2 2.2-1.9 3-2.7 10.8-10.5 13.3-23.4 14-36.5.2-3.7-.9-8.8-3.8-11.2-9.1-7.2-19.3-13.2-29-19.7-.5.4-.9.7-1.4 1 3 18.1-1.3 35.6-7 53.3 11.4 2.1 18.5 7.9 24.2 15.8zm1.9 1.2c4.2 7.8 8.1 15.1 12.8 23.7 5.7-9.5 10.9-18.3 16.3-27 5.8-9.5 4-18.3-2.8-27-2.2-2.7-3.1-6-4.7-9.1-1.5-2.9-3.2-5.6-4.7-8.4-.6.1-1.3.3-1.8.4 6.5 18.7-1.8 33.9-15.1 47.4zm-44.6-85.2C261.4 59 246.4 50.4 233 48.4c-18.1-2.7-33.6 2.3-47.6 11.6 27.8-1.9 52.3 6.7 77.8 14.8zM77.4 292.1c-10 33.1-7.6 66.9-7.9 101.7 17.8-34 14-67.8 7.9-101.7zm276.4 23.5c-.3 1.6-.7 3.1-.9 4.6-1.4 7.8-1.7 15.9-4.5 23.5-2.3 6.3-3.2 12.9-2.8 19.5 1.1 15.2 3.4 30.4 5.2 45.4 6.4-30.8 17-61.4 3-93z"/><path d="M330.2 395c-.7-16-1.3-32-1.9-48-.8-20-2.4-40-2.4-60-.1-35.8-16.7-67.9-31.5-100.3-1.7-3.9-4.9-7.3-7.3-11l-1.4.6q.15.75.6 1.5c17.1 26.7 28.2 55.3 35.3 84.8 3 12.3 2.4 25.3 3 38 1.5 35.1 3 70.2 4.1 105.4.3 11.7-.7 23.5-.5 35.2.1 6.5 1.8 12.9 2.8 19.3l-1.4.3c-3.3-12.1-7.1-24.1-9.9-36.4-7.5-33-8.6-66.6-11.7-100.1-1.4-15.4-3.7-30.7-6.2-45.9-4-23.7-13.5-46-25.1-67.9-4.2-7.9-8.5-15.8-12.8-23.8-.9-1.3-2-2.6-3.1-3.8-.6.3-1.1.5-1.7.8 2.2 4.4 4.4 8.8 6.9 13.9-5.2 0-9.9-.8-14 .2-9.1 2.1-18.1 4.7-26.7 7.9-7.8 2.9-15.7 3.4-24.2 3.1q0-1.05.3-2.1c11.8-26 30.2-47.3 60.2-60.8.8-.4 1.7-.7 2.6-.8 12.5-.9 29.2 1.3 37.5 12.9 6.6 8.9 11.9 18.5 15.8 28.4 7.3 19.1 15.8 37.8 22.7 57 8.6 23.7 9.2 48.2 8.7 72.8-.3 13.3-2.6 26.6-7 39.4-3.9 11.5-6.2 23.4-9.3 35.1-.3 1.4-.9 3-1.4 4.4-.3 0-.6 0-1-.1zM161.3 71c2.4-1.2 4.6-2.9 7.2-3.6 3.6-1 7.3-1.3 11.2-2 2.1 8.7 2.9 17.1 6.1 24.8 13.2 32.3 10.3 66 13.5 99.1.5 5-.1 10-.3 15 0 .6-.7 1.1-1.4 2.2-5.3-1.1-10.7-2.1-15.7-3.6-1.6-.5-2.8-2.5-3.6-4-8.4-16.6-13-34.4-13.6-52.4-.7-19.9-.3-39.7-.2-59.6 0-4.2.9-8.5 1.4-12.7-.6 0-1.1-.1-1.6-.1-.8 9.1-2.1 18.2-2.2 27.3-.2 14.8-.1 29.6.6 44.4.7 18.3 5.3 36.4 13.8 53.4.3.8.6 1.5.9 2.3-17 1-26.6-4.9-31-17.8-8-23.3-10-46.5-.2-69.9 3.7-8.8 6.1-18 9.1-27 1.9-5.3 4-10.6 6-15.8z"/><path d="M180.2 63.8c11.5 0 20.9-.8 29.8.2 8.6 1 16.9 3.7 25.1 6 2 .7 3.5 2.1 4.2 3.8 7.2 23.6 10.4 47.4 8.5 71.8-.2 1.5-1.1 2.9-2.5 3.9-19.3 11.2-32.6 26.2-41.6 44-.7.9-1.5 1.7-2.3 2.5-1.2-45.1-3.5-88.7-21.2-132.2zM125.5 195c.9 2.2 1.9 4.4 2.4 5.5-6.4 3.4-12.4 6.6-18.8 10-.8-.9-1.6-1.8-2.3-2.8-4.1-7.6-8.6-15.3-12-23.1-5.2-11.7-9.5-23.8-14.1-35.7-6.4-16.9-1-35.3 16.7-46.5 11.9-7.4 23.6-15 35.5-22.4 3.8-2.3 8.2-3.9 12.7-4.9-.8 1.3-1.6 2.7-2.4 3.9-14.5 21.2-23.7 44.6-27.1 68.8-2.2 15.2.8 30.1 7.2 44.5.6 1 1.2 2 1.9 2.9.4-.1.3-.2.3-.2zm-68.6-25c.2 26.6 11.6 49.5 32.3 70.8-8 14-13.1 30.1-15 47-1.8 16.7-5.2 33.3-7.8 49.9-12.7-9-29.1-61.2-24.1-77 3.4 6.9 6.3 13.6 10.2 20s8.7 12.5 13.2 18.8c.6-.3 1.1-.6 1.8-.9-.8-1.2-1.6-2.4-2.5-3.5-9.6-11.7-16.7-24.7-20.9-38.5-.8-2.3-1.1-4.7-1-7.1 1.8-19.3 3.4-38.7 6.1-57.9.9-7.3 4-14.5 6.2-21.7z"/><path d="m161.3 71-6.2 15.7c-.3.4-.9.7-1.1 1-8.7 21.4-19.7 42.6-16.3 65.9 1.9 11.6 4.9 23 8.8 34.3 1.5 4.5 6.2 8.2 8.9 11.6-6.9.5-15.1 1.2-23.4 1.6-1 .1-2.5-1-3.3-1.8-1.3-1.3-2.2-2.9-3.3-4.3l.1.1c-2.3-8-4.9-15.9-6.6-24-4.1-19.9.9-39 8.7-57.6 5.5-13 13.4-25.2 20.2-37.8 2.3-4.2 7-5.1 11.6-6.2.5-.1 1.3.9 1.9 1.5zM89.9 238.3c-3.7-3.5-8.1-6.3-10.1-9.9-8.3-15.3-17.7-30.1-20.2-47.2-2.5-17.4 3.3-32.5 14.2-48.1.4 1.4.7 2.8.8 4.2.2 8.4 2.4 16.7 6.4 24.4 4.1 8 6.6 16.5 10.5 24.6 4 8.4 8.8 16.5 13.1 24.8.8 1.6 1.4 4.1.5 5.4-4.4 7.1-9.4 13.8-15.2 21.8zM281 140.8c-11.6 1.4-20.5 2.7-29.8 3.8 2.2-23.7-1.9-47.9-10-72.8 6.6 2.1 12.4 3.6 17.9 5.5 5.8 2 11.4 4.6 17.3 6.2 9.1 2.4 11.9 7.5 10.9 14.8-2.1 14.6-4.3 29.2-6.3 42.5zm46.2 58.8c2.4-2.8 5.3-5.4 7.2-8.4 5.5-8.4 10.8-17 17-26.9 11 45.7 9.1 90.4 2.2 135.2-1.1-10.9-2.1-21.9-3.7-32.7-3.1-21.5-11.8-41.6-20.6-61.8-.8-1.8-1.4-3.6-1.9-5.4zm-21.3-40.7c-5.7-8-12.8-13.7-24.1-15.7 5.7-17.7 9.9-35.1 7-53.3.5-.4.9-.7 1.4-1 9.7 6.5 19.9 12.6 29 19.7 3 2.3 4 7.4 3.8 11.2-.8 13.1-3.2 26-14 36.5-.9.7-1.7 1.3-3.1 2.6z"/><path d="M307.8 160c13.2-13.6 21.7-28.7 15.1-47.3.6-.1 1.3-.3 1.8-.4 1.6 2.8 3.2 5.5 4.7 8.4 1.6 3.1 2.5 6.3 4.7 9.1 6.8 8.7 8.6 17.5 2.8 27-5.4 8.7-10.5 17.5-16.3 27-4.7-8.7-8.6-15.9-12.8-23.8zm-44.6-85.2c-25.5-8.1-50-16.7-77.7-14.7 14-9.4 29.5-14.3 47.6-11.6 13.3 2 28.3 10.5 30.1 26.3zM77.4 292.1c6.1 33.9 9.9 67.7-7.9 101.7.4-34.8-2-68.6 7.9-101.7zm276.4 23.5c14 31.6 3.3 62.2-2.9 93-1.8-15.2-4.1-30.3-5.2-45.4-.5-6.6.4-13.2 2.8-19.5 2.8-7.5 3.1-15.7 4.5-23.5.2-1.6.5-3.1.8-4.6zm-26.4-116.1c-2.2-4.2-4.4-8.4-6.3-12.7-.3-1-.1-2.1.6-3 9.7-11 17.4-22.8 21.7-36.7 3.1 6 7.5 11.4 3.7 17.9-4.8 8.6-9.6 17.1-14.4 25.7-1.7 3-3.6 5.9-5.4 9z"/></g>', "female4": '<g fill="$[hairColor]" stroke="#000" stroke-width="4"><path d="M91.1 414.3c-16.9-8.5-24.3-22.7-30.7-36.4-8.3-17.7-13.7-36.2-20.5-54.3-2.5-6.7-5.1-13.4-8.3-19.9-5.7-11.4-7.9-23.6-6.4-35.5 3.3-25.3 5.8-50.8 10.8-75.8 7.7-38.5 25.5-72.8 59.7-99.6 18.8-14.7 40.4-24.6 67.2-25.9 19.6-.9 39.5-1.7 59.2-.6 26 1.5 49.8 10.3 70.9 24.2 9.3 6.2 15.7 14.1 20.8 22.9 1.1 2.2 3 4.1 5.2 5.6 13.9 7.7 23.8 18.2 30.8 30.4 10.1 17.4 17 35.8 20.5 54.5 3.4 17.9 6.1 35.5 4.2 53.2 0 .9.1 1.8.3 2.8l-9.2 49.9-9.8 21.9c-.2.4-.2 1-.6 1.3-10.3 8.9-11.1 21.1-13.7 32.6-4.4 19.6-13.1 38.1-25.6 54.7-4.5 5.9-10.5 10.9-15.8 16.3l-1.8-1c.3-.8.4-2 1-2.4 8.7-5.9 11-14.8 12.7-23.3 7-35.6 15.2-71.1 16.5-107.7 1.3-33.1-6.1-66.5-21.6-98.1-1.4-3-3.4-5.8-5.5-9.2-1.2.9-2.3 1.9-3.3 2.9-6.8 8.4-13.9 16.7-20.3 25.4-13.9 19-35 30.6-60.1 37.5-18 4.9-36.5.8-54.5-4.8-9.1-2.9-18.4-5.4-27.4-8.5-15.5-5.2-30.1-2.4-45-.6-4.1.5-8 1.8-12 2.4-3 .3-6.1.4-9.2.4-7.3 15.8-11.2 33.1-9.6 51.4q1.95 22.5 4.2 45c2.2 21.6 12.1 41.5 25.1 60.8 1.5 2.3 1.8 5.1 2.6 7.6zM75.7 247.9c6.9-1.6 13.4-2.9 19.7-4.7 9.3-2.6 18.8-3.3 28.6-.9 9 2.2 17.6 5.2 26.5 7.6 14.2 3.8 28.5 9.2 42.9 10.4 33.7 2.8 58-11.2 76.8-31.5 12.1-13 21.3-27.9 32.8-41.3 11.9-14 14.7-29.9 13.8-47-.4-6.8.2-14-2.8-20.1-3.7-8-9.3-15.4-16.4-21.8-20.3-17.8-46.2-26.3-74.1-29.7-22.1-2.7-43.8-1.6-65.5.8-18.6 2.1-35.8 8.4-49.9 18.1C65.9 116.2 45.8 155 38 199.5c-4.1 23.6-7.4 47.4-10.6 71.1-1 8 .4 16.2 4.3 23.9C30 266 42.4 240 45.2 212.3c-.8 13.3-2.6 26.5-5.3 39.6-3.6 17.2-7.7 34.4-2.3 52.3 6 19.9 12.3 39.8 19.2 59.5 4.8 13.6 12.5 26.6 22.8 38.3 1.7 2 3.9 3.8 6.2 6.1.3-1 .5-1.3.4-1.5-.5-.9-1-1.7-1.6-2.6-13.7-19.5-22-40-23.7-61.9-.9-11.5-1.8-23.1-3.1-34.6-2.3-19 .7-37.9 8.8-55.2 2.3-4.7 3.1-9.9 2.2-15.1-4-24 4.6-44.5 23.1-61.8 16.2-15.2 37.3-24.6 59.5-32.7 13.9-5.1 28.3-9.5 43.9-10.7 7.6-.6 15.3-.6 22.5 3.1-15.1-3-29.3-1.2-43.2 2.5-23.2 6.1-44.8 15.3-64.1 27.1-14 8.3-25.2 19.3-32.9 32.1-9.7 15.9-9.6 32.9-1.9 51.1zm275.7-21.1 2.7.2c2.5 36.2 3.6 72.3-4 107.9 3.1-3.7 6.3-7.3 7.4-11.5 3.7-13.8 6.9-27.6 9.7-41.6 5-24.8 6.5-49.6.3-75.5-4.3-18.2-10.3-35.7-19.5-52.8-6.3-11.7-16-21.2-27.1-30-.5-.4-1.3-.4-2.4-.6.3 7 .7 13.8.8 20.5.2 14.1.5 28.4-9.8 39.9-6.2 7-4.9 13-.5 21.4 18.9 36.2 25.5 73.8 21.1 111.6-3.5 30.2-9.2 60.1-14 90.1-.6 3.4-1.6 6.8-2.4 10.2l1.7.7c4.1-7.1 8.6-14 12.2-21.2 10.8-21.6 14-45.2 19.5-68.2 6.1-25.7 6.1-52.2 4.8-78.8-.2-7.7-.3-15-.5-22.3z"/><path d="M75.7 247.9c-7.7-18.2-7.7-35.1 1.8-51.2 7.7-12.8 18.9-23.8 32.9-32.1 19.3-11.8 40.9-20.9 64.1-27.1 13.9-3.6 28.1-5.4 43.2-2.5-7.2-3.6-14.8-3.7-22.5-3.1-15.7 1.2-30 5.5-43.9 10.7-22.2 8.2-43.2 17.6-59.5 32.7-18.5 17.3-27 37.8-23.1 61.8.9 5.2.2 10.4-2.2 15.1-8.1 17.3-11.1 36.2-8.8 55.2 1.3 11.5 2.3 23.1 3.1 34.6 1.7 21.9 9.9 42.5 23.7 62 .6.8 1.1 1.7 1.6 2.6.1.2-.1.5-.4 1.5-2.3-2.2-4.4-4-6.2-6.1-10.2-11.7-17.9-24.7-22.7-38.3-6.9-19.7-13.2-39.6-19.2-59.5-5.4-17.9-1.3-35.1 2.3-52.3 2.7-13 4.5-26.2 5.3-39.6-2.8 27.7-15.1 53.7-13.5 82.2-3.9-7.7-5.3-15.9-4.3-23.9 3.2-23.8 6.5-47.5 10.6-71.1 7.8-44.5 27.9-83.3 70-111.7 14-9.7 31.3-16 49.8-18.1 21.6-2.5 43.4-3.5 65.4-.8 28 3.4 53.8 11.9 74.1 29.7 7.1 6.4 12.7 13.8 16.4 21.8 2.9 6.2 2.4 13.4 2.8 20.1.9 17-1.9 33-13.8 47-11.4 13.5-20.7 28.3-32.8 41.3-18.7 20.2-43.1 34.2-76.8 31.5-14.4-1.2-28.6-6.7-42.9-10.4-8.9-2.3-17.6-5.3-26.5-7.6-9.8-2.5-19.3-1.8-28.6.9-6 1.8-12.5 3.1-19.4 4.7z"/><path d="M351.4 226.8c.2 7.3.3 14.7.6 22 1.3 26.6 1.3 53.1-4.8 78.8-5.5 23-8.6 46.6-19.5 68.2-3.7 7.2-8.1 14.2-12.2 21.2l-1.7-.7c.8-3.4 1.8-6.7 2.4-10.2 4.8-30 10.5-59.9 14-90.1 4.3-37.8-2.2-75.4-21.1-111.6-4.3-8.4-5.7-14.4.5-21.4 10.3-11.6 10-25.9 9.8-39.9-.1-6.7-.5-13.4-.8-20.5 1.1.3 1.9.3 2.4.6 11.1 8.7 20.8 18.3 27.1 30 9.2 17.1 15.2 34.5 19.5 52.8 6.1 25.9 4.8 50.7-.3 75.5-2.8 14-6.1 27.8-9.7 41.6-1.1 4.2-4.3 7.8-7.4 11.5 7.7-35.6 6.6-71.7 4-107.9z"/></g>', "female5": '<g fill="$[hairColor]" stroke="#000" stroke-width="4"><path d="M18.9 304.5c1.7-11.9 3.6-23.8 5.1-35.7 3.2-25.9 10.2-51.2 22.3-75.5 1.8-3.7 2.9-7.7 4.8-11.3 13.9-25.3 30.4-49.1 56.4-67.7 11.7-8.3 25.7-13.7 40.3-17.8 20.8-5.9 42.2-9.3 64.5-6.5.9.1 1.7.2 2.6.4 8.6 1.8 16.7 4 20.5 10.9 6.8-1.4 13.2-3.3 19.9-4.1 7.7-1.1 14.9.7 21.3 4.2 26.1 14.4 42.8 35 57.2 57 17.7 27.1 27 56.4 33.3 86.5 3.1 14.8 8.6 29.2 12.2 43.9 4.4 18.2 4.6 36.4-3.2 54.2-4.7 10.9-9.1 22-12.1 33.3-1.7 6.9-.2 14.5-.6 21.8-.3 2.3-1.2 4.6-2.7 6.5-2.8 3.8-6.6 7.1-8.9 11-5.2 9-14.4 15-23.7 20.8-4.2 2.6-9.6 4.1-15 6.3-4.5-5.6-9-11.9-7.8-19.4 1.8-11.4 3.4-23.1 7-34.2 6.9-21.3 10.8-42.7 7.5-64.7-2.4-15.5-5.5-30.8-8.7-46.2-1.8-8.8-3.8-17.7-6.6-26.3-1.1-3.6-4.5-6.7-6.8-10.1-2-3.1-3.8-6.1-5.6-9.2-4.3-7.3-8-14.9-13.1-22-6.6-9-17.3-13.4-30.1-13.3-9.2.2-18.4 1-27.4 2.4-5.6.9-9.9-.4-13.7-3-8.1-5.4-25.9-6.7-34.4-1.4-5.8 3.6-11.3 7.6-15.4 12.3-15.1 17.2-29.3 35-44.4 52.3-7.7 8.9-16.6 17-25 25.6 1.1-1.5 2.1-3.1 3.3-4.6 8.8-10.5 17.7-21 26.7-31.3 14.6-16.9 29.1-33.8 44-50.4 7.8-8.8 19.1-11.8 32.1-9.8 4.2.6 8.1 2.1 12.2 2.9 1.3.3 3.5.2 4.4-.5 6.2-4.6 11.6-9.4 11.1-16.9-.1-1.4.9-2.9 1.5-4.3 3.2-6.3 4.9-13.1 5.1-19.9.2-13.4 2.2-26.7 3.3-40 .2-1.9-1.4-4.6-.3-5.7 3.2-3.5.5-5.3-2.4-6.6-4.5-2.1-9.3-4.1-14.4-5.1-11.6-2.4-23.4-2-35.2-.6-44.2 5.4-78.3 23.4-102.8 53.5-12.6 15.5-22.9 32.1-29.8 49.8-6.3 16.2-12.3 32.5-16.3 49-3.7 15.1-3.9 30.7-6.7 46-4.2 23.6.9 46.1 10.5 68.3 3.1 7.1 6.5 14.2 9 21.5 2.1 5.7 6.7 9.5 13.1 13.5-1.5-4.6-2.7-8.1-3.9-11.7-6-17.9-11.6-35.8-9.9-54.6 1.4-15 7-29.2 12.3-43.5 6.8-18.1 13.1-36.3 19.7-54.3.8-1.6 1.7-3.1 2.8-4.6.4.1.8.3 1.2.4-.6 3.3-.8 6.8-2.1 10-6 16-12.1 32-18.4 47.8-5.6 14.1-11.2 28.4-12.8 43.4-1.7 16.6 2.3 32.7 7.7 48.6 2.9 8.3 7.5 16.4 9 24.9 2.1 11.2 9.4 19.2 19.8 25.9 6.5 4.2 13.7 7.8 20.5 11.7 1.5.6 3 1.2 4.6 1.8-5.2-8.3-10-15.6-14.5-23-19.9-33-29.2-67.2-18.8-103.8 2.6-9.1 5-18.3 12.5-25.9-5.9 10.2-9.4 20.9-11.8 32-6.9 31.1.1 60.4 16.2 88.6 5.8 10 12.1 19.8 18.2 29.6.9 1.6 1.5 3.3 2.9 5.9-2.7-.7-4.2-.7-5.2-1.3-10.7-6-21.5-11.7-31.7-18.1-8-5.1-12.2-12.4-15.1-20.3-.7-2.1-2.7-4-4.5-5.7-3.3-3-7.3-5.4-10.2-8.7-2.5-2.8-4.1-6.2-5.6-9.5-2.3-4.9-3.6-10.1-6.3-14.8-8.5-15.3-11.4-31.7-13.9-48.2-.3-1.9-.7-3.7-1-5.6.2-2.3.3-4.6.2-6.8zm312.3-83c.2-.1.5-.2.7-.3.8 1.1 1.7 2.2 2.5 3.4 10.8 16.8 19 34.6 24.3 53 7.2 25.3 6.2 49.9-9 73.7-6.1 9.5-11.3 19.7-14 30.1-4.3 17-6.3 34.5-9.3 52.3 9.2-5.3 17.7-10.7 22.9-18.8 2.2-3.6 4.7-6.9 7.6-10.2 2.4-2.3 3.6-5.4 3.3-8.3-.4-5-1.5-10-.4-14.8 2-9.2 5-18.3 8.8-27.1 11.2-24.7 14.2-49.3 4-74.8-4.9-12.3-6.8-25.6-9.3-38.5-7.3-37.7-22.4-73-48.7-104.9-10-12.2-21.4-23.3-36.7-31.4-12-6.5-27.9-6.9-39.9-.5-1.7 1-2.9 2.5-3.2 4.2-1.2 12.5-2.6 25-3 37.5-.3 9 .2 17.9-4.8 26.3-.8 1.4-1.2 2.9-1.3 4.4-1 6.2-4.9 11.1-10.4 15.3-1.4 1.1-2.6 2.3-3.9 3.4 3.7 2.8 7.2 2.6 11.4 2.2 10-1.1 19.9-2.3 30-2.3 11.8.1 21.7 4.7 28 12.7 5.1 6.6 9 13.8 13.4 20.9 2.6 4 5 8.1 7.3 12.3 2.8 5.1 6.4 10.2 7.8 15.5 3.6 13.6 6.1 27.4 9.2 41.1 7 30.7 8.1 61-3 91.4-4.1 11.1-5.1 23-7.3 34.6-1.1 5.9 2.3 10.8 5.4 15.4 14.9-6.1 13.8-17.1 14.4-27.8.3-7.6 1.3-15.1 3-22.6 3.7-15.6 11.3-30.3 19.4-44.8 8.3-14.8 11-30.2 9.2-46.5-1.8-16.4-7-32.1-14.2-47.3-4.8-9.6-9.6-19.2-14.2-28.8z"/><path d="M87 287.4c-7.5 7.6-10 16.8-12.5 25.9-10.4 36.6-1.1 70.9 19.2 103.8 4.5 7.4 9.2 14.7 14.5 23-1.6-.5-3.1-1.1-4.6-1.8-6.9-3.8-14.1-7.5-20.5-11.7-10.3-6.7-17.8-14.6-19.8-25.9-1.5-8.4-6.3-16.6-9-24.9-5.3-15.9-9.4-32-7.7-48.6 1.5-15 7.2-29.2 12.8-43.4 6.3-15.9 12.4-31.8 18.4-47.8 1.2-3.3 1.4-6.7 2.1-10-.4-.1-.8-.3-1.2-.4-.9 1.5-2.3 2.9-2.8 4.6-6.6 18.1-12.9 36.3-19.7 54.3-5.4 14.2-11 28.4-12.3 43.5-1.7 18.8 3.9 36.7 9.9 54.6 1.2 3.6 2.4 7.1 3.9 11.7-6.5-4-11-7.8-13.1-13.5-2.7-7.3-6-14.3-9-21.5-9.6-22.3-14.7-44.8-10.5-68.4 2.8-15.3 3-30.9 6.7-46 4-16.6 10.1-32.9 16.3-49 6.8-17.7 17-34.2 29.8-49.8C102.4 116 136.4 98 180.7 92.6c11.8-1.4 23.6-1.9 35.2.6 5 1.2 9.9 2.9 14.4 5.1 2.9 1.3 5.5 3.2 2.4 6.6-1.1 1.1.5 3.8.3 5.7-1.1 13.4-3.1 26.7-3.3 40-.1 6.9-1.9 13.6-5.1 19.9-.7 1.4-1.6 2.9-1.5 4.3.6 7.6-4.9 12.3-11.1 16.9-.9.7-3 .7-4.4.5-4.1-.8-8.1-2.3-12.2-2.9-13-2-24.3 1-32.1 9.8-14.9 16.6-29.4 33.6-44 50.4-9 10.5-17.9 20.9-26.7 31.3-1.2 1.4-2.2 3-3.3 4.6-1.1.6-1.7 1.3-2.3 2z"/><path d="M331.2 221.5c4.6 9.6 9.3 19.2 14 28.7 7.3 15.2 12.4 30.9 14.2 47.3 1.7 16.2-.9 31.5-9.2 46.5-8.1 14.5-15.7 29.2-19.4 44.8-1.7 7.5-2.7 15-3 22.6-.6 10.7.5 21.7-14.4 27.8-3.2-4.5-6.6-9.5-5.4-15.4 2.2-11.6 3.2-23.5 7.3-34.6 11.2-30.4 10-60.7 3-91.4-3.1-13.7-5.6-27.5-9.2-41.1-1.4-5.4-4.9-10.5-7.8-15.5-2.3-4.1-4.7-8.2-7.3-12.3-4.3-7-8.2-14.2-13.4-20.9-6.4-8-16.2-12.6-28-12.7-10-.1-20 1.1-30 2.3-4.1.5-7.7.7-11.4-2.2 1.2-1.2 2.5-2.4 3.9-3.4 5.4-4.2 9.3-9.1 10.4-15.3.2-1.5.6-3 1.3-4.4 5-8.3 4.5-17.3 4.8-26.3.4-12.5 1.7-25 3-37.5.3-1.7 1.5-3.2 3.2-4.2 12-6.4 27.9-6 39.9.5 15.3 8.2 26.7 19.3 36.7 31.4 26.3 32 41.4 67.2 48.7 104.9 2.5 12.9 4.4 26.2 9.3 38.5 10.2 25.6 7.2 50.2-4 74.8-3.9 8.8-6.8 17.8-8.8 27.1-1.1 4.7 0 9.8.4 14.8.3 3-.9 6.1-3.3 8.3-2.9 3.2-5.4 6.6-7.6 10.2-5.2 8.1-13.7 13.6-22.9 18.8 3-17.7 4.9-35.2 9.3-52.3 2.7-10.4 7.9-20.6 14-30.1 15.2-23.8 16.3-48.4 9-73.7-5.4-18.4-13.5-36.2-24.3-53-.7-1.1-1.6-2.2-2.5-3.4z"/></g>', "female6": '<g fill="$[hairColor]" stroke="#000" stroke-width="4"><path d="M388.9 299.1c-8.5-37.3-23.3-73.5-39.4-109.4-4.8-10.6-10.1-21.6-18.4-30.8-18.7-20.6-44-36.3-73.2-48.2-15-6-31.3-9.9-48.2-11.4-19-1.9-36.7 1.9-54 7-26.5 7.8-48.2 21.1-67.9 36.1-7.8 5.9-15.3 12.3-20.7 19.5-10.8 14.3-17.3 30-23.9 45.7-16.8 40.1-32.4 80.5-37.5 122.5-1.2 10.2-2.9 20.4 2.5 30.3 2.3 4.2 4.9 8.2 6.9 12.4 2.1 4.3 3.6 8.8 5.5 13.1.5 1.3 1.1 2.9 2.3 3.5 10.6 6.1 21.2 12.1 32.1 17.8 9.2 4.7 16.7 10.3 22.2 18 6.3 8.6 15.2 16.2 23.1 24.2.9.9 2.6 1.3 3.9 1.9.5-.2.9-.5 1.3-.7-10.8-9.8-9.8-22-13.5-33.2-.3-1-.8-2.8-1.3-5-8.9-35.6-14.2-52.9-4.2-101.1 1.5-7.2 1.4-14.9 10.2-20.4 4.9-3 8.8-7.1 13.6-10.2 5.4-3.6 9.1-7.5 9.2-13q.15-.75.6-1.5c4.9-.5 10.1-.2 13.4-1.9 12.8-6.6 26.4-11.9 41.3-15.3-.1-23.4 16.6-47.3 25.9-59.7 12.8 18.9 24.7 38 25.1 58.6 12.2 4.5 24 8.4 34.8 13.3 6.4 2.9 12.2 5.3 20 4.2.6 2.5 1 4.7 1.6 6.9.2 1.2.8 2.4 1.8 3.4 5.8 4.6 11.4 9.2 17.6 13.6s10.7 9.2 11.4 15.9c1.2 11.1 3.7 22.2 4.7 33.4.6 6.8-.6 29.6-7.9 74.3-.3 1.8-.5 3.3-.7 4.2-4 11.8-3.2 23.9-13.8 33.8.5.1 1 .4 1.4.4 1.3-.9 2.7-1.6 3.9-2.5 11.5-9 20-19.6 27.8-30.5 1.8-2.2 4.1-4.1 6.8-5.7 4.2-2.7 8.8-4.9 13.2-7.4 8.7-4.8 17.3-9.7 25.9-14.6 1.9-1.2 4.2-2.3 5-3.9 2.9-5.6 5.4-11.3 7.9-17.1 3.1-7 8.6-14.2 8.3-21.2-.6-16.5-2.9-33-6.6-49.3zM18.4 371.8l-1.8.3c-2.5-5.4-5-10.8-7.4-16.2-5.1-11.3-2.3-22.7-.4-34 6-35 18.3-68.8 31.9-102.4 3.7-9.3 7.9-18.3 11.8-27.5-16.7 59.4-36.4 118.3-34.1 179.8zm76.2 69.3c-1.5-1.5-3.3-2.7-4.5-4.3-9.7-12.3-20.2-24.3-28.9-37-11.3-16.6-12.8-34.6-11.4-52.8 1.7-22.2 10.8-43.1 20.9-64.1v33.6c.4 0 .9.1 1.4.2L85.3 302l1.5.3C73.5 349 81.9 395 94.6 441.1zm228.7-19.7c-4.8 6-9.9 11.8-14.9 17.7-.4.6-1 1-1.6 1.4 4.4-22.6 10-45.6 13.1-68.7s.2-46.3-5.4-69.4c.4-.1.9-.2 1.4-.3 4.4 4.9 8.8 9.8 13.8 14.9 2.9-5.8 1.5-11.3 1.8-16.6.3-5.5.1-11 .1-16.7.4.3.8.4.9.6 9.9 23.3 19.4 46.8 19.2 71.7-.1 15.1-2.7 29.8-11.5 43.5-4.9 7.5-11.1 14.7-16.9 21.9zm57-54.3c-.1 6-1.2 11.9-2.1 17.8-.1 1-1.3 2.1-2.4 2.7-5.8 3.5-11.7 6.9-17.7 10.3-7 4-14.1 7.8-21.2 11.7l-.7-.6c1.3-2 2.2-4.3 4.4-5.1 8.3-7.7 9-16.9 11-26 4.9-22.5 2.1-44.7-6.6-66.2-9.2-22.8-18.8-45.6-30.5-67.7-14-26.2-38-47.1-69.3-63.2-7.3-3.8-15.4-5.8-24.5-4.8 1.8.2 3.5.4 5.3.6 8.6 1 15.9 4.1 22.8 8 20.6 11.5 38.5 24.9 51.6 41.6 9.4 12 15.9 25.1 22.5 38.2 8.4 16.5 6.1 33.5 6.7 51.1-.6-.4-1.1-.8-1.5-1.3-7.9-13.6-21.1-24.2-35.5-34.2-4.4-3-7.5-6.9-8.8-11.2-2.4-7.2-6.9-14-11.1-20.7-9.9-15.9-20-31.8-30.2-47.6-1.6-2.4-3.8-4.6-6.2-7.4 14.8 24.1 29.3 47.4 44 71.3-5.6.1-9.7-.2-14.1-2.1-11.2-4.9-23-8.9-34.5-13.4-1.4-.6-3.5-1.6-3.5-2.4-.6-15.6-8.2-29.7-16.4-43.6-3.1-5.3-6.7-10.4-10.6-16.3-9.4 9.5-14.4 19.7-19.4 29.7-4.8 9.7-9 19.6-9 30.1 0 .7-1.5 1.8-2.6 2.1-13.2 3.5-25.7 8.4-37.2 14.3-3 1.5-7.4 1.5-11.2 2.1-.3-.4-.6-.7-.9-1 13.8-22.5 27.5-44.9 41.2-67.3-.3-.2-.7-.2-1-.4-3.2 4.9-6.5 9.8-9.6 14.7-10 15.7-20.2 31.5-29.8 47.3-2.7 4.3-3.6 9.2-5.6 13.8-.8 1.6-1.9 3-3.5 4.3-10.7 8.3-22.9 15.6-31 25.7-3.2 4-5.9 8.1-9.7 12 0-3.1-.2-6.1 0-9.1.7-10.5-.5-21.2 2.9-31.2 4.4-13 12-25.5 19.1-38 12.6-22.2 34.7-38.7 60.1-52.9 7.6-4.4 16.5-7.1 25.9-8-8.5-.8-16.2 1.1-23.1 4.6-16.4 8.1-31 18.1-43.2 29.7-18.6 17.5-31.2 37.4-39.3 59-4.3 11.6-10.5 22.8-15.2 34.3-8.8 21.5-14.1 43.4-11 66 1.1 8.1 2.5 16.4 5.4 24.3 1.9 5.2 6.6 9.7 10 14.5.5.6.8 1.3 1.8 2.9-2.8-1.4-4.6-2.3-6.2-3.2l-31.2-17.4c-3.5-1.8-5.5-4-5.8-7.6-3.8-40.6 1.9-80.6 13.5-120.6 6.1-21.1 11.5-42.4 17.6-63.5 4.3-14.8 8.4-29.9 21.9-42 9.7-8.5 20.2-16.5 31.3-24 19.1-13.2 41-22.9 66.4-27.7 9.6-1.8 19.7-3.6 29.4-3.3 11.1.3 22.4 2.3 33.1 4.9 32.4 7.6 57.7 23.4 80.8 41.3 9.1 7 17.2 14.8 21.1 24.2 4.8 11.6 8.8 23.3 12.7 35 3.2 9.7 5.9 19.4 8.7 29.1 12.4 43.5 22.3 87.1 21.7 131.8zm3.7 3.9c-2.6-30.9-3.6-61.7-12-92.1-8.4-30.2-16.5-60.4-24.8-90.7 2.6 6.2 5.2 12.4 7.6 18.5 7 18 14.3 35.8 20.7 53.8 9.4 26.3 16.9 53 19 80.4.8 10.9-4.7 20.5-10.5 30.1z"/><path d="M336.2 409c1.3-1.9 2.2-4.2 4.1-5.9 8.3-7.6 9-16.9 11-26 5-22.4 2.1-44.7-6.6-66.2-9.2-22.8-18.8-45.6-30.5-67.7-13.9-26.4-38-47.2-69.3-63.2-7.3-3.8-15.3-5.9-24.5-4.8 1.8.2 3.6.4 5.3.6 8.6 1.1 15.9 4.2 22.8 8 20.6 11.5 38.5 25.1 51.6 41.6 9.5 12.1 15.9 25.1 22.5 38.2 8.4 16.6 6.1 33.6 6.7 51.1-.8-.6-1.3-.9-1.5-1.3-8-13.7-21.1-24.3-35.5-34.2-4.4-3-7.5-6.8-8.8-11.2-2.4-7.2-6.9-14-11.1-20.7-9.9-16-20-31.8-30.2-47.6-1.5-2.4-3.8-4.6-6.2-7.4 14.9 24.1 29.3 47.5 44 71.3-5.6.2-9.7-.2-14.1-2.1-11.2-4.8-23-8.9-34.5-13.4-1.4-.6-3.5-1.6-3.5-2.4-.6-15.6-8.2-29.6-16.4-43.6-3.1-5.3-6.8-10.4-10.6-16.3-9.4 9.6-14.4 19.8-19.4 29.7-4.9 9.7-9 19.5-9 30.1 0 .7-1.5 1.8-2.6 2.1-13.2 3.5-25.7 8.4-37.2 14.3-3 1.5-7.4 1.4-11.2 2.1-.3-.3-.6-.6-.9-1 13.7-22.4 27.4-44.8 41.2-67.3-.3-.2-.7-.2-1-.4-3.2 4.9-6.5 9.8-9.6 14.7-10 15.7-20.1 31.5-29.8 47.3-2.6 4.3-3.6 9.2-5.6 13.8-.7 1.6-1.9 3.1-3.5 4.3-10.7 8.4-22.9 15.7-31 25.7-3.1 3.9-5.9 8-9.7 12 0-3-.2-6 0-9.1.7-10.4-.5-21.2 2.9-31.2 4.4-13 12.1-25.5 19.1-38 12.6-22.2 34.7-38.6 60.1-52.9 7.6-4.3 16.5-7 25.9-8-8.5-.8-16.2 1.1-23.1 4.6-16.4 8.2-30.9 18.2-43.2 29.7-18.6 17.6-31.3 37.4-39.3 59-4.3 11.6-10.5 22.8-15.2 34.3-8.7 21.5-14.1 43.4-11 66 .9 8.2 2.8 16.3 5.4 24.3 1.9 5.1 6.6 9.7 10 14.5.4.6.8 1.3 1.8 2.9-2.8-1.5-4.5-2.3-6.2-3.2l-31.2-17.4c-3.5-1.9-5.5-4-5.8-7.6-3.8-40.7 1.9-80.7 13.5-120.4 6.2-21.1 11.5-42.4 17.6-63.5 4.3-14.9 8.4-30.1 21.9-42 9.7-8.5 20.2-16.5 31.3-24 19.1-13.2 41.1-22.9 66.4-27.7 9.6-1.8 19.7-3.6 29.4-3.3 11.1.4 22.4 2.4 33.1 4.9 32.4 7.6 57.7 23.3 80.8 41.3 9 7 17.2 14.8 21.1 24.2 4.8 11.5 8.8 23.1 12.7 35 3.2 9.6 5.9 19.4 8.7 29.1 12.3 43.5 22.2 87.1 21.7 131.8-.1 5.9-1.2 11.8-2.1 17.8-.3 1-1.2 2-2.4 2.7-5.8 3.5-11.7 7-17.7 10.3-7 3.9-14.1 7.8-21.2 11.7.1.4-.2.2-.4 0z"/><path d="M70.7 282.9v33.7c.5.1 1 .2 1.4.2l13.2-14.7 1.5.3c-13.3 46.8-4.9 92.6 7.8 138.8-1.6-1.4-3.1-2.8-4.5-4.3-9.8-12.3-20.3-24.3-28.9-37-11.3-16.6-12.7-34.5-11.4-52.8 1.7-22.3 10.7-43.3 20.9-64.2zm245.2 19.2 13.6 15c2.9-5.7 1.6-11.2 1.8-16.6s.1-10.9.1-16.7c.4.2.8.4.9.6 10 23.4 19.4 46.8 19.2 71.7-.1 15-2.7 29.7-11.5 43.5-4.9 7.6-11.1 14.6-16.9 21.9-4.8 5.9-9.9 11.8-14.9 17.7-.5.5-1 1-1.6 1.4 4.4-22.6 10-45.6 13.1-68.7s.2-46.4-5.4-69.4c.5-.1 1.1-.2 1.6-.4zM52.5 192c-16.7 59.4-36.4 118.4-34 179.7l-1.8.3c-2.5-5.4-5-10.8-7.4-16.2-5.1-11.3-2.3-22.7-.4-34 6-35 18.3-68.8 31.9-102.4 3.6-9.1 7.8-18.3 11.7-27.4zm294.7-3.8c2.5 6.2 5.1 12.4 7.5 18.6 7 17.8 14.3 35.8 20.7 53.8 9.4 26.4 16.9 53.1 19 80.4.8 10.8-4.7 20.4-10.5 30.1-2.6-30.9-3.5-61.8-12-92.1-8.3-30.3-16.4-60.5-24.7-90.8z"/></g>', "female7": '<g fill="$[hairColor]" stroke="#000" stroke-width="4"><path d="m216.1 60.6 11.1 1.8c15.5 2.3 30 8.1 41.8 16.8 32.1 23.2 57.1 50.5 71.8 84.2 8.9 20.5 15.1 41.5 16.6 63.3 2 29.6-.2 59.2-7.7 88.2-3.2 12.2-3.6 24.2-3.8 36.4-.2 24.4-.1 48.9-.7 73.2-.7 29.5-8.8 58-17.5 86.3-2.2 7.2-4.5 14.4-6.9 21.5-.4 1.1-1.1 1.9-2.2 2.5-1.6-10.2 2.4-20 2.6-30.8-17.2 15.8-34.5 30.4-60.4 36 1-1.5 1.8-3.2 2.6-4.9 13.5-40.7 23-82.4 28.4-124.4 5.4-42.4 13-84.6 9.4-127.1-8.1 1.2-16.5 3.5-24.9 3.7-11.6.2-23.2-1.1-34.8-2.1-1.9-.2-4.7-2.5-5.1-4.2-2.2-9-3.8-18.2-4.8-27.4-1.9-22.2-7.5-44.2-16.6-65.2-.4-1-1.2-1.8-2.2-2.5 1.8 8.3 3.7 16.6 5.4 24.9 4.3 20.4 5.1 40.9 3.4 61.6-.3 4 .5 8.1.1 12.1a5.7 5.7 0 0 1-3.6 4.1c-11.7 3.6-24.6 3.7-36.4.1-3-.9-4.3-2.2-3.5-5.5.9-3.3.4-6.9 0-10.4-2.9-29 1.1-57.5 8.7-85.8.3-1 .5-2 .7-3l-1.7-.4c-4.1 12.5-9.3 24.8-12.2 37.5-3.2 14.6-4.5 29.4-6.7 44.2-.8 5-2 9.9-3 14.8-.6 3-2.6 4.5-6.3 5.3-18.7 3.5-37.1 3.3-55.4-1.8l-5-1.4c2 87.3 13 172.8 41.1 257.6-5.6-1.8-11-2.9-15.8-5.1-15.9-7.3-29.9-17.2-41.2-29-.6-.7-1.3-1.2-3.1-3l4.4 31.5-2 .3c-.7-.8-1.3-1.6-1.7-2.5-7.1-26-15.2-51.9-20.9-78-3.3-15.2-3.5-31.1-3.9-46.7-.6-24.3-.1-48.5-.4-72.9-.1-5-1.6-10-2.6-15.1-1.8-9.1-4-18.2-5.4-27.3-3.6-24.2-5.9-48.4-2.6-72.6 6.8-49.8 28.3-93.8 72.3-128.7 8.3-6.6 16.6-13.3 25.8-19 10.8-6.6 23.8-9 36.9-10.7 1.8-.2 3.5-.7 5.2-1zM200.4 73c2.2-6.8 10.3-6.5 16.3-9.4H183c4.3 1.4 7.6 2.1 10.4 3.6 2.7 1.6 4.7 3.9 7 5.8-2.1-1.1-4.2-2-6.5-2.9-6.4-2-13-5.5-19.3-5.2-8.7.5-17.5 3.4-25.8 6.1-5.4 1.8-10 5.5-15 8.3 23.3-1.2 45.8-2.5 65.9 7.9 20.8-10.3 43.2-9.1 66.1-7.1-11.6-10.3-26.6-13.3-41.8-15.8-.5-.1-1.1-.1-1.6 0-7.2 3-14.6 5.9-22 8.7zm66.2 463.3c16.6-4.9 43.9-22.6 53.9-35.2.9-1.2 1.5-2.8 1.6-4.2 1.5-16 3.2-32 4.1-48.1 3.5-68.8 1.1-137.6-10.1-203.3 6.4 19.3 8.2 41.7 9.9 64 1.8 22.5 3.2 45.2 3.7 67.7.5 22.7.2 45.5-.9 68.3-1.1 22.3-3.4 44.7-5.3 68.4 10.5-32.1 19-63.1 19-95.2-.1-48.5 4-97.1-3.6-145.5l1.5-.2 5.9 41.3 1.5.1c2.6-19.9 6.3-39.9 7.4-59.9.8-15.6-.3-31.3-3.1-46.7-3.3-18.6-7.7-37.1-21.1-53.2-13-15.7-27.8-29.8-45.4-41.8-4.4-3-9.3-5.9-14.6-7.8-17.4-5.9-36-9-54.8-8.9-4.7 0-9.4 2.5-14.1 3.6-1.4.3-2.9.3-4.3 0-5.3-1.2-10.4-3.5-15.7-3.6-7.2-.1-14.4.5-21.4 1.7-14.8 2.4-29.7 4.5-42.4 12.5-16.7 10.4-30.6 23-43.1 36.8-5.3 5.8-10.8 11.9-14.1 18.6-9.1 19.1-14 39.1-16.2 59.6-2.2 20.2.4 40.3 3.1 60.3 1.3 9.4 3.1 18.7 4.7 28 3.5-13.5 2.9-27.3 7.5-39.5-1.1 15.4-2.9 31.8-3.3 48.1-.5 23.5.4 47.1-.1 70.6-.9 38.8 5 77.7 17.5 115 .4 1.2.9 2.5 1.3 3.8.6-.9.9-1.9.7-2.9-2-25.7-4.9-51.4-6-77.2-2.2-53.2.3-106.5 7.5-159.4 1.3-9.6 3.8-19.1 5.7-28.6l1.3.2c-1.1 4.5-2.7 9.1-3.2 13.7-3 31.2-6.5 62.2-8.5 93.4-3.2 48.2-.7 96.5 4.3 144.6.1 2.2 1 4.4 2.5 6.3 12.9 13.5 29 24.6 47.4 32.4 1.9.9 4 1.4 6.6 2.3-3.9-12-8.3-22.9-11-34.1-4.3-17.9-8.2-36-11.2-54.2C102.9 394 93.5 340 96.1 285c-.1-1.3-.4-2.6-.9-3.8-.7-1.8-2.3-3.6-2.3-5.5-.9-40.5 16.4-76.5 38.2-111.5 1.4-1.9 2.9-3.8 4.7-5.6 1.6-1.7 3.2-3.4 4.9-5-3.6 6.6-8.5 12.3-12 18.4-12.4 21.7-22.3 44.1-28.5 67.6-3.4 12.6-5 25.3-2.2 38.3.5 1.4 1.7 2.7 3.3 3.4 18.2 5.2 37.8 5.6 56.4 1.2 1.5-.4 3.6-1.8 3.8-3.1 1.6-7 2.8-14 3.6-21.1 1.8-20.3 5.4-40.4 13-59.8 5.5-14.3 12.7-28.1 21.6-41 .9 1.4 1.5 2.6 2.2 3.5 16 24.5 26.2 51.4 30.1 79.2 1.8 12.7 3.5 25.3 5.6 37.9.3 1.6 2.4 3.9 4.2 4.3 18.9 4.4 37.7 3.7 56.3-1.2 1.2-.3 2.8-1.3 2.9-2.2.8-4.9 2.4-10 1.6-14.8-2-12.8-3.6-25.7-7.9-38-8.9-26-18.5-51.9-39.7-74.2 7.8 4.8 13.8 11.2 17.5 18.7 7.3 13.8 14.5 27.8 20.8 41.9 9 20.2 13.8 41.1 13 62.8 0 1.4.2 3.7-.7 4.3-3.6 2-2.5 4.7-2.6 7.4-.5 19.7.7 39.6-1.6 59.1-5.4 44.2-11.8 88.3-19.4 132.2-2.8 19.8-9.9 38.6-15.4 57.9zm-66.1-374.4-2-.3c-2.9 7.3-6.2 14.4-8.5 21.8-10.2 32.9-11.4 66.4-9.2 100.2.1 1.3 2.5 3.6 3.9 3.6 9.4.5 18.9.6 28.4.6 4.8 0 6.9-2.1 6.3-6.4-.3-3.5-.3-7 .1-10.4 1.7-20.1.6-40.4-3.3-60.3-3.4-16.7-5.6-33.7-15.7-48.8zm-.3-63.1c6.5-4.5 14.1-5.2 21.6-4.7 7.7.5 15.4 1.2 23 2.5 13.4 2.2 26.9 4.5 38.3 11.6 17 10.8 31.9 23.7 44.3 38.3.8 1 1.8 1.9 2.8 2.8 0-1.4-.4-2.8-1.2-4-13.4-23.9-33.3-43.4-56.6-60.8-2.3-1.7-5.2-2.8-8.2-3-12.2-.5-24.5-1.3-36.6-.5-10.2.8-21.2 1.5-28 10-2.1-5-7.2-6.3-12.1-7.6-15.6-4-31.6-4-47.6-2.6-4.3.4-9.2 1.5-12.3 3.8-23.3 17.3-43.1 37-56.5 60.8-.7 1.2-1.3 2.6-1.6 3.2 10.1-9.4 20.5-19.5 31.4-29 13.6-11.9 30-19.7 49.6-22.3 6.2-.9 12.4-2.1 18.6-2.7 10.4-.8 21.2-2.2 31.1 4.2z"/><path d="M266.6 536.3c5.4-19.2 12.5-38.2 15.9-57.5 7.6-43.9 14-88 19.4-132.2 2.4-19.6 1.2-39.4 1.6-59.1.1-2.6-1-5.4 2.6-7.4 1-.6.7-2.8.7-4.3.8-21.7-4-42.7-13-62.8-6.4-14.2-13.5-28.1-20.9-42-3.7-7.5-9.8-13.9-17.5-18.7 21.3 22.3 30.8 48.2 39.8 74.1 4.2 12.3 5.9 25.2 7.9 38 .7 4.8-.8 9.9-1.6 14.8-.1.9-1.7 1.8-2.9 2.2-18.6 5.1-37.5 5.7-56.3 1.2-1.8-.4-3.9-2.7-4.2-4.3-2.2-12.6-3.9-25.2-5.6-37.9-3.8-27.8-14.1-54.6-30.1-79.2-.7-1.1-1.3-2.1-2.2-3.5-8.9 13-16.1 26.7-21.6 41-7.6 19.5-11.2 39.5-13 59.8-.8 7.1-2 14.2-3.6 21.1-.2 1.2-2.3 2.7-3.8 3.1-18.5 4.3-38.1 3.8-56.4-1.2-1.6-.7-2.9-1.8-3.3-3.4-2.8-12.8-1.2-25.6 2.2-38.3 6.2-23.5 16.1-45.9 28.5-67.6 3.5-6.1 8.4-11.8 12-18.4-1.6 1.6-3.3 3.3-4.9 5-1.7 1.7-3.3 3.5-4.7 5.6-21.8 35-39.1 71-38.2 111.5 0 1.8 1.6 3.6 2.3 5.5.6 1.2.9 2.5.9 3.8-2.6 54.8 6.8 108.9 15.6 163.1 3 18.1 6.9 36.2 11.2 54.2 2.7 11.2 7.1 22.1 11 34.1-2.7-.9-4.7-1.5-6.6-2.3-18.4-7.8-34.6-18.8-47.5-32.4-1.5-1.8-2.4-4-2.5-6.3-5-48.1-7.5-96.3-4.3-144.6 2.1-31.2 5.5-62.3 8.5-93.4.5-4.6 2.1-9.1 3.2-13.7l-1.3-.2c-1.9 9.5-4.4 19-5.7 28.6-7.2 52.9-9.7 106.2-7.5 159.4 1.1 25.8 3.9 51.5 6 77.2.2 1.1-.1 2-.7 2.9-.4-1.2-.9-2.5-1.3-3.8-12.5-37.4-18.5-76.2-17.6-115.1.5-23.5-.5-47.1.1-70.6.4-16.3 2.2-32.7 3.3-48.1-4.5 12.3-4 26-7.5 39.5-1.6-9.4-3.4-18.7-4.7-28-2.7-20-5.3-40.1-3.1-60.3 2.2-20.5 7-40.6 16.2-59.6 3.2-6.7 8.8-12.8 14.1-18.6 12.4-13.8 26.4-26.4 43.1-36.8 12.7-8 27.6-10 42.4-12.5 7-1.2 14.2-1.9 21.4-1.7 5.3.2 10.5 2.5 15.7 3.6 1.4.3 2.9.3 4.3 0 4.7-1.2 9.4-3.6 14.1-3.6 18.8 0 37.4 3 54.8 8.9 5.2 1.7 10.1 4.7 14.6 7.8 17.7 12 32.4 26.1 45.4 41.8 13.4 16.1 17.8 34.7 21.1 53.2 2.8 15.4 3.8 31.1 3.1 46.7-1.1 20-4.8 40-7.4 59.9l-1.5-.1-5.8-41.3-1.5.2c7.6 48.4 3.5 97 3.6 145.5 0 32.1-8.5 63.2-19 95.2 1.9-23.7 4.3-46 5.3-68.4 1.1-22.7 1.4-45.4.9-68.3-.5-22.6-2-45.2-3.7-67.7-1.8-22.4-3.5-44.9-9.9-64 11.2 65.8 13.6 134.5 10.1 203.3-.8 16.1-2.6 32.1-4.1 48.1-.1 1.5-.7 3-1.6 4.2-10.4 12.5-37.7 30.2-54.3 35.1zM325.7 204c-1.2-33-20.8-56.6-52.9-74-15.7-8.5-32.9-11.4-51.1-9.7-6.3.6-12.4 3.2-18.5 4.9l.5 1.3c4.4-1.4 8.8-3.5 13.4-4.1 17.3-2 34.1-.4 49.6 7.1 28.1 13.6 47.7 32.9 55.2 59.9 1.3 5 2.5 9.7 3.8 14.6zm-250.8-2.8c1.9-6.2 3.4-12.7 5.8-18.8 10.4-27.3 32.4-46 63.4-56.8 16.4-5.7 33.9-6.3 51-.2-3.9-1.9-7.8-4-12-4.5-14.4-1.9-28.9-1.6-42.5 3.5-26.1 9.9-45.9 25.4-58 47.4-5.2 9.1-7.8 19.2-7.7 29.4z"/><path d="M200.5 161.9c10.1 15.1 12.3 32.1 15.7 48.8 3.9 19.9 5.1 40.2 3.3 60.3-.4 3.5-.4 7-.1 10.4.6 4.3-1.5 6.3-6.3 6.4-9.5 0-18.9-.1-28.4-.6-1.4-.1-3.8-2.3-3.9-3.6-2.2-33.7-1-67.3 9.2-100.2 2.3-7.4 5.6-14.5 8.5-21.8zm-.3-63.1c-9.9-6.3-20.6-5-31.2-4-6.2.6-12.4 1.8-18.6 2.7-19.6 2.6-36 10.4-49.6 22.3-10.9 9.6-21.3 19.7-31.4 29 .3-.5.9-1.8 1.6-3.2 13.4-23.9 33.2-43.5 56.5-60.8 3.1-2.3 8.1-3.5 12.3-3.8 16-1.3 32-1.4 47.6 2.6 4.9 1.2 10 2.6 12.1 7.6 6.8-8.5 17.8-9.3 28-10 12.1-.9 24.4 0 36.6.5 3 .3 5.9 1.2 8.2 3 23.2 17.4 43.1 36.9 56.6 60.8.8 1.2 1.2 2.6 1.2 4-.9-.9-1.9-1.8-2.8-2.8-12.4-14.6-27.3-27.5-44.3-38.3-11.3-7.2-24.9-9.4-38.3-11.6-7.6-1.2-15.3-2-23-2.5-7.5-.7-15.1-.1-21.5 4.5z"/><path d="M200.4 73.1c7.4-2.9 14.8-5.8 22.2-8.6.5-.1 1.1-.1 1.6 0C239.5 67 254.5 70 266 80.3c-22.9-2-45.3-3.2-66.1 7.1-20.2-10.4-42.7-9-65.9-7.9 5-2.9 9.5-6.5 15-8.3 8.3-2.9 17-5.8 25.8-6.1 6.3-.3 12.9 3.2 19.3 5.2 2.2.9 4.4 1.7 6.5 2.9z"/><path d="M200.5 73c-2.4-1.9-4.4-4.3-7.1-5.8s-6.1-2.2-10.4-3.6h33.7c-6 3-14.1 2.6-16.2 9.4-.1.1 0 0 0 0zm125.2 131c-1.3-4.9-2.5-9.8-3.8-14.6-7.6-27-27-46.3-55.2-59.9-15.5-7.5-32.3-9.1-49.6-7.1-4.6.6-8.9 2.7-13.4 4.1l-.5-1.3c6.2-1.6 12.2-4.2 18.5-4.9 18.2-1.8 35.4 1.2 51.1 9.7 32.1 17.5 51.7 41.1 52.9 74zm-250.8-2.8c-.2-10.2 2.5-20.2 7.7-29.4 12.1-22 31.9-37.6 58-47.4 13.6-5.1 28-5.4 42.5-3.5 4.2.6 8.1 2.7 12 4.5-17.1-6.1-34.6-5.5-51 .2-31 10.6-53 29.3-63.4 56.8-2.4 6.1-3.9 12.4-5.8 18.8z"/></g>', "female8": '<g fill="$[hairColor]" stroke="#000" stroke-width="4"><path d="M218.5 42.8c5.4-7.8 13.7-12.2 23.7-14.9C228 39.3 214 50.7 208.4 68.2c3.4-.2 5.8-.3 8.1-.5 11.7-1.3 23.5 1.3 33 7.2 16.9 10.1 29.8 24 37.3 40.2 1.1 2.5 2.6 5.2 2.3 7.7-.5 4.3 1.8 6.4 5.7 8.6 28.8 16.9 46.9 40.3 56.6 68.2 8.3 23.9 12.2 48.2 7.2 73 3.2 15.2-.6 30.2-2.2 45.2-2.4 22-9.4 42.9-27.3 60-16.7 15.9-33.6 31.6-50.4 47.4-.9.7-1.9 1.2-2.9 1.7l-1.1-.7c.8-1.4 1.6-2.8 2.5-4.2 9.6-14.9 19.9-29.4 28.6-44.6 18-31.3 18.5-63.7 5.1-96.3-2.2-5.5-5.3-10.8-9.1-15.7-10.2-12.7-21.1-25-32.5-38.2-.3 1.1-.5 2.3-.6 3.4-.2 7.7-.4 8.3-9.4 9.7-8.2 1.3-16.4 2.3-24.7 2.8-32.6 2.2-65.2 2-97.7-2.3-1.3-.2-2.6-.6-3.9-.7-6-.7-9.2-3.3-8.2-8.6.1-1.6.1-3.2 0-4.7-19.7 23.1-42.7 43.1-48.4 71.7-5.4 26.9-3.8 53 10.6 77.7 9.1 15.6 19.5 30.6 29.3 45.9 1 1.4 1.5 3 1.4 4.6-.9-.3-2-.5-2.6-1-19.1-18.1-38.5-36-57.1-54.5-5.2-5.2-8.4-12-11.2-18.4-4.1-9.6-7-19.6-10.5-29.4v-12.3c.4-4.9.7-9.7 1.3-14.5.8-6.1 2-12.2 2.6-18.3.6-4.2.7-8.5.4-12.7-4.8-43 7.9-81.6 40.6-115.4 10.4-10.9 22.7-20.4 36.5-28.1 3-1.7 3.8-3.5 2.9-6.3-4.4-13.5.4-24.2 14-32.2 14.2-8.3 29.2-15.4 46.3-18.1 6.6-1 13.7-.2 20.8-.2-5.1-5-12.1-9-19.6-12.3s-15.1-5.9-22.6-8.8c6-1.6 19.3 2.5 37.2 11.5-3-11.4 4.5-42.4 12.7-51-.9 7.2-2.1 13.8-2.5 20.5-.6 7.7-.7 15.4-.6 23.2 0 1.4 1.7 2.8 2.7 4.2-.1 1.9-.3 3.8-.4 6.5l23.3-25.5-.5-.5zm-90.3 94.3c-13.2 7-26.9 13.1-39 20.8-14.5 9.3-28.2 20-34.1 35.2-8.4 21.7-15.1 43.7-12.3 66.9.3 2.5.4 5.1.5 7.6 1.5-1.2 2.7-2.6 3.4-4.2 9.5-17.4 18.3-35 28.6-52 6.6-10.9 15.3-21 23.2-31.4 1-1.3 2.9-2.2 4.4-3.3-1.5 3.1-3.7 5.3-5.7 7.6-21.5 25.7-36.3 54.2-49.9 83.2-4.5 9.6-7.6 19.6-7.5 30.1.1 3.8-.1 7.6-.5 11.4-2.4 19.7 6.4 37.2 15.2 54.7 1.3 2.3 2.9 4.4 4.9 6.3 14.5 14.2 29 28.3 43.6 42.4.9.8 2 1.5 3 2.2q-.3-2.4-1.8-4.5c-7.6-12.5-16.6-24.6-22.6-37.6C62.2 330 66.2 289.3 99 251.8c5.2-6 10.9-11.8 16-17.8 4.1-4.9 8.8-9.7 11.3-15.2 6-13.2 10.9-26.7 16.5-40.7 0 1.3-.2 2.5-.4 3.8-2.4 6.8-5 13.5-7.4 20.3s-4 13.6-6.7 20.2c-4.4 10.8-1.4 15.5 12 17.1 25.3 2.8 50.8 4.1 76.3 2.6 14.1-.8 28.1-2.4 42.2-3.5 6.1-.5 7.9-3.2 7.2-8-1.5-11.1-4.7-21.9-9.5-32.3-2.7-5.8-4.4-11.9-6.5-17.9 6 12.1 11 24.3 16.2 36.6.9 2.4 2.1 4.7 3.7 6.8 8.3 9.8 16.8 19.5 25.3 29.1 27.2 30.6 33 64.8 23.7 101.2-5.3 20.7-18.2 38.7-30.4 56.9l-2.7 4.2c11.3-9.1 21.2-19.1 32-28.4 19.5-16.8 30.6-37.1 35.5-59.7 2.3-10.8 1.9-22 3.6-33 1.6-10.7-1.2-20.1-7.9-29.2-5-6.7-9.6-13.6-13.8-20.6-12.5-21.8-24.7-43.7-41.9-63.3-.2-.2 0-.7 0-2.1 2.1 2.1 3.6 3.4 4.9 4.9 16.9 19.4 28.3 41.3 41.4 62.5 4.5 7.3 10.1 14.2 15.2 21.3 1.3-1.2 2.1-2.7 2.3-4.3 3.4-29.6-4.7-59.3-23.1-84.8-9-12.6-20-23.6-35.5-30.8-3.8-1.8-8-2.9-12.1-4.4 24.4 4.5 38 19.8 51.2 35.6-11.7-19-26.9-35.4-48.7-47.2-2.9 4.4-3.2 10-9.7 12.2.3-1.7.9-3.3 1.9-4.7 5.3-7.8 6.7-15.7 2.6-24.3-7.9-16.3-20.7-29-37.9-39.2-11.4-6.8-23.2-6.8-34.9-5.2l7.1 13.3-2 .7c-.8-1.6-1.6-3.2-2.5-4.8-1.1-1.9-2-4.2-3.8-5.6-7-5.4-15.5-8-25-6.5-19.5 3.1-36.6 10.6-52 21-10.3 7-12.5 16.2-8.9 26.5 1.7 4.9.4 8.1-4.8 10.7-21.3 10.7-35.9 26.7-49.2 43.7-.2.3-.2.6-.2.9 9-6.4 17.7-13.4 27.3-19.4 9.4-5.8 20-10.1 31.3-13.9zm76.9-119.4c-8 16-12.7 37 0 45.5z"/><path d="M128.2 137.1c-11.2 3.8-22 8.1-31.5 14S78.4 164 69.4 170.5c0-.3 0-.7.2-.9 13.4-17 27.9-33.1 49.2-43.8 5.2-2.6 6.6-5.8 4.8-10.7-3.6-10.3-1.5-19.5 8.9-26.5 15.3-10.4 32.4-18 52-21 9.4-1.5 18 1.2 24.9 6.6 1.8 1.4 2.7 3.7 3.8 5.6.9 1.6 1.7 3.2 2.5 4.8l2-.7-7.1-13.3c11.8-1.6 23.5-1.5 34.9 5.2 17.2 10.3 30 23 37.9 39.3 4.2 8.6 2.8 16.5-2.6 24.3-1 1.5-1.7 3.1-1.9 4.7 6.5-2.2 6.8-7.8 9.7-12.2 21.9 11.8 37 28.2 48.7 47.2-13.2-15.8-26.9-31.1-51.2-35.6 4 1.4 8.3 2.6 12.1 4.4 15.4 7.2 26.5 18.2 35.4 30.7 18.4 25.5 26.5 55.2 23.1 84.8-.2 1.6-1 3.1-2.3 4.3-5.1-7.1-10.7-13.9-15.2-21.3-13.1-21.2-24.5-43.1-41.4-62.5-1.3-1.5-2.8-2.8-4.9-4.9 0 1.3-.2 1.8 0 2.1 17.2 19.6 29.5 41.5 41.9 63.3 4.2 7.1 8.8 14 13.8 20.6 6.7 9 9.5 18.5 7.9 29.2-1.7 11-1.3 22.2-3.6 33-4.9 22.6-16 42.9-35.5 59.7-10.8 9.3-20.6 19.3-32 28.4l2.7-4.2c12.2-18.2 25.2-36.2 30.4-56.9 9.3-36.4 3.5-70.6-23.7-101.2-8.5-9.6-17-19.3-25.3-29.1-1.6-2.1-2.8-4.4-3.7-6.8-5.1-12.3-10.1-24.6-16.2-36.6 2.1 6 3.8 12.1 6.5 17.9 4.8 10.4 8 21.3 9.5 32.3.6 4.7-1.1 7.5-7.2 8-14.1 1.1-28.1 2.7-42.2 3.5-25.5 1.5-50.9.3-76.3-2.6-13.5-1.5-16.5-6.3-12-17.1 2.7-6.6 4.4-13.5 6.7-20.2s5-13.5 7.4-20.3c.3-1.3.4-2.5.4-3.8-5.6 13.9-10.5 27.5-16.5 40.7-2.5 5.5-7.2 10.3-11.3 15.2-5.1 6.1-10.7 11.8-16 17.8-32.8 37.5-36.8 78.2-17.3 120.7 6 13 15 25.1 22.6 37.6q1.5 2.1 1.8 4.5c-1.1-.7-2.1-1.4-3-2.2C88.5 398.3 74 384.1 59.5 370c-2-1.9-3.6-4-4.9-6.3-8.7-17.5-17.6-35-15.2-54.7.4-3.8.6-7.6.5-11.4-.1-10.5 3-20.5 7.5-30.1 13.5-29 28.4-57.5 49.9-83.1 1.9-2.3 4.1-4.5 5.7-7.6-1.5 1.1-3.4 1.9-4.4 3.3-7.9 10.4-16.6 20.4-23.2 31.4-10.3 17-19.2 34.6-28.7 52-.7 1.6-1.9 3.1-3.4 4.2-.2-2.5-.2-5.1-.5-7.6-2.8-23.2 4-45.2 12.3-66.9C61 178 74.7 167.3 89.2 158c12.1-7.9 25.7-13.9 39-20.9zM223.6 75c7.5 3.3 15.4 6.5 22.9 10.1 7.9 3.8 12.5 10.2 15.5 16.9 3.3 6.8 5.6 13.9 7 21.1 1.1 7.1.2 14.4.2 21.9 9.7-38.8-15.4-66.6-45.6-70zm-34.2 5.6-1.7-1.3c-8.8 8.3-18.3 16.2-26.3 25-10.5 11.7-14.2 25.2-11.4 39.8.6 2.3 1.5 4.6 2.5 6.8-3.3-27.4 2.1-41 24.5-60.1 4.1-3.4 8.3-6.8 12.4-10.2zm44.8 11.5c16.4 21.7 23.6 43.7 4.6 66.9 18.1-9 17.1-47.4-4.6-66.9zm-40.5 69.6c0-12.3-.7-23.7.2-35.2s3.3-22.7 5.1-34c-6.8 22.6-9.6 45.3-5.3 69.2zm24.1.1c5.7-5.6 7.8-50 2.6-62.7 1.4 21 2 42.1-2.6 62.7zm-85-24.5c-7.7-24.4 4.3-41.1 28.5-54.5-23.9 6.6-42 41.4-28.5 54.5zm35.8 41.3c-4.8 9.7-9.6 34.8-8.4 44.5.7 5.4 2 10.8 7.1 14.9-11.2-20-1.6-39.6 1.3-59.4zm50 59.1c1.5-19.1 1.3-38.1-3.4-56.4 1.1 18.4 2.2 37.4 3.4 56.4zm-37.7-75.8c-6-16.6-5.4-33.4-1-50.2-5.5 16.9-6.4 33.6 1 50.2zm24.2-144.3v45.5c-12.7-8.4-8.1-29.4 0-45.5z"/><path d="M223.6 75c30.2 3.4 55.3 31.2 45.7 70.1 0-7.6.9-14.9-.2-21.9-1.4-7.2-3.8-14.3-7-21.1-3.1-6.8-7.6-13.2-15.5-16.9-7.6-3.7-15.5-6.9-23-10.2zm-34.2 5.6c-4.1 3.4-8.3 6.8-12.3 10.3-22.5 19.1-27.8 32.7-24.5 60.1-1-2.2-1.9-4.5-2.5-6.8-2.8-14.6 1-28.1 11.4-39.8 7.9-8.8 17.5-16.7 26.3-25z"/><path d="M234.2 92.1c21.6 19.6 22.7 58 4.6 66.9 19-23.3 11.9-45.2-4.6-66.9zm-40.5 69.6c-4.3-23.8-1.5-46.6 5.3-69.2-1.8 11.4-4.2 22.6-5.1 34s-.2 22.9-.2 35.2zm24.1.1c4.6-20.6 4-41.6 2.6-62.7 5.2 12.6 3.1 57.1-2.6 62.7zm-85-24.5c-13.5-13.1 4.6-47.9 28.5-54.5-24.2 13.4-36.2 30.1-28.5 54.5zm35.8 41.3c-2.9 19.9-12.6 39.4-1.3 59.4-5.1-4.1-6.4-9.5-7.1-14.9-1.2-9.7 3.7-34.8 8.4-44.5zm50 59.1c-1.1-19-2.3-37.9-3.4-56.4 4.7 18.2 4.9 37.3 3.4 56.4zm-37.7-75.8c-7.4-16.6-6.5-33.4-1-50.2-4.4 16.8-5 33.6 1 50.2z"/></g>', "female9": '<g fill="$[hairColor]" stroke="#000" stroke-width="4"><path d="M216.2 66.7c3.7.6 7.4 1.3 11.1 1.9 15.5 2.3 30.1 8.2 42 17.1 32.2 23.8 57.4 51.6 72.1 86.1 8.9 20.9 15.2 42.4 16.7 64.7 2 30.3-.2 60.6-7.7 90.2-3.2 12.5-3.7 24.7-3.8 37.2-.2 25-.1 49.9-.7 74.9-.7 30.1-8.8 59.3-17.6 88.3-2.2 7.4-4.5 14.7-6.9 22-.3 1.1-1.1 2-2.2 2.6-1.9-10.4 2.6-20.5 2.3-31.3-17.1 16-34.5 30.9-59.7 36.4C290 470.4 301.2 383 303 293.7l-10.6 2.7-.7-1.3c1.9-.8 3.9-1.6 6-2.1 3.3-.7 4.3-2.1 4.7-5.1 4.7-30-7.8-57-19.5-84.2-.9-1.7-2.4-3-4.3-3.8-13.9-5.9-28.5-10.5-43.5-14-11.1-2.7-20.1 1.6-30.1 2.8-3.2.3-6.5.3-9.8 0-1.6-.2-3.2-.7-4.6-1.3-13.4-4.6-26.5-2.5-39.3 1.7-10 3.2-19.7 6.9-29.5 10.6-1.9.8-3.5 2.1-4.4 3.7-9.8 21.1-18.4 42.5-20.4 65.3-.7 7.3.7 14.7 1.1 22.1.1 2.5 0 5.1-.1 7.6-2 36.7 2.7 73.1 8 109.4 5 33.8 11.2 67.5 17.9 101.1 2.9 14.5 8.3 28.5 12.7 42.8.4 1.3 1.2 2.5 2.4 5.3-6.3-2-11.7-3.2-16.5-5.4-16-7.4-30-17.4-41.5-29.5-.6-.7-1.3-1.3-3.1-3l4.4 32.2-2 .3c-.7-.8-1.3-1.6-1.7-2.5-7.2-26.6-15.2-53-21-79.8-3.3-15.6-3.6-31.8-4-47.7-.6-24.8-.1-49.6-.4-74.4-.1-5.1-1.6-10.2-2.6-15.4-1.8-9.3-4-18.6-5.4-27.9-3.6-24.7-5.9-49.4-2.6-74.2C49.4 178.9 71 133.8 115.2 98c8.3-6.7 16.6-13.7 25.9-19.4 10.9-6.7 23.9-9.2 37.1-10.9 1.8-.2 3.5-.7 5.2-1zm-15.7 12.7c2.2-7 10.3-6.6 16.3-9.6h-30.7l14.4 9.6c-2.1-1.1-4.2-2.1-6.5-2.9-6.4-2-13-5.6-19.4-5.3-8.8.5-17.6 3.4-25.9 6.3-5.4 1.9-10.1 5.6-15 8.5 23.4-1.2 46-2.6 66.2 8 20.9-10.5 43.4-9.3 66.4-7.3-11.6-10.5-26.6-13.6-41.9-16.2-.5-.1-1.1-.1-1.6 0-7.4 3-14.8 6-22.3 8.9zM59 284l.8.1c-1.2 16.7-3 33.3-3.4 50-.5 24.3.3 48.7-.1 73-.6 37.8 4.1 74.9 16.1 111.3 1.1 3.2 1.9 6.3 2.8 9.5.7-1 .9-2.2.7-3.3-2-26.1-4.8-52.3-5.9-78.4-2.2-54.4.3-108.9 7.5-163 1.3-9.9 3.8-19.7 5.8-29.5l1.3.2c-1.1 4.8-2.8 9.6-3.3 14.4-3.1 32.3-6.5 64.5-8.6 96.9-3.1 48.7-.6 97.4 4.3 145.9.2 2.2.9 4.8 2.4 6.4 13.2 14.3 30 25.8 49.1 33.9 1.5.6 3.1 1.1 4.7 1.5-.8-3.3-1.5-6.3-2.4-9.3-3.7-12.1-8.7-24.1-11.1-36.4-6-31.5-11.4-63.1-15.8-94.8-5.4-38.5-10.6-77-8-115.9 0-1.4-.2-2.7-.7-4-.8-2.2-2.4-4.3-2.5-6.5-1.1-27 7.3-52.4 18.7-77.3.5-1.2 1.9-2.7 1.4-3.4-3.1-4.7 1.8-5.3 4.6-6.8 2.6-1.4 5.3-2.6 8.2-3.5 12.3-3.9 25-7.2 37-11.6 6.7-2.5 12.8-2.3 19.3-.7 11.5 2.8 23 3.4 34.6.2 8-2.2 15.8-2.2 23.3 1.4 1.2.4 2.4.7 3.6 1 14 4.9 28 9.7 41.9 14.7 1.2.4 3 2.1 2.7 2.5-3 5.1 1.7 8.8 3.4 12.8 9.8 23.1 16.7 46.5 15.7 71.3-.1 1.6-.4 3.3-1 4.9-.6 1.9-2.2 3.7-2.2 5.6-.1 12.7.9 25.5 0 38.2-1.6 21.6-3.9 43.3-6.6 64.8-6.4 51.5-12.8 103-31.8 153.6 21.7-8.2 40.7-20.8 55.4-36.8 1-1.3 1.6-2.8 1.6-4.3 1.9-26.5 4.8-52.9 5.2-79.4.5-31.8-.6-63.6-2.2-95.3-1-21.3-3.8-42.6-6.2-63.9-.8-7-2.7-14-4.1-20.9l1.8-.1c17 91.5 16.8 183.4 7 275.6 8.1-25.8 16.7-51.5 17.8-78.3 2.2-55.5 4.6-111.1-1-166.7 2 14.1 4 28.2 6 43.2.5-1.9 1-3.1 1.2-4.3 2.7-19.7 6.5-39.3 7.6-59.1.8-15.5-.3-30.9-3.1-46.2-3.4-19-7.8-37.9-21.1-54.4-12.8-16-28.1-30.4-45.5-42.8-8.5-6.1-18.7-10.2-29.5-12.1-10.6-1.9-21.3-3.6-32-4.8-7.9-.9-15.9-.8-22.7 3.9-.8.5-2.7.1-4-.2-5.6-1.3-11.2-3.6-16.8-3.8-6.8-.3-13.7.6-20.5 1.8-15 2.5-30.2 4.7-43 13-16.9 10.9-31.2 24-43.8 38.5-4.9 5.7-10.2 11.4-13.2 17.8-9.2 19.5-14 40-16.3 61-2.2 20.7.3 41.2 3.1 61.7 1.3 9.7 3.1 19.2 4.7 28.8h1zm141.2-178.3c6.4-4.7 13.8-5.3 21.3-4.8 7.8.4 15.5 1.3 23.1 2.5 13.6 2.3 27.4 4.6 38.9 12 17.1 11 32 24.3 44.5 39.2.8.9 1.8 1.9 2.7 2.8.2-1.1-.1-2.3-.7-3.3-13.6-24.7-33.7-45-57.3-63-2.3-1.7-5.2-2.8-8.2-3-12.4-.5-25-1.3-37.3-.4-10 .7-20.9 1.6-26.5 9-3.9-2.1-7.3-4.7-11.3-5.8-16.6-5-33.7-4.9-50.9-3.1-3.9.4-8.5 1.6-11.3 3.7-23.2 17.6-43 37.6-56.5 61.8-.8 1.4-1.5 2.9-1.9 3.7 10.4-9.8 20.7-20.1 31.7-29.9 13.5-12 29.8-19.9 49.3-22.6 6.4-.9 12.8-2.2 19.2-2.8 10.6-1.1 21.4-2.4 31.2 4z"/><path d="m59 284-5.8 41.5h-1c-1.6-9.6-3.4-19.2-4.7-28.8-2.7-20.5-5.3-40.9-3.1-61.7 2.2-21 7.1-41.4 16.3-61 3-6.4 8.3-12.2 13.2-17.8 12.5-14.5 26.8-27.5 43.8-38.5 12.9-8.3 28-10.4 43-13 6.7-1.1 13.7-2.1 20.5-1.8 5.7.3 11.2 2.5 16.8 3.8 1.3.3 3.2.7 4 .2 6.8-4.7 14.8-4.8 22.7-3.9 10.7 1.2 21.4 3 32 4.8 10.9 1.9 21 6 29.5 12.1 17.4 12.4 32.7 26.8 45.5 42.8 13.4 16.5 17.8 35.4 21.1 54.4 2.8 15.3 3.9 30.8 3.1 46.3-1.1 19.7-4.9 39.4-7.6 59.1-.2 1.2-.6 2.3-1.2 4.3-2.1-15-4.1-29.1-6-43.2 5.6 55.6 3.1 111.2 1 166.7-1.1 26.8-9.7 52.5-17.8 78.3 9.8-92.1 10-184.1-7-275.6l-1.8.1c1.4 7 3.4 13.9 4.1 20.9 2.4 21.3 5.1 42.6 6.2 63.9 1.5 31.7 2.6 63.6 2.2 95.3-.4 26.5-3.3 52.9-5.2 79.4-.1 1.5-.6 3-1.6 4.3-14.7 15.9-33.7 28.6-55.4 36.8 19-50.6 25.5-102.1 31.8-153.6 2.7-21.6 5-43.2 6.6-64.8.9-12.7-.1-25.4 0-38.2 0-1.9 1.6-3.7 2.2-5.6.6-1.6.9-3.2 1-4.9 1-24.8-5.9-48.2-15.7-71.3-1.7-4-6.3-7.7-3.4-12.8.2-.4-1.6-2.1-2.7-2.5-13.9-5-28-9.8-41.9-14.7-1.2-.3-2.4-.6-3.6-1-7.5-3.6-15.3-3.6-23.3-1.4-11.6 3.2-23 2.6-34.6-.2-6.4-1.6-12.6-1.8-19.3.7-12 4.5-24.7 7.7-37 11.6-2.9.9-5.6 2.1-8.2 3.5-2.8 1.5-7.7 2.1-4.6 6.8.5.7-.9 2.3-1.4 3.4C100.3 233.5 91.9 259 93 286c.1 2.2 1.8 4.3 2.5 6.5.5 1.3.8 2.6.7 4-2.6 38.9 2.7 77.4 8 115.9 4.4 31.7 9.9 63.3 15.8 94.8 2.3 12.3 7.3 24.3 11.1 36.4.9 3 1.6 6 2.4 9.3-1.6-.4-3.2-.9-4.7-1.5-19.1-8-35.8-19.6-49-33.9-1.5-1.7-2.2-4.2-2.4-6.4-5.1-48.6-7.6-97.2-4.5-145.9 2.1-32.3 5.5-64.6 8.6-96.9.5-4.8 2.2-9.6 3.3-14.4l-1.3-.2c-2 9.8-4.4 19.6-5.8 29.5-7.2 54.1-9.7 108.6-7.5 163 1.1 26.2 3.9 52.3 5.9 78.4.2 1.2-.1 2.3-.7 3.3-.9-3.2-1.8-6.4-2.8-9.5-12.1-36.3-16.8-73.4-16.2-111.2.4-24.3-.5-48.7.1-73 .4-16.7 2.2-33.4 3.4-50zm144.1-149.7c5.3-1.7 9.5-3.9 14-4.4 17-2 33.6-.6 48.8 6.8 28.8 13.8 48.7 33.6 56.4 61.6 1.4 5 2.6 10.1 3.9 15.2-1.2-33.8-20.8-58.1-53.1-75.8-9.9-5.4-20.5-9.3-32.3-9.9-12.8-.8-26-2-37.7 6.5zm-7.9-2c-4-1.4-7.8-3.5-11.9-4-13.2-1.9-26.6-2.1-39.1 2.4-36.3 13-60.7 35.1-68.8 69-.8 3.4-1 6.9-1.5 10.4 1.3-1.6 2.1-3.4 2.3-5.3 5-23.7 18.4-43.2 40.5-58.1 23.4-15.9 48.8-22.7 78.5-14.4z"/><path d="M200.2 105.7c-9.8-6.4-20.6-5.1-31.2-4.2-6.4.6-12.8 1.9-19.2 2.8-19.5 2.7-35.8 10.6-49.3 22.7-11 9.8-21.4 20.1-31.7 29.9.4-.9 1.2-2.3 1.9-3.7C84.2 129 104 109 127.2 91.5c2.9-2.2 7.4-3.3 11.3-3.7 17.2-1.8 34.3-1.9 50.9 3.1 3.9 1.2 7.3 3.7 11.3 5.8 5.6-7.4 16.5-8.2 26.5-9 12.3-.9 24.8-.1 37.3.4 3.1.2 5.9 1.3 8.2 3 23.6 17.9 43.8 38.3 57.3 62.9.6 1 .9 2.2.7 3.3-.9-.9-1.9-1.8-2.7-2.8-12.4-14.9-27.4-28.1-44.5-39.2-11.5-7.4-25.3-9.7-38.9-12-7.6-1.2-15.3-2.1-23.1-2.5-7.4-.4-14.8.3-21.3 4.9z"/><path d="M200.5 79.4c7.4-3 14.9-5.9 22.3-8.9.5-.1 1.1-.1 1.6 0 15.3 2.5 30.4 5.6 42 16.2-23-2-45.4-3.2-66.4 7.3-20.3-10.6-42.9-9.2-66.2-8 5-2.9 9.6-6.6 15-8.5 8.3-2.9 17.1-5.8 25.9-6.3 6.3-.3 13 3.3 19.4 5.3 2.2.8 4.4 1.8 6.5 2.9z"/><path d="m200.6 79.3-14.4-9.6h30.7c-6 3-14.2 2.7-16.3 9.6-.1.1 0 0 0 0zm2.5 55c11.7-8.5 24.9-7.3 37.8-6.6 11.8.7 22.4 4.5 32.3 9.9 32.3 17.7 51.9 42 53.1 75.8-1.3-5.1-2.6-10.1-3.9-15.2-7.7-28-27.7-47.8-56.4-61.6-15.3-7.4-31.9-8.7-48.8-6.8-4.6.6-8.8 2.8-14.1 4.5zm-7.9-2c-29.6-8.4-55-1.5-78.5 14.3-22.2 15-35.5 34.4-40.5 58.1-.3 1.9-1.1 3.7-2.3 5.3.5-3.5.7-7 1.5-10.4 8.1-33.9 32.6-56 68.8-69 12.4-4.5 25.9-4.2 39.1-2.4 4 .7 7.9 2.7 11.9 4.1z"/></g>', "hair": '<path fill="$[hairColor]" stroke="#000" stroke-width="5" d="M185 76.42c-2.48.71-5.63 1.74-7 2.3-1.38.56-3.85 2.13-5.5 3.48-1.65 1.36-5.7 4.34-9 6.64s-8.25 5.77-11 7.71c-3.51 2.48-6.04 3.51-8.5 3.47-1.93-.03-5.3.57-7.5 1.34-2.2.78-8.95 2.18-15 3.12-6.05.95-13.93 2.39-17.5 3.21-3.58.82-8.53 2.52-11 3.78-2.5 1.27-6.18 4.45-8.3 7.16-2.39 3.07-4.54 7.46-5.81 11.87-1.1 3.85-3.33 11.05-4.95 16s-3.85 13.72-4.95 19.5c-1.29 6.71-2.87 11.76-4.37 14-1.29 1.92-6.25 8-11.01 13.5-5.96 6.87-9.96 12.66-12.81 18.5-3.02 6.22-4.25 10.11-4.57 14.5-.3 4.21.35 9.44 2.2 17.5 2.18 9.54 2.45 12.27 1.62 16-.55 2.47-1.91 6.86-3.02 9.75-1.12 2.89-2.31 7.61-2.65 10.5-.33 2.89-.12 7.72.49 10.75.75 3.73 2.31 7.04 4.87 10.29 2.07 2.63 4.21 4.95 4.76 5.15s3.47-.46 6.5-1.47c3.02-1.01 6.42-2.88 7.55-4.15 1.12-1.28 3.08-5.02 4.34-8.32s2.93-8.93 3.71-12.5c.88-4.04 2.45-7.77 4.16-9.84 1.51-1.84 3.5-4.54 4.42-6 1.09-1.71 2.8-10.34 4.79-24.16 1.71-11.83 3.56-23.3 4.12-25.5.55-2.2 1.42-5.13 1.93-6.5.51-1.38 3.53-4.78 6.7-7.56 3.18-2.78 9.83-7.8 14.78-11.15 6.91-4.68 10.16-6.24 14-6.75 3.19-.42 7.71-.09 12.5.91 4.12.87 13.57 3.81 21 6.53 7.42 2.73 17.77 5.9 23 7.06 5.22 1.16 10.4 2.27 11.5 2.47s4.14 2.19 6.75 4.43c3.82 3.27 5.08 5.18 6.43 9.81.93 3.16 2.5 6.54 3.5 7.5s2.61 1.76 3.57 1.77c.96 0 5.8-1.97 10.75-4.4 4.95-2.42 12.61-6.59 17.02-9.26s12.29-8.09 17.5-12.04c6.1-4.63 10.1-8.46 11.23-10.75 1.32-2.7 2.54-3.71 5-4.15 1.79-.32 5.95-.09 9.25.5s8.92 2.52 12.5 4.29c4.02 1.98 9.02 5.7 13.11 9.75 5.37 5.31 6.92 7.57 8.22 12.04.88 3.02 2.28 9.1 3.12 13.5s2.45 14.97 3.59 23.5c1.31 9.87 2.71 16.59 3.84 18.5.98 1.65 2.08 6.04 2.45 9.75s2.03 10.46 3.7 15c1.66 4.54 4.11 9.82 5.43 11.75 1.32 1.92 3.98 4.4 5.92 5.5 3.08 1.75 3.99 1.85 7.32.8 3.05-.96 4.64-2.5 8.05-7.75 2.34-3.6 4.7-8.58 5.25-11.05.55-2.48 1.67-5.85 2.5-7.5.97-1.94 1.5-5.91 1.5-11.25-.01-7.47-.34-8.89-3.5-15-2.44-4.71-3.49-8.04-3.46-11 .03-2.34.7-6.05 1.49-8.25s1.45-6.93 1.47-10.5c.02-3.58.68-9.2 1.48-12.5s1.47-7.58 1.5-9.5c.04-2.67-.72-4.26-3.21-6.71-1.8-1.76-7.09-5.81-11.76-9-6.74-4.6-9.56-7.33-13.71-13.29-2.88-4.13-5.89-9.3-6.69-11.5-.81-2.2-1.7-5.13-1.98-6.5-.28-1.38-3.4-6.78-6.93-12-3.53-5.23-8.64-14-11.36-19.5s-6.17-11.8-7.67-14c-1.51-2.2-4.86-5.74-7.45-7.88-2.6-2.13-6.66-4.83-9.02-6-4.03-1.98-4.78-2.04-11.75-.87-6.87 1.15-7.82 1.09-12.2-.77-2.61-1.12-6.33-2.02-8.25-2.01-1.93.01-5.3-.47-7.5-1.06-2.2-.6-7.83-2.8-12.5-4.9-4.68-2.09-12.1-4.96-16.5-6.38s-11.26-3.27-15.25-4.11c-3.99-.83-8.49-1.49-10-1.45-1.51.03-4.78.64-7.25 1.35Z"/>', "high": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M60 310H50v-10C50 110 40 90 60 90h280c20 0 10 20 10 210v10h-10v-20c0-5-10-20-15-25s-5-55-15-65-60 0-110 0-100-10-110 0-10 60-15 65-15 20-15 25z"/>', "juice": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M60 310H50s-.19-5 0-10C60 40-10 145 200 80c34.77-10.76 43.79-21.21 65 0 5 5 5 45 5 45s3.04-26.26 10-25c110 20 60-20 70 200 .23 4.99 0 10 0 10h-10v-20c0-5-10-20-15-25s-5-65-15-75-60 10-110 10-100-20-110-10-10 70-15 75-15 20-15 25z"/>', "longHair": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M46.17 300C47.51 160.01 78.5 95.59 219.25 91.8c10 0 14.92.06 20.58 8.73 0 0 9.09-1.93 15.59-.93 82.33 40.7 101.33 87.2 101.33 227.2l-22-30S320 210 310 200l-110-12.14L90 200c-10.01 9.99-5.25 137.8-5.25 137.8l-30 31s-9-25.5-8.58-68.8Z"/><path fill="$[hairColor]" d="M240 200c60-20 60 120 140 160-40-60-40-100-40-100s-7.25-100.2-107.25-100.2M73 309s7 51-53 71c120 20 80-240 220-180l11.25-39.2L100 160l-28.75 60"/><path fill="none" stroke="#000" stroke-width="4" d="M240 200c60-20 60 120 140 160-40-60-40-100-40-100M73 309s7 51-53 71c120 20 80-240 220-180"/>', "messy": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M150.74 72.13c-.03.43 3.16 2.66 7.19 5.01l7.25 4.23c-2.73 1.64-5.17 2.7-7.19 3.42s-5.44 1.68-7.62 2.13c-2.17.46-8.51 2.16-14.1 3.78-5.58 1.62-13.19 3.82-16.92 4.89-3.72 1.06-8.92 2.51-11.56 3.21-2.63.7-7.71 1.98-11.28 2.84-3.57.85-8.51 2.19-11 2.97-2.48.77-5.22 1.7-6.09 2.05-.93.38-1.52 1-1.41 1.5.1.47 1.67 1.32 3.56 1.92 1.86.6 4.47 1.49 5.8 1.98s2.4 1.21 2.39 1.6c-.01.38-1.65 2.29-3.66 4.23-2 1.94-5.6 5.05-8 6.91s-5.64 4.41-7.21 5.67c-1.57 1.27-4.28 3.68-6 5.36-1.73 1.69-4.32 4.59-5.75 6.45s-4.77 7.64-7.43 12.83c-2.66 5.2-4.83 9.83-4.83 10.29 0 .47-.26.91-.58.99-.31.08-.76 1.08-.98 2.23-.38 1.92-.29 2.14 1.14 2.68 1.25.48 1.55.94 1.55 2.42 0 1.01-.37 5.64-.82 10.3-.45 4.65-1.23 11-1.72 14.1l-1.73 10.71c-.45 2.8-1.07 8.38-1.37 12.41s-1 10.42-1.55 14.2c-.91 6.34-.92 6.95-.08 7.9.56.63 1.16 3 1.55 6.1.35 2.79.64 7.62.64 10.72.01 3.1.26 8.56.57 12.12.3 3.57.92 8.14 1.37 10.16.45 2.01.96 5.38 1.14 7.47.3 3.71.36 3.83 2.28 4.65 1.09.47 1.97 1.1 1.97 1.41s1.08 1.33 2.4 2.27c1.57 1.13 3.08 1.71 4.37 1.71 1.32 0 2.38-.43 3.19-1.28.67-.71 2.67-4.21 4.45-7.77 1.78-3.57 3.67-7.12 4.2-7.9s2.11-3.57 3.51-6.2c1.4-2.64 3.22-6.96 4.04-9.59.82-2.64 1.73-6.19 2.02-7.9.29-1.7.94-8.18 1.45-14.38.5-6.2 1.42-13.82 2.05-16.92.62-3.1 1.8-7.66 2.63-10.13 1.49-4.43 1.54-4.49 4.05-5.28 1.39-.44 6.21-.96 10.71-1.16l8.18-.35c1.44-7.84 2.03-9.5 2.82-10.13.82-.65 1.83-.81 3.67-.59 1.39.16 4.95.9 7.89 1.64 2.95.73 7.9 2.53 11 4 3.1 1.46 6.78 2.79 8.18 2.95 2.48.29 2.55.26 3.12-1.61.47-1.53.91-1.94 2.25-2.08.93-.1 3.2.38 5.06 1.05 1.86.68 6.69 2.91 10.72 4.96 4.03 2.04 9.87 5.39 12.97 7.44s6.53 4.49 7.62 5.42c1.08.93 3.62 2.87 5.64 4.31 2.01 1.44 4.11 2.63 4.65 2.64.65.01.99-.41.99-1.25.01-.7-1.26-4.38-2.82-8.18-1.55-3.8-2.66-7.03-2.45-7.19.21-.15.97-.28 1.69-.28.73 0 3.22.51 5.55 1.13s5.56 1.65 7.19 2.29 3.6 1.08 4.37.99c1.35-.17 1.42-.37 1.59-4.41.09-2.33.48-4.56.84-4.96.37-.4 1.82-.72 3.21-.71 1.4.01 5.2.5 8.46 1.08 3.26.59 7.83 1.83 10.15 2.76 2.33.93 7.15 3.02 10.72 4.64 3.57 1.63 7.88 3.47 9.59 4.1 1.7.62 3.35 1.35 3.66 1.63s1.46.5 2.54.51c1.93 0 1.97-.05 1.61-1.85-.2-1.01-1.62-4.12-3.15-6.92a794 794 0 0 0-5.14-9.16c-1.29-2.25-2.34-4.22-2.34-4.37 0-.16 1.2-.44 2.68-.64 1.47-.19 2.99-.64 3.37-.98.39-.35.83-2.61.99-5.01l.29-4.37c3.28-.57 7.15-.57 10.72-.37 3.56.2 7.21.56 8.1.79 1.23.32 2.58 1.81 5.5 6.07 2.14 3.1 4.33 6.59 4.87 7.76s1.3 2.12 1.69 2.12c.42-.01.7-.76.7-1.85-.01-1.01.33-2.97.74-4.37.42-1.39 1.88-4.74 3.26-7.43 2.12-4.18 2.64-4.82 3.48-4.38.54.29 3.14 2.69 5.78 5.33 2.64 2.63 5.9 6.5 7.25 8.6 1.35 2.09 3.63 6.4 5.07 9.58s3.12 7.63 3.72 9.87c.61 2.25 1.48 6 1.93 8.32.46 2.33 1.25 9.31 1.75 15.51.51 6.21 1.16 12.68 1.45 14.39.29 1.7 1.2 5.26 2.02 7.89.82 2.64 2.64 6.95 4.04 9.59s2.98 5.43 3.51 6.2c.53.78 2.42 4.33 4.2 7.9s3.78 7.06 4.45 7.77c.81.86 1.87 1.28 3.19 1.28 1.3.01 2.8-.58 4.37-1.7 1.32-.94 2.4-1.96 2.4-2.27s.89-.95 1.97-1.41c1.93-.83 1.99-.95 2.29-4.66.17-2.09.68-5.45 1.13-7.47s1.07-6.58 1.38-10.15c.3-3.57.55-9.03.56-12.13 0-3.1.29-7.92.64-10.71.39-3.11.99-5.48 1.55-6.11.84-.95.84-1.56-.08-7.89-.55-3.78-1.24-10.17-1.54-14.2-.31-4.04-.92-9.62-1.38-12.41-.45-2.79-1.23-7.62-1.72-10.72-.5-3.1-1.27-9.45-1.72-14.1s-.82-9.28-.82-10.29c0-1.48.29-1.95 1.55-2.43 1.42-.54 1.51-.75 1.14-2.67-.23-1.15-.67-2.16-.99-2.23-.32-.08-.58-.53-.58-.99 0-.47-2.25-5.23-5-10.58s-6.75-12.23-8.88-15.3c-2.14-3.06-5.84-8.39-8.23-11.84s-5.47-8.18-6.83-10.5c-1.37-2.33-2.81-5.12-3.21-6.21-.63-1.72-.56-2.45.49-5.78.66-2.09 1.22-4.5 1.23-5.36.02-.85-.3-1.83-.7-2.18-.4-.34-2.76-1.4-5.25-2.35-2.48-.95-6.41-2.6-8.74-3.67-2.32-1.06-5.05-2.6-6.06-3.42l-1.83-1.49c1.84-5.78 2.25-8.62 2.25-11.42 0-3.8-.13-4.37-.98-4.35-.55.01-2.01.84-3.25 1.86s-4.28 3.27-6.77 5.01c-2.48 1.75-6.92 4.32-9.87 5.73-2.94 1.41-6.88 3.1-8.74 3.76-1.86.67-4.65 1.55-6.2 1.98-2.58.7-2.97.67-4.51-.3-.93-.59-2.71-2.12-3.95-3.41-1.24-1.28-2.96-2.7-3.81-3.14s-2.25-.79-3.1-.79c-1.04.01-2.3.74-3.81 2.21l-2.25 2.19c-9.18-3.78-14.96-5.79-18.76-6.9-4.79-1.4-8.03-2.02-10.57-2.02-2.55 0-3.67.22-3.68.71 0 .38 1.03 1.72 2.3 2.96s2.51 2.63 2.76 3.1c.35.66-.36.56-3.29-.47-2.05-.72-8.68-2.55-14.73-4.06s-15.06-3.39-20.02-4.17c-4.97-.79-10.55-1.72-12.41-2.08s-5.16-.87-7.33-1.14-5.25-.65-6.84-.84c-2.22-.27-2.9-.18-2.95.42Z"/>', "messy-short": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M60 310H50v-75h-5l10-25-15 5 20-30H45l25-25-15-5 30-17.95L70 130l32.5-7.95L90 115l35-5-7.5-12.45L155 100l-15-15 40 7.55L175 75l30 15-5-20 25 20 35-10-15 15h30l-15 10 40 2.55-15 7.45 35 5-17.5 7.55L340 145l-17.5 5 27.5 20-15 10 25 35h-12.5l7.5 20h-5v75h-10v-20c0-5-10-20-15-25s-5-65.3-15-75.3l-6.33 11s-4.34-8.7-4.34-9c0-.29-11.66 12.67-11.66 12.67L285 189.7l-21 20.67.33-18-26.66 24.33 3.33-25-30.33 22 .33-20.33-27.33 28L187.5 195 166 213.7l1-15.66-23.33 19.33 4-23.33L123 208.37l2-16.67-23 21.67.33-21.67-12.66 8.34L90 190c-10 10-10 70-15 75s-15 20-15 25z"/>', "middle-part": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="m60.7 303.6-10.18 2.73s-10.34-6.75-10.47-26.25A411 411 0 0 1 38.08 249c-.2-9.59-.03-18.34.42-26.31.51-7.92 1.31-15.08 2.36-21.56 1.11-6.48 2.45-12.31 3.96-17.56 3.18-10.58 6.91-18.91 10.54-25.28 3.71-6.48 7.2-10.94 9.89-13.58 5.38-5.37 13.13-11.13 22.17-18.43 8.94-7.4 19.07-16.18 29.29-27.17 10.68-10.98 22.51-16.62 32.85-19.55 10.38-2.64 19.25-2.91 23.85-3.12 9.2-.27 25.61 16.69 25.61 16.69s20.62-16.33 29.93-15.73c4.67.37 13.77.98 23.87 3.86 10.17 3.13 21.54 8.82 31.02 19.4 9.59 10.67 19.73 19.38 28.92 26.77 9.43 7.35 17.63 13.2 23.25 18.58 2.81 2.65 6.42 7.2 10.14 13.75 3.66 6.44 7.34 14.82 10.33 25.34 1.41 5.23 2.64 11.02 3.61 17.43.92 6.41 1.59 13.49 1.95 21.29.34 7.85.39 16.46.12 25.88-.3 9.46-.94 19.64-2.06 30.47-.22 19.42-10.69 26.22-10.69 26.22l-10.23-2.65s1.72-11.23 2.17-15.18c.38-4.04-8.03-16.21-12.48-20.05-2.27-1.9-5.66-13.36-10.28-26.07-5.23-13.61-11.69-28.76-17.29-33.79-5.66-5.23-19.79-7.41-32.54-8.4-12.76-1.12-24.1-.86-24.1-.86s-7.29-9.1-8.8-10.64c-.76-.77-.1.39 3.66 5.55 3.78 5.08 10.69 13.88 22.36 27.8-10.33.43-26.38-4.73-39.78-10.31-13.24-5.86-23.75-11.93-23.75-11.93s-9.95 6.06-22.6 11.86c-12.77 5.47-28.2 10.48-38.45 9.98 10.34-13.69 16.44-22.35 19.77-27.36 3.32-5.09 3.9-6.25 3.21-5.48-1.39 1.52-7.89 10.52-7.89 10.52s-11.14-.28-23.52.79c-12.34.91-25.92 2.97-31.15 8.08-5.19 4.93-10.81 19.84-15.45 33.28-4.28 12.63-7.6 24.1-9.92 26.03-4.6 3.93-13.44 16.38-13.16 20.48.32 4.03 1.51 15.56 1.51 15.56Z"/>', "parted": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="m61.7 299.46-10.79-1.23s-10.55-7.47-9.99-21.33c.2-6.62.55-13.25 1.03-19.82.48-6.75 1.1-13.35 1.87-19.76.77-6.5 1.71-12.75 2.79-18.74q1.68-9.06 3.81-17.28c2.95-11.1 6.5-21.14 10.55-30.24 4.14-9.39 8.72-17.95 13.64-25.73 4.93-8.16 10.17-15.52 15.66-22.06 5.47-6.82 11.21-12.68 17.19-17.5 5.99-4.91 12.29-8.62 18.85-11.06 6.62-2.37 13.57-3.37 20.77-2.99l3.58 10.85s-.75-13.55 5.88-19a177 177 0 0 1 29.09-2.68c9.7.09 19.24.91 28.5 2.37 9.29 1.54 18.27 3.62 26.81 6.14 8.53 2.51 16.59 5.39 24.08 8.55 7.45 3.07 14.32 6.39 20.5 9.9 6.15 3.4 11.62 7 16.32 10.78 9.32 7.24 15.62 15.38 18.16 24.57 9.94 8.58 17.34 13.01 22.88 16.87 5.51 3.74 9.18 7.07 11.66 13.24 2.47 6.14 3.76 15.25 4.44 30.69.33 7.78.49 17.19.55 28.61.02 5.72.01 11.94-.02 18.7-.04 6.74-.1 14-.17 21.81-.22 17.63-10.22 27.27-10.22 27.27l-9.83.91.08-16.17c.03-4.17-9.91-15.03-14.94-18.34-2.52-1.66-3.75-13.28-5.58-25.67-1.82-12.71-4.24-26.18-9.3-29.97-2.53-1.93-8.29-2.15-16.16-1.32-7.91.76-17.95 2.52-29.02 4.63-11.09 1.98-23.17 4.25-35.09 6.18-11.91 1.75-23.62 3.16-33.98 3.69-15.47.5-24.85-4.38-30.68-10.75-5.77-6.56-8.03-14.6-9.36-20.07-.19 5.46-12.88 10.55-26.66 15.16-13.56 4.08-28.05 7.46-32.89 11.64-4.8 4.01-9.64 16.87-13.62 28.51-3.71 10.96-6.61 20.92-8.83 22.4-4.44 2.92-13.2 12.13-12.93 15.54.29 3.31 1.37 12.7 1.37 12.7Z"/>', "shaggy1": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M37.17 332.53c6.66-10.67 10.33-36.33 10.33-36.33s-11.67 7.13-22.67 9.66c10-13.33 22.92-52.06 22.92-52.06s-10.25 8.06-20.92 7.73c30.34-49.67 10.75-84.26 65.34-123 0 0-13.09-2.26-25.67-10.33 37.88-2.4 64.75-46.9 129.25-38.4 0 0-5.5-10.5-27-21.5 69.5-1 86.5 36.5 86.5 36.5s16.5-7.5 25 14c64.5 9.5 58.5 97 83 140-8.88-1.4-16.5-7.5-16.5-7.5s3.87 27.1 19.37 50.6c-9.5-2.75-21.29-10.04-21.29-10.04s8.29 22.29 11.55 28.79C344.12 315.9 333.75 300 333.75 300s-5.58 24.86-22 41.8c9.75-25.94 8.5-58 8.5-58l-15-31L310 200c-40-40-70.25-1.7-132.25-2.7-81.53-1.32-100 86.5-100 86.5s.08 21.73 7.75 56.73c-17-11.67-24.33-48.33-24.33-43.33s-12.67 31-24 35.33Z"/><path d="M114 190s32.25-4.8 76-55m-43 43s56.75 2.7 103-36m-110-3s38.75-54.3 93-34" style="fill:none;stroke:#000;stroke-width:5"/>', "shaggy2": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M37.17 332.53c6.66-10.67 10.33-36.33 10.33-36.33s-11.67 7.13-22.67 9.66c10-13.33 22.92-52.06 22.92-52.06s-10.25 8.06-20.92 7.73c30.34-49.67 10.75-84.26 65.34-123 0 0-13.09-2.26-25.67-10.33 37.88-2.4 64.75-46.9 129.25-38.4 0 0-5.5-10.5-27-21.5 69.5-1 86.5 36.5 86.5 36.5s16.5-7.5 25 14c64.5 9.5 58.5 97 83 140-8.88-1.4-16.5-7.5-16.5-7.5s3.87 27.1 19.37 50.6c-9.5-2.75-21.29-10.04-21.29-10.04s8.29 22.29 11.55 28.79C344.12 315.9 333.75 300 333.75 300s-5.58 24.86-22 41.8c9.75-25.94 8.5-58 8.5-58l-15-31L310 200c-40-40-70.25-1.7-132.25-2.7-81.53-1.32-100 86.5-100 86.5s.08 21.73 7.75 56.73c-17-11.67-24.33-48.33-24.33-43.33s-12.67 31-24 35.33Z"/><path fill="$[hairColor]" d="M328 206s-8.75 49.7-46 71c20.25-32.2 8-77 8-77s-7.75 27.3-24 38c3.25-22.7-15.25-41.7-15.25-41.7S219.25 238.8 173 258c23.25-28.2 27-56 27-56s-31.25 37.3-55.75 47.8c19-28 23.5-54.5 23.5-54.5s-45 43.5-62.75 86.7c-5.25-26.2 6-70 6-70l14-54 137 2z"/><path fill="none" stroke="#000" stroke-width="4" d="M328 206s-8.75 49.7-46 71c20.25-32.2 8-77 8-77s-7.75 27.3-24 38c3.25-22.7-15.25-41.7-15.25-41.7S219.25 238.8 173 258c23.25-28.2 27-56 27-56s-31.25 37.3-55.75 47.8c19-28 23.5-54.5 23.5-54.5s-45 43.5-62.75 86.7c-5.25-26.2 6-70 6-70m3-22s32.25-4.8 76-55m-43 43s56.75 2.7 103-36m-110-3s38.75-54.3 93-34"/>', "short": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M60 310H50v-10c0-140 50-200 150-200s150 60 150 200v10h-10v-20c0-5-10-20-15-25s-5-50-15-60-60-5-110-5-100-5-110 5-10 55-15 60-15 20-15 25z"/>', "short-bald": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M60 310H50v-10c0-140 50-200 150-200s150 60 150 200v10h-10v-20c0-5-10-20-15-25s-15-55-15-65c0-56.57-60-95-110-95S90 143.43 90 200c0 10-10 60-15 65s-15 20-15 25z"/>', "short-fade": '<defs><linearGradient id="a" x1="200" x2="200" y1="100" y2="310" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="rgba(0,0,0,.25)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></linearGradient></defs><path d="M60 310H50v-10c0-140 50-200 150-200s150 60 150 200v10h-10v-20c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z" style="fill:url(#a);stroke:none"/>', "short-fade-2": '<defs><linearGradient id="a" x1="200" x2="200" y1="100" y2="310" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="rgba(0,0,0,.25)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></linearGradient></defs><path d="M60.382 308.855 50 310v-10c0-140 50-200 150-200s150 60 150 200v10h-10v-20c0-5-9.618-18.474-14.618-23.474 2.246-26.47-24.235-42.911-25.303-67.29-.142-49.423-103.054 10.035-103.132 9.922.035.053-96.539-59.55-97.408-9.54-4.572 22.115-13.835 46.218-24.539 65.764-5 5-15 19.618-15 24.618Z" style="fill:url(#a);stroke:none"/>', "short2": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M60 310H50v-10c0-140 50-200 150-200s150 60 150 200v10h-10v-20c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/>', "short3": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M178.27 84.63c-1.7.39-3.73.99-4.51 1.33-.78.35-3.17 1-5.31 1.44s-4.7 1.45-5.67 2.23c-.98.79-3.05 1.7-4.62 2.03-1.55.33-5.18 1.33-8.06 2.23-2.87.91-6.09 2.38-7.12 3.25-1.05.89-3.02 2.03-4.39 2.55-1.38.51-3.14.78-3.92.59-.77-.19-2.85.21-4.62.88-1.77.68-4.02 1.43-5 1.68-.98.24-2.91 1.09-4.3 1.87-1.39.79-2.84 1.44-3.23 1.45s-1.77.69-3.05 1.5c-1.3.83-2.51 1.51-2.71 1.51s-1.9.86-3.78 1.9c-1.89 1.05-4.22 2.62-5.17 3.48-.96.87-2.05 2.33-2.43 3.24-.66 1.58-.91 1.66-4.45 1.52-3.15-.13-4.16.11-6.4 1.52-1.79 1.13-2.81 2.3-3.14 3.63-.27 1.08-1.22 3.74-2.11 5.91-1.39 3.4-2.42 4.63-7.51 9.03-3.22 2.8-7.19 6.22-8.82 7.58-2.13 1.79-3.18 3.26-3.73 5.21-.43 1.5-1.2 4.5-1.72 6.67s-.99 4.35-1.07 4.85c-.07.5-1.41 2.01-2.97 3.34-2.3 2.01-2.83 2.88-2.97 4.87-.1 1.33-.15 2.83-.1 3.33.04.5-.78 1.73-1.82 2.74-1.04 1-2.11 2.37-2.38 3.04-.28.67-.83 3.54-1.22 6.37-.38 2.84-.69 6.39-.68 7.89.01 2.3-.47 3.45-2.99 7.3-1.6 2.51-3.1 5.53-3.32 6.7-.24 1.17-.11 3.62.26 5.45.63 3.04.57 3.56-.54 5.93-.65 1.42-1.18 3.61-1.18 4.86.02 1.25.35 3.09.75 4.08.62 1.62.56 2.13-.61 4.57-.72 1.5-1.29 3.48-1.28 4.4 0 .92.27 2.43.59 3.33.33.92.95 2.07 1.4 2.58.53.58.9 2.67 1.07 6.06.15 2.92-.01 6.34-.37 7.89-.43 1.89-.45 3.1-.06 3.94.31.67.37 1.63.12 2.13s-.59 2.76-.77 5.01c-.2 2.55-.07 4.62.32 5.46.38.78.65 4.2.64 8.05.01 5.12.27 7.38 1.12 9.71.64 1.67 1.34 4.41 1.58 6.08s.89 3.53 1.45 4.13c.57.59 1.66 1.08 2.41 1.07.77 0 2.61-.83 4.11-1.83 1.49-1 3.01-1.82 3.37-1.82s1.31-.69 2.13-1.52c.8-.84 1.43-2.01 1.39-2.59-.04-.59 1.01-2.31 2.34-3.81 1.34-1.51 2.55-3.23 2.7-3.82.14-.59.62-1.06 1.06-1.05.43.01 1.95-1.37 3.38-3.06s2.72-3.83 2.85-4.75c.14-.92.62-1.81 1.07-1.96.45-.14 1.31-.77 1.92-1.37.66-.66 1.21-2.51 1.38-4.62.16-1.92.83-4.61 1.47-5.94.64-1.35 1.03-2.79.87-3.21s.61-1.93 1.73-3.35c1.62-2.08 1.95-2.97 1.59-4.43-.24-1-.42-2.24-.41-2.74.02-.5.18-1.87.38-3.04.19-1.17.56-3.36.81-4.87.26-1.55 1.17-3.46 2.1-4.42.93-.95 1.65-2.46 1.67-3.5.03-1-.4-2.85-.93-4.09-.53-1.25-.95-2.62-.92-3.04.02-.42.82-1.58 1.78-2.58 1.3-1.34 1.78-2.52 1.84-4.41.04-1.6.5-2.93 1.19-3.5.62-.5 1.15-1.66 1.18-2.58.02-.92-.23-2.14-.57-2.72-.42-.73-.19-2 .74-4.09.75-1.67 2.41-4.2 3.73-5.62 2.07-2.24 2.63-2.54 4.29-2.2 1.05.2 2.07.46 2.26.56s1.31-.1 2.5-.43a66 66 0 0 1 3.61-.89c.8-.15 2.59-.58 4.01-.95 1.41-.39 3.39-1.03 4.41-1.45 1.6-.66 2.22-.59 4.35.45 1.54.75 3.2 1.1 4.34.89 1.03-.19 4.01.05 6.63.51 4.22.76 5.2 1.23 8.04 3.82 2.33 2.1 4.18 3.14 6.46 3.61 2.31.47 3.8.46 5.34-.01 1.16-.37 3.09-1.32 4.28-2.13 1.58-1.06 2.5-1.31 3.47-.92.73.3 2.7.73 4.39.95 1.7.22 3.42.57 3.84.79s2.33.59 4.24.82c1.91.24 4.7.69 6.19 1.01 1.93.4 3.62.35 5.85-.22 1.71-.44 4.35-.97 5.85-1.16 2.13-.28 3.08-.08 4.29.89.86.69 2.96 1.41 4.69 1.62 2.13.25 3.93.05 5.67-.61 1.39-.54 3.15-1.8 3.89-2.8.86-1.16 1.98-1.81 3.1-1.81.96 0 1.88.2 2.05.45s1.48.62 2.92.82c1.66.23 4.12-.03 6.68-.75 2.22-.6 4.48-1.1 5.01-1.1.53.01 2.16-.92 3.61-2.07 2.28-1.82 2.89-2.01 4.57-1.48 1.06.33 2.79.54 3.83.46 1.06-.07 3.73.6 5.97 1.49 2.23.9 4.91 1.64 5.95 1.64 1.03 0 2.65-.31 3.56-.69.92-.38 2.73-1.46 4.03-2.41 1.32-.96 2.77-1.54 3.31-1.31.51.22 3.63.48 6.89.59 4.69.15 6.34-.03 8.03-.9 1.81-.93 2.42-.99 4-.35 1.01.41 3 1.06 4.41 1.44 1.4.38 3.2.81 4 .97.79.15 2.42.55 3.61.89 1.19.33 2.31.52 2.51.42.18-.1 1.2-.35 2.26-.56 1.65-.33 2.21-.04 4.29 2.2 1.3 1.42 2.97 3.95 3.72 5.62.92 2.1 1.15 3.36.72 4.09-.33.58-.59 1.81-.57 2.72.02.92.54 2.08 1.17 2.58.7.57 1.15 1.9 1.19 3.5.04 1.89.53 3.07 1.82 4.4.97 1 1.77 2.17 1.79 2.58.02.42-.4 1.79-.94 3.04-.53 1.24-.96 3.09-.94 4.09.02 1.04.73 2.54 1.67 3.49.92.96 1.81 2.87 2.08 4.42.25 1.5.61 3.69.8 4.85.19 1.17.35 2.54.37 3.04.01.5-.19 1.73-.43 2.73-.36 1.46-.05 2.35 1.58 4.42 1.12 1.43 1.88 2.93 1.71 3.35-.15.42.23 1.85.87 3.2.64 1.33 1.29 4 1.44 5.93.16 2.1.71 3.94 1.38 4.6.61.6 1.47 1.22 1.91 1.37.46.15.94 1.03 1.07 1.95.13.91 1.42 3.05 2.85 4.74 1.42 1.68 2.96 3.06 3.39 3.05.44-.01.92.46 1.06 1.04.15.59 1.37 2.31 2.71 3.81 1.34 1.51 2.4 3.22 2.35 3.81-.04.58.6 1.74 1.42 2.59.84.83 1.8 1.52 2.15 1.52.34 0 1.86.82 3.37 1.82s3.38 1.83 4.15 1.84c.76.02 1.86-.46 2.44-1.05.56-.6 1.23-2.45 1.47-4.12s.96-4.41 1.59-6.08c.87-2.32 1.14-4.58 1.14-9.7 0-3.84.27-7.26.64-8.04.4-.84.53-2.91.34-5.46-.18-2.25-.52-4.51-.77-5.01s-.2-1.46.12-2.13c.39-.83.37-2.04-.07-3.93-.36-1.55-.51-4.97-.36-7.9.17-3.38.54-5.47 1.08-6.06.44-.5 1.07-1.66 1.39-2.58.33-.9.59-2.54.59-3.63-.01-1.09-.59-3.07-1.32-4.4-1.22-2.24-1.27-2.59-.56-4.41.43-1.08.77-2.92.77-4.09s-.55-3.28-1.21-4.7c-1.12-2.36-1.16-2.88-.54-5.93.38-1.83.5-4.28.27-5.45-.22-1.17-1.72-4.18-3.32-6.69-2.52-3.84-3-4.99-2.99-7.29.01-1.51-.3-5.05-.68-7.89-.39-2.84-.94-5.7-1.21-6.37-.28-.67-1.35-2.03-2.39-3.04s-1.86-2.24-1.82-2.74.01-1.99-.08-3.33c-.13-2.07-.64-2.85-3.49-5.31-1.85-1.59-3.4-3.3-3.42-3.8s-.48-1.53-1.03-2.28c-.56-.75-1.29-2.73-1.65-4.39-.42-2.01-1.29-3.65-2.58-4.86-1.1-1.03-2.18-2.87-2.49-4.24-.31-1.34-1.26-3.04-2.1-3.8-.85-.76-2.44-1.71-3.55-2.12-1.09-.42-2.22-1.41-2.52-2.22-.29-.8-1.42-2.1-2.51-2.88s-2.85-1.41-3.9-1.4c-1.05.02-2.29-.32-2.74-.76-.45-.43-1.09-1.59-1.42-2.59-.34-1.01-2.05-3.05-3.8-4.55-1.76-1.5-4.63-4.03-6.37-5.64-1.74-1.6-3.8-3.06-4.59-3.25-.78-.19-2.75-1.53-4.37-2.98-1.97-1.76-4.46-3.16-7.6-4.25-2.56-.87-5.94-1.82-7.51-2.09-1.56-.27-4.13-.78-5.71-1.13-1.56-.36-3.67-1.33-4.67-2.15-.99-.84-2.2-1.52-2.7-1.53-.48-.01-1.95-1.14-3.24-2.51-1.3-1.39-3.24-2.89-4.32-3.33-1.09-.46-4.09-.82-6.74-.81-4.72.01-4.83-.03-8.18-2.74-2.72-2.2-3.84-2.72-5.69-2.63s-2.85-.38-5.14-2.4c-2.36-2.08-3.31-2.51-5.67-2.55-1.95-.03-3.44.38-4.82 1.33-1.98 1.38-2 1.38-2.9.17-.49-.66-2.62-1.84-4.73-2.62l-3.82-1.42-6.72 2.53c-6.04-2.25-7.52-2.42-10.61-2.11-2.14.22-5.05.15-6.46-.16-1.71-.37-3.59-.33-5.66.15Z"/>', "shortBangs": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M53.25 329.3S50 313.5 50 300c0-140 50-200 150-200s150 60 150 200c0 12-5.25 40.3-5.25 40.3-5-18.5-11.5-52-11.5-52S330 270 325 265s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-10.25 19.3-10.25 19.3-7 30.5-11.5 45Z"/><path fill="$[hairColor]" d="M76 199s-8.25 40.3 12 66c5.75-23.7 16-47 16-47s-2.25 22.3 3 37c13.25-14.7 31-67 31-67s-4 42.59-.25 58.3C143.5 230.59 148 219 148 219s2.25 22.8 6.25 38.3C166.75 240.8 179 180 179 180s-8.25 57.3-1.25 70.8c9-12.5 10.25-38.8 10.25-38.8s12 23.3 15.75 44.8c12-13 16.25-62.8 16.25-62.8s10.3 42.72 21 50c5.3-5.88 0-59 0-59s22.17 58.53 36 67c3.5-12.14-1-35-1-35s12.17 28.86 23.5 38.2c1.67-9.67-7.67-47.34-7.67-47.34s24.67 44.34 28.15 61.25c8.85-20.91 3.19-74.25 3.19-74.25L271 157l-136-3z"/><path fill="none" stroke="#000" stroke-width="4" d="M76 199s-8.25 40.3 12 66c5.75-23.7 16-47 16-47s-2.25 22.3 3 37c13.25-14.7 31-67 31-67s-4 42.59-.25 58.3C143.5 230.59 148 219 148 219s2.25 22.8 6.25 38.3C166.75 240.8 179 180 179 180s-8.25 57.3-1.25 70.8c9-12.5 13.5-40.5 13.5-40.5s8.75 25 12.5 46.5c12-13 16.25-62.8 16.25-62.8s10.3 42.72 21 50c5.3-5.88 0-59 0-59s22.17 58.53 36 67c3.5-12.14-1-35-1-35s12.17 28.86 23.5 38.2c1.67-9.67-7.67-47.34-7.67-47.34s24.67 44.34 28.15 61.25c8.85-20.91 3.19-74.25 3.19-74.25"/>', "spike": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M60 310H50v-10c0-65-5-145-5-150 0-10 5-20 5-20l10 10 6-20 14 10 5-20 15 10 5-20 15 10 8-22 12 12 8-20 12 16 10-21 10 21 10-21 10 21 10-21 10 21 10-21 10 21 12-16 8 20 12-12 8 24.37L290 100l10 20 12-9.96 8 19.96 14-10 6 20 10-10s5 10 5 20c0 5-5 85-5 150v10h-10v-20c0-5-10-20-15-25s-5-55-15-65-60 0-110 0-100-10-110 0-10 60-15 65-15 20-15 25z"/>', "spike2": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M60 310H50v-35l-2-11 2-9-2-11 2-9-2-11 2-9-2-15 7-10-3-15.63L65 165l-1-17 16-3v-21h20l4-20 20 4 12-20 20 12 12-20 16 16 16-20 16 20 16-16 12 20 20-12 12 20 20-4 4 20h20v21l16 3-1 17 13 9.04-3 15.96 7 10-2 15 2 9-2 11 2 9-2 11 2 9-2 11v35h-10v-20c0-5-10-20-15-25s-5-50-15-60-60-5-110-5-100-5-110 5-10 55-15 60-15 20-15 25z"/>', "spike3": '<path fill="$[hairColor]" stroke="#000" stroke-width="5" d="m59.99 309.97-9.99.02s-1.98-4.71-4.04-9.48l-10.6-24.48-8.66-11.07 1.65-9.05-7.84-11.2 3.59-9.06-6.17-11.15 5.2-8.9-3.58-14.75 17.6-9.39-3.32-14.5 25.03-8.7.75-14.9 21.98-3.91 1.47-18.31 21.51-3.02 4.96-19.14 18.68.03 12.26-22.85 17.27 9.82 11.33-24.4 13.86 17.48 13.2-24.51 15.63 24.47 12.3-17.59 13.77 24.45 16.76-9.92 14.31 22.84 19.14-.12 5.99 18.93 21.94 2.75 1.86 17.9 21.99 3.44.81 14.49 24.54 7.65-3.1 14.55 17.26 8.86-3.27 14.66 5.29 8.76-5.85 11.28 3.78 9.07-7.58 11.5 1.84 9.27-8.62 11.57-10.78 26.06c-2.15 5.19-4.22 10.36-4.22 10.36l-10.03-.1s-.79-15.25.11-20.4c.94-5.15-10.68-20.44-18.68-25.35-7.86-4.87-5.4-54.81-19.55-64.07-40.62-38.86-63.64 1.89-101.31 2.51-37.75.06-61.8-40.78-101.89-.55-14.3 9.72-11.99 59.64-19.91 64.54-8.01 4.91-19.57 19.04-18.66 23.92.87 4.84-.01 19.69-.01 19.69Z"/>', "spike4": '<path fill="$[hairColor]" stroke="#000" stroke-width="5" d="M60.24 310h-9.98s-.07-4.66-.15-9.25c-.13-7.33-.35-14.71-.63-22-.27-7.13-.61-14.16-.97-20.97-.36-6.66-.75-13.11-1.15-19.21-.4-5.99-.82-11.65-1.23-16.87-.82-10.14-1.64-18.6-2.28-24.6-.66-5.8-1.11-9.4-1.14-10.19-.28-6.19 4.6-16.43 4.6-16.43l10.34-1.07 6.77-19.05 14.5-3.03 6.87-18.83 15.24-2.24 7.59-17.19 14.65-.88 11.11-15.77L145 94.35l10.35-10.28 9.9 3.53 11.34-8.05 7.93 5.52 10.19-6.93 8.77 6.13 9.09-6.13 9.76 6.92 8.13-5.51 10.79 8.02 9.87-3.53 9.66 10.2 10.42-1.95 10.35 17.32 8.88-3.62 11.75 19.55 11.52-.07 9.1 20.54 13.83 2.61 6.05 18.75 9.89.68s4.51 10.05 4.18 16.3c-.04.8-.5 4.45-1.17 10.35-.64 6.13-1.45 14.79-2.26 25.2-.4 5.36-.79 11.19-1.17 17.36-.37 6.28-.73 12.92-1.05 19.77-.32 6.98-.61 14.18-.84 21.45-.23 7.4-.39 14.87-.48 22.25l-.1 9.27h-9.98s.25-12.6.34-16.86c.11-4.27-9.33-15.45-14.07-18.99-2.37-1.82-3.08-14.23-4.38-27.82-1.35-14.27-3.37-29.86-8.11-35.85-9.64-12.96-18.21-20.72-26.42-24.83-8.27-4.12-16.12-3.99-24.39-1.96-8.35 2.37-17.13 6.82-27.2 10.64-10.13 4.15-21.53 7.6-35 7.52-13.21.16-24.36-3.22-34.3-7.31-9.9-3.76-18.58-8.15-26.95-10.45-8.34-1.94-16.37-1.96-24.99 2.28-8.55 4.24-17.56 12.12-27.68 25.16-4.92 6.01-7.23 21.43-8.74 35.49-1.35 13.37-2.03 25.59-4.36 27.4-4.68 3.5-13.9 14.55-13.75 18.78.14 4.23.54 16.8.54 16.8Z"/>', "tall-fade": '<defs><linearGradient id="a" x1="200" x2="200" y1="100" y2="310" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="rgba(0,0,0,.25)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></linearGradient></defs><g style="display:inline"><path d="M60 310H50v-10c0-140 50-200 150-200s150 60 150 200v10h-10v-20c0-5-10-20-15-25s-5-55-15-65c-40-40-56.429-38.095-106.429-38.095S130 160 90 200c-10 10-10 60-15 65s-15 20-15 25z" style="display:inline;opacity:1;fill:url(#a);stroke:none;stroke-width:1;stroke-miterlimit:4;stroke-dasharray:none"/></g><path fill="$[hairColor]" stroke="#000" stroke-width="3.787" d="M176.958 80.33c-1.666.356-3.656.694-4.42 1.005-.765.32-2.055.284-4.153.686s-4.817-.357-5.767.356c-.961.723-4.673-1.601-5.58 1.436-1.52.302-5.92-1.098-8.743-.275-2.813.832-5.969 2.177-6.978 2.973-1.03.814-2.96 1.857-4.303 2.332-1.353.467-3.078.714-3.842.54-.755-.174-3.004-1.702-4.739-1.09-1.735.623-3.73 3.203-4.69 3.432-.96.219-3.273-1.108-4.636-.394-1.362.722-2.397 3.27-2.745 3.43-2.989 1.372-1.8.579-2.989 1.372a31 31 0 0 1-2.656 1.381c-.05-.263-4.43-2.651-4.968.476-2.855.459-4.32 1.567-4.015 2.972-.94.796-2.85-1.446-2.802 2.543-2.752 1.235-1.103 2.36-4.573 2.232-3.087-.119-4.077-.32-5.01 3.495-1.754 1.034-4.017 2.314-4.34 3.53-.265.989-.564 3.211-1.437 5.196-5.571 1.426-2.372 6.34-7.36 10.364-3.157 2.561-1.891 5.497-3.489 6.741-2.087 1.637-3.748 11.4-4.287 13.184-.421 1.372-.966 8.114-1.896 12.835-2.045 9.632-1.918 6.557-2.956 12.805-.414 6.977-1.54 6.943-2.291 14.791-1.65 9.93-4.07 25.692-4.154 27.305 13.07-1.575 15.468-.457 24.767-.598 2.688-7.24 12.988-17.017 31.388-17.386 26.676-.176 68.995.364 90.96.39 24.425-.18 49.48.895 73.733 1.779 17.401.59 34.288 6.477 39.775 16.265 11.669-1.34 14.105.89 24.676.232-.985-8.536-3.087-26.773-4.306-32.295-1.13-4.084-.635-7.333-2.476-10.758-1.328-6.785-1.608-7.98-2.868-15.269-2.678-8.718-1.723-10.969-2.993-12.874-.233-2.265-.107-4.023-.46-5.542-.412-1.838.209-3.338-1.056-4.445-1.078-.942-1.311-1.855-1.615-3.108-.304-1.226-.204-2.203-1.027-2.899-.833-.695-.944-4.649-2.032-5.024-1.068-.384-1.228-1.815-1.522-2.556.241-1.258-1.467-2.26-2.04-2.95-.783-.944-2.675-1.546-4.297-1.889-.296-1.7-1.162-2.397-2.55-3.613-.334-.924-3.588-2.054-5.303-3.426-1.725-1.372-1.592-4.738-5.192-4.948-1.705-1.464-5.55-2.973-5.55-2.973s-1.223-4.135-4.705-4.199c-1.93-1.61-3.95-3.522-7.028-4.519-2.509-.795-6.032-.191-7.571-.438-1.53-.247-2.365-4.291-6.439-2.296-1.529-.33-4.156-.073-4.156-.073-.97-.768-2.156-1.39-2.646-1.4-.47-.008-1.49.641-2.755-.612-3.09-2.418-4.237-.164-6.76-1.152-1.068-.42-4.008-2.223-6.606-2.214-4.626.01-4.734 1.446-8.017-1.033-2.666-2.012-5.237 1.721-7.05 1.804-1.814.082-2.794-.348-5.038-2.196-2.313-1.902-3.245-2.295-5.558-2.332-1.911-.028-3.371.347-4.724 1.216-1.94 1.263-1.96 1.263-2.842.156-.48-.604-2.568-1.683-4.636-2.397l-5.428.175-4.903.84c-5.92-2.057-7.581-1.16-10.61-.877-2.097.201-6.002 1.19-7.384.906a656 656 0 0 1-5.337-1.126z"/>' }, "hairBg": { "female1": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M381.6 499.5h-8.5c-6.4-8.9-6.1-18.6-6.1-28.3 0-3.9 1.7-6.9 4-9.2 7.6-8.1 8.7-12.7 5.6-23.1-1.5-5-5-10.5-2.5-15.4 2.3-4.4 1.5-8.4 1.9-12.6.1-.6-.4-1.3-.8-2.4-1-.9-2.4-2.1-4.3-3.8 1.7-4.9 3.4-9.8 4.7-13.7-1-3.4-1.7-6-2.8-9.9-2.2-2-5.2-4.6-7.9-7v-11c3.7-5.4 5.5-10.5 4.1-15.9-3.9-5-7.3-9.6-11.5-15 1.2-3.5 2.7-7.8 4.1-12 .9-5.3 1.1-10.9.8-16.4-4.9-13.2-9.5-26.6-13.2-41-1.2-4.8-2.4-9.6-3.4-14.6-5-36-28-102-60-88-23 10-30 64-70.4 57.3h-31.6c-6.3 0-12.6 0-18.7-.1C154 217 140 218 132 207c-11-17 4-40-14-52v3c-3 0-5-1-7-3-1 7-4 12-8 18-25 36-54 65-66 106-1.2 4.3-2.4 8.4-3.5 12.6C30.2 304 27 316 21.1 328c-1.3 3.4-1.9 7.1.2 11.6 1.2 1.8 3.2 4.9 4.8 7.2-4 5.3-7.6 10-11.4 15 6.3 8.8 2.5 15.3-3.3 20.8v10.2c1.8 4 3.4 6.7 4.2 9.7.6 2.4-.8 4.7-1.7 7-1.2 3.5-.8 8.1.5 11.8 1.7 5 1.9 9.4-.1 14.5-1.2 2.8-.9 6.5-.4 9.6.4 2.6 2.1 5 3 7.6 1 3 2.2 6 2.2 9 0 2.4.4 4.5 1.1 6.7 2.3 6.8 3.9 13.5.2 20.5-.8 1.4-.1 3.6-.1 5l4.9 4.9c-.9 5.4-2 11.4-3 17.2 1.5 1.5 2.6 3.1 4.2 4 4.6 2.6 4.6 7.9 6.8 11.8 1.3 2.3.4 5.8-1.4 9.1-1.5 2.7-1.3 7.3 1.6 11.3 4.6 6.3 2.9 12.7-2.6 18.1-5.8 5.8-6.7 12.8-4.6 20.7 1.2-4.9 2.4-9.9 3.9-16 2.1-1.9 5-4.7 7.4-6.9 1-4.2 3.6-8.6 2.3-10.7-2.2-3.5-.7-7.2-2.4-10.2-1.9-3.5 1.5-6.2.7-9.6-.8-3.5-.2-7.2-.2-10.7L48.7 538c.6 2.4 1.6 6.1 2.5 9.9-1.6 3.1-2 8-1.3 14.5 4.9-8.4 3.3-17.3 3.6-26.1-3.9-5.6-7.7-10.9-11.7-16.6 4.9-5.1 1.8-11.1 2.7-15.7-1.7-3.3-2.9-5.6-3.7-7.2 2.1-5 3.9-9.5 5.8-14-1.9-3.7-4-7.7-6.8-13.3 1-2.8 2.5-7 3.9-11.3l.9.3V444c-3.3-.2-1.9-2.8-2.3-4.3-.7-.4-1.3-.9-1.9-1.4l.7-.7 1.5 1.8c-.2.1-.3.3-.3.3 3.4.1 2 2.6 2.3 4.3 5.5 2.2 6.9 7.3 6.3 12.1-.2 2-.9 5.2-2.1 6.7-5 6.7-.7 11.3 2.9 16.1 1.9 2.6 4.5 4.6 6.3 6.4 0 1.4.1 1.8 0 2.2-.5 1.3-1 2.5-1.5 3.8-4.1 10.8-3.9 14.3 2 23.4 2.1 3.2 4.5 6.2 6.5 8.9-7.4 14 5.3 18.7 10.9 26.9V565c-4 4.7-7.7 9-11.1 13.1 0 3.3-.1 5.8 0 8.4.1 2.3.4 4.5.6 6.8 2-11.4 4.3-16.4 11-21.4 2.5-1.9 5.1-3.6 7.9-5.2 9.5-5.3 12.9-14.1 14.6-24.3 1.2-1.1 2.6-2.4 3.8-3.6v-23.2c-7.3-6.7-3.7-13.3-1.5-20.1 3.7-2.8 7.3-6.2 13.5-3.6-3.1 5.9-8.4 9-12 13.5v10.2c4.2 2.5 9 4.7 10.6 9.1-1 3-1.4 5.9-2.8 8.2s-3.8 3.9-5.7 5.9c7-.1 9.3-6 13.3-8.8v-11c-2.4-4.2-8.1-5.7-6.5-11 4.1-3.1 8-6 13.4-10.1 0 12.1 0 22.6 1.1 33 1.3-4.5 2.6-9 3.9-13.6 2.6 2.3 4.5 4 6.1 5.5v7.9c-5.6 5.6-11.6 11.5-17.6 17.6.9 2-2.3 5.6 2.1 7v-5.8c3.6-2.2 5.6-6 10-8 3.3-1.5 5.9-4.7 8.3-7.4.1.5.3 1.1.5 1.7 1.2-3.5 2.4-7 3.9-11.3l.8-.5c-.3.4-.6.9-.9 1.3-1.2 1.5.1 4.9.2 7.5 2.3-3 3.3-5.9 3.9-9l.3-2.1c1.1-.7 2.1-1.4 3.1-2 1-2.9 3.6-6.1 2.3-7.5-1.1-1.2-1.3-2.5-1.4-3.8 2.4-.5 4.5-.9 6.6-1.2 4.9 3.3.9 8.6 4 13.5 1.9-4.4 3.4-7.9 5-11.6l-.6-.8c.6-3.7.1-7.4.3-11.1l-11.7-11.7c4.9-3.6 1.8-7.9 2.7-11-1.7-2.3-2.9-4-3.7-5.1 2.1-3.6 3.9-6.7 5.8-9.9-1.4-1.9-2.9-4-4.7-6.4 1.1-2.7 1.3-5.4.8-8.7.4-.7.7-1.4 1.1-2.1.3.1.6.1.9.2v-10.2c-3.3-.1-1.9-2-2.3-3.1-.7-.3-1.3-.6-1.9-1l.7-.5c.5.4 1 .9 1.6 1.3-.1.1-.3.2-.3.2 3.4 0 2 1.9 2.3 3.1 5.5 1.6 6.9 5.1 6.3 8.5-.2 1.4-.9 3.6-2.1 4.8-5 4.7-.7 8 2.9 11.3 1.9 1.8 4.5 3.3 6.3 4.5 0 1 .1 1.3 0 1.5l-1.5 2.7c-4.1 7.6-3.9 10.1 2 16.5 2.1 2.3 4.5 4.4 6.5 6.3-7.4 9.9 5.3 13.2 10.9 18.9v10.3c-4 3.3-7.7 6.4-11.1 9.2 0 2.3-.1 4.1 0 5.9.1 1.6.4 3.2.6 4.8 2-8 4.3-11.6 11-15.1 2.5-1.3 5.1-2.6 7.9-3.6 9.5-3.7 12.9-10 14.6-17.1 1.2-.8 2.6-1.7 3.8-2.5v-16.3c-7.3-4.7-3.7-9.4-1.5-14.2 3.6-2 7.3-4.4 13.5-2.5-3.1 4.1-8.4 6.3-12 9.5v7.2c4.2 1.8 9 3.3 10.6 6.4-1 2.1-1.4 4.2-2.8 5.8s-3.8 2.8-5.7 4.1c7-.1 9.3-4.2 13.3-6.2v-7.7c-2.4-3-8.1-4-6.5-7.8 4.1-2.2 8-4.2 13.4-7.1 0 8.5 0 15.9 1.1 23.3 1.3-3.2 2.6-6.3 3.9-9.6l.9.6c-.4 1.5-.9 3-1.7 4.5-.8 1.4-.1 3.6-.1 5l2.6 2.6c-4.2 3-8.7 6.1-13.1 9.3.9 1.4-2.3 4 2.1 4.9v-4.1c3.6-1.5 5.6-4.3 10-5.6q1.8-.6 3.3-1.5c-.9 5.3-1.9 11-2.9 16.7 1.5 1.5 2.6 3.1 4.2 4 4.6 2.6 4.6 7.9 6.8 11.8 1.3 2.3.4 5.8-1.4 9.1-1.5 2.7-1.3 7.3 1.6 11.3 4.6 6.3 2.9 12.7-2.6 18.1-5.8 5.8-6.7 12.8-4.6 20.7 1.2-4.9 2.4-9.9 3.9-16 2.1-1.9 5-4.7 7.4-6.9 1-4.2 3.6-8.6 2.3-10.7-2.2-3.5-.7-7.2-2.4-10.2-1.9-3.5 1.5-6.2.7-9.6-.8-3.5-.2-7.2-.2-10.7 3.6 3.6 6.9 6.8 10.8 10.8.6 2.4 1.6 6.1 2.5 9.9-1.6 3.1-2 8-1.3 14.5 4.9-8.4 3.3-17.3 3.6-26.1-3.9-5.6-7.7-10.9-11.7-16.6 4.9-5.1 1.8-11.1 2.7-15.7-1.7-3.3-2.9-5.6-3.7-7.2 2.1-5 3.9-9.5 5.8-14-.8-1.6-1.7-3.2-2.6-5 1.8-.2 3.5-.5 5.2-.7 4.9 2.3.9 6 4 9.5.8-1.3 1.5-2.5 2.2-3.7.9.9 1.9 1.7 2.6 2.5 0 1.4.1 1.8 0 2.2-.5 1.3-1 2.5-1.5 3.8-4.1 10.8-3.9 14.3 2 23.4 2.1 3.2 4.5 6.2 6.5 8.9-7.4 14 5.3 18.7 10.9 26.9V565c-4 4.7-7.7 9-11.1 13.1 0 3.3-.1 5.8 0 8.4.1 2.3.4 4.5.6 6.8 2-11.4 4.3-16.4 11-21.4 2.5-1.9 5.1-3.6 7.9-5.2 9.5-5.3 12.9-14.1 14.6-24.3 1.2-1.1 2.6-2.4 3.8-3.6v-23.2c-7.3-6.7-3.7-13.3-1.5-20.1 3.6-2.8 7.3-6.2 13.5-3.6-3.1 5.9-8.4 9-12 13.5v10.2c4.2 2.5 9 4.7 10.6 9.1-1 3-1.4 5.9-2.8 8.2s-3.8 3.9-5.7 5.9c7-.1 9.3-6 13.3-8.8v-11c-2.4-4.2-8.1-5.7-6.5-11 4.1-3.1 8-6 13.4-10.1 0 12.1 0 22.6 1.1 33 1.3-4.5 2.6-9 3.9-13.6 2.5 2.3 4.5 4 6.1 5.5v7.9L341 548.3c.9 2-2.3 5.6 2.1 7v-5.8c3.6-2.2 5.6-6 10-8 4.1-1.8 7-6.3 10-9.1v-13.9c-2.3-3.4-4.5-6.6-7-10.4.9-1.9 2-4.1 3-6.2 6.1 2.2 6.2 8 8.1 12.1 1.5 3.1 1.7 7.6-1.4 11.3-1.2 1.5.1 4.9.2 7.5 2.3-3 3.3-5.9 3.9-9 .6-3.3.8-6.8 1.2-10.7-.3-.7-.9-2.2-1.5-3.9 4.3-.8 7.9-1.5 11.2-2.1 4.9 3.3.9 8.6 4 13.5 1.9-4.4 3.4-7.9 5-11.6-2.6-3.3-5.1-6.6-7.5-9.7zM27.9 466.2c-.3-.6-1-1.2-1-1.8-.1-3.7.4-7.5-.2-11.1-.6-3.3-2.3-6.5-3.6-9.6-1.1-2.5-.3-4.4.7-6.9 4.1-10 3.8-10.2-1.5-21.7 3.8-4.6 2.4-10.3 2.2-15.6-.2-4.9-1.8-9.7-.9-13.5 1.7-2.4 3.4-4.8 5.9-8.4-.1-.4-.1-2.4-.1-4.9q2.1 3.75 0 6.3c-2.9 11-2.9 11.1 4.7 20.8-1.7 3.7-3.5 7.8-5.5 12.1 1.7 3.4 3.3 6.8 5.3 10.7-1.3 2.8-2.8 5.9-5 10.6-1.3 6 2.1 12.1 7.5 17.2-2.3 5.7-4.3 10.8-6.4 15.9-.6-.1-1.4-.1-2.1-.1zm4.3 10.2c1.9 2.9 3.2 5 5 7.7-1.7 2.9-4.1 7.1-6.9 12-3.2-7.4.9-12.7 1.9-19.7zm3.1 41.8-5.9-5.9c1.3-3.1 2.9-6.8 4.7-11.1 4.4 6.4 5.9 12.1 1.2 17zm284.2-316.7C328 204 325 215 330 220c-7-4-6-13-10.5-18.5zm26.7 92.8c.8 1.7 2.8 3.7 3.8 5.7-3 2-6 0-7-2s2-3 3.2-3.7zm-13.5 98.2h-8.2c.4-1.8.8-3.1 1.4-5.6 2.5 2 4 3.3 6.8 5.6zm-26.2 35.1v7.1c-1.6.1-3.6.3-5.2.4-2.4-2.6-2.1-3 5.2-7.5zm-13-43.1v.7h-2.2v-.7zM273 456c-.2 2-.9 5.2-2.1 6.7-2.5 3.3-2.7 6.1-1.8 8.6h-4.9c-.8-.8-1.5-1.6-2.1-2.5 1-2.8 2.4-6.8 3.8-10.8l.9.3V444c-1.3-.1-1.8-.5-2.1-1 .8-.7 1.5-1.3 2-2 .2.9-.1 2.1 0 3 5.5 2.2 6.9 7.2 6.3 12zm-49.2-60h-8.2c.4-1.2.8-2.2 1.4-3.9 2.5 1.4 4 2.3 6.8 3.9zm-26.1 24.8v5c-1.6.1-3.6.2-5.2.3-2.4-1.8-2.1-2.1 5.2-5.3zm-4.2-55.7c.6 0 1.3-.1 1.9-.1v2.6l-1.1.1c-.3-.9-.5-1.7-.8-2.6zm-8.9 25.3v.5h-2.2v-.5zm-73.9 2.1h-8.2c.4-1.8.8-3.1 1.4-5.6 2.5 2 4 3.3 6.8 5.6zm-26.1 35.1v7.1c-1.6.1-3.6.3-5.2.4-2.4-2.6-2.1-3 5.2-7.5zm-13.1-43.1v.7h-2.2v-.7zm186.9 65.9c-.1.3-.2.5-.3.7 0-.3 0-.6.1-.9.1.1.2.1.2.2zm-5.4-53.8c-2.2-2.4-6.1-3-6-6 1.2-.1 2.2-.1 2.9-.1.5 1.5 1.5 3.1 3.1 5.2zm-5.5 14.3c1.3-1.3 2.9-2.4 4.6-2.5-.5 1.1-1 2.3-1.5 3.4l1.2 2.4c-1.2-.9-2.7-2.1-4.3-3.3zm15.1-23.9c-.1-.1-.3-.2-.4-.2 1.2-2.6 2.5-5.3 3.9-8.4 4 6 4 6.1-3.5 8.6zm-122.7 6.3c-.7-1-1.6-1.9-2.4-2.6l2.5-2.5c.1 1.3 0 2.9-.1 5.1zm-4.3 18.8c1.8-1.9 3.9-2.9 6.4-1.2 1.4 2.7 2.3 4.5 3.8 7.5-1.4.6-3.1 1.3-5 2.1-.3-.4-.7-.8-1.1-1.2-.5-1.7-1.8-3.7-4.1-7.2zm7.6 35.9h-1.4c.5-.5 1.1-.8 2-.9zm-11.8-85.8c-.3.5-.5 1-.7 1.5-1-.5-1.9-1-2.6-1.5zm-6.3 15.9-3.5 3.5c-1.9-2.7-5.5-4-5.6-8.8 4.9-.9 6.2 3.5 9.1 5.3zm3 23.5h-.2v-.4c0 .1.1.2.2.4zm20.3 83c-.8-.6-1.9-1.3-3.2-2.2-.2-2-.2-4-.3-6.1.7-1.1 1.4-2.4 2.2-3.7 4.5 4.5 6 8.5 1.3 12zm83.3-122.4c-.1.2-.3.4-.4.5-.4-.2-.7-.4-1-.5zm1.7 20.5v4.6c-1.9-1.3-4.2-2.5-4.2-5.2 1.8-.2 3.1.1 4.2.6zm6.4-13.6c.2 1.7.1 3.2-.4 4.7-2.2-1.2-1.8-2.4.4-4.7zm14.4 107.3c1.5 2.3 2.6 4 3.9 6 .4.8.6 1.6.7 2.5-1.4 2.4-3.1 5.4-5.1 8.9V485c-.4-.5-.8-.9-1.3-1.3.6-2.4 1.4-4.8 1.8-7.3zm89-136.9v.1zM40 387.2c1.3-2.8 2.6-5.5 4.1-8.8 2.7 4.1 1.4 7-4.1 8.8zm15.2 45.5c1.7-3.5 3.6-7.5 6-12.4 3.2 2.7 5.6 4.7 8 6.7-4.8 5-.5 11.4-3.6 18.2-3.6-4.4-6.6-8-10.4-12.5zm4.8 36.7c1.3-2.8 2.3-5 3.4-7.5 4.4 3.4 8.7 6.8 13.1 10.1-1.6 3.1-2.9 5.5-4.4 8.4-5-3.2-8.1-7.6-12.1-11zm10.6 23c.7 1.8 1.3 3.4 2.4 6.2-.8 1.7-2.3 5.3-4.2 9.6-5.3-5.5-5.1-5.8 1.8-15.8zM69.3 509c3.1.2 1.9 2.5 2.2 4.1-3.1-.2-2.1-2.4-2.2-4.1zm2.2 27.9c.2-5.2-.7-10 1.9-15 1.1-2.1-1.2-5.9-1.9-8.9 2.3 1.8 4.5 3.5 7.2 5.6-.9 4.1-2.4 8.1-2.6 12.2-.1 3.6 1.2 7.2 2 10.8-2.3-1.4-4.5-3.1-6.6-4.7zm6.7 5.2c.8.3 1.4.8 2 1.4l-.7.7c-.5-.6-1-1.2-1.6-1.8zm13.2-7.7c1.1 11.8-1.6 21.5-12.8 27.5 1.8-5.8 3.7-11.6 5.9-18.7-1-4.5-6.3-9.7-2.2-17 1.7-3.1.3-8 .3-12-1.3-1.3-2.7-2.6-4.4-4.5-.9-7 6.4-15.5-2.2-22.1 1.9-3 3.8-5.9 6.4-10.1V469h7.3c-3.7 8.4-4.3 16.5 2 23.2-8.1 23.7-10.2 22.3-.3 42.2zm8.1 1.4c-1.7-6.2-3.3-11.8-4.9-17.8.4-.1 1.6-.3 3-.6.7 6.2 4.9 11.4 1.9 18.4zm5.9-56.5-.1-1.1c1.9-.3 3.9-.6 5.8-.8l.2 2zm3.8-22.5c-.9.2-2 .1-2.9.6s-1.6 1.4-2.3 2c-2.4-1.4-4.8-2.8-7-4.1-4-7.5 3.5-11.8 3.8-17.8h13c-.8 3.5-1.4 6.8-2.2 10-.7 3-1.6 6-2.4 9.3zm10.3 13.5c-1.8-1-3.7-1.9-5.7-2.9 1.2-1 2.3-1.9 3.4-2.9 1.6.8 3.4 1.6 6.7 3.2-2.2.3-3.8.5-5.3.7.2.6.6 1.2.9 1.9zm6.3-17.6c.8-4.4 1.3-8.9 4.4-13.6.8 1.7 1.7 3.5 1.9 5.2-1.7 3.3-4.5 5.6-6.3 8.4zm7.4 20.3h-.7v-2.2h.7zm10.7 48.5c-1.4 1-2.6 2.1-3.4 3.2v-6c-2.3-3.4-4.5-6.6-7-10.4.9-1.9 2-4.1 3-6.2 6.1 2.2 6.2 8 8.1 12.1.8 1.7 1.2 3.9.9 6.1-.5.4-1 .8-1.6 1.2zm4.2-4.2c.1-1.3.2-2.6.4-4-.3-.7-.9-2.2-1.5-3.9h.1c2.4 2.7 2.6 5.4 1 7.9zm13.8-18.9c.6 1.7 1.6 4.3 2.5 7l-.1.2c-1.6-2.1-3.2-4.1-4.7-6.1h-8.2c.1-.4 0-.7-.1-1.1-.8-2.4-.2-5.1-.2-7.5 3.6 2.5 6.9 4.8 10.8 7.5zm-11.6-37.8q-1.5 1.8-3.6 4.5c.6-1.1 1.4-2.2 2.3-3.1.4-.6.9-1 1.3-1.4zm2.8-68.3c1.3-2 2.6-3.9 4.1-6.2 2.7 2.9 1.4 5-4.1 6.2zm15.2 32.1c1.7-2.5 3.6-5.3 6.1-8.7 3.2 1.9 5.6 3.3 8.1 4.7-4.8 3.5-.5 8-3.6 12.9-3.8-3.2-6.8-5.8-10.6-8.9zm4.8 25.8c1.3-2 2.3-3.5 3.4-5.3 4.4 2.4 8.7 4.8 13.1 7.1-1.6 2.2-2.9 3.9-4.4 5.9-5-2.2-8.2-5.3-12.1-7.7zm10.6 16.3c.7 1.3 1.3 2.4 2.4 4.4-.8 1.2-2.3 3.8-4.2 6.7-5.3-3.9-5.1-4.1 1.8-11.1zm-1.3 11.7c3.1.1 1.9 1.8 2.2 2.9-3.1-.2-2.1-1.8-2.2-2.9zm2.2 19.6c.2-3.7-.7-7.1 1.9-10.5 1.1-1.5-1.2-4.1-1.9-6.3 2.3 1.2 4.5 2.5 7.2 3.9-.9 2.9-2.4 5.7-2.6 8.6-.1 2.5 1.2 5.1 2 7.6-2.3-1-4.5-2.2-6.6-3.3zm6.7 3.6c.8.2 1.4.6 2 .9-.2.2-.5.3-.7.5-.5-.4-1-.9-1.6-1.3zm13.2-5.4c1.1 8.3-1.6 15.1-12.8 19.4 1.8-4.1 3.7-8.2 5.9-13.2-1-3.2-6.3-6.8-2.2-12 1.7-2.2.3-5.6.3-8.5-1.4-1-2.6-1.9-4.4-3.1-.9-4.9 6.4-10.9-2.2-15.5 1.9-2.1 3.8-4.2 6.4-7.1v-6h7.3c-3.7 5.9-4.3 11.6 2 16.4-8.1 16.6-10.2 15.6-.3 29.6zm8.1 1c-1.7-4.4-3.3-8.3-4.9-12.5.4-.1 1.6-.2 3-.4.7 4.3 4.9 8 1.9 12.9zm5.9-39.8-.1-.8c1.9-.2 3.9-.4 5.8-.6l.2 1.4zm3.8-15.8c-.9.1-2 .1-2.9.4s-1.6 1-2.3 1.4c-2.4-1-4.8-2-7-2.9-4-5.3 3.5-8.3 3.8-12.5h13c-.8 2.5-1.4 4.8-2.2 7.1-.7 2-1.6 4.1-2.4 6.5zm10.3 9.5c-1.8-.7-3.7-1.3-5.7-2.1 1.2-.7 2.3-1.4 3.4-2 1.6.5 3.4 1.1 6.7 2.2-2.2.2-3.8.3-5.3.5.2.4.6.9.9 1.4zm20 44.6c-.1.2-.3.4-.4.7 0-.1-.1-.2-.1-.3.2-.2.3-.3.5-.4zm4.7 22.7-5.9-5.9c1.3-3.1 2.9-6.8 4.7-11.1 4.4 6.4 5.8 12.1 1.2 17zm19.9-85.5c1.7-3.5 3.6-7.5 6-12.4 3.2 2.7 5.6 4.7 8 6.7-4.8 5-.5 11.4-3.6 18.2-3.7-4.4-6.7-8-10.4-12.5zm4.8 36.7c1.3-2.8 2.3-5 3.4-7.5 4.4 3.4 8.7 6.8 13.1 10.1-1.6 3.1-2.9 5.5-4.4 8.4-5.1-3.2-8.2-7.6-12.1-11zm10.6 23c.7 1.8 1.3 3.4 2.4 6.2-.8 1.7-2.3 5.3-4.2 9.6-5.3-5.5-5.1-5.8 1.8-15.8zm-1.3 16.6c3.1.2 1.9 2.5 2.2 4.1-3.1-.2-2.1-2.4-2.2-4.1zm2.2 28c.2-5.2-.7-10 1.9-15 1.1-2.1-1.2-5.9-1.9-8.9 2.3 1.8 4.5 3.5 7.2 5.6-.9 4.1-2.4 8.1-2.5 12.2-.1 3.6 1.2 7.2 2 10.8-2.5-1.5-4.6-3.1-6.7-4.7zm6.6 5.1c.8.3 1.4.8 2 1.4l-.7.7-1.5-1.8zm13.3-7.7c1.1 11.8-1.6 21.5-12.8 27.5 1.8-5.8 3.7-11.6 5.9-18.7-1-4.5-6.3-9.7-2.2-17 1.7-3.1.3-8 .3-12-1.4-1.3-2.6-2.6-4.5-4.5-.9-7 6.4-15.5-2.2-22.1 1.9-3 3.8-5.9 6.4-10.1V469h7.3c-3.7 8.4-4.3 16.5 2 23.2-8.1 23.7-10.2 22.3-.2 42.2zm8.1 1.4c-1.7-6.2-3.3-11.8-4.9-17.8.4-.1 1.6-.3 3-.6.7 6.2 4.9 11.4 1.9 18.4zm5.8-56.5-.1-1.1c2-.3 3.9-.6 5.8-.8l.2 2zm3.8-22.5c-.9.2-2 .1-2.9.6s-1.6 1.4-2.3 2c-2.4-1.4-4.8-2.8-7-4.1-4-7.5 3.5-11.8 3.8-17.8h13c-.8 3.5-1.4 6.8-2.2 10-.6 3.1-1.5 6-2.4 9.3zm10.3 13.5c-1.8-1-3.7-1.9-5.7-2.9 1.2-1 2.3-1.9 3.4-2.9 1.6.8 3.4 1.6 6.7 3.2-2.2.3-3.8.5-5.3.7.3.6.6 1.3.9 1.9zm2.2-88.7c-1.9-2.7-5.5-4-5.6-8.8 4.9-.8 6.2 3.5 9 5.4-1.5 1.4-2.3 2.2-3.4 3.4zm5.4-27.8c1.4-1.9 2.7-3.9 4.4-6.4 1.6 1.4 3.2 2.6 5.2 4.2-2.3 4.6-4.2 8.3-6 12-6.8-3.4-7.2-4.7-3.6-9.8zm1.9 43.3v4.5h-1.1v-4.5zm4.3 75.9h-.7v-2.2h.7zm-7.5-20.3c1.1-5.6 1.4-11.5 7.7-17.6 1.3 9.5-4.6 12.8-7.7 17.6zm14.1-59.3c-2.2-3.3-6.1-4.3-6-8.5 6-.6 6.5-.1 6 8.5zm-5.4 20.2c1.9-2.8 4.5-4.8 7.6-2.7 1.4 2.7 2.3 4.5 3.8 7.5-1.4.6-3.1 1.3-5 2.1-1.6-1.5-4-4.2-6.4-6.9zm4.8 39c2.1-4.9 2.5-5.3 5.5-5.7-2.5 1.2-.4 7.5-5.5 5.7z"/>', "female2": '<g fill="$[hairColor]" stroke="#000" stroke-width="4"><path d="m401.1 549.5-1.8.7c-.6-1.2-1.5-2.4-2.2-3.6-.1-.2-.2-.3-.2-.5-.2-.5-.4-1.1-.4-1.7-.7-21.9-8.4-42.1-16.3-62-18-45.3-29.3-92.3-37.9-140.1-3.2-17.5-6.1-35.1-9.3-52.7l1.8-.3c5.1 26.5 10.3 52.9 15.7 79.4 8.4 41.8 21.1 82.2 36.9 121.8 6.7 16.9 12.4 34.1 12.7 52.6.1 2.1.4 4.3 1 6.4z"/><path d="m396.9 546.1-.6.3c-2.2-.2-4.4-.6-6.6-.7-16.5-.6-33-.5-49.4-1.8-24.7-2-49.3-5.4-74.1-7.6-14.9-1.3-30-1-44.9-2.3-28.6-2.3-57.1-4.9-85.6-7.8-11.8-1.2-23.6-2.4-35-5.3-11.7-2.9-23.2-4.3-35.1-2.9-10.8 1.2-21.7.6-32.3-1.8-1.7-4.9-2.4-9.6-4.9-13.1-5.2-7.4-6-15.4-4.9-23.8 1-8.1 2-16.3 4.2-24.1 5.4-19.7 9.3-39.5 8.8-60.1-.1-3.3-.1-6.6-.1-9.8s0-6.6.1-9.8C38 342 47 309 63 280l-.7-.5c6.8-9.8 10.8-19.7 16.7-29.5 2.3-3.2 4.8-6.3 7.7-9.1l2.1.2c-.6.6-1.2 1.2-1.8 1.9 12-7 26-9 40.1-9.5 3.7-.2 7.4-.5 11-.6 3.7-.2 7.4-.3 11.1-.4 33.6-1.1 66.8 4 100.2 6.2 23.1 1.5 42.9 10.9 62 22.2 6.7 4 12 10.4 17.7 16.1 1.5 1.5 2.4 4.1 2.8 6.3.4 2.1.8 4.2 1.1 6.3l1.8-.3-1.8.3c3.1 17.6 6.1 35.2 9.3 52.7 8.6 47.8 19.9 94.9 37.9 140.1 7.9 19.9 15.6 40.1 16.3 62 0 .6.1 1.1.4 1.7zm-18.7-11.5c-.3-2.8-.2-4.3-.6-5.5-4-12-8.1-23.9-12.3-35.8-3-8.3-6.6-16.4-9.4-24.7-9.1-27.1-18.1-54.3-26.9-81.6-6.1-19-11.6-38.2-17.4-57.3-.6-2.5-1.1-5-1.4-7.5-1.4 15 58.6 202.8 68 212.4zM68.6 351.4C69 332 75 313 74.4 292.8c-.7 3.1-1.1 4.7-1.4 6.2-3 20-5 39-6.3 58.6l-1.2 11.7c-.9 7.8-1.9 15.6-3.1 23.4-3.7 24.1-7.2 48.1-7.2 72.5 0 11.3 4.9 22.4 2.4 34 0 .1.5.4.7.5 3.1-5.6 3.3-15.8.8-24.1-.9-2.8-1.8-5.9-1.6-8.8.9-15.8 1.6-31.6 3.3-47.3 1.9-18.2 4.2-36.4 6.4-54.6.4-4.4.9-9 1.4-13.5z"/><path d="M396.3 546.7c.1.6.2 1.2.3 1.7-2.2.6-4.5 1.9-6.7 1.8-17.8-.6-35.7-.8-53.4-2.3-37.5-3.2-74.7-8.8-112.5-9.6-25.9-.6-51.8-4.1-77.7-6.4-12.3-1.1-24.6-1.9-36.8-3.7-7.5-1.1-14.7-5.2-22.1-5.7-11.7-.8-23.6.2-35.4.3-6.8 0-13.7-.2-20.5-.4-3.9-.1-6.4-.9-4.6-6.1.8-2.9.4-6-1.2-8.6-10.1-14.4-7.1-29.9-4-45.3 1.2-6.2 2.9-12.3 4.9-18.3 4.6-13.6 6.9-27.9 6.7-42.2-.1-6.8-.1-13.5 0-20.2l.3-10.1C36 340 46 308 63 280c-16 29-25 62-26.6 95.5-.1 3.3-.1 6.6-.1 9.8s.1 6.6.1 9.8c.5 20.6-3.3 40.4-8.8 60.1-2.2 7.8-3.2 16-4.2 24.1-1.1 8.4-.3 16.4 4.9 23.8 2.5 3.5 3.1 8.3 4.9 13.1 10.6 2.4 21.5 3 32.3 1.8 11.9-1.4 23.4 0 35.1 2.9 11.4 2.9 23.2 4.1 35 5.3 28.5 2.9 57 5.5 85.6 7.8 14.9 1.2 30 .9 44.9 2.3 24.7 2.2 49.3 5.6 74.1 7.6 16.4 1.4 32.9 1.2 49.4 1.8 2.2.1 4.4.4 6.6.7z"/><path d="M377.6 529c.4 1.3.3 2.8.6 5.5-9.4-9.5-69.4-197.3-68-212.4.3 2.5.8 5.1 1.4 7.5 5.7 19.1 11.3 38.3 17.4 57.3 8.7 27.3 17.8 54.4 26.9 81.6 2.8 8.3 6.5 16.4 9.4 24.7 4.2 11.9 8.2 23.9 12.3 35.8zm-42.8-248.2c.6 2.7-.5 5.7 0 8.4l-1.8.3c-.4-2.1-.8-4.2-1.1-6.3-.4-2.2-1.3-4.7-2.8-6.3-5.6-5.6-10.9-12.1-17.7-16.1-19.1-11.3-38.9-20.7-62-22.2-33.4-2.2-66.6-7.4-100.2-6.2-3.7.1-7.4.3-11.1.4-3.7.2-7.4.4-11 .6C113 234 99 236 87 243c.6-.7 1.2-1.3 1.8-1.9 9.2-8.9 24-7.3 35.2-10.1 5-.5 10.2-.8 15.3-1.1 30.8-1.5 61.6.9 92.3 4.2 9.8 1.1 19.6 1.7 29.3 3 26.1 3.4 47.6 16.1 66.8 33.5 3.3 3 6.1 6 7.1 10.2zM82.3 243.5c1.4-.9 2.8-1.8 4.3-2.6-2.9 2.8-5.4 5.8-7.7 9.1-5.9 9.8-9.9 19.7-16.7 29.5-.1.2-.2.3-.3.5 6.1-12 9.1-26 20.4-36.5zm-7.9 49.3C75 313 69 332 68.6 351.4c-.5 4.6-1 9.1-1.6 13.6-2.2 18.2-4.5 36.4-6.4 54.6-1.6 15.7-2.4 31.5-3.3 47.3-.2 2.9.8 5.9 1.6 8.8 2.5 8.4 2.3 18.5-.8 24.1-.3-.2-.7-.4-.7-.5 2.5-11.6-2.4-22.7-2.4-34 0-24.4 3.4-48.4 7.2-72.5 1.2-7.8 2.3-15.6 3.1-23.4.4-3.9.9-7.8 1.2-11.7C68 338 70 319 73 299c.3-1.5.7-3.1 1.4-6.2zm260.4-3.6c5.1 26.5 10.3 52.9 15.7 79.4 8.4 41.8 21.1 82.2 36.9 121.8 6.7 16.9 12.4 34.1 12.7 52.6.2 2.2.5 4.4 1.1 6.5l-1.8.7c-.6-1.2-1.5-2.4-2.2-3.6-.1-.2-.2-.3-.2-.5-.2-.5-.4-1.1-.4-1.7-.7-21.9-8.4-42.1-16.3-62-18-45.3-29.3-92.3-37.9-140.1-3.2-17.5-6.1-35.1-9.3-52.7z"/><path d="M396.3 546.4v.3c.1.6.2 1.2.3 1.7-2.2.6-4.5 1.9-6.7 1.8-17.8-.6-35.7-.8-53.4-2.3-37.5-3.2-74.7-8.8-112.5-9.6-25.9-.6-51.8-4.1-77.7-6.4-12.3-1.1-24.6-1.9-36.8-3.7-7.5-1.1-14.7-5.2-22.1-5.7-11.7-.8-23.6.2-35.4.3-6.8 0-13.7-.2-20.5-.4-3.9-.1-6.4-.9-4.6-6.1.8-2.9.4-6-1.2-8.6-10.1-14.4-7.1-29.9-4-45.3 1.2-6.2 2.9-12.3 4.9-18.3 4.6-13.6 6.9-27.9 6.7-42.2-.1-6.8-.1-13.5 0-20.2l.3-10.1C36 340 46 308 63 280c-16 29-25 62-26.6 95.5-.1 3.3-.1 6.6-.1 9.8s.1 6.6.1 9.8c.5 20.6-3.3 40.4-8.8 60.1-2.2 7.8-3.2 16-4.2 24.1-1.1 8.4-.3 16.4 4.9 23.8 2.5 3.5 3.1 8.3 4.9 13.1 10.6 2.4 21.5 3 32.3 1.8 11.9-1.4 23.4 0 35.1 2.9 11.4 2.9 23.2 4.1 35 5.3 28.5 2.9 57 5.5 85.6 7.8 14.9 1.2 30 .9 44.9 2.3 24.7 2.2 49.3 5.6 74.1 7.6 16.4 1.4 32.9 1.2 49.4 1.8 2.3.1 4.5.4 6.7.7zM88.8 241.1c9.2-8.9 24-7.3 35.2-10.1 5-.5 10.2-.8 15.3-1.1 30.8-1.5 61.6.9 92.3 4.2 9.8 1.1 19.6 1.7 29.3 3 26.1 3.4 47.6 16.1 66.8 33.5 3.3 3 6.1 6 7 10.2.6 2.7-.5 5.7 0 8.4l-1.8.3c-.4-2.1-.8-4.2-1.1-6.3-.4-2.2-1.3-4.7-2.8-6.3-5.6-5.6-10.9-12.1-17.7-16.1-19.1-11.3-38.9-20.7-62-22.2-33.4-2.2-66.6-7.4-100.2-6.2-3.7.1-7.4.3-11.1.4-3.7.2-7.4.4-11 .6-14 .6-28 2.6-40 9.6.6-.7 1.2-1.3 1.8-1.9zm-2.1-.2c-2.9 2.8-5.4 5.8-7.7 9.1-5.9 9.8-9.9 19.7-16.7 29.5-.1.2-.2.3-.3.5 6-12 9-26 20.3-36.5 1.4-.9 2.9-1.7 4.4-2.6z"/><path d="M378.2 534.6c-9.4-9.5-69.4-197.3-68-212.4.3 2.5.8 5.1 1.4 7.5 5.7 19.1 11.3 38.3 17.4 57.3 8.7 27.3 17.8 54.4 26.9 81.6 2.8 8.3 6.5 16.4 9.4 24.7 4.3 11.9 8.3 23.8 12.3 35.8.4 1.2.3 2.7.6 5.5zM74.4 292.8C75 313 69 332 68.6 351.4c-.5 4.6-1 9.1-1.6 13.6-2.2 18.2-4.5 36.4-6.4 54.6-1.6 15.7-2.4 31.5-3.3 47.3-.2 2.9.8 5.9 1.6 8.8 2.5 8.4 2.3 18.5-.8 24.1-.3-.2-.7-.4-.7-.5 2.5-11.6-2.4-22.7-2.4-34 0-24.4 3.4-48.4 7.2-72.5 1.2-7.8 2.3-15.6 3.1-23.4.4-3.9.9-7.8 1.2-11.7C68 338 70 319 73 299c.3-1.5.7-3.1 1.4-6.2z"/></g>', "female3": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M51.1 551.5c1.1-31.5 2-62.4 3.1-93.4 1.3-37.9-1.3-75.6-4.8-113.2-.4-4.2-.2-8.6-1-12.8-1.6-8.9 2.9-14.7 10.4-18.2 6.4-2.8 13.1-4.8 20-6.2 33.5-6.6 67.3-12.3 101.5-7.7 29.3 3.9 58.3 10.2 87.4 15.6 19.1 3.6 38.1 7.3 56.9 11.6 7.3 1.6 14.2 4.8 21.2 7.7 1.1.4 1.5 3.2 1.6 4.8 1.1 33.7 1.9 67.3 2.9 101 1.1 35 2.1 70.1 3.2 105.1.1 1.8.3 3.7.6 5.5-13.8 8.9-28.6 12-45.1 12.1-40.6.1-80.9-3.2-121.3-5.3-44.1-2.4-88.2-4.3-132.2-6.5-1.3.1-2.7 0-4.4-.1zm33.7-14.1c-1.2-1.6-2.8-4-4.5-7.1-7.3-13.9-6.7-27.1-6.4-40.4.2-12.6-.4-25.2-.5-37.8-.1-19.6-.8-22-3-72.9-.6-14.6-1.1-27.3-1.5-37.4-.4 2.7-.6 5.4-.4 8.2 1.4 23.4 3.3 46.7 4.1 70.1.8 24.4.7 48.9 1.3 73.3.2 12.5 1.4 24.9 6.4 36.8.9 2.7 2.9 4.9 4.5 7.2zm192.6-169-.2 5c-3 92.5-.4 164.2-.4 164.2.1 1.5.1 3.4.2 5.6.3 1 .7 2 1.3 2.8-.4-.9-.8-1.8-1.3-2.8-.6-15.2-1.3-39-1.3-68.3-.2-54.9 1.9-106.5 1.7-106.5zM337 544.7c-.4.5-.8 1-1.3 1.4.5-.5 1.3-1 1.3-1.4-1.8-55.3-3.7-110.6-5.6-165.9h-1.2c2.3 55.3 4.6 110.6 6.8 165.9zm-241.4-4.5c-.9-30.7-2-61.8-3.3-93.1q-1.95-47.25-4.5-93.3c-.3 1.7-.6 4.6-.5 8.3.2 4.8 1.1 8.3 1.3 9.1 3.1 12.7 3.5 94.2 5.6 144 .2 4.8.7 13.7 1.4 25zm137.9-1.7c1.6-27.1 2.4-56.3 1.9-87.3-.6-32.1-2.5-62.1-5.3-89.9 5.5 58.9 7.5 118 3.4 177.2zm85.2-161.4c.8 56.8 1.6 113.7 2.3 170.5 1.7-57-2.5-113.8-2.3-170.5z"/>', "female4": '<g fill="$[hairColor]" stroke="#000" stroke-width="4"><path d="M164.1 292.8c.3 86.5 1.5 176.8 39.7 190.4 3.2 1.2 5.2 1.2 44.2-4.5 47.2-6.9 70.8-10.4 73.7-12.8 44.8-38.1-99.8-318.1-144.9-303.2-13.2 4.4-13 46.3-12.7 130.1zM80.8 466.6c5.3 1.8 24.3.8 62.2-1.3 11.4-.6 12.7-.9 14.1-1.9 26.6-19.7-46.1-199.1-80.8-192.9-33.2 5.8-36.2 181.9 4.5 196.1z"/><path d="M89.1 324.9c7.2 28.3 22.6 68.2 30.8 99.4 8.9 33.7 13.3 50.5 13.5 51.2.5 1.7 7.3 1 8.8.8 14.2-1.2 48 5.2 60.3-1.7 32.2-18.1-18-163.2-67.9-264.5-15.1-30.7-24-44.9-32.1-43.6-18.1 2.9-32.1 85.1-13.4 158.4z"/><path d="M59 440.9c1.1 13.2 1.7 19.8 4.5 26.9 11.5 28.9 49.9 39.7 50.6 38.5.3-.6-7.2-4-15.4-14.1-3.2-3.9-7.1-8.8-9.2-16.3-1.2-4.4-1.6-8.9-1.1-15.3 1.2-14.7 5.9-25.8 7.1-28.7 3.6-8.9 5-21.8 7.7-47.4 3.6-33.7-2-51.8-3.2-78.2-3.3-73.7 31.8-119.8 16.7-129.5-6.2-3.9-18.2.4-42.3 9-10.9 3.9-16.4 5.9-19.9 8.3-27.3 19.3-13.9 89.3-3.8 141.7 5.9 31 11 44.4 9 67.3-.6 6.2-2.3 19.5-.7 37.8zm143.6-194.2c18.5 27.1 7.7 24.7 41.7 101.3 25.9 58.4 26.1 46.3 35.3 73.1 4.6 13.6 8 26.9 20.5 37.8 9 7.9 16.2 8.8 25.6 19.2 11.7 13 12.6 24.7 14.7 24.4 5-.9.5-64.1-13.5-138.5-12.4-65.8-21.7-84.8-25.6-92.3-7.6-14.7-23.3-33.5-54.5-71.2-38-45.9-47.5-52.7-56.4-50.6-12.6 2.9-20.6 22.9-20.5 39.1 0 22.1 15 31.8 32.7 57.7z"/><path d="M288.8 362.7c15.1 11 26.6 21.5 35.9 36.5 15.3 24.7 19.9 54 22.4 69.9 1.4 8.7 2.8 22.5 5.8 35.3.7 3.1 1.5 6.2 1.9 10.9.8 9.3-.9 14.7.6 15.4 1.7.7 6.2-4.4 9-9.6 13.7-25.3 14.7-59.8 14.7-64.1.6-30.5-.4-45.7-2.6-65.4-7.6-70.1 1.3-66.7-5.5-121.4-7.2-57.3-11.9-91-39.1-118.6-20.8-21.1-47.3-31.1-55.1-34-23.8-8.7-43.4-9.6-57.9-10.1-16.8-.6-48.5-1.3-84.6 14.1-7.9 3.4-25.6 11.6-44.6 27.4-19.3 16-30.4 31.9-37.4 42.1-10.1 14.6-22.2 32.4-28.9 58.1-5.6 21.5-4.2 38.1-2.6 71.2.3 6.4.2 1.6 6.2 56.9 3.3 31.2 5 46.9 5.4 53.3.6 11.2 1 23.1 3.2 41 2 15.5 3.8 23.5 8.3 32.1 2.2 4.1 6.5 12.2 15.4 19.2 7.3 5.8 14.3 8.3 21.8 10.9 4.6 1.6 20.4 7.7 21.8 5.1s-15.2-9.4-23.7-26.3c-4.6-9.1-5.3-18.2-5.1-25 0-18.2 1-32.9 1.9-42.9 1.5-16.8 2.7-19.9 3.8-37.2 1-14.2 1.7-25.6.6-40.4-.9-12.5-2.8-23.7-3.8-29.5-2.2-12.7-4.4-21.7-3.8-35.3.3-6.6.4-10 1.3-11.5 12.3-22.6 140.4 17.8 214.7 71.9z"/></g>', "female5": '<g fill="$[hairColor]" stroke="#000" stroke-width="4"><path d="M75.6 220.7c-14.4 17-16.7 30.1-16 39.1.1 1.4 2 9 5.8 24.4 2.1 8.5 3.8 17.1 5.8 25.6 2.5 10.6 3.5 14.2 1.9 19.2-1.3 4.2-3.9 6.9-9 12.2-4.4 4.6-10.6 11-20.5 15.4-9.3 4.1-10.9 1.7-17.3 5.8-8.5 5.4-12.2 13.8-13.5 17.3-2.9 8-2.1 14.8-1.3 21.2.5 4.4 1.1 9.3 3.8 14.7 3.6 7.2 8.7 11.3 14.7 16 9.7 7.5 11.6 6.1 21.2 13.5 7.9 6.1 13 10.2 14.7 17.3 1.8 7.4-1.2 13.8-1.9 15.4-3.8 8.2-11.3 12.6-17.3 16-5.4 3.1-5.7 2.3-8.3 4.5-5.6 4.7-9.9 13.7-7.7 22.4 1.6 6.7 6.4 10.6 9 12.8 1.1.9 3.5 2.8 10.3 5.8 7.6 3.4 13.7 5 21.2 7.1 12 3.3 18 4.9 18.6 5.1 20.1 6.7 19.4 14.4 34.6 17.9 10.1 2.4 9.7-1.2 27.6 1.3 11.6 1.6 14 3.4 19.9 1.9 10.1-2.6 16.8-11.5 19.2-14.7 5.3-7.1 3.4-8.7 8.3-14.1 1.1-1.2 10.8-11.6 22.4-10.3 2.4.3 5.6 1.9 12.2 5.1 7.1 3.5 9.6 5.3 14.1 7.7 10.6 5.7 17.2 9.2 25.6 9 7.3-.2 12.9-3.1 19.2-6.4 3-1.6 6.7-4.3 14.1-9.6 12.5-9.1 13.5-10.8 14.1-12.2 2.8-6.6-.4-12 3.2-14.7 1.6-1.2 3.6-1 7.7-.6 5.9.6 11.2 2.1 18.6 5.1 9.2 3.7 8.5 4.4 10.9 4.5 7.8.3 15.6-7 18.6-14.7 1.8-4.7 1.4-8.6.6-15.4-.5-4.8-1.7-14.9-8.3-25-.9-1.4-.4-.4-11.5-13.5-8-9.4-9.4-11.1-10.9-14.1-2.5-5-5.7-11.2-3.8-17.3.9-3 2.3-3.8 16-15.1 8.2-6.8 10.2-8.6 12.8-11.8 4.9-6.1 6.7-11.1 7.1-12.2.5-1.4 2-6.2 1.9-13.5-.2-14-6.4-24.6-9.6-30.1-2.9-4.9-7.6-12.8-16.7-19.2-5.7-4-6.8-3-11.5-7.1-2.6-2.2-11.7-9.9-12.2-21.2-.1-2.2.6-5.1 1.9-10.9 2.1-9 3.1-13.5 6.4-16.7 3.8-3.6 5.9-1.5 12.2-5.1 1.9-1.1 10.3-6.2 12.8-15.4 1.3-4.6.2-9-1.9-17.9-2-8.3-3.1-12.9-6.4-17.9-4.9-7.4-11.2-10.8-16-13.5-13.1-7.1-25.4-7.1-30.1-7.1-1.3 0-1.2.1-12.2 1.3-25.4 2.8-27.6 2.8-30.1 2.6-2.5-.3-2.7-.5-23.7-9.6-13.1-5.6-21.4-9.2-32.1-12.8-11.3-3.9-14.7-4.3-17.3-4.5-5-.3-7.7.3-22.4 3.2-19.9 3.9-19.7 3.7-21.8 4.5-7.3 2.9-12.1 6.6-21.8 14.1-6.6 5.1-6.5 5.8-14.1 11.5-8.3 6.3-7.8 5.1-15.4 10.9-8 6.1-10.3 8.8-16 10.9-4.2 1.5-7.9 1.8-10.4 1.9z"/><path d="M81.4 249.7c4.7 27.3 1.1 22.6 5.8 43.6C93 319.6 97 319.7 97.5 335c.3 9.6.6 22.5-7.7 30.8-5.7 5.6-8.9 2.6-22.4 10.3-6.2 3.5-15 8.6-21.2 18.6-2.8 4.6-5.7 9.4-5.1 15.4.9 9.2 9.5 15.1 16.7 19.9 15.1 10.1 20.2 5.9 30.8 14.1 2.1 1.7 15.2 12.2 16.7 29.5 1 11.4-3.3 23.4-10.9 31.4-7.8 8.3-15.2 8-16.7 14.7-1.4 6.7 4.4 13.3 9 18.6 6.7 7.7 13.9 10.6 16.7 11.5 4.5 1.6 11.2 4 14.7.6 2.5-2.4 2.9-7.3 1.3-10.9-3-6.9-11.4-5.3-14.7-12.8-.2-.6-1.9-4.3-.6-8.3 1.1-3.6 3.8-5.5 5.8-7.1 3.2-2.5 7.7-7.2 16.7-16.7 5.9-6.2 8.9-9.4 10.3-13.5 2-5.8 1.2-11 .6-14.7-.9-5.8-2.9-10.1-7.1-18.6-3.7-7.6-5.5-11.3-7.7-14.1-6.8-8.6-15.5-12.7-18.6-14.1-6.6-3-8.2-2.2-14.1-5.8-4.8-2.9-9.7-5.9-10.3-10.9-.7-5.7 4.6-10.5 5.8-11.5 1.9-1.7 3.1-2.1 8.3-4.5 0 0 8.7-4 17.9-9 7.4-4 8.7-5.3 9.6-6.4 1.6-2 3.2-4.8 4.5-11.5.9-4.9 2.2-12 .6-21.8-1.5-9.6-5-16.4-9-24.4-5.4-10.7-7.6-11.3-10.3-19.2-1.7-5.1-2.2-9.6-3.2-18.6-.9-7.8-1.8-16.7-.6-28.2.5-5.1 1.3-9.3 1.9-12.2 2.6-4.5 2.3-10-.6-14.1-3.3-4.6-9.3-6.5-13.8-5-6.6 2.2-8.2 11.2-9.3 17.2-1.5 7.8-.4 14.1-.1 16zm182.1-52.6c12.8 1.6 23.5 3.5 31.4 5.1 10.2 2.1 14.7 3.4 19.2 7.1 2.2 1.8 8.8 7.2 10.3 16.7.2 1.3 1.4 9.4-3.2 16.7-1.4 2.2-2.3 2.7-12.8 11.5-5.7 4.8-8.5 7.1-9 7.7-3 3.8-3.5 7.3-4.5 25-1.1 18.9-1 21.6.6 25.6 2.8 6.8 7.4 11.3 9 12.8 3.8 3.7 5.1 3.4 13.5 9s12.5 8.4 15.4 12.8c4.2 6.6 4.4 13.3 4.5 15.4.2 8.3-3.1 14.4-5.1 17.9-3.6 6.4-5.4 5.9-11.5 14.7-3.8 5.5-6.1 8.9-7.7 14.1-.6 2.1-2.7 9.5-.6 17.9 1.6 6.6 5.8 11.5 14.1 21.2 9.6 11.1 12.4 11.9 13.5 17.3 1.8 9.3-4.5 17.7-5.1 18.6-3.2 4.2-7.1 6.3-9.6 7.7-7.5 4.1-10.2 2.4-14.1 5.1-9.3 6.6-6.4 25.7-7.1 25.6-.5 0-.8-12.8-1.3-12.8s2.3 17.6-6.4 24.4c-2.5 1.9-6.6 2.6-14.7 3.8-6.7 1-9 .5-10.9-.6-2.6-1.6-3.6-4.2-4.5-6.4-2.7-7.1-1-13.8 0-17.3 1.3-4.6 3.1-7.8 6.4-13.5 4-6.9 4.4-5.7 7.1-10.9 3.1-6 3.3-9 7.1-12.2 2.3-1.9 4.6-2.8 5.8-3.2 7.3-2.6 10.8.7 14.7-1.9 3.1-2.1 4.3-6.4 3.8-9.6-.5-3.7-3-5.8-8.3-10.3-15.7-13.1-18-15.2-19.9-19.2-2.5-5.3-2.6-10.3-2.6-12.2 0-4.6 1.5-9.1 4.5-17.9 1.7-5.1 2.6-7.6 3.8-10.3.7-1.4 2.5-5 9.6-14.7 6.4-8.7 8.7-10.9 8.3-14.7-.3-3-2.1-5.1-3.8-7.1-11.3-12.4-16.9-14.3-24.4-23.1-1.4-1.7-6.6-8-10.9-17.3-.8-1.7-2.1-4.5-3.2-8.3-.7-2.3-2.3-8.1-2.6-20.5-.3-11.6-.4-17.4 1.9-23.1 2.5-6.3 6.6-10.9 7.7-12.2 5.4-6.1 8.7-6.5 11.5-12.2.8-1.7 3.5-7.2 1.3-11.5-1.1-2.2-3.1-3.3-7.7-5.1-13.2-5.1-16.9-3.2-20.5-7.1-4.1-4.3-5.3-12.9-1.3-16.7 2.6-2.4 6.8-2 8.3-1.8zm-99.4-4.5c-2.3 14.1-9.5 20.7-14.7 30.8-6.7 12.9-6.9 25.2-7.1 30.8-.3 13.5 3.3 23.6 7.7 35.9 3.7 10.5 5.6 15.7 10.3 20.5 5.2 5.4 9.2 5.9 15.4 13.5 3.4 4.1 6.2 7.6 7.1 12.8 1.4 8.2-2.7 14.8-3.8 16.7-2.7 4.4-6 6.8-10.9 10.3-11.8 8.3-18.6 8.3-21.8 15.4-.6 1.4-.8 3.3-1.3 7.1-.9 7.2-1.8 15 1.3 23.7.9 2.5 3.4 9.2 9.6 14.7 5.4 4.8 8 3.7 20.5 10.3 5.6 3 9.5 5.1 14.1 9 4.7 4 9.5 8.3 11.5 15.4.7 2.3 2.5 8.7-.6 14.1-1.4 2.4-3.6 4.3-14.1 8.3-15.8 6.1-20.4 5.6-23.1 10.3-2.1 3.7-1.5 8-.6 13.5.5 3.5 1.3 8.5 5.1 13.5 5 6.5 11.7 8.3 14.1 9 3.9 1 7.5 2 10.9 0 3.5-2 5.6-6.4 5.1-10.3-.7-5.2-5.9-5.6-6.4-10.3-.6-5.3 5.2-11.6 10.9-12.8 2.7-.6 3 .4 7.7 0 1.2-.1 4.1-.4 10.3-2.6 6-2.1 9-3.1 10.9-4.5 7.2-5.2 8-15.2 8.3-18.6.2-2.1 1.2-13.7-6.4-22.4-3.8-4.4-8.1-6.2-16-9.6-7.7-3.3-9.7-2.7-16.7-6.4-4.5-2.4-3.6-2.7-10.9-7.1-7-4.2-8.8-4.5-12.2-7.7-3.8-3.5-5.7-6.9-6.4-8.3-.9-1.8-2.1-4-2.6-7.1-1.1-7.2 2.4-12.9 3.2-14.1 1.6-2.5 2.5-2.6 9.6-8.3 7-5.6 6.3-5.7 12.8-10.9 7.7-6.2 8.1-5.6 11.5-9 4.4-4.3 8-7.8 9.6-13.5 1.9-6.8-.3-12.7-1.9-17.3-2.5-7-6.4-11.6-9.6-15.4s-6.1-6.3-8.3-8.3c-8.5-7.5-9.9-6.1-13.5-10.3-5.4-6.3-6.2-14.3-7.1-23.1-.3-3.1-.7-7.6 0-13.5 2.4-19.2 14.9-36.2 16.7-38.5.7-1 2.2-2.9 3.2-5.8 2.2-6.4.3-12.4-.6-15.4-1.1-3.6-3.1-9.7-9-14.1-2.3-1.7-8.1-6-14.1-3.8-4.4 1.6-6.4 5.7-7.1 7.1 0 1.4-.2 3.6-.6 6.3z"/></g>', "longHair": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M63 243s-11.25 45.2-20 72-22.23 81.18 12 102c17.75 10.8 56.25 13.8 56.25 13.8L308 437s44.75-5.2 52-58c6.01-43.79 6.25-79-32-125"/><path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M341 393s-6.51 32.08-11.25 46.3c-2.5 7.5-7 19.5 1.25 35.7-13.3-2.88-30-22-30-22s-11.7 35.32-44.3 42.32c8-14.8 7.3-34.32 7.3-34.32M55 393s6.51 32.08 11.25 46.3c2.5 7.5 7 19.5-1.25 35.7 13.3-2.88 30-22 30-22s11.7 35.32 44.3 42.32c-8-14.8-7.3-34.32-7.3-34.32"/>', "none": "", "shaggy": '<path fill="$[hairColor]" stroke="#000" stroke-width="4" d="M59.75 313.8s-8.5 30.69-5.25 60.4c11.25-19.71 25-32.34 25-32.34S64.17 391.7 69.17 416.2c16.5-28 26.66-41.67 26.66-41.67S86.5 427.7 91.5 460.2c18-33 33.67-47.67 33.67-47.67s-14.3 40.12-8.3 75.12c21.5-46 81.38-32.85 81.38-32.85L196 325zm281.5 0s8.5 30.69 5.25 60.4c-11.25-19.71-25-32.34-25-32.34s15.33 49.84 10.33 74.34c-16.5-28-26.66-41.67-26.66-41.67s9.33 53.17 4.33 85.67c-18-33-33.67-47.67-33.67-47.67s14.3 40.12 8.3 75.12c-21.5-46-81.38-32.85-81.38-32.85L205 325z"/>' }, "head": { "female1": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M196.8 104.8c9.8-.2 48.8-1.1 82.7 18.6 78.6 45.8 71.1 168.5 70.5 176.9-5.1 68.6-41.1 113.8-57 133.7-24.8 31-53.4 66.8-93 66.3-37.4-.4-63.6-32.7-90-65.3-19.8-24.4-54.9-68.3-60-134.7-4.4-57.2 12.6-143.6 75-178.2 28.9-16 60.6-17 71.8-17.3z"/>', "female2": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M196.8 102.9c14.2-.4 66-1.9 105.3 33.1 0 0 52 46.2 47.9 164.3-.3 7.9-.9 15.9-.9 15.9-.7 8.8-1.9 16.5-4.1 34.8-5.6 46.5-9.3 54.3-12 59-10.1 17.8-17.4 12.8-44 39-27.7 27.3-27.5 40.5-48 48-10.2 3.8-19.5 3.8-38 4-19.9.2-30.4.3-42-4-19.5-7.1-19.5-18.2-50-46-26-23.7-29.7-19-39-33-4.5-6.8-9.2-16.3-16-65-2.9-21.1-4.3-28.8-5.1-37.2 0 0-.7-8-.9-15.5-4.5-119.5 56.4-167.9 56.4-167.9 35-28 75.7-29.1 90.4-29.5z"/>', "female3": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100.3c10.8.2 55 2 93 33.7 51.3 42.8 54.4 109.2 57 166.3.8 18-.1 33.6-5 50.7-4.2 14.6-13 35.4-40 65-40.6 44.4-67.5 73.8-106 74-43.4.2-74.9-36.7-106-73-26.1-30.5-34.2-54.4-37-64-5.3-18.1-6.4-34.2-6-52.7 1.5-67.5 2.5-114.8 38-153.3 43-46.7 105.4-46.8 112-46.7z"/>', "head1": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200 0 70-50 200-150 200S50 370 50 300c0-140 50-200 150-200Z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10c0 70-50 200-150 200S50 370 50 300h10c0 105 60 120 90 120 0 0 20-10 50-10"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/>', "head10": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200-10 160 0 110-100 190-10 10-30 20-50 10-20 10.9-40 0-50-10-100-80-90-30-100-190 0-140 50-200 150-200Z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10c-10 160 0 110-100 190-10 10-30 20-50 10-20 10-38.96-1.17-50-10-100-80-90-30-100-190h10c0 105 60 120 90 120 0 0 20-10 50-10"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/>', "head11": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200-10 160-10 110-100 180-10 10-30 20-50 20s-40-10-50-20c-90-70-90-20-100-180 0-140 50-200 150-200Z"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10c-10 160-10 110-100 180-11.16 8.68-30 20-50 20s-38.84-11.32-50-20c-90-70-90-20-100-180h10c0 105 60 120 90 120 0 0 20-10 50-10"/>', "head12": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200 0 120 0 140-100 180-10 10-30 20-50 20s-40-10-50-20C50 440 50 420 50 300c0-140 50-200 150-200Z"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10c0 120 0 140-100 180-13.13 5.25-30 20-50 20s-36.87-14.75-50-20C50 440 50 420 50 300h10c0 105 60 120 90 120 0 0 20-10 50-10"/>', "head13": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200 0 120-10 150-110 190 0 0-20 10-40 10s-40-10-40-10C60 450 50 420 50 300c0-140 50-200 150-200Z"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10c0 120-10 150-110 190 0 0-20 10-40 10s-40-10-40-10C60 450 50 420 50 300h10c0 105 60 120 90 120 0 0 20-10 50-10"/>', "head14": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200 0 150-80 160-110 190-10 10-20 10-40 10s-30 0-40-10c-30-30-110-40-110-190 0-140 50-200 150-200Z"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10c0 150-80 160-110 190-10 10-20 10-40 10s-29.88-.12-40-10c-30-29.31-110-40-110-190h10c0 105 60 120 90 120 0 0 20-10 50-10"/>', "head15": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200-20 180-10 140-90 180-30 10-40 20-60 20s-30-10-60-20c-80-40-70 0-90-180 0-140 50-200 150-200Z"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10c-20 180.69-10 140-90 180-30 10-40 20-60 20s-30-10-60-20c-80-40-70 0-90-180h10c0 105 60 120 90 120 0 0 20-10 50-10"/>', "head16": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200 0 0-20 105-20 135s-110 65-130 65-130-35-130-65-20-135-20-135c0-140 50-200 150-200Z"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10s-20 105-20 135-110 65-130 65-130-35-130-65-20-135-20-135h10c0 105 60 120 90 120 0 0 20-10 50-10"/>', "head17": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200 0 0-5.15 110.6-10 130-5 20-60 70-140 70S65 450 60 430c-4.85-19.4-10-130-10-130 0-140 50-200 150-200Z"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10s0 80-10 130c-5 20-60 70-140 70S65 450 60 430c-10-50-10-130-10-130h10c0 105 60 120 90 120 0 0 20-10 50-10"/>', "head18": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200 0 0-20 105-20 135s-60 45-80 55-10 15-50 5c-40 10-30 5-50-5s-80-25-80-55-20-135-20-135c0-140 50-200 150-200Z"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10s-20 105-20 135-60 45-80 55-10 15-50 5c-40 10-30 5-50-5s-80-25-80-55-20-135-20-135h10c0 105 60 120 90 120 0 0 20-10 50-10"/>', "head2": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200 0 70-30 120-40 130l-60 60s-20 10-50 10-50-10-50-10l-60-60c-10-10-40-60-40-130 0-140 50-200 150-200Z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10c0 70-30 120-40 130l-60 60s-20 10-50 10-50-10-50-10l-60-60c-10-10-40-60-40-130h10c0 105 60 120 90 120 0 0 20-10 50-10"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/>', "head3": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200 0 20-20 130-20 130l-80 50c-20 20-40 20-50 20s-30 0-50-20l-80-50S50 320 50 300c0-140 50-200 150-200Z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10c0 20-20 130-20 130l-80 50c-20 20-40 20-50 20s-30 0-50-20l-80-50S50 320 50 300h10c0 105 60 120 90 120 0 0 20-10 50-10"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/>', "head4": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200 0 70-10 90-30 130-10 20-60 50-70 60-20 20-20 10-50 10s-30 10-50-10c-10-10-60-40-70-60-20-40-30-60-30-130 0-140 50-200 150-200Z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10c0 70-10 90-30 130-10 20-60 50-70 60-20 20-20 10-50 10s-30 10-50-10c-10-10-60-40-70-60-20-40-30-60-30-130h10c0 105 60 120 90 120 0 0 20-10 50-10"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/>', "head5": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200 0 50-.51 71.54-10 100-10 30-80 70-90 80s-20 20-50 20-40-10-50-20-80-50-90-80c-9.49-28.46-10-50-10-100 0-140 50-200 150-200Z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10c0 50-.51 71.54-10 100-10 30-80 70-90 80s-20 20-50 20-40-10-50-20-80-50-90-80c-9.49-28.46-10-50-10-100h10c0 105 60 120 90 120 0 0 20-10 50-10"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/>', "head6": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200 0 70-30 150-40 160s-60 40-110 40-100-30-110-40-40-90-40-160c0-140 50-200 150-200Z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10c0 70-30 150-40 160s-60 40-110 40-100-30-110-40-40-90-40-160h10c0 105 60 120 90 120 0 0 20-10 50-10"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/>', "head7": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200 0 20-20 120-25 130-4.47 8.94-105 70-105 70h-40s-98.29-56.58-105-70c-5-10-25-110-25-130 0-140 50-200 150-200Z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10c0 20-20 120-25 130-4.47 8.94-105 70-105 70h-40s-98.29-56.58-105-70c-5-10-25-110-25-130h10c0 105 60 120 90 120 0 0 20-10 50-10"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/>', "head8": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200 0 20-5 100-25 130-10 20-45 50-85 55-5 5-15 15-40 15s-35-10-40-15c-35-5-75-35-85-55-20-30-25-110-25-130 0-140 50-200 150-200Z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10c0 20-5 100-25 130-10 20-45 50-85 55-5 5-15 15-40 15s-35-10-40-15c-35-5-75-35-85-55-20-30-25-110-25-130h10c0 105 60 120 90 120 0 0 20-10 50-10"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/>', "head9": '<path fill="$[skinColor]" stroke="#000" stroke-width="6" d="M200 100c100 0 150 60 150 200 0 160-80 170-100 190-10 10-30 20-50 10-20 10.9-40 0-50-10-20-20-100-30-100-190 0-140 50-200 150-200Z"/><path fill="$[headShave]" d="M60 300H50c0-140 50-200 150-200s150 60 150 200h-10v-10c0-5-10-20-15-25s-5-55-15-65c-40-40-60 0-110 0s-70-40-110 0c-10 10-10 60-15 65s-15 20-15 25z"/><path fill="$[faceShave]" d="M200 410c30 0 50 10 50 10 30 0 90-15 90-120h10c0 160-80 170-100 190-10 10-30 20-50 10-20 10-40 0-50-10-20-20-100-30-100-190h10c0 105 60 120 90 120 0 0 20-10 50-10"/>' }, "jersey": { "baseball": '<g stroke="#000"><path fill="$[secondary]" stroke-width="3" d="M120 505s35 40 80 40 80-40 80-40v95H120z"/><path fill="$[primary]" stroke-width="6" d="M120 504.6c10 45.4 80 55.4 90 65.4s10 40 10 40H-5s5-40 5-50 10-30 40-40 50 0 80-15.4z"/><path fill="$[primary]" stroke-width="6" d="M360 520c30 10 40 30 40 40s10 50 10 50H180s0-40 10-50 80-10 90-55c30 15 50 5 80 15z"/><path fill="$[primary]" stroke-width="1.5" d="M196 597c-2.8 0-5-2.2-5-5s2.2-5 5-5 5 2.2 5 5-2.2 5-5 5zm-2-5h1m2 0h1"/></g><g fill="none" stroke="#000" stroke-width="6"><path d="M120 504.6c6.9 37.6 62.2 49.3 67.9 57-7.8 11.2-8 48.4-8 48.4H-5s5-40 5-50 10-30 40-40 50 0 80-15.4z"/><path d="M360 520c30 10 40 30 40 40s10 50 10 50H180s0-40 10-50 80-10 90-55c30 15 50 5 80 15z"/></g>', "baseball2": '<g stroke="#000"><path fill="$[accent]" stroke-width="3" d="M120 505s35 40 80 40 80-40 80-40v95H120z"/><path fill="$[primary]" stroke-width="6" d="M120 504.6c10 45.4 80 55.4 90 65.4s10 40 10 40H-5s5-40 5-50 10-30 40-40 50 0 80-15.4z"/><path fill="$[primary]" stroke-width="6" d="M360 520c30 10 40 30 40 40s10 50 10 50H180s0-40 10-50 80-10 90-55c30 15 50 5 80 15z"/><path fill="$[primary]" stroke-width="1.5" d="M196 597c-2.8 0-5-2.2-5-5s2.2-5 5-5 5 2.2 5 5-2.2 5-5 5zm-2-5h1m2 0h1"/></g><path stroke="#000" d="M293.8 513c.6 0 1.2.6 1.2 1.2 0 .7-1.5 4.4-3.4 8.3-1.9 3.8-5.4 9-7.8 11.3-2.4 2.4-7 5.9-10.3 7.7-3.3 1.9-10.3 5.3-15.5 7.5-5.2 2.3-13.8 5.8-19 7.7-5.2 2-11.3 4.8-13.5 6.3s-5.7 4.7-7.8 7.1c-2.2 2.5-4.4 6.5-5.2 9.4-.8 2.7-1.8 10.1-2.2 16.3-.5 6.7-1.2 11.1-1.8 10.9-.6-.3-.9-4.8-.7-11.8.2-7.2.9-13.4 2-16.9 1.2-3.8 3.2-7.2 6.8-11 2.8-3 7.8-6.9 11-8.6 3.2-1.8 7.7-3.7 9.9-4.4s7.8-2.8 12.5-4.7c4.7-2 13-5.8 18.4-8.7 6.8-3.5 11.2-6.5 14-9.7 2.3-2.5 5.4-7.5 7.1-11.2 1.6-3.6 3.6-6.7 4.2-6.7zm6.4 1c1.1 0 1.9.7 1.9 1.7s-1.7 5.4-3.9 9.8c-2.3 4.6-6 10-8.8 12.9-2.6 2.6-7.7 6.5-11.3 8.6s-10.6 5.6-15.5 7.8c-5 2.2-13.4 5.6-18.8 7.6-5.3 2-11.4 4.7-13.5 5.9-2 1.3-5.2 4-7 6-1.7 2.1-3.6 5.4-4.1 7.4-.5 2.1-1.2 8.6-1.5 14.5-.6 9.9-.8 10.8-2.6 10.8-1.9 0-2-.5-1.4-10.8.3-5.9 1.2-13.1 2-16 1-3.9 2.6-6.4 6.1-9.8 2.7-2.6 6.4-5.5 8.3-6.4 1.9-1 10-4.4 18-7.5s18.3-7.6 23-10 10.3-5.9 12.5-7.8c2.2-1.8 5.9-6.2 8.2-9.8 2.3-3.5 4.7-8.3 5.4-10.7.8-3.1 1.6-4.2 3-4.2zm6.9 1c1.1 0 2 .7 2 1.5s-2.1 5.7-4.7 10.7c-3.4 6.9-6.4 11-11.2 15.8-4.8 4.7-9.3 7.9-16.6 11.7-5.5 2.8-15 7.1-21 9.6-6.1 2.4-13.3 5.2-16 6.2-2.8 1.1-6.9 3.7-9.3 5.9-2.5 2.4-4.7 5.6-5.3 7.6-.5 1.9-.9 5.7-.9 8.5 0 2.7-.3 7.1-.7 9.8-.5 2.7-1.3 4.7-2.1 4.7-.9 0-1.1-2.4-.6-10.3.3-5.6 1.1-11.8 1.6-13.7.6-1.9 2-4.6 3.1-6 1-1.4 3.6-3.7 5.6-5.1 2-1.5 9.2-4.8 16.1-7.4s16.5-6.7 21.5-9.1c4.9-2.3 11.8-6.1 15.2-8.3 3.5-2.3 8.2-6.5 10.4-9.4 2.3-2.8 5.7-8.4 7.6-12.2 1.8-3.9 3.3-7.8 3.3-8.8s.8-1.7 2-1.7zm-196.8-5c.7 0 2.2 1.9 3.2 4.2 1.1 2.4 3.8 7.4 6 11.2 2.3 3.8 6.3 9.2 9.1 11.9s9.9 8.4 16 12.7c6 4.3 13.2 9.8 15.9 12.2 3.3 2.9 5.9 6.4 7.9 10.8 2.7 5.9 3 7.8 3.6 20.3.6 12.6.5 13.7-1.2 13.7-1.5 0-1.7-1.1-1.7-9.8 0-5.3-.4-12.2-1-15.2s-2-7.3-3.1-9.5-3.5-5.5-5.2-7.3c-1.8-1.8-7.5-6.2-12.7-9.7s-12.5-8.8-16.3-11.9c-3.7-3.1-8.4-8.2-10.6-11.4-2.1-3.1-5.2-8.4-6.8-11.7-1.7-3.3-3.4-7-3.8-8.3-.5-1.5-.3-2.2.7-2.2zm-5 1c.4 0 3 4.8 5.7 10.7 3.6 8.2 6.3 12.4 10.7 17.2 3.3 3.5 10.6 9.8 16.4 14s11.6 8.4 13 9.2c1.4.9 4 3.1 5.9 5s4.5 5.6 5.8 8.4c1.8 4 2.4 7.6 3.8 31.5h-2.3c-2.1 0-2.2-.3-2.5-12.3-.3-10-.7-13.1-2.6-17.2-1.2-2.8-3.2-6.1-4.4-7.4-1.2-1.2-6.7-5.4-12.2-9.1-5.5-3.8-13.2-9.6-17-12.8-3.9-3.3-9-8.8-11.5-12.3-2.4-3.5-6.2-10.2-8.3-14.9-3.1-6.7-3.6-8.7-2.5-9.2.7-.4 1.6-.8 2-.8zm-7.5 3c.5-.1 3.5 5.2 6.8 11.7 4.3 8.5 7.7 13.6 12 18.2 3.3 3.5 9.4 9 13.5 12.1s10.8 7.9 14.8 10.6 8.4 6.6 9.8 8.6c1.7 2.7 2.7 6.2 3.4 12 .5 4.6 1 10.9 1 14 0 4-.4 5.8-1.3 5.8-.8 0-1.4-3.5-2-12-.4-6.6-1.3-13.4-2.1-15.3-.8-1.7-2.1-3.9-2.8-4.7-.7-.9-6.4-5.1-12.7-9.5s-14.8-11.2-18.9-15c-4.1-3.9-9.3-9.7-11.5-13s-5.6-9.2-7.4-13c-1.8-3.9-3.3-7.8-3.3-8.8 0-.9.3-1.7.7-1.7z"/><path fill="$[secondary]" stroke="$[secondary]" d="M296.4 513c.9 0 1.2 1 1 3.2-.3 1.8-1.7 5.8-3.2 8.8s-5.2 7.9-8.2 11c-3.7 3.8-8.5 7.1-14.5 10.2-5 2.6-15.5 7.2-23.5 10.3s-16.1 6.5-18 7.5c-1.9.9-5.6 3.8-8.3 6.4-3.5 3.4-5.1 5.9-6.1 9.8-.8 2.9-1.7 10.1-2 16-.5 9.4-.8 10.8-2.4 10.8s-1.6-.9-.9-11.2c.4-6.2 1.4-13.6 2.2-16.3.8-2.9 3-6.9 5.2-9.4 2.1-2.4 5.6-5.6 7.8-7.1s8.3-4.3 13.5-6.3c5.2-1.9 13.8-5.4 19-7.7 5.2-2.2 12.2-5.6 15.5-7.5 3.3-1.8 7.9-5.3 10.3-7.7 2.4-2.3 5.9-7.5 7.8-11.3 1.9-3.9 3.4-7.6 3.4-8.3 0-.6.6-1.2 1.4-1.2zm7.1 1c.9 0 1.5.9 1.5 2.2s-1.5 5.4-3.3 9.3c-1.9 3.8-5.3 9.4-7.6 12.2-2.2 2.9-6.9 7.1-10.4 9.4-3.4 2.2-10.3 6-15.2 8.3-5 2.4-14.6 6.5-21.5 9.1s-14.1 5.9-16.1 7.4c-2 1.4-4.6 3.7-5.6 5.1-1.1 1.4-2.5 4.1-3.2 6-.6 1.9-1.1 6-1.1 9s-.3 7.6-.7 10.3c-.5 2.7-1.3 4.7-2.1 4.7-.9 0-1.1-2.5-.6-10.8.3-5.9 1-12.4 1.5-14.5.5-2 2.4-5.3 4.1-7.4 1.8-2 5-4.7 7-6 2.1-1.2 8.2-3.9 13.6-5.9 5.3-2 13.7-5.4 18.7-7.6 4.9-2.2 11.9-5.7 15.5-7.8s8.7-6 11.3-8.6c2.8-2.9 6.5-8.3 8.8-12.9 2.2-4.4 3.9-8.8 3.9-9.8 0-.9.7-1.7 1.5-1.7zm-196.3-4c.7 0 2.6 3 4.3 6.7 1.6 3.8 5.1 10.1 7.7 14 2.9 4.4 7.5 9.5 11.5 12.9 3.8 3.1 11.1 8.4 16.3 11.9s10.9 7.9 12.7 9.7c1.7 1.8 4.1 5.1 5.2 7.3s2.5 6.5 3.1 9.5 1 9.9 1 15.2c0 7.2-.3 9.8-1.3 9.8-.8 0-1.4-3.7-2-13.2-.6-10.7-1.2-14.3-3-18.3-1.3-2.8-3.9-6.5-5.8-8.4s-4.5-4.1-5.9-5c-1.4-.8-7.2-5-13-9.2s-13.1-10.5-16.4-14c-3.8-4.1-7.6-9.9-10.7-16.2-2.7-5.3-4.9-10.4-4.9-11.2s.6-1.5 1.2-1.5zm-1.7 10.8c2.2 4.8 6.1 11.6 8.5 15.1 2.5 3.5 7.6 9 11.5 12.3 3.8 3.2 11.5 9 17 12.8 5.5 3.7 11 7.9 12.2 9.1 1.2 1.3 3.2 4.6 4.4 7.4 1.9 4.1 2.3 7.2 2.6 17.2.3 10.4.1 12.3-1.2 12.3-1.2 0-1.5-1.3-1.5-5.8 0-3.1-.5-9.4-1-14-.7-5.8-1.7-9.3-3.4-12-1.4-2-5.8-5.9-9.8-8.6s-10.7-7.5-14.8-10.6-10.2-8.6-13.5-12.1c-4.4-4.6-7.7-9.7-12-18.2-4.9-9.7-5.7-12-4.6-12.7 1.2-.7 2.4 1 5.6 7.8z"/><g fill="none" stroke="#000" stroke-width="6"><path d="M120 504.6c6.9 37.6 62.2 49.3 67.9 57-7.8 11.2-8 48.4-8 48.4H-5s5-40 5-50 10-30 40-40 50 0 80-15.4z"/><path d="M360 520c30 10 40 30 40 40s10 50 10 50H180s0-40 10-50 80-10 90-55c30 15 50 5 80 15z"/></g>', "baseball3": '<g stroke="#000"><path fill="$[accent]" stroke-width="3" d="M120 505s35 40 80 40 80-40 80-40v95H120z"/><path fill="$[primary]" stroke-width="6" d="M120 504.6c10 45.4 80 55.4 90 65.4s10 40 10 40H-5s5-40 5-50 10-30 40-40 50 0 80-15.4z"/><path fill="$[primary]" stroke-width="6" d="M360 520c30 10 40 30 40 40s10 50 10 50H180s0-40 10-50 80-10 90-55c30 15 50 5 80 15z"/><path fill="$[accent]" stroke-width="1.5" d="M196 597c-2.8 0-5-2.2-5-5s2.2-5 5-5 5 2.2 5 5-2.2 5-5 5zm-2-5h1m2 0h1"/></g><path fill="none" stroke="$[secondary]" stroke-width="5" d="M10 540v70m20-86v86m20-93v93m20-95v95m20-96v96m20-100v100m20-83v83m20-66v66m20-57v57m220-70v70m-20-86v86m-20-93v93m-20-95v95m-20-96v96m-20-101v101m-20-86v87m-20-72v71m-20-63v62m-20-57v57"/><g fill="none" stroke="#000" stroke-width="6"><path d="M120 504.6c6.9 37.6 62.2 49.3 67.9 57-7.8 11.2-8 48.4-8 48.4H-5s5-40 5-50 10-30 40-40 50 0 80-15.4z"/><path d="M360 520c30 10 40 30 40 40s10 50 10 50H180s0-40 10-50 80-10 90-55c30 15 50 5 80 15z"/></g>', "baseball4": '<g stroke="#000"><path fill="$[accent]" stroke-width="3" d="M120 505s35 40 80 40 80-40 80-40v95H120z"/><path fill="$[secondary]" stroke-width="6" d="M120 504.6c10 45.4 80 55.4 90 65.4s10 40 10 40H-5s5-40 5-50 10-30 40-40 50 0 80-15.4z"/><path fill="$[secondary]" stroke-width="6" d="M360 520c30 10 40 30 40 40s10 50 10 50H180s0-40 10-50 80-10 90-55c30 15 50 5 80 15z"/><path fill="$[primary]" stroke-width="1.5" d="M196 597c-2.8 0-5-2.2-5-5s2.2-5 5-5 5 2.2 5 5-2.2 5-5 5zm-2-5h1m2 0h1"/></g><g fill="none" stroke="#000" stroke-width="6"><path d="M120 504.6c6.9 37.6 62.2 49.3 67.9 57-7.8 11.2-8 48.4-8 48.4H-5s5-40 5-50 10-30 40-40 50 0 80-15.4z"/><path d="M360 520c30 10 40 30 40 40s10 50 10 50H180s0-40 10-50 80-10 90-55c30 15 50 5 80 15z"/></g>', "football": '<g stroke="#000"><path fill="$[primary]" stroke-width="6" d="M120 505c0 35 50 25 80 45 30-20 80-10 80-45 30-25 90-15 100-5s10.07 20.41 15 50c5 30 5 20 5 60H0c0-40 0-29.59 5-59.59 4.93-29.59 5-39.38 15-50.41 9.5-10.48 70-20 100 5Z"/><path fill="$[secondary]" stroke-width="2" d="M120 505c0 35 50 25 80 45 30-20 80-10 80-45l15-10c5 60-55 45-95 75-40-30-100-15-95-75z"/><path fill="none" stroke-width="6" d="M120 505c0 35 50 25 80 45 30-20 80-10 80-45 30-25 90-15 100-5s10.07 20.41 15 50c5 30 5 20 5 60H0c0-40 0-30 5-60 4.93-29.59 5-38.97 15-50 9.5-10.48 70-20 100 5Z"/><path fill="none" stroke-width="2" d="M19.5 570s72.5-2.11 81.5-20m280 20s-71-2.11-80-20"/></g>', "football2": '<path fill="$[primary]" stroke="#000" stroke-width="6" d="M120 505c0 35 50 25 80 45 30-20 80-10 80-45 30-25 90-15 100-5s10.07 20.41 15 50c5 30 5 20 5 60H0c0-40 0-29.59 5-59.59 4.93-29.59 5-39.38 15-50.41 9.5-10.48 70-20 100 5Z"/><path fill="$[secondary]" stroke="#000" stroke-width="2" d="M120 505c0 35 50 25 80 45 30-20 80-10 80-45l15-10c5 60-55 45-95 75-40-30-100-15-95-75zm-100-5 15 80 5-88.8-10 3.07zm360 0-15 80-5-88.8 10 3.07z"/><path fill="none" stroke="#000" stroke-width="6" d="M120 505c0 35 50 25 80 45 30-20 80-10 80-45 30-25 90-15 100-5s10.07 20.41 15 50c5 30 5 20 5 60H0c0-40 0-30 5-60 4.93-29.59 5-38.97 15-50 9.5-10.48 70-20 100 5Z"/><path fill="none" stroke="#000" stroke-width="2" d="M19.5 570s72.5-2.11 81.5-20m280 20s-71-2.11-80-20"/>', "football3": '<g stroke="#000"><path fill="$[primary]" stroke-width="6" d="M120 505c0 35 50 25 80 45 30-20 80-10 80-45 30-25 90-15 100-5s10.07 20.41 15 50c5 30 5 20 5 60H0c0-40 0-29.59 5-59.59 4.93-29.59 5-39.38 15-50.41 9.5-10.48 70-20 100 5Z"/><path fill="$[secondary]" stroke-width="2" d="M120 505c0 35 50 25 80 45 30-20 80-10 80-45l15-10c5 60-55 45-95 75-40-30-100-15-95-75z"/><g stroke-width="2"><path fill="$[secondary]" d="m55 490-25 5-10 5v80h35zm290 0 25 5 10 5v80h-35z"/><path fill="$[accent]" d="m30 495 15-3.14V580H30zm340 0-15-3.14V580h15z"/></g><path fill="none" stroke-width="6" d="M120 505c0 35 50 25 80 45 30-20 80-10 80-45 30-25 90-15 100-5s10.07 20.41 15 50c5 30 5 20 5 60H0c0-40 0-30 5-60 4.93-29.59 5-38.97 15-50 9.5-10.48 70-20 100 5Z"/><path fill="none" stroke-width="2" d="M19.5 570s72.5-2.11 81.5-20m280 20s-71-2.11-80-20"/></g>', "football4": '<path fill="$[primary]" stroke="#000" stroke-width="6" d="M120 505c0 35 50 25 80 45 30-20 80-10 80-45 30-25 90-15 100-5s10.07 20.41 15 50c5 30 5 20 5 60H0c0-40 0-29.59 5-59.59 4.93-29.59 5-39.38 15-50.41 9.5-10.48 70-20 100 5Z"/><path fill="$[secondary]" stroke="#000" stroke-width="2" d="M120 505c0 35 50 25 80 45 30-20 80-10 80-45l15-10c5 60-55 45-95 75-40-30-100-15-95-75zm0 35c-40 26.67-60 80-60 80h40s0-53.33 20-80Zm160 0c40 26.67 60 80 60 80h-40s0-53.33-20-80Z"/><path fill="none" stroke="#000" stroke-width="6" d="M120 505c0 35 50 25 80 45 30-20 80-10 80-45 30-25 90-15 100-5s10.07 20.41 15 50c5 30 5 20 5 60H0c0-40 0-30 5-60 4.93-29.59 5-38.97 15-50 9.5-10.48 70-20 100 5Z"/><path fill="none" stroke="#000" stroke-width="2" d="M19.5 570s72.5-2.11 81.5-20m280 20s-71-2.11-80-20"/>', "football5": '<path d="M120 505c0 35 50 25 80 45 30-20 80-10 80-45 30-25 90-15 100-5s10.07 20.41 15 50c5 30 5 20 5 60H0c0-40 0-29.59 5-59.59 4.93-29.59 5-39.38 15-50.41 9.5-10.48 70-20 100 5Z" style="fill:#fff;fill-rule:nonzero;stroke:#000;stroke-width:6px"/><path d="M388.812 518.932c-.419-3.338 2.794 10.698 6.188 31.068 5 30 5 20 5 60h-57.163z" style="fill:$[primary]" transform="matrix(-1 0 0 1 400.837 0)"/><path d="M388.812 518.932c-.419-3.338 2.794 10.698 6.188 31.068 5 30 5 20 5 60h-57.163z" style="fill:$[primary]"/><path d="M28.441 497.904 57.812 610.86l-46.409-91.928c1.742-13.878 7.068-21.504 17.038-21.028" style="fill:$[secondary];stroke:#000;stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:1.5"/><path d="M28.441 497.904 57.812 610.86l-46.409-91.928c1.742-13.878 7.068-21.504 17.038-21.028" style="fill:$[secondary];stroke:#000;stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:1.5" transform="matrix(-1 0 0 1 400.215 0)"/><path d="M120 505c0 35 50 25 80 45 30-20 80-10 80-45l15-10c5 60-55 45-95 75-40-30-100-15-95-75z" style="fill:$[primary];fill-rule:nonzero;stroke:#000;stroke-width:2px"/><path d="M120 505c0 35 50 25 80 45 30-20 80-10 80-45 30-25 90-15 100-5s10.07 20.41 15 50c5 30 5 20 5 60H0c0-40 0-30 5-60 4.93-29.59 5-38.97 15-50 9.5-10.48 70-20 100 5Z" style="fill:none;fill-rule:nonzero;stroke:#000;stroke-width:6px"/><path d="M19.5 570s72.5-2.11 81.5-20m280 20s-71-2.11-80-20" style="fill:none;fill-rule:nonzero;stroke:#000;stroke-width:2px"/>', "hockey": '<g stroke="#000"><path fill="$[primary]" stroke-width="6" d="M120 505c0 20 50 15 80 35 30-20 80-15 80-35 0 0 50-5 80 5 0 0 20 10 30 40s10 60 10 60H0s0-30 10-60 30-40 30-40c30-10 80-5 80-5Z"/><path fill="$[accent]" d="M4.5 577.03S10 580 20 580c30-15 110-20 180-20 90 0 150 5 180 20 10 0 17-2.97 17-2.97l1 12.97s-8 5-18 5c-40-20-110-22.48-180-22.48-80 0-150 2.48-180 22.48-10 0-18-5-18-5z"/><path fill="$[secondary]" stroke-width="2" d="M172.5 545.53c-110-4.5-152 22.5-152 22.5s-9 1-14.5-5c15-48 34-53.03 34-53.03s50-5 80-5c0 20 52.5 40.53 52.5 40.53Zm55 0c110-4.5 152 22.5 152 22.5s9 1 14.5-5c-15-48-34-53.03-34-53.03s-50-5-80-5c0 20-52.5 40.53-52.5 40.53Z"/><path fill="$[accent]" stroke-width="2" d="M120 505c0 20 50 15 80 30 30-15 80-10 80-30l15-1c0 41-40 21-95 56-55-35-95-15-95-56z"/><path fill="none" stroke-width="6" d="M120 505c0 20 50 15 80 35 30-20 80-15 80-35 0 0 50-5 80 5 0 0 20 10 30 40s10 60 10 60H0s0-30 10-60 30-40 30-40c30-10 80-5 80-5Z"/><path fill="$[secondary]" stroke-width="2" d="M180 528.21h40l10 17.05L200 564l-30-18.74z"/></g>', "hockey2": '<g stroke="#000"><path fill="$[primary]" stroke-width="6" d="M120 505c0 20 50 15 80 35 30-20 80-15 80-35 0 0 50-5 80 5 0 0 20 10 30 40s10 60 10 60H0s0-30 10-60 30-40 30-40c30-10 80-5 80-5Z"/><path fill="$[secondary]" stroke-width="2" d="M120 505c0 20 50 15 80 30 30-15 80-10 80-30l15-1c0 41-40 21-95 56-55-35-95-15-95-56z"/><path fill="none" stroke-width="6" d="M120 505c0 20 50 15 80 35 30-20 80-15 80-35 0 0 50-5 80 5 0 0 20 10 30 40s10 60 10 60H0s0-30 10-60 30-40 30-40c30-10 80-5 80-5Z"/><path fill="$[accent]" stroke-width="2" d="M180 528.21h40l10 17.05L200 564l-30-18.74z"/></g>', "hockey3": '<g stroke="#000"><path fill="$[primary]" stroke-width="6" d="M120 505c0 20 50 15 80 35 30-20 80-15 80-35 0 0 50-5 80 5 0 0 20 10 30 40s10 60 10 60H0s0-30 10-60 30-40 30-40c30-10 80-5 80-5Z"/><path fill="$[secondary]" stroke-width="none" d="m0 600 400 1.8-2-11.8s-8 5-18 5c-40-20-70-30-180-30C80 565 2 590 2 590z"/><path fill="$[accent]" d="M4.5 577.03S10 580 20 580c30-15 110-20 180-20 90 0 150 5 180 20 10 0 17-2.97 17-2.97l1 12.97s-8 5-18 5c-40-20-110-22.48-180-22.48-80 0-150 2.48-180 22.48-10 0-18-5-18-5z"/><path fill="$[accent]" stroke-width="2" d="M120 505c0 20 50 15 80 30 30-15 80-10 80-30l15-1c0 41-40 21-95 56-55-35-95-15-95-56z"/><path fill="none" stroke-width="6" d="M120 505c0 20 50 15 80 35 30-20 80-15 80-35 0 0 50-5 80 5 0 0 20 10 30 40s10 60 10 60H0s0-30 10-60 30-40 30-40c30-10 80-5 80-5Z"/><path fill="$[secondary]" stroke-width="2" d="M180 528.21h40l10 17.05L200 564l-30-18.74z"/></g>', "hockey4": '<g stroke="#000"><path fill="$[primary]" stroke-width="6" d="M120 505c0 20 50 15 80 35 30-20 80-15 80-35 0 0 50-5 80 5 0 0 20 10 30 40s10 60 10 60H0s0-30 10-60 30-40 30-40c30-10 80-5 80-5Z"/><path fill="$[secondary]" d="M4.5 577.03S10 580 20 580c30-15 110-20 180-20 90 0 150 5 180 20 10 0 17-2.97 17-2.97l1 12.97s-8 5-18 5c-40-20-110-22.48-180-22.48-80 0-150 2.48-180 22.48-10 0-18-5-18-5z"/><path fill="$[secondary]" stroke-width="2" d="M120 505c0 20 50 15 80 30 30-15 80-10 80-30l15-1c0 41-40 21-95 56-55-35-95-15-95-56z"/><path fill="none" stroke-width="6" d="M120 505c0 20 50 15 80 35 30-20 80-15 80-35 0 0 50-5 80 5 0 0 20 10 30 40s10 60 10 60H0s0-30 10-60 30-40 30-40c30-10 80-5 80-5Z"/><path fill="$[accent]" stroke-width="2" d="M180 528.21h40l10 17.05L200 564l-30-18.74z"/></g>', "jersey": '<path fill="$[primary]" stroke="#000" stroke-width="6" d="M80 610s10-30 10-90l20-10s10 80 90 80 90-80 90-80l20 10c0 60 10 90 10 90z"/>', "jersey2": '<path fill="$[primary]" stroke="#000" stroke-width="6" d="M80 610s10-30 10-90l20-10s10 80 90 80 90-80 90-80l20 10c0 60 10 90 10 90z"/><path fill="none" stroke="#000" stroke-width="16" d="M90 520c0 60-10 90-10 90m230-90c0 60 10 90 10 90M110 510s10 80 90 80 90-80 90-80"/><path fill="none" stroke="$[accent]" stroke-width="12" d="M90 520c0 60-10 90-10 90m230-90c0 60 10 90 10 90M110 510s10 80 90 80 90-80 90-80"/><path fill="none" stroke="$[secondary]" stroke-width="6" d="M90 520c0 60-10 90-10 90m230-90c0 60 10 90 10 90M110 510s10 80 90 80 90-80 90-80"/>', "jersey3": '<path fill="$[primary]" stroke="#000" stroke-width="6" d="M80 610s10-30 10-90l20-10s10 80 90 80 90-80 90-80l20 10c0 60 10 90 10 90z"/><path fill="$[secondary]" d="M85 575v25h230v-25h-65s-20 15-50 15-50-15-50-15z"/><path fill="none" stroke="#000" stroke-width="16" d="M90 520c0 60-10 90-10 90m230-90c0 60 10 90 10 90M110 510s10 80 90 80 90-80 90-80"/><path fill="none" stroke="$[primary]" stroke-width="12" d="M90 520c0 60-10 90-10 90m230-90c0 60 10 90 10 90M110 510s10 80 90 80 90-80 90-80"/><path fill="none" stroke="$[accent]" stroke-width="6" d="M90 520c0 60-10 90-10 90m230-90c0 60 10 90 10 90M110 510s10 80 90 80 90-80 90-80"/>', "jersey4": '<path fill="$[primary]" stroke="#000" stroke-width="6" d="M80 610s10-30 10-90l20-10s10 80 90 80 90-80 90-80l20 10c0 60 10 90 10 90z"/><path fill="none" stroke="#000" stroke-width="16" d="M90 520c0 60-10 90-10 90m230-90c0 60 10 90 10 90M110 510s10 80 90 80 90-80 90-80"/><path fill="none" stroke="$[accent]" stroke-width="8" d="M90 520c0 60-10 90-10 90m230-90c0 60 10 90 10 90m-210-98s15 78 90 78 90-78 90-78"/><path fill="none" stroke="$[primary]" stroke-width="4" d="M86 522c0 60-10 88-10 88m238-88c0 60 10 88 10 88M114 510s11 76 86 76 86-76 86-76"/><path fill="none" stroke="$[secondary]" stroke-width="4" d="M94 518c0 60-10 92-10 92m222-92c0 60 10 92 10 92m-210-96s12 80 94 80 94-80 94-80"/>', "jersey5": '<path fill="$[primary]" stroke="#000" stroke-width="6" d="M80 610s10-30 10-90l20-10s10 80 90 80 90-80 90-80l20 10c0 60 10 90 10 90z"/><path fill="none" stroke="$[accent]" stroke-width="2" d="M95 610v-92.45M105 610v-97.95m10 2.95v95m10-60v62.05M135 565v45m10-35v35m10-30v30m10-25v25m10-20v20m10-20v20m10-20v20m110 0v-92.45M295 610v-97.95M285 515v95m-10-60v62.05M265 565v45m-10-35v35m-10-30v30m-10-25v25m-10-20v20m-10-20v20m-10-20v20"/><path fill="none" stroke="#000" stroke-width="16" d="M90 520c0 60-10 90-10 90m230-90c0 60 10 90 10 90M110 510s10 80 90 80 90-80 90-80"/><path fill="none" stroke="$[accent]" stroke-width="8" d="M90 520c0 60-10 90-10 90m230-90c0 60 10 90 10 90m-210-98s15 78 90 78 90-78 90-78"/><path fill="none" stroke="$[primary]" stroke-width="4" d="M86 522c0 60-10 88-10 88m238-88c0 60 10 88 10 88M114 510s11 76 86 76 86-76 86-76"/><path fill="none" stroke="$[secondary]" stroke-width="4" d="M94 518c0 60-10 92-10 92m222-92c0 60 10 92 10 92m-210-96s12 80 94 80 94-80 94-80"/>' }, "miscLine": { "blush": '<path d="m102 385 9.1-25m13.6 0-9.1 25m13.6 0 9.1-25m13.6 0-9.1 25m106.3 0 9.1-25m13.6 0-9.1 25m13.6 0 9.1-25m13.6 0-9.1 25" style="opacity:.251;fill:#a15757;stroke:#a15757"/><ellipse cx="129.2" cy="372.5" rx="28.2" ry="21.1" style="opacity:.25;fill:#a15757"/><ellipse cx="271.8" cy="372.5" rx="28.2" ry="21.1" style="opacity:.25;fill:#a15757"/>', "chin1": '<path fill="none" stroke="#000" stroke-width="2" d="M180 465s10-5 20-5 20 5 20 5"/>', "chin2": '<path fill="none" stroke="#000" stroke-width="2" d="M200 467.37V480"/>', "forehead1": '<path fill="none" stroke="#000" stroke-width="2" d="M200 270v-15l5-5-5 5-5-5"/>', "forehead2": '<path fill="none" stroke="#000" stroke-width="2" d="M170 235s15 0 30 5c15-5 30-5 30-5m-75-15s35 0 45 5c10-5 45-5 45-5"/>', "forehead3": '<path fill="none" stroke="#000" stroke-width="2" d="M170 235s15 0 30 5c15-5 30-5 30-5"/>', "forehead4": '<path fill="none" stroke="#000" stroke-width="2" d="M155 220s35 0 45 5c10-5 45-5 45-5"/>', "forehead5": '<path fill="none" stroke="#000" stroke-width="2" d="M200 270v-15l5-5-5 5-5-5m-25-15s15 0 30 5c15-5 30-5 30-5m-75-15s35 0 45 5c10-5 45-5 45-5"/>', "freckles1": '<path d="M144 363c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3m-15-1c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m-15 1c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3m-15-1c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m5 11c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3m10-1c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m10 1c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3m10-1c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m10 11c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3m-15-1c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m-10 0c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m-10 1c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3m-10-1c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m45-10c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m-50 0c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m60 5c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m0-10c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m-48-15c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m15 2c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4m15-2c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m-15 41c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3m15-1c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m-30 0c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m150-29c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3m15-1c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m15 1c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3m15-1c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m-5 11c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3m-10-1c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m-10 1c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3m-10-1c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m-10 11c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3m15-1c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m10 0c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m10 1c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3m10-1c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m-45-10c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m50 0c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m-60 5c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m0-10c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m48-15c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m-15 2c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4m-15-2c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m15 41c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3m-15-1c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2m30 0c-1.11 0-2-.89-2-2s.89-2 2-2 2 .89 2 2-.89 2-2 2" style="opacity:.251;mix-blend-mode:multiply;fill:#8b6135"/>', "freckles2": '<path d="m102 385 9.08-25m13.62 0-9.08 25m13.62 0 9.07-25m13.62 0-9.08 25m106.22 0 9.08-25m13.61 0-9.07 25m13.61 0 9.08-25m13.62 0-9.08 25" style="opacity:.251;mix-blend-mode:multiply;fill:none;stroke:#8b6135;stroke-width:4.4"/>', "none": "" }, "mouth": { "angry": '<path d="M40 9C50 9 65-1 70 4s10 15 5 20-25 0-35 0-30 5-35 0S5 9 10 4s20 5 30 5Z" style="fill:#fff;stroke:#000;stroke-width:5"/>', "closed": '<path d="m170 440 10-10h40l10 10" style="fill:none;stroke:#000;stroke-width:5"/>', "mouth": '<path d="M32 3c10 0 15 0 25 5 5 5 5 5 0 10s-15 0-25 0-20 5-25 0-5-5 0-10c10-5 15-5 25-5Z" style="fill:#fff;stroke:#000;stroke-width:5"/>', "mouth2": '<path d="M167 382s10-8.86 33-9c16.67-.1 34 9 34 9s-11.33 21.31-34 22c-22.32.68-33-22-33-22" style="opacity:.05;mix-blend-mode:multiply;fill:#501414"/><path d="M176 384s14-4 24-4 24 4 24 4-8 8-24 8-24-8-24-8" style="fill:#fff"/><path d="M176 384s14-4 24-4 24 4 24 4-8 8-24 8-24-8-24-8Z" style="fill:none;stroke:#000;stroke-width:4"/><path d="M180 376c16-4 24-4 40 0" style="fill:none;stroke:#000;stroke-width:1"/><path d="M166 382s5 3.19 10 2m58-2s-5 3.19-10 2" style="fill:none;stroke:#000;stroke-width:4"/><path d="M185.71 400.69c15.15 4.14 16.29 3.86 29.15-.57" style="fill:none;stroke:#000;stroke-width:1"/>', "mouth3": '<path d="M1 3s11-1.86 34-2C51.67.9 69 3 69 3S57.67 26.31 35 27C12.68 27.68 1 3 1 3" style="opacity:.05;mix-blend-mode:multiply;fill:#501414"/><path d="M11 5s14 1.71 24 1.71S59 5 59 5s-8 10-24 10S11 5 11 5" style="fill:#fff"/><path d="M11 5s14 1.71 24 1.71S59 5 59 5s-8 10-24 10S11 5 11 5ZM1 3s5 3.19 10 2m58-2s-5 3.19-10 2M20.71 23.69c15.15 4.14 16.29 3.86 29.15-.57" style="fill:none;stroke:#000;stroke-width:4"/>', "mouth4": '<path d="M168 384s9-13.77 32-14.03c17.4-.2 32 13.2 32 13.2s-4.29 23.24-32 23.81c-27.29.56-32-22.98-32-22.98" style="opacity:.05;mix-blend-mode:multiply;fill:#501414"/><path d="M168 384c12-4 48-4 64 0-20 4-10 4-32 4-20 0-16 0-32-4" style="fill:#fff"/><path d="M168 384c12-4 48-4 64 0-20 4-10 4-32 4-20 0-16 0-32-4Zm13.71 18.12c14.52 5.66 24.72 5.71 37.72-.71m.86-26.53c-14.52-5.66-27.29-6.34-40.29.09" style="fill:none;stroke:#000;stroke-width:3"/>', "mouth5": '<path d="M168 384s9-13.77 32-14.03c17.4-.2 32 13.2 32 13.2s-4.29 23.24-32 23.81c-27.29.56-32-22.98-32-22.98" style="opacity:.05;mix-blend-mode:multiply;fill:#501414"/><path d="M181.71 402.12c14.52 5.66 24.72 5.71 37.72-.71m.86-26.53c-14.52-5.66-27.29-6.34-40.29.09m-4 9.03c8-2.17 16 0 24 0s16-2.17 24 0m12-4s0 4-12 4m-60-4s0 4 12 4" style="fill:none;stroke:#000;stroke-width:4"/>', "mouth6": '<path d="M168 384s9-13.77 32-14.03c17.4-.2 32 13.2 32 13.2s-4.29 23.24-32 23.81c-27.29.56-32-22.98-32-22.98" style="opacity:.05;mix-blend-mode:multiply;fill:#501414"/><path d="M181.71 402.12c14.52 5.66 24.72 5.71 37.72-.71m.86-26.53c-14.52-5.66-27.29-6.34-40.29.09" style="fill:none;stroke:#000;stroke-width:2"/><path d="M165 390s20-5 35-5 35 4 35 4" style="fill:none;stroke:#000;stroke-width:4"/>', "mouth7": '<path d="M168 384s9-13.77 32-14.03c17.4-.2 32 13.2 32 13.2s-4.29 28.26-32 28.83c-27.29.56-32-28-32-28" style="opacity:.05;mix-blend-mode:multiply;fill:#501414"/><path d="M168 384c12-4 48-4 64 0-8 8-10 16-32 16-20 0-24-8-32-16Z" style="fill:#000;stroke:#000"/><path d="M168 384c12-4 48-4 64 0-20 4-10 4-32 4-20 0-16 0-32-4m12 12s14-1 20-1 20 1 20 1-4 4-20 4c-12 0-20-4-20-4" style="fill:#fff"/><path d="M168 384c12-4 48-4 64 0-8 8-10 16-32 16-20 0-24-8-32-16Zm16 24c12 6 20 6 32 0m4.29-33.12c-14.52-5.66-27.29-6.34-40.29.09" style="fill:none;stroke:#000;stroke-width:4"/>', "mouth8": '<path d="M168 384s9-13.77 32-14.03c17.4-.2 32 13.2 32 13.2s-4.29 28.26-32 28.83c-27.29.56-32-28-32-28" style="opacity:.05;mix-blend-mode:multiply;fill:#501414"/><path d="M168 384c12-4 48-4 64 0-8 8-10 16-32 16-20 0-24-8-32-16Z" style="fill:#000;stroke:#000"/><path d="M168 384c14.08-5.73 53.75-3.73 64.25.6-20 4.67-30.5 2-30.5 2l.17-5.17-4.67-.33.17 5.17S184 388 168 384m4.42 6.6s21.58 3.17 27.58 3.17 26.92-3 26.92-3S216 400 200 400c-12 0-27.58-9.4-27.58-9.4" style="fill:#fff"/><path d="M168 384c12-4 48-4 64 0-8 8-10 16-32 16-20 0-24-8-32-16Zm16 24c12 6 20 6 32 0" style="fill:none;stroke:#000;stroke-width:4"/>', "side": '<path d="m1 22 60-10L51 2" style="fill:none;stroke:#000;stroke-width:5"/>', "smile": '<path d="M170 430s10 20 30 20 30-20 30-20z" style="fill:#fff;stroke:#000;stroke-width:5"/>', "smile-closed": '<path d="M170 430s10 10 30 10 30-10 30-10" style="fill:none;stroke:#000;stroke-width:5"/>', "smile2": '<path d="M11 8S4.33 28 31 28 51 8 51 8 41 4.37 31 4.37 11 8 11 8Zm50-5L51 8M1 3l10 5" style="fill:#fff;stroke:#000;stroke-width:5"/>', "smile3": '<path d="M5 3s13.33 20 40 20S85 3 85 3 65 5.22 45 5.22 5 3 5 3Z" style="fill:#fff;stroke:#000;stroke-width:5"/>', "smile4": '<path d="M198.19 431.84c-7.3-1.3-14.7-2.5-22-3.9a67 67 0 0 1-10.6-3c-4.5-1.6-8.6-3.4-11.8 2.2-.5.9-3.1.6-4.7.9.2-1.5-.1-3.2.6-4.5 2.2-4.6 4.6-9.1 7.1-13.5.7-1.2 2.1-2.1 3.2-3.1.6 1.4 1.7 2.8 1.6 4.1a53.4 53.4 0 0 1-1.7 8.1c27.8 8.4 55.3 8.3 83.4.2-.1-1.3-.2-2.8-.2-4.2s.2-2.8.5-5.8c2 2.2 3.2 3.2 3.9 4.5 2 3.8 4 7.6 5.7 11.6.5 1.2.2 2.7.3 4-1.5-.2-3.3.1-4.4-.7-1.6-1.1-2.6-2.9-3.3-3.6-12.7 2.3-24.7 4.6-36.8 6.8-3.5-.1-7.1-.1-10.8-.1"/>', "straight": '<path d="M180 430h40" style="fill:none;stroke:#000;stroke-width:5"/>' }, "nose": { "honker": '<path fill="$[skinColor]" stroke="#000" stroke-width="5" d="M50 50s-20 60 9 55c0 0 29 5 9-55"/>', "nose1": '<path fill="$[skinColor]" stroke="#000" stroke-width="5" d="M170 390s10-10 20 0 10 10 20 0 20 0 20 0"/>', "nose10": '<path fill="$[skinColor]" stroke="#000" stroke-width="5" d="M40.3 99.804c2.56 5.426 7.286 9.34 15.292 10.445 8.532-1.475 12.386-4.548 15.285-10.378"/>', "nose11": '<path fill="$[skinColor]" stroke="#000" stroke-width="5" d="M33.39 35.68s-22.8 22.8 0 22.8c11.41 0 2.23 6.84 18.25 6.84s4.56-6.84 15.97-6.84c22.8 0 0-22.8 0-22.8"/>', "nose12": '<path fill="$[skinColor]" stroke="#000" stroke-width="5" d="M36.03 47c-19.25.25-26.57 32.37-4.37 27.13 9-2.13 8.25 4.12 18.12 4.37 9.5.24 5.75-6.12 16.38-3.25 22.01 5.96 18.75-28-.21-28.02M50 55.6S51.25 45 51.25 35 50 5 50 5"/><path d="M40 95h20v5H40z" style="fill:none"/>', "nose13": '<path fill="$[skinColor]" stroke="#000" stroke-width="5" d="M58 18S43 28.72 38 33c-4.17 3.57-10 10-10 30 0 10 15 20 25 20s20-5 20-15"/><path d="m84.99 55.01 5-.02.02 5-5 .02z" style="fill:none"/>', "nose14": '<path fill="$[skinColor]" stroke="#000" stroke-width="5" d="M190 300c-5-15 5-15 10-15s15 0 10 15"/>', "nose2": '<path fill="$[skinColor]" stroke="#000" stroke-width="5" d="m28 1 20 45s-5 20-25 20S3 46 3 46"/>', "nose3": '<path fill="$[skinColor]" stroke="#000" stroke-width="5" d="m175 380 25 20 25-20"/>', "nose4": '<path fill="$[skinColor]" stroke="#000" stroke-width="5" d="M11 1S6 31 21 41L1 51"/>', "nose5": '<path fill="$[skinColor]" stroke="#000" stroke-width="5" d="M175 370c-20 0-5 25 5 15 5-5 15 10 20 10s15-15 20-10c10 10 25-15 5-15"/>', "nose6": '<path fill="$[skinColor]" stroke="#000" stroke-width="5" d="M190 325s-5 20-5 45c-20-5-15 15-15 20 20 0 15 10 30 10s10-10 30-10c0-5 5-25-15-20 0-25-5-45-5-45"/>', "nose7": '<path fill="$[skinColor]" stroke="#000" stroke-width="5" d="M180 380s10-5 20-5 20 5 20 5m-20-5v-40"/>', "nose8": '<path fill="$[skinColor]" stroke="#000" stroke-width="5" d="M186.89 385.17s-4.71-14.11 14.11-14.11 14.11 14.11 14.11 14.11M201 371.06v-18.82"/>', "nose9": '<path fill="$[skinColor]" stroke="#000" stroke-width="5" d="m28 1 16.043 32.815s.75 10.848-18.228 10.417c-4.731-.107-4.624.436-6.246-.08" transform="matrix(1 0 -.07193 1 2.942 .274)"/>', "pinocchio": '<path fill="$[skinColor]" stroke="#000" stroke-width="5" d="M40 40s50-30 0 30"/>', "small": '<path d="M180.17 380.08c1.6.3 3.5.1 4.8.9 4.7 2.8 9.2 6 13.8 9a10.23 10.23 0 0 0 11.7 0c3.9-2.5 7.8-5.1 11.7-7.6 1.6-1.1 3.3-2.2 5.7-3.8 0 2.1.4 3.4-.1 4.3-2.8 6.4-17.9 16.1-24.8 15-4-.6-8-2.8-11.3-5.3-4.3-3.3-7.8-7.5-11.6-11.4a4.5 4.5 0 0 0 .1-1.1"/>' }, "smileLine": { "line1": '<path fill="none" stroke="#000" stroke-width="2" d="M9 2s-12.5 8.95-4 34"/>', "line2": '<path fill="none" stroke="#000" stroke-width="2" d="M17 2 2 12l5 15"/>', "line3": '<path fill="none" stroke="#000" stroke-width="2" d="M12.33 4.32s-10 3.29-10 13.18 10 13.18 10 13.18"/>', "line4": '<path fill="none" stroke="#000" stroke-width="2" d="m0 20 6-10-6-9"/>', "none": "" } };
  var defaultTeamColors = ["#89bfd3", "#7a1319", "#07364f"];
  var deepCopy = (object) => {
    return JSON.parse(JSON.stringify(object));
  };
  var colorRegex = /^[#a-zA-Z0-9(),.%/ +-]+$/;
  var isValidColor = (color) => {
    return typeof color === "string" && colorRegex.test(color);
  };
  var import_dlv = __toESM(require_dlv_umd(), 1);
  var colors = {
    white: {
      skin: ["#f2d6cb", "#ddb7a0"],
      hair: [
        "#272421",
        "#3D2314",
        "#5A3825",
        "#CC9966",
        "#2C1608",
        "#B55239",
        "#e9c67b",
        "#D7BF91"
      ]
    },
    asian: {
      // https://imgur.com/a/GrBuWYw
      skin: ["#fedac7", "#f0c5a3", "#eab687"],
      hair: ["#272421", "#0f0902"]
    },
    brown: {
      skin: ["#bb876f", "#aa816f", "#a67358"],
      hair: ["#272421", "#1c1008"]
    },
    black: { skin: ["#ad6453", "#74453d", "#5c3937"], hair: ["#272421"] }
  };
  var addWrapper = (svgString) => `<g>${svgString}</g>`;
  var addTransform = (element, newTransform) => {
    const oldTransform = element.getAttribute("transform");
    element.setAttribute(
      "transform",
      `${oldTransform ? `${oldTransform} ` : ""}${newTransform}`
    );
  };
  var rotateCentered = (element, angle) => {
    const bbox = element.getBBox();
    const cx = bbox.x + bbox.width / 2;
    const cy = bbox.y + bbox.height / 2;
    addTransform(element, `rotate(${angle} ${cx} ${cy})`);
  };
  var scaleStrokeWidthAndChildren = (element, factor) => {
    if (element.tagName === "style") {
      return;
    }
    const strokeWidth = element.getAttribute("stroke-width");
    if (strokeWidth) {
      element.setAttribute(
        "stroke-width",
        String(parseFloat(strokeWidth) / factor)
      );
    }
    const children = element.childNodes;
    for (let i = 0; i < children.length; i++) {
      scaleStrokeWidthAndChildren(children[i], factor);
    }
  };
  var scaleCentered = (element, x, y) => {
    const bbox = element.getBBox();
    const cx = bbox.x + bbox.width / 2;
    const cy = bbox.y + bbox.height / 2;
    const tx = cx * (1 - x) / x;
    const ty = cy * (1 - y) / y;
    addTransform(element, `scale(${x} ${y}) translate(${tx} ${ty})`);
    if (Math.abs(x) !== 1 || Math.abs(y) !== 1 || Math.abs(x) + Math.abs(y) !== 2) {
      const factor = (Math.abs(x) + Math.abs(y)) / 2;
      scaleStrokeWidthAndChildren(element, factor);
    }
  };
  var translate = (element, x, y, xAlign = "center", yAlign = "center") => {
    const bbox = element.getBBox();
    let cx;
    let cy;
    if (xAlign === "left") {
      cx = bbox.x;
    } else if (xAlign === "right") {
      cx = bbox.x + bbox.width;
    } else {
      cx = bbox.x + bbox.width / 2;
    }
    if (yAlign === "top") {
      cy = bbox.y;
    } else if (yAlign === "bottom") {
      cy = bbox.y + bbox.height;
    } else {
      cy = bbox.y + bbox.height / 2;
    }
    addTransform(element, `translate(${x - cx} ${y - cy})`);
  };
  var fatScale = (fatness) => 0.8 + 0.2 * fatness;
  var drawFeature = (svg, face, info) => {
    const feature = face[info.name];
    if (!feature || !svgs_default[info.name]) {
      return;
    }
    if (["hat", "hat2", "hat3", "santa-hat"].includes(face.accessories.id) && info.name == "hair") {
      if ([
        "afro",
        "afro2",
        "curly",
        "curly2",
        "curly3",
        "faux-hawk",
        "hair",
        "high",
        "juice",
        "messy-short",
        "messy",
        "middle-part",
        "parted",
        "shaggy1",
        "shaggy2",
        "short3",
        "spike",
        "spike2",
        "spike3",
        "spike4"
      ].includes(face.hair.id)) {
        face.hair.id = "short";
      } else if ([
        "blowoutFade",
        "curlyFade1",
        "curlyFade2",
        "dreads",
        "fauxhawk-fade",
        "tall-fade"
      ].includes(face.hair.id)) {
        face.hair.id = "short-fade";
      } else {
        return;
      }
    }
    let featureSVGString = svgs_default[info.name][feature.id];
    if (!featureSVGString) {
      return;
    }
    if (feature.shave) {
      featureSVGString = featureSVGString.replaceAll("$[faceShave]", feature.shave).replaceAll("$[headShave]", feature.shave);
    }
    featureSVGString = featureSVGString.replaceAll("$[skinColor]", face.body.color).replaceAll("$[hairColor]", face.hair.color).replaceAll("$[primary]", face.teamColors[0]).replaceAll("$[secondary]", face.teamColors[1]).replaceAll("$[accent]", face.teamColors[2]);
    const bodySize = face.body.size !== void 0 ? face.body.size : 1;
    for (let i = 0; i < info.positions.length; i++) {
      svg.insertAdjacentHTML("beforeend", addWrapper(featureSVGString));
      const position = info.positions[i];
      if (position !== null) {
        let xAlign;
        if (feature.id === "nose4" || feature.id === "pinocchio") {
          xAlign = feature.flip ? "right" : "left";
        } else {
          xAlign = "center";
        }
        translate(
          svg.lastChild,
          position[0],
          position[1],
          xAlign
        );
      }
      if (feature.hasOwnProperty("angle")) {
        rotateCentered(svg.lastChild, (i === 0 ? 1 : -1) * feature.angle);
      }
      const scale = feature.hasOwnProperty("size") ? feature.size : 1;
      if (info.name === "body" || info.name === "jersey") {
        scaleCentered(svg.lastChild, bodySize, 1);
      } else if (feature.flip || i === 1) {
        scaleCentered(svg.lastChild, -scale, scale);
      } else if (scale !== 1) {
        scaleCentered(svg.lastChild, scale, scale);
      }
      if (info.scaleFatness && info.positions[0] !== null) {
        const distance = (78 - 47) * (1 - face.fatness);
        translate(svg.lastChild, distance, 0, "left", "top");
      }
    }
    if (info.scaleFatness && info.positions.length === 1 && info.positions[0] === null) {
      scaleCentered(svg.lastChild, fatScale(face.fatness), 1);
    }
  };
  var display = (container, face, overrides) => {
    face = deepCopy(face);
    override_default(face, overrides);
    const safeColor = (color, fallback) => isValidColor(color) ? color : fallback;
    face.body.color = safeColor(face.body.color, colors.white.skin[0]);
    face.hair.color = safeColor(face.hair.color, colors.white.hair[0]);
    face.head.shave = safeColor(face.head.shave, "rgba(0,0,0,0)");
    face.teamColors = defaultTeamColors.map(
      (fallback, i) => safeColor(face.teamColors?.[i], fallback)
    );
    const containerElement = typeof container === "string" ? document.getElementById(container) : container;
    if (!containerElement) {
      throw new Error("container not found");
    }
    containerElement.innerHTML = "";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("version", "1.2");
    svg.setAttribute("baseProfile", "tiny");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.setAttribute("viewBox", "0 0 400 600");
    svg.setAttribute("preserveAspectRatio", "xMinYMin meet");
    containerElement.appendChild(svg);
    const featureInfos = [
      {
        name: "hairBg",
        positions: [null],
        scaleFatness: true
      },
      {
        name: "body",
        positions: [null]
      },
      {
        name: "jersey",
        positions: [null]
      },
      {
        name: "ear",
        positions: [
          [55, 325],
          [345, 325]
        ],
        scaleFatness: true
      },
      {
        name: "head",
        positions: [null],
        // Meaning it just gets placed into the SVG with no translation
        scaleFatness: true
      },
      {
        name: "eyeLine",
        positions: [null]
      },
      {
        name: "smileLine",
        positions: [
          [150, 435],
          [250, 435]
        ]
      },
      {
        name: "miscLine",
        positions: [null]
      },
      {
        name: "facialHair",
        positions: [null],
        scaleFatness: true
      },
      {
        name: "eye",
        positions: [
          [140, 310],
          [260, 310]
        ]
      },
      {
        name: "eyebrow",
        positions: [
          [140, 270],
          [260, 270]
        ]
      },
      {
        name: "mouth",
        positions: [[200, 440]]
      },
      {
        name: "nose",
        positions: [[200, 370]]
      },
      {
        name: "hair",
        positions: [null],
        scaleFatness: true
      },
      {
        name: "glasses",
        positions: [null],
        scaleFatness: true
      },
      {
        name: "accessories",
        positions: [null],
        scaleFatness: true
      }
    ];
    for (const info of featureInfos) {
      drawFeature(svg, face, info);
    }
  };
  var import_svgpath = __toESM(require_svgpath2(), 1);

  // studio/render/svg/portrait-base.js
  var portraitHair = { crop: "crop", bob: "female4", buzz: "short-fade", ponytail: "female5" };
  function renderPortrait(target2, appearance) {
    const { face, skin, hair: hair3, hairColor, top } = appearance;
    display(target2, face, {
      body: { color: skin },
      hair: { id: portraitHair[hair3], color: hairColor },
      teamColors: [top, top, top]
    });
    const svg = target2.querySelector("svg");
    svg.setAttribute("viewBox", "-90 20 580 580");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    const backHair = {
      ponytail: "M270 180 Q370 135 360 285 Q340 425 408 525 Q292 500 296 372 Z",
      bob: "M68 240 Q45 350 57 479 Q200 501 343 479 Q355 350 332 240 Q200 80 68 240 Z"
    };
    if (backHair[hair3]) {
      const silhouette2 = document.createElementNS(svg.namespaceURI, "path");
      silhouette2.setAttribute("d", backHair[hair3]);
      silhouette2.setAttribute("fill", hairColor);
      silhouette2.setAttribute("stroke", "#251c20");
      silhouette2.setAttribute("stroke-width", "5");
      svg.prepend(silhouette2);
    }
  }

  // studio/render/svg/portrait-rig.js
  var classic2 = PRESETS.classic;
  var mouthAnchor = { x: 200, y: 436 };
  var nextRig = 0;
  function layer(node, name, anchor) {
    node.setAttribute("data-layer", name);
    if (anchor) node.setAttribute("data-anchor", `${anchor.x} ${anchor.y}`);
    return node;
  }
  function texturePath() {
    let state = 193;
    const sample = () => {
      state = Math.imul(1664525, state) + 1013904223 >>> 0;
      return state / 4294967296;
    };
    return Array.from({ length: 360 }, () => {
      const x = Math.round(50 + sample() * 300);
      const y = Math.round(100 + sample() * 400);
      const size3 = sample() < 0.76 ? 2 : 4;
      return `M${x} ${y}h${size3}v${size3}h${-size3}z`;
    }).join("");
  }
  var grainPath = texturePath();
  function makeRig(target2, source) {
    const person = svgInput(source, PRESETS.natural);
    const {
      spacing,
      eyeY,
      eyeSkew,
      eyeWidth,
      noseX,
      noseY,
      noseWidth,
      mouthY,
      mouthWidth
    } = person.identity;
    renderPortrait(target2, person);
    const svg = target2.querySelector("svg");
    const id = `portrait-rig-${++nextRig}`;
    const create = (tag, attrs = {}) => {
      const node = document.createElementNS(svg.namespaceURI, tag);
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
      return node;
    };
    const layers = [...svg.children];
    const hasBackHair = ["bob", "ponytail"].includes(person.hair);
    const bodyIndex = Number(hasBackHair);
    let hairBack = hasBackHair ? layer(layers[0], "hair-back") : null;
    if (hairBack?.localName === "path" && !person.cut) {
      const group = layer(create("g"), "hair-back");
      hairBack.removeAttribute("data-layer");
      hairBack.replaceWith(group);
      group.append(hairBack);
      hairBack = group;
    }
    if (person.cut) {
      hairBack?.remove();
      hairBack = create("g");
      svg.prepend(hairBack);
    }
    svg.setAttribute("viewBox", "-135 20 670 670");
    const neck = layer(layers[bodyIndex], "neck");
    const shirt = layer(layers[bodyIndex + 1], "shirt");
    drawBust({ neck, shirt, person, create, layer });
    const firstHead = bodyIndex + 2;
    layer(layers[firstHead], "ear-left");
    layer(layers[firstHead + 1], "ear-right");
    const skin = layer(layers[firstHead + 2], "skin");
    layers.slice(firstHead + 3, -7).forEach((detail, index) => layer(detail, `detail-${index}`));
    const stamp = person.face.miscLine?.id === "freckles1" && layers[firstHead + 3]?.dataset.layer === "detail-0";
    const [left, right, browL, browR, mouth3, nose, hair3] = layers.slice(-7);
    layer(nose, "nose", { x: 200 + noseX, y: 370 + noseY });
    layer(hair3, "hair-front");
    hair3.setAttribute("data-cut", person.cut ?? person.hair);
    drawFeatures({ nose, ears: layers.slice(firstHead, firstHead + 2), person, create, layer });
    nose.setAttribute("transform", `translate(${noseX} ${noseY}) ${nose.getAttribute("transform")} scale(${noseWidth} 1)`);
    const headAnchor = { x: 200, y: 440 };
    const head = layer(create("g"), "head", headAnchor);
    head.append(...layers.slice(firstHead));
    svg.append(head);
    const clip = create("clipPath", { id: `${id}-skin` });
    const skinShape = skin.firstElementChild;
    const silhouette2 = skinShape.cloneNode(false);
    silhouette2.removeAttribute("stroke");
    silhouette2.removeAttribute("stroke-width");
    const transforms = [skin.getAttribute("transform"), silhouette2.getAttribute("transform")].filter(Boolean);
    if (transforms.length) silhouette2.setAttribute("transform", transforms.join(" "));
    clip.append(silhouette2);
    const surface2 = layer(create("g", { "clip-path": `url(#${id}-skin)` }), "skin-effects");
    const shadow = layer(create("path", {
      d: "M264 142 Q356 174 374 261 V508 H112 Q211 482 263 429 Q293 399 293 335 Q301 308 285 273 Q311 218 264 142 Z",
      fill: "#473040",
      opacity: 0
    }), "shadow");
    const grain = layer(create("path", { d: grainPath, fill: "#382622", opacity: 0 }), "grain");
    const fore = layer(create("path", { d: "M151 244 Q195 231 248 244 M164 228 Q195 219 234 228" }), "forehead-lines");
    const frown = layer(create("path", { d: "M189 267 Q193 274 192 286 M211 267 Q207 274 208 286" }), "frown-lines");
    fore.setAttribute("transform", `translate(0 ${eyeY * 0.65})`);
    frown.setAttribute("transform", `translate(0 ${eyeY})`);
    const squint = layer(create("path", {
      d: `M${140 - 34 * eyeWidth - spacing} ${320 + eyeY - eyeSkew} q-9 5 -12 11
      M${260 + 34 * eyeWidth + spacing} ${320 + eyeY + eyeSkew} q9 5 12 11`
    }), "eye-lines");
    const folds = layer(create("path", { d: "M175 391 Q159 402 155 419 M225 391 Q241 402 245 419" }), "smile-lines");
    const creases = [fore, frown, squint, folds];
    for (const line of creases) {
      line.setAttribute("fill", "none");
      line.setAttribute("stroke", classic2.ink);
      line.setAttribute("stroke-width", "3");
      line.setAttribute("stroke-linecap", "round");
      line.setAttribute("opacity", "0");
    }
    surface2.append(shadow, grain, ...creases);
    if (stamp) layers[firstHead + 3].remove();
    if (person.appearance?.freckles ?? stamp) {
      const sample = randomSource("freckles/" + person.identity.phase);
      const dots = [[], [], []];
      for (const sign of [-1, 1]) {
        const count = 18 + Math.floor(sample() * 27);
        for (let i = 0; i < count; i++) {
          const distance = i < 6 ? sample() * 48 : 38 + (sample() + sample()) * 35;
          const x = 200 + sign * distance;
          const y = 349 + eyeY * 0.55 + (sample() + sample() - 1) * 31 + distance * 0.15;
          const r = (0.65 + sample() ** 2 * 1.85).toFixed(2);
          dots[Math.floor(sample() * 3)].push(`M${x.toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 .1 0Z`);
        }
      }
      const marks = layer(create("g"), "freckles");
      dots.forEach((paths, i) => marks.append(create("path", { d: paths.join(" "), fill: "#54261c", opacity: 0.105 + i * 0.066 })));
      surface2.append(marks);
    }
    skin.after(clip, surface2);
    const fitBeard = addBeard({ surface: surface2, person, create, layer, id, mouthY, mouthWidth });
    function replace(node, name, anchor) {
      const group = layer(create("g"), name, anchor);
      node.replaceWith(group);
      return group;
    }
    const eyes2 = addRigEyes({ svg, person, id, left, right, browL, browR, create, layer, replace });
    const lips = replace(mouth3, "mouth", { x: mouthAnchor.x, y: mouthAnchor.y + mouthY });
    lips.setAttribute("transform", `translate(${mouthAnchor.x} ${mouthY}) scale(${mouthWidth} 1) translate(${-mouthAnchor.x} 0)`);
    const strokeNodes = [...svg.querySelectorAll("[stroke-width][stroke]:not([stroke='none'])")].map((node) => ({ node, width: Number(node.getAttribute("stroke-width")), ink: node.getAttribute("stroke") }));
    const highlights = person.cut ? customHair({ hair: hair3, hairBack, person, headAnchor, create, layer }) : null;
    if (person.cut && hairBack.childElementCount) layer(hairBack, "hair-back");
    const { moveJaw, applyStyle } = prepareGeometry({ skinShape, silhouette: silhouette2, nose, hair: hair3, person, id, create, layer, highlights });
    const lightGlasses = addGlasses({ hair: hair3, surface: surface2, person, create, layer, anchors: eyes2.map((eye2) => eye2.anchor), eyeWidth });
    drawHat({ head, person, create, layer });
    const drawDetails = addDetails({ eyes: eyes2, lips, person, create, layer });
    const defs = create("defs");
    svg.prepend(defs);
    const shading = addShading({
      shadow,
      nose,
      eyes: eyes2,
      hair: hair3,
      head,
      person,
      id,
      defs,
      create,
      layer,
      mouth: { x: mouthAnchor.x, y: mouthAnchor.y + mouthY }
    });
    const materials2 = addMaterials({ eyes: eyes2, hair: hair3, hairBack, surface: surface2, silhouette: silhouette2, neck, shirt, person, id, create, layer, defs });
    const contours2 = [...svg.querySelectorAll("[stroke]:not([stroke='none']):not([fill='none'])")].filter((node) => !node.closest('defs,[data-layer="glasses"]')).map((node) => ({ node, opacity: node.getAttribute("stroke-opacity") }));
    return rigUpdates({
      person,
      svg,
      head,
      headAnchor,
      hairBack,
      shirt,
      neck,
      eyes: eyes2,
      creases: { fore, frown, squint, folds },
      grain,
      contours: contours2,
      strokeNodes,
      moveJaw,
      applyStyle,
      fitBeard,
      drawDetails,
      shading,
      materials: materials2,
      lightGlasses
    });
  }

  // studio/render/post-guides.js
  var { sclera: sclera2, iris: iris2, pupil: pupil2, brow: brow2, crease: crease2, fabric: fabric2, trim: trim2, upper: upper2, lower: lower2, mouth: mouth2, teeth: teeth2, hair: hair2, frame: frame2, hat: hat2, nostril: nostril2 } = ids;
  function svgGuide(svg, side) {
    const copy = svg.cloneNode(true);
    copy.setAttribute("width", side);
    copy.setAttribute("height", side);
    copy.removeAttribute("style");
    for (const node of copy.querySelectorAll("image,foreignObject,[data-layer=iris-fibers],[data-layer=hair-detail]"))
      node.remove();
    const paint = (selector, kind, line = false) => {
      for (const node of copy.querySelectorAll(selector)) {
        if (node.closest("defs,clipPath,mask")) continue;
        node.style.cssText = "visibility:visible;opacity:1;stroke-opacity:1;fill-opacity:1;" + (line ? "fill:none;stroke:" : "stroke:none;fill:") + "rgb(0,0," + kind * 12 + ")";
      }
    };
    const style = document.createElementNS(svg.namespaceURI, "style");
    style.textContent = "svg{shape-rendering:crispEdges} path,rect,circle,ellipse,polygon{visibility:hidden} clipPath *,mask *{visibility:visible}";
    copy.prepend(style);
    paint('[data-layer="hair-back"] path,[data-layer="hair-back"]:is(path)', hair2);
    paint('[data-layer="neck-skin"],[data-layer="skin"] path,[data-layer="skin"]:is(path)', ids.skin);
    paint('[data-layer="shirt-fabric"]', fabric2);
    paint('[data-layer="outfit-collar"] path:not([fill=none])', trim2);
    paint('[data-layer="beard"] g[mask]>path:first-child,[data-layer="moustache"]', hair2);
    paint('[data-layer^="brow-"] path:not([fill=none])', brow2);
    paint('[data-layer^="lid-"]>path:not([data-layer]):not([fill=none])', sclera2);
    paint('[data-layer^="iris-"]>circle:first-child', iris2);
    paint('[data-layer^="iris-"]>circle:not(:first-child)', pupil2);
    paint('[data-layer^="lid-"]>path[fill=none]:not([data-layer])', crease2, true);
    paint('[data-layer="nostrils"]', nostril2);
    paint('[data-layer="upper-lip"]', upper2);
    paint('[data-layer="lower-lip"]', lower2);
    paint('[data-layer="mouth-interior"]', mouth2);
    paint('[data-layer="upper-teeth"]:not([opacity="0"])', teeth2);
    paint('[data-layer="lip-seam"]:not([opacity="0"])', upper2, true);
    paint('[data-layer="glasses"]>:is(ellipse,rect,path:not([opacity]))', frame2, true);
    paint('[data-layer="hair-front"] path:not([fill=none])', hair2);
    paint('[data-layer="headwear"] path:not([fill=none])', hat2);
    return new XMLSerializer().serializeToString(copy);
  }

  // studio/render/svg/svg-target.js
  function svgTarget(host) {
    let last, rig, svg, style, variant, lighting;
    function draw({ person, pose }, {
      hair: hair3 = true,
      extras = true,
      beard = "auto",
      playing = false,
      style: next = PRESETS.natural,
      azimuth,
      elevation,
      fill,
      shadows
    } = {}) {
      const key = [hair3, extras, beard].join("/");
      if (last !== person || variant !== key) {
        const a = person.appearance;
        const visible = {
          ...a,
          beard: beard === "auto" ? hair3 ? a.beard : null : beard === "none" ? null : beard,
          hat: extras ? a.hat : null,
          glasses: extras ? a.glasses : null
        };
        host.replaceChildren();
        rig = makeRig(host, { ...person, appearance: visible });
        svg = host.querySelector("svg");
        if (!hair3) {
          for (const node of svg.querySelectorAll('[data-layer="hair-front"],[data-layer="hair-back"]'))
            node.setAttribute("display", "none");
        }
        last = person;
        variant = key;
        style = null;
      }
      const lightKey = [azimuth, elevation, fill, shadows].join("/");
      if (style !== next || lighting !== lightKey) {
        const overrides = Object.fromEntries(Object.entries({ azimuth, elevation, fill, shadows }).filter(([, v]) => v !== void 0));
        rig.setStyle(Object.keys(overrides).length ? projectedStyle(next, overrides) : next);
        lighting = lightKey;
        style = next;
      }
      rig(pose, pose.blink, playing);
      return svg;
    }
    draw.guide = (side) => svgGuide(svg, side);
    draw.snapshot = (size3) => {
      const copy = svg.cloneNode(true);
      snapshotRelief(svg, copy);
      if (size3) {
        copy.setAttribute("width", size3);
        copy.setAttribute("height", size3);
      }
      return new XMLSerializer().serializeToString(copy);
    };
    return draw;
  }

  // studio/render/webgl/jaw-deformation.js
  var clamp15 = (t) => Math.min(1, Math.max(0, t));
  function smooth4(t) {
    const w = clamp15(t);
    return w * w * (3 - 2 * w);
  }
  function jawStart(x, seamY) {
    return seamY - 21 - 19 * smooth4((Math.abs(x - 200) - 26) / 66);
  }
  function jawMotion(amount2, seamY) {
    const angle = 0.17 * amount2, c = Math.cos(angle), s = Math.sin(angle);
    const pivotY = 339, pivotZ = -26;
    function transform([x, y, z], weight = 1) {
      const dy = (c - 1) * (y - pivotY) + s * (z - pivotZ) + 5.4 * amount2;
      const dz = (c - 1) * (z - pivotZ) - s * (y - pivotY) + 6.2 * amount2;
      return [x, y + dy * weight, z + dz * weight];
    }
    function skin(p) {
      const start = jawStart(p[0], seamY);
      if (!amount2 || p[1] <= start) return p;
      return transform(p, smooth4((p[1] - start) / (seamY + 27 - start)));
    }
    function depth(x, y, restDepth) {
      const start = jawStart(x, seamY);
      if (!amount2 || y <= start) return restDepth(x, y);
      let hi = y, lo = Math.max(start, y - amount2 * 40);
      let low = skin([x, lo, restDepth(x, lo)]);
      let high = skin([x, hi, restDepth(x, hi)]);
      if (low[1] >= y) return low[2];
      if (high[1] <= y) return high[2];
      for (let i = 0; i < 16; i++) {
        const t = (y - low[1]) / (high[1] - low[1]);
        const row = lo + t * (hi - lo);
        const sample = skin([x, row, restDepth(x, row)]);
        if (Math.abs(sample[1] - y) < 3e-3) return sample[2];
        if (sample[1] < y) {
          lo = row;
          low = sample;
        } else {
          hi = row;
          high = sample;
        }
      }
      return low[2] + (high[2] - low[2]) * (y - low[1]) / (high[1] - low[1]);
    }
    return { transform, skin, depth, angle, pivotY, pivotZ };
  }

  // studio/render/webgl/sculpt-head.js
  var clamp16 = (t) => Math.min(1, Math.max(0, t));
  function smooth5(t) {
    const w = clamp16(t);
    return w * w * (3 - 2 * w);
  }
  function bump(x, width) {
    const u = x / width;
    return Math.exp(-u * u);
  }
  var skull = [
    [95, 0, -12, -12, -12],
    [100, 39, 33, -59, -12],
    [118, 79, 70, -100, -13],
    [150, 112, 96, -133, -15],
    [191, 132, 110, -151, -13],
    [231, 137, 116, -155, -12],
    [270, 136, 116, -154, -10],
    [307, 132, 110, -147, -8],
    [340, 136, 110, -132, -5],
    [372, 132, 109, -108, -2],
    [406, 121, 112, -78, 2],
    [433, 110, 111, -46, 13],
    [454, 96, 108, -15, 28],
    [475, 76, 108, 20, 50],
    [492, 49, 103, 54, 76],
    [499, 27, 96, 72, 84],
    [502, 0, 86, 86, 86]
  ];
  var squaredWidth = skull.map(([y, w]) => [y, w * w]);
  function section(y, k, rows = skull) {
    let i = 0;
    while (i < rows.length - 2 && y > rows[i + 1][0]) i++;
    const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(i + 2, rows.length - 1)];
    const span = c[0] - b[0], t = clamp16((y - b[0]) / span);
    const m = span * (c[k] - a[k]) / (c[0] - a[0]), n = span * (d[k] - b[k]) / (d[0] - b[0]);
    return b[k] + t * (m + t * (3 * (c[k] - b[k]) - 2 * m - n + t * (2 * (b[k] - c[k]) + m + n)));
  }
  function makeHead(person, pose = {}) {
    const anatomy = person.anatomy ?? anatomyFor(person);
    const {
      jawShape,
      skullWidth,
      chinScale,
      cheekWidth,
      templeWidth,
      jawAngle,
      faceLength,
      noseProjection,
      midfaceProjection,
      chinProjection,
      occiputShape,
      bridgeSpan,
      orbitalDepth,
      jawSoftness,
      bridgeHeight,
      cheekHeight,
      cant,
      delicate,
      fat,
      jawWidth,
      eyeHalfSpan,
      eyeHalfWidth,
      eyeY,
      eyeSkew,
      noseX,
      noseY,
      noseWidth,
      noseLength,
      noseSize,
      mouthY,
      mouthSpan
    } = anatomy;
    const jaw = clamp16((pose.jaw ?? pose.open ?? 0) / 100);
    const smile = Math.max(-1, Math.min(1, (Number(pose.smile) || 0) / 100));
    const smileLift = Math.max(0, smile);
    const eyes2 = [-1, 1].map((sign) => ({ sign, x: 200 + sign * eyeHalfSpan, y: 310 + 1.25 * eyeY + sign * eyeSkew }));
    const eyeLine = (eyes2[0].y + eyes2[1].y) * 0.5;
    const nose = { x: 200 + noseX, y: 370 + noseY, width: noseWidth, length: noseLength };
    const mouthHalfWidth = mouthSpan * (eyeHalfSpan + eyeHalfWidth);
    const mouth3 = {
      x: 200,
      y: 427 + mouthY + faceLength * 0.31 + noseY * 0.32,
      scale: 2 * mouthHalfWidth / (70 * 1.04)
    };
    const sideExpressions = [-1, 1].map((sign) => cheekAction(pose, sign));
    for (let i = 0; i < eyes2.length; i++) eyes2[i].cheekLift = sideExpressions[i].cheekLift;
    const height = 407 + faceLength;
    const mandible = jawMotion(jaw, mouth3.y);
    const rows = /* @__PURE__ */ new Map();
    function profile(y) {
      if (rows.has(y)) return rows.get(y);
      const rest = y - faceLength * smooth5((y - 384) / (height - 289));
      const lower3 = smooth5((rest - 346) / 110), chin = smooth5((rest - 441) / 56);
      let radius = section(rest, 1);
      if (rest > 433) radius += smooth5((rest - 433) / 42) * (Math.sqrt(Math.max(0, section(rest, 1, squaredWidth))) - radius);
      const width = radius * skullWidth * (1 + (jawWidth - 1) * lower3 + chin * (chinScale - 1) + fat * 0.15 * lower3 + cheekWidth * bump(rest - 365, 58) + templeWidth * bump(rest - 278, 46) + jawAngle * bump(rest - 397, 60) - jawShape * 0.022 * bump(rest - 452, 39) + jawSoftness * smooth5((rest - 353) / 97) + 0.025 * delicate * bump(rest - 360, 45));
      const front = section(rest, 2) + midfaceProjection * bump(rest - 354, 66) + chinProjection * bump(rest - 486, 23);
      const back = section(rest, 3) * (1 + occiputShape * bump(rest - 232, 92));
      const out = { width, center: 200 + cant * lower3, front, back, side: section(rest, 4) };
      if (rows.size >= 4096) rows.clear();
      rows.set(y, out);
      return out;
    }
    function relief(x, y) {
      const eye2 = eyes2[x < 200 ? 0 : 1], dx = (x - eye2.x) * eye2.sign, dy = y - eye2.y;
      const sagittalY = y - eyeLine;
      const centerLine = x - nose.x;
      const glabella = (4.8 + 2.6 * anatomy.brow) * bump(centerLine, 23) * bump(sagittalY + 32, 20);
      const radix = -(4.25 + 2.5 * anatomy.root) * bump(centerLine, 17) * bump(sagittalY + 1, 19);
      const outside = dx * anatomy.rimSlope * bump(dx, 44) * bump(dy + 3, 38);
      const zygoma = (3.2 + 2.5 * anatomy.arch) * bump(dx - 28, 34) * bump(dy - 36, 36);
      const infraorbital = 2.15 * bump(dx + 20, 26) * bump(dy - 22, 22);
      const midface = outside + zygoma + infraorbital;
      const cheekY = dy - 43 + smile * 9;
      const arch = dy + 29 + (pose.brow ?? 0) * 0.13 + eye2.sign * (pose.asym ?? 0) * 0.1 - dx * (pose.worry ?? 0) * 2e-3;
      const orbit = -orbitalDepth * bump(dx, 41) * bump(dy, 25) + (7 - 3 * delicate) * bump(dx, 43) * bump(arch + 7e-3 * dx * dx, 17) + 3.5 * bump(dx, 29) * bump(dy - 17, 10);
      const cheek = (cheekHeight + smile * 4 + fat * 9 + delicate * 2) * bump(dx - 9, 46) * bump(cheekY, 42) - (1.6 - fat * 8) * bump(dx - 30, 37) * bump(cheekY - 55, 48);
      const expression = sideExpressions[eye2.sign < 0 ? 0 : 1];
      const cheekRaise = (4.8 * expression.drive + 1.6 * expression.cheek) * bump(dx - 10, 40) * bump(dy - 46 + smile * 8, 40);
      const cheekLower = 2.2 * expression.frown * bump(dx - 10, 39) * bump(dy - 44 + smile * 8, 36);
      const temple = -7 * bump(dx - 49, 19) * bump(dy + 35, 47);
      const a = (x - nose.x) / nose.width, b = (y - nose.y) / nose.length;
      const bridgeWidth = bridgeSpan + 3.6 * bump(b + 3, 28);
      const bridge = 0.89 * bridgeHeight * noseProjection * bump(a, bridgeWidth) * bump(b + 21, 41) * (0.63 + 0.37 * smooth5((sagittalY + 5) / 26));
      const tip = (21 + 5 * noseSize) * nose.length * noseProjection * bump(a, 21 + 2 * fat) * bump(b - 1, 17.9);
      const wings = 12.8 * (bump(a - 20, 12) + bump(a + 20, 12)) * bump(b - 9, 13) - 1.5 * bump(Math.abs(a) - 31, 7) * bump(b - 11, 14);
      const columella = 6 * bump(a, 9.5) * bump(b - 15, 11) - 4 * bump(Math.abs(a) - 12, 5.5) * bump(b - 15, 5);
      const mx = x - mouth3.x, my = y - mouth3.y;
      const muzzle = 11.8 * bump(mx, 65) * bump(my + 6, 38) - 1.2 * bump(mx, 26) * bump(my + 33, 9);
      const philtrum = (0.85 * bump(Math.abs(mx) - 6.3, 5.3) - 0.69 * bump(mx, 6)) * bump(my + 22, 13);
      const chin = (11 - 3 * delicate) * bump(mx, 43) * bump(my - 45 - faceLength * 0.4, 23) - 3 * bump(mx, 32) * bump(my - 23, 11);
      const fold = -(0.45 + 2.7 * smileLift) * bump(Math.abs(mx) - (30 + 0.49 * (my + 40)), 9) * bump(my + 20, 22);
      const tension = Math.max(0, -(pose.worry ?? 0) / 75);
      const furrow = -1.85 * tension * bump(Math.abs(mx) - 8 + 0.15 * (dy + 40), 3.7) * bump(dy + 43, 19);
      const creases = -1.1 * smileLift * bump(dx - 39, 11) * (bump(dy - 0.32 * (dx - 31), 2.3) + bump(dy + 0.24 * (dx - 31) + 3, 2.1));
      const lowerLid = -0.96 * bump(dx + 4, 26) * bump(dy - 21 + 9e-3 * dx * dx + 5 * smileLift, 4.7);
      const corner = -2.2 * smileLift * bump(Math.abs(mx) - mouthHalfWidth, 8) * bump(my + smileLift * 14, 9);
      const cornerLift = (expression.corner >= 0 ? 4.2 * expression.corner : 2.5 * expression.corner) * bump(mx - eye2.sign * 35 * mouth3.scale / 1.32, 16) * bump(my + 3, 18);
      const bilateral = (midface + orbit + cheek + cheekRaise - cheekLower + temple + creases + lowerLid + cornerLift) * smooth5(Math.abs(mx) / 30);
      return bilateral + glabella + radix + bridge + tip + wings + columella + muzzle + philtrum + chin + fold + furrow + corner;
    }
    function frontZ(row, x, y, c) {
      return row.side + (row.front - row.side) * Math.pow(c, 0.78) + relief(x, y) * smooth5(c * 1.6) * smooth5(row.width / 40);
    }
    function point(u, v) {
      const y = 95 + v * height, row = profile(y);
      const t = 2 * u - 1, a = Math.PI * (0.32 * t + 0.68 * t * t * t);
      const c = Math.cos(a), x = row.center + row.width * Math.sin(a);
      const z = c > 0 ? frontZ(row, x, y, c) : row.side + (row.side - row.back) * c;
      return mandible.skin([x, y, z]);
    }
    function restDepth(x, y) {
      const row = profile(y);
      const s = (x - row.center) / Math.max(row.width, 1e-3);
      return frontZ(row, x, y, Math.sqrt(Math.max(0, 1 - s * s)));
    }
    const depth = (x, y) => mandible.depth(x, y, restDepth);
    let cachedRestLandmarks;
    function makeRestLandmarks() {
      const restHead = makeHead(person, {});
      const { nose: nose2, mouth: mouth4, eyes: eyes3, profile: profile2, depth: depth2 } = restHead;
      const eyeY2 = (eyes3[0].y + eyes3[1].y) * 0.5;
      const bottom = restHead.point(0.5, 1);
      function peak(start, end, score) {
        let best = -Infinity, at = start;
        for (let j = 0; j <= 64; j++) {
          const y = start + (end - start) * j / 64, value = score(y);
          if (value > best) {
            best = value;
            at = y;
          }
        }
        return at;
      }
      const ridge = (y) => depth2(nose2.x, y);
      const root = peak(eyeY2 - 15, eyeY2 + 18, (y) => -ridge(y));
      const tip = peak(nose2.y - 15 * nose2.length, nose2.y + 12 * nose2.length, ridge);
      const base = nose2.y + 22 * nose2.length;
      const chin = peak(mouth4.y + 24, bottom[1], (y) => depth2(profile2(y).center, y));
      function extent(start, end) {
        function side(sign) {
          const y = peak(start, end, (h) => profile2(h).width + sign * profile2(h).center);
          const row = profile2(y);
          return { point: [row.center + sign * row.width, y, row.side] };
        }
        return { left: side(1), right: side(-1) };
      }
      return {
        noseRoot: [nose2.x, root, ridge(root)],
        noseTip: [nose2.x, tip, ridge(tip)],
        noseBase: [nose2.x, base, ridge(base)],
        chinFront: [profile2(chin).center, chin, depth2(profile2(chin).center, chin)],
        chinBottom: bottom,
        cheekExtrema: extent(eyeY2 + 12, base),
        jawExtrema: extent(mouth4.y, chin)
      };
    }
    return {
      point,
      depth,
      restDepth,
      jaw: mandible,
      eyes: eyes2,
      nose,
      mouth: mouth3,
      profile,
      get restLandmarks() {
        return cachedRestLandmarks ??= makeRestLandmarks();
      }
    };
  }

  // studio/render/webgl/camera-projection.js
  function cameraParameters(crop = 0, distance = 2900) {
    const d = Number.isFinite(distance) ? Math.min(4200, Math.max(1200, distance)) : 2900;
    const halfFrame = (370 - 145 * crop) * (1 - 110 / 1700) / (1 - 110 / d);
    return [390 - 78 * crop, halfFrame, d];
  }

  // studio/render/webgl/eye-geometry.js
  var clamp17 = (x, a, b) => Math.max(a, Math.min(x, b));
  var smooth6 = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  function headAngles(view, pose) {
    return [
      clamp17((view.yaw ?? 0) + (pose.followYaw ?? 0), -90, 90),
      clamp17((view.pitch ?? 0) + (pose.followPitch ?? 0), -18, 18),
      (view.roll ?? 0) - (pose.tilt ?? 0) * 0.075
    ];
  }
  function aim(head, anchor, center, radius, pose) {
    const z = pose.target?.[2] ?? 2900;
    const targetX = pose.target?.[0] ?? 200 + clamp17(pose.gaze ?? 0, -100, 100) * 385e-5 * (z - 110);
    const targetY = pose.target?.[1] ?? (head.eyes[0].y + head.eyes[1].y) * 0.5 - 1.6 + clamp17(pose.vertical ?? 0, -100, 100) * 265e-5 * (z - 110);
    const slopeX = (targetX - anchor.x) / (z - center[2]);
    const slopeY = (targetY - center[1]) / (z - center[2]);
    const offset = anchor.x - center[0];
    const a = 1 + slopeX * slopeX + slopeY * slopeY, b = offset * slopeX;
    const advance = (Math.sqrt(b * b + a * (radius * radius - offset * offset)) - b) / a;
    return [slopeX * advance, slopeY * advance - 1.6];
  }
  function orbitFrame(head, anchor, person, pose = {}) {
    const { x: cx, y: cy, sign } = anchor;
    const { eyeWidth } = person.anatomy ?? person.identity;
    const width = person.anatomy?.eyeHalfWidth ?? (27.78 + 0.38 * (Math.abs(cx - 200) - 59)) * (1 + 0.61 * (eyeWidth - 1));
    const blink = clamp17(pose.blink ?? 0, 0, 1);
    const slope = lidSlope(person, sign);
    const inner = head.depth(cx - sign * width, cy + 1.6 + slope);
    const outer = head.depth(cx + sign * width, cy + 1.6 - slope);
    const radius = width * 1.49;
    const nasal = clamp17((inner - outer) * 0.54, 1, 9);
    const center = [cx - sign * nasal, cy - 1.6, head.depth(cx, cy) + 13.4 - Math.sqrt(radius * radius - nasal * nasal)];
    const offset = aim(head, anchor, center, radius, pose);
    const follow = offset[1] + 1.6;
    function sphere(x, y, skin = head.depth(x, y)) {
      const arc = Math.sqrt(Math.max(0, radius * radius - (x - center[0]) ** 2 - (y - center[1]) ** 2));
      const socket = skin + 0.48;
      const dz = center[2] + arc - socket;
      const edge = smooth6((Math.abs(x - cx) / width - 0.76) / 0.24);
      const d2 = (x - cx - offset[0]) ** 2 + (y - cy - offset[1]) ** 2;
      const cap = 0.94 * Math.max(0, 1 - d2 / 218) ** 2;
      return socket + (1 - edge) * (0.5 * (dz + Math.sqrt(dz * dz + 0.85)) + cap);
    }
    const bounds2 = lidBounds(person, pose, sign, cy, follow, blink, anchor.cheekLift ?? 0);
    return { center, radius, width, sphere, bounds: bounds2, blink, offset };
  }

  // studio/render/webgl/sculpt-eyes.js
  var clamp18 = (x, a, b) => Math.max(a, Math.min(x, b));
  var pi = Math.PI;
  var mix = (a, b, t) => a + (b - a) * t;
  var smooth7 = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  var bell2 = (t) => Math.exp(-t * t);
  function eye(mesh, head, anchor, person, pose, orbit) {
    const { x: cx, y: cy, sign } = anchor;
    const { phase } = person.identity;
    const { width, sphere, bounds: bounds2, blink, offset, radius } = orbit;
    const delicate = person.gender === "female" ? 1 : 0;
    const worry = (pose.worry ?? 0) / 100, asym = (pose.asym ?? 0) / 100;
    const xAt = (t) => cx + sign * t * width;
    function ball(u, v) {
      const t = u * 2 - 1, x = xAt(t);
      const [upper3, lower3] = bounds2(t);
      const y = mix(upper3, lower3, v);
      return [x, y, sphere(x, y)];
    }
    if (blink < closedBlink) {
      let disc = function(name, x0, y0, r, lift2) {
        const nx = name === "wet" ? 0 : offset[0] / radius;
        const ny = name === "wet" ? 0 : (offset[1] + 1.6) / radius;
        const rx = r * Math.sqrt(1 - nx * nx);
        const ry = r * Math.sqrt((1 - nx * nx - ny * ny) / (1 - nx * nx));
        const skew = -r * r * nx * ny / rx;
        function interval(t) {
          const x = x0 + rx * t, y = y0 + skew * t;
          const [upper3, lower3] = bounds2(clamp18((x - cx) * sign / width, -1, 1));
          const half = ry * Math.sqrt(Math.max(0, 1 - t * t));
          return [x, Math.max(y - half, upper3), Math.min(y + half, lower3)];
        }
        const visible = (t) => {
          const [, lo, hi] = interval(t);
          return hi > lo;
        };
        let middle = 0;
        if (!visible(0)) {
          while (middle < 16 && !visible(middle / 8 - 1)) middle++;
          if (middle === 16) return;
          middle = middle / 8 - 1;
        }
        function limit(end) {
          let start = middle;
          for (let i = 0; i < 12; i++) {
            const t = (start + end) * 0.5;
            if (visible(t)) start = t;
            else end = t;
          }
          return start;
        }
        const left = limit(-1), right = limit(1);
        mesh.grid(name, 32, 8, (u, v) => {
          const t = mix(left, right, 0.5 - 0.5 * Math.cos(pi * u));
          const [x, lo, hi] = interval(t);
          const y = mix(lo, hi, v);
          return [x, y, sphere(x, y) + lift2];
        });
      };
      mesh.grid("sclera", 48, 12, ball);
      const gx = cx + offset[0], gy = cy + offset[1];
      disc("iris", gx, gy, 12.4, 0.22);
      disc("pupil", gx, gy, 6.1, 0.42);
      const [a, b] = bounds2(-0.875);
      disc("wet", xAt(-0.875), mix(a, b, 0.58), 3.35, 0.27);
    }
    for (const side of [-1, 1]) {
      let lid = function(u, v) {
        const t = 2 * u - 1;
        const shape = Math.sqrt(Math.max(0, 1 - t * t));
        const x0 = xAt(t);
        const seam = bounds2(t)[top ? 0 : 1];
        const x = x0 + sign * t * v * 4.5;
        const y = seam + side * v * (5 + (top ? 17 + 9 * blink : 21) * shape);
        const skin = head.depth(x, y);
        const near = sphere(x, y, skin) + 0.055 + smooth7(v * 16) * (0.59 + 0.33 * shape);
        const roll = (top ? 1.32 : 0.58) * bell2((v - 0.18) / 0.21) * smooth7(v / 0.13);
        const groove = (top ? 0.91 : 0.21) * bell2((v - 0.49) / 0.12) * (1 - blink * 0.7) * smooth7(v / 0.18);
        const contour = mix(near, skin - 0.21, smooth7((v - 0.08) / 0.86)) + shape * (roll - groove);
        return [x, y, mix(contour, skin - 0.21, smooth7((Math.abs(t) - 0.91) / 0.09) * smooth7(v * 4))];
      };
      const top = side < 0;
      mesh.grid("skin", 48, 16, lid);
      if (!top) continue;
      mesh.grid("crease", 48, 2, (u, v) => {
        const [x, y, z] = lid(u, 0.49 + 0.027 * v * Math.sin(pi * u) * (1 - 0.8 * blink));
        return [x, y, z + 0.13];
      });
      const lashes = delicate ? 20 : 14;
      for (let i = 0; i < lashes; i++) {
        const t = 0.16 + 0.81 * i / lashes;
        const size3 = (delicate ? 5.8 : 3.1) * (0.68 + 0.3 * Math.sin(i * 1.7 + phase) + 0.44 * t);
        mesh.grid("brow", 2, 4, (u, v) => {
          const [x, y, z] = lid(t + 0.012 * u * (1 - v), 0.04);
          return [x + sign * size3 * t * v, y + size3 * v * (blink - 0.74 * v), z + size3 * v];
        });
      }
      mesh.grid("crease", 48, 3, (u, v) => {
        const [x, y, z] = lid(u, v * 0.079 * Math.sin(pi * u) ** 0.55 * (0.76 + 0.4 * u) * (1 - 0.28 * blink));
        return [x, y, z + 0.17];
      });
    }
    const lift = (pose.brow ?? 0) * 0.2 + sign * asym * 13;
    mesh.grid("brow", 40, 7, (u, v) => {
      const t = 2 * u - 1;
      const x = cx + sign * (t * (width + 12) + 2 + Math.min(0, worry) * 7 * (1 - u));
      const taper = (0.64 + 0.36 * smooth7(u / 0.15)) * (1 - smooth7((u - 0.41) / 0.59));
      const hairline = 0.9 + 0.07 * Math.sin(37 * u + phase) + 0.055 * Math.cos(73 * u + sign);
      const thickness = (12.1 - 2.7 * delicate + 1.6 * Math.cos(phase * 2 * pi)) * taper * hairline;
      const arch = (6 + 4 * delicate + Math.cos(phase * 2 * pi) * 3) * Math.sin(u * 2.7);
      const y = cy - 28 - delicate * 3 - arch + 7 * t * t + 12 * worry * t - lift + (v - 0.5) * thickness;
      return [x, y, head.depth(x, y) + 0.52 + 0.87 * taper * Math.sin(pi * v)];
    });
  }
  function addEyes(mesh, head, person, pose = {}, orbits = head.eyes.map((anchor) => orbitFrame(head, anchor, person, pose))) {
    for (const [index, anchor] of head.eyes.entries()) eye(mesh, head, anchor, person, pose, orbits[index]);
  }

  // studio/render/webgl/lip-contours.js
  var clamp19 = (x, a, b) => Math.max(a, Math.min(x, b));
  var exp = (x) => Math.exp(-x * x);
  var pi2 = Math.PI;
  var LIP_SEGMENTS = 48;
  function lipContours(head, person, pose) {
    const { mouth: mouth3 } = head;
    const lip = mouthLandmarks(pose, { mouth: 1.04 });
    const half = lip.half * mouth3.scale;
    const offset = mouth3.y - 436;
    const fullness = 0.87 + 0.16 * Math.sin(person.identity.phase * 2 * pi2) + (person.gender === "female" ? 0.23 : 0);
    const spread = clamp19((pose.spread ?? 0) / 100, 0, 1);
    const smile = clamp19((pose.smile ?? 0) / 100, 0, 1);
    const tension = clamp19((pose.tension ?? 0) / 100, 0, 1);
    const stretch = 1 - 0.12 * spread - 0.085 * smile - 0.18 * tension;
    const puff = fullness * stretch * (1 - 0.28 * lip.closure) * (1 + 0.18 * lip.rounding);
    const open = clamp19(lip.gap / 42, 0, 1);
    const show = clamp19((pose.teeth ?? 100) / 100, 0, 1);
    const raise = 7.6 * smile * show * clamp19(lip.gap / 16, 0, 1) * (1 - lip.biteAmount) * (1 - lip.rounding) * (1 - lip.closure);
    const noseBase = head.nose.y + 20 * head.nose.length;
    const chin = head.point(0.5, 1)[1];
    function bounds2(u) {
      const t = 2 * u - 1, r = Math.abs(t), w = Math.max(0, 1 - t * t);
      const x = mouth3.x + t * half;
      const corner = t < 0 ? lip.left : lip.right;
      const shape = w ** (0.82 - 0.23 * lip.rounding);
      const bow = (0.85 * exp(t / 0.18) - 0.59 * exp((r - 0.31) / 0.17)) * (1 - 0.36 * open);
      const rawTop = offset + corner + (lip.upperMid - corner) * shape + bow * w;
      const rawBottom = rawTop + lip.gap * w ** (0.72 - 0.18 * lip.rounding);
      const lobe = exp((r - 0.29) / 0.22);
      const upper3 = (7.1 + 2.6 * lobe + 1.25 * open) * puff * w ** 0.71;
      const lower3 = (9.9 + 1.7 * open) * puff * w ** 0.68;
      const top = Math.max(rawTop - raise * w, noseBase + upper3 + 2 - 14 * r * r);
      const bottom = lip.gap === 0 ? top : Math.max(top, Math.min(rawBottom, chin - lower3 - 9));
      return { x, top, bottom, w, r, upper: upper3, lower: lower3 };
    }
    function rim(b, sign) {
      const gap = b.bottom - b.top;
      const part = clamp19(gap / 8, 0, 1);
      const projection = (3.9 + lip.rounding * 5.2 + 0.65 * open) * stretch;
      const tuck = sign > 0 ? part * (0.6 + lip.biteAmount * 2.35) : 0;
      return 0.25 + Math.sqrt(b.w) * (projection - tuck);
    }
    function surface2(u, v, sign) {
      const b = bounds2(u);
      const lower3 = sign > 0;
      const edge = lower3 ? b.bottom : b.top;
      const height = lower3 ? b.lower : b.upper;
      const travel = v * (0.28 + v * (1.44 - 0.72 * v));
      const y = edge + sign * height * travel;
      const fall = 1 - v * v * (3 - 2 * v);
      const arc = 6.75 * v * (1 - v) ** 2;
      const roll = (lower3 ? 3.7 : 3.05) * Math.sqrt(puff * b.w) * (1 + 0.24 * open);
      const z = head.depth(b.x, y) + 0.25 + (rim(b, sign) - 0.25) * fall + roll * arc;
      return [b.x, y, z];
    }
    return { half, lip, offset, bounds: bounds2, rim, surface: surface2 };
  }

  // studio/render/webgl/sculpt-mesh.js
  function meshBuffer() {
    let vertices = new Float32Array(7 * 4e4), indices = new Uint32Array(24e4);
    let weights;
    let length = 0, count = 0;
    function grid(name, columns, rows, position) {
      const material = materials.indexOf(name);
      if (material < 0) throw new Error("Missing material " + name);
      const start = length, stride = columns + 1;
      const required = 7 * (start + stride * (rows + 1));
      if (required > vertices.length) {
        const next = new Float32Array(Math.max(vertices.length * 2, required));
        next.set(vertices);
        vertices = next;
      }
      const strands = name === "hair";
      if (strands && (!weights || weights.length < required / 7)) {
        const next = new Float32Array(vertices.length / 7);
        if (weights) next.set(weights);
        weights = next;
      }
      const cells = count + 6 * columns * rows;
      if (cells > indices.length) {
        const next = new Uint32Array(Math.max(indices.length * 2, cells));
        next.set(indices);
        indices = next;
      }
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
        const p = position(i / columns, j / rows), offset = 7 * length++;
        vertices[offset] = p[0];
        vertices[offset + 1] = p[1];
        vertices[offset + 2] = p[2];
        vertices[offset + 6] = material;
        if (strands) weights[length - 1] = p[3] ?? 0;
        if (i && j) {
          const d = length - 1, a = d - stride - 1;
          indices[count++] = a;
          indices[count++] = a + 1;
          indices[count++] = d;
          indices[count++] = a;
          indices[count++] = d;
          indices[count++] = d - 1;
        }
      }
      const v = vertices;
      for (let j = 0; j <= rows; j++) {
        const first = 7 * (start + j * stride), last = first + 7 * columns;
        const wrap = Math.abs(v[first] - v[last]) + Math.abs(v[first + 1] - v[last + 1]) + Math.abs(v[first + 2] - v[last + 2]) < 1e-3;
        for (let i = 0; i <= columns; i++) {
          const k = first + i * 7;
          let l = i ? k - 7 : wrap ? last - 7 : k, r = i < columns ? k + 7 : wrap ? first + 7 : k;
          const t = j ? k - stride * 7 : k, b = j < rows ? k + stride * 7 : k;
          if ((j === 0 || j === rows) && Math.abs(v[l] - v[r]) + Math.abs(v[l + 1] - v[r + 1]) + Math.abs(v[l + 2] - v[r + 2]) < 1e-3) {
            l += j === 0 ? stride * 7 : -stride * 7;
            r += j === 0 ? stride * 7 : -stride * 7;
          }
          const ax = v[r] - v[l], ay = v[r + 1] - v[l + 1], az = v[r + 2] - v[l + 2];
          const bx = v[b] - v[t], by = v[b + 1] - v[t + 1], bz = v[b + 2] - v[t + 2];
          const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
          const norm = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
          v[k + 3] = x * norm;
          v[k + 4] = y * norm;
          v[k + 5] = z * norm;
        }
      }
    }
    return {
      grid,
      clear() {
        length = 0;
        count = 0;
      },
      get vertices() {
        return vertices.subarray(0, length * 7);
      },
      get flexibility() {
        return weights?.subarray(0, length);
      },
      get indices() {
        return indices.subarray(0, count);
      }
    };
  }
  function oval(mesh, name, center, radii, steps = 20) {
    mesh.grid(name, steps, Math.ceil(steps * 0.6), (u, v) => {
      const a = 2 * Math.PI * u, angle = Math.PI * v;
      return [
        center[0] + radii[0] * Math.sin(angle) * Math.sin(a),
        center[1] - radii[1] * Math.cos(angle),
        center[2] + radii[2] * Math.sin(angle) * Math.cos(a)
      ];
    });
  }
  function skinSurface(columns = 176, rows = 128) {
    const mesh = meshBuffer(), stride = columns + 1;
    let vertices, analytic;
    const left = new Uint16Array(rows + 1), right = new Uint16Array(rows + 1);
    function cell(j, x) {
      let a = left[j], b = right[j];
      const start = j * stride;
      while (b - a > 1) {
        const i = a + b >> 1;
        if (vertices[(start + i) * 7] < x) a = i;
        else b = i;
      }
      return (start + a) * 7;
    }
    function triangle(x, y, a, b, c) {
      const v = vertices;
      const bx = v[b] - v[a], by = v[b + 1] - v[a + 1];
      const cx = v[c] - v[a], cy = v[c + 1] - v[a + 1];
      const det = bx * cy - cx * by;
      if (det < 1e-8) return;
      const dx = x - v[a], dy = y - v[a + 1];
      const u = (dx * cy - dy * cx) / det, w = (dy * bx - dx * by) / det;
      if (u >= -1e-6 && w >= -1e-6 && u + w <= 1.000001)
        return v[a + 2] + u * (v[b + 2] - v[a + 2]) + w * (v[c + 2] - v[a + 2]);
    }
    function depth(x, y) {
      const v = vertices;
      let low = 0, high = rows;
      while (high - low > 1) {
        const j = low + high >> 1, k = cell(j, x);
        const t = Math.max(0, Math.min(1, (x - v[k]) / (v[k + 7] - v[k])));
        if (v[k + 1] + t * (v[k + 8] - v[k + 1]) < y) low = j;
        else high = j;
      }
      const z = stripDepth(low, x, y);
      if (z !== void 0) return z;
      for (let d = 1; d <= 3; d++) {
        const near = stripDepth(low - d, x, y) ?? stripDepth(low + d, x, y);
        if (near !== void 0) return near;
      }
      return analytic(x, y);
    }
    function stripDepth(j, x, y) {
      if (j < 0 || j >= rows) return;
      const first = cell(j, x), last = cell(j + 1, x) - stride * 7;
      for (let a = Math.min(first, last); a <= Math.max(first, last); a += 7) {
        const c = a + stride * 7, d = c + 7;
        const z = triangle(x, y, a, a + 7, d) ?? triangle(x, y, a, d, c);
        if (z !== void 0) return z;
      }
    }
    function rebuild(head) {
      analytic = head.depth;
      mesh.clear();
      mesh.grid("skin", columns, rows, head.point);
      vertices = mesh.vertices;
      mesh.skinGrid = [stride, vertices[1], vertices[7 * stride + 1] - vertices[1]];
      for (let j = 0; j <= rows; j++) {
        let a = columns >> 1, b = a;
        const offset = j * stride;
        while (a > 0 && vertices[(offset + a - 1) * 7] < vertices[(offset + a) * 7]) a--;
        while (b < columns && vertices[(offset + b + 1) * 7] > vertices[(offset + b) * 7]) b++;
        left[j] = a;
        right[j] = b;
      }
    }
    return { mesh, depth, rebuild };
  }

  // studio/render/webgl/sculpt-features.js
  var clamp20 = (x, a, b) => Math.max(a, Math.min(x, b));
  var exp2 = (x) => Math.exp(-x * x);
  var pi3 = Math.PI;
  function ear(mesh, head, side) {
    const y0 = head.eyes[side === 1 ? 1 : 0].y + 22;
    const edge = head.profile(y0);
    const x0 = edge.center + side * (edge.width + 1.5);
    const z0 = edge.side + 3;
    function local(x, y, z) {
      return [x0 + side * (x * 0.76 + z * 0.65 - y * 0.12), y0 + y, z0 + z * 0.76 - x * 0.65];
    }
    mesh.grid("skin", 44, 32, (u, v) => {
      const a = 2 * pi3 * u, r = Math.sin(pi3 * v);
      const y = 43 * r * Math.cos(a);
      const x = (23 - y * 0.12) * r * Math.sin(a);
      const k = Math.cos(pi3 * v);
      const ridge = 7 * exp2((r - 0.83) / 0.11) + 4 * exp2((r - 0.5) / 0.14) * exp2((y + 11) / 30);
      const relief = k > 0 ? ridge - 9 * exp2((x + 4) / 11) * exp2(y / 21) + 4 * exp2((y - 28) / 12) : 0;
      return local(x, y, k * 11 + relief);
    });
    oval(mesh, "skin", local(-7, 5, 10), [5, 9, 5], 12);
  }
  function dentalArch(mesh, head, lower3) {
    const { mouth: mouth3, jaw, restDepth } = head;
    const scale = mouth3.scale / 1.32;
    const z = restDepth(mouth3.x, mouth3.y) - (lower3 ? 16 : 10);
    const edges = lower3 ? [0, 10, 20, 30, 39] : [0, 13, 24, 34, 42];
    for (const sign of [-1, 1]) for (let i = 0; i < edges.length - 1; i++) {
      const start = edges[i], width = edges[i + 1] - start;
      mesh.grid("teeth", 10, 8, (u, v) => {
        const t = 2 * u - 1;
        const dx = sign * scale * (start + width * (0.5 + 0.497 * t * (1 - 0.09 * (1 - v) ** 2)));
        const edge = (lower3 ? 3 : 0.6) + (lower3 ? 1 : -1) * (0.85 * t ** 4 + (i === 1 ? 1.1 : 0));
        const y = mouth3.y + edge + (lower3 ? 1 : -1) * (1 - v) * (lower3 ? 14 : 17);
        const depth = z - 0.01 * dx * dx - 1.6 * t ** 4 - 1.8 * (2 * v - 1) ** 2;
        const p = [mouth3.x + dx, y, depth];
        return lower3 ? jaw.transform(p) : p;
      });
    }
  }
  function addFeatures(mesh, head, person, pose, contours2 = lipContours(head, person, pose)) {
    const { depth, nose, mouth: mouth3 } = head;
    for (const sign of [-1, 1]) {
      ear(mesh, head, sign);
      mesh.grid("nostril", 24, 5, (u, v) => {
        const a = 2 * pi3 * u;
        const x = nose.x + sign * (12 + 6.6 * v * Math.cos(a)) * nose.width;
        const y = nose.y + (14 + 3.1 * v * Math.sin(a) - 1.4 * v * Math.cos(a)) * nose.length;
        return [x, y, depth(x, y) + 0.52 * (1 - v * v) + 0.19];
      });
    }
    const { lip, bounds: bounds2, rim, surface: surface2 } = contours2;
    const liningWidth = (b) => Math.min((b.bottom - b.top) * 0.12, 1.55 * b.w);
    function lining(b, sign, v) {
      const y = (sign < 0 ? b.top : b.bottom) - sign * liningWidth(b) * v * v;
      const z = depth(b.x, y) + rim(b, sign) * (1 - v) + v * 0.25;
      return [b.x, y, z];
    }
    for (const sign of [-1, 1]) {
      mesh.grid(sign < 0 ? "upper" : "lower", LIP_SEGMENTS, 12, (u, v) => surface2(u, v, sign));
      if (lip.gap > 0) mesh.grid("wet", LIP_SEGMENTS, 4, (u, v) => lining(bounds2(u), sign, v));
    }
    const reveal = clamp20((pose.teeth ?? 75) / 100, 0, 1);
    mesh.grid("mouth", LIP_SEGMENTS, 16, (u, v) => {
      const b = bounds2(u);
      const { x, top, bottom, w } = b;
      const width = liningWidth(b);
      const y = top + width + (bottom - top - 2 * width) * v;
      const recess = Math.min(1, lip.gap / 12) * w * (1 - (2 * v - 1) ** 4);
      const purse = clamp20((lip.rounding - 0.46) / 0.36, 0, 1);
      const lowerWall = clamp20((v - 0.3) * 2.5, 0, 1) * lip.biteAmount;
      const inset = (49 - 15 * (1 - reveal) * (1 - v)) * (1 - 0.92 * purse) * (1 - 0.91 * lowerWall);
      return [x, y, depth(x, y) + 0.25 - recess * inset];
    });
    if (lip.gap > 3 && reveal > 0.05) {
      dentalArch(mesh, head, false);
      dentalArch(mesh, head, true);
    }
    if (lip.gap > 8) {
      const lift = lip.tongueAmount;
      const z = head.restDepth(mouth3.x, mouth3.y) - 30 + lift * 9;
      mesh.grid("tongue", 28, 12, (u, v) => {
        const t = 2 * u - 1;
        const x = mouth3.x + t * 27;
        const y = mouth3.y + 2 - 11 * lift + 8 * t * t + v * 20;
        return head.jaw.transform([x, y, z - 15 * t * t - 9 * (2 * v - 1) ** 2 - 1.7 * exp2(t / 0.12)]);
      });
    }
  }

  // studio/render/webgl/sculpt-bust.js
  var tau = Math.PI * 2;
  var bump2 = (x, w) => Math.exp(-(x * x) / (w * w));
  var mix2 = (a, b, t) => a + (b - a) * t;
  function addBust(mesh, person) {
    const rand = randomSource("bust/" + person.identity.phase);
    const asym = rand() * 18 - 9;
    const phase = rand() * tau;
    const build = { slim: -1, athletic: 0, stocky: 1 }[person.build] ?? 0;
    const neck = 61 + build * 7 + rand() * 5;
    const collar = 94 + build * 7;
    const shoulder = 333 + build * 17 + rand() * 12;
    const drop = 46 + rand() * 15;
    function collarPoint(a) {
      const f = Math.max(0, Math.cos(a));
      return [200 + collar * Math.sin(a), 526 + drop * f ** 1.65, 87 * Math.cos(a) - 6];
    }
    mesh.grid("skin", 88, 36, (u, v) => {
      const a = tau * u, sn = Math.sin(a), cs = Math.cos(a), f = Math.max(0, cs);
      const edge = collarPoint(a);
      const envelope = Math.sin(Math.PI * v);
      const tendon = 4.4 * bump2(Math.abs(sn) - (0.96 - 0.68 * v), 0.17) * envelope;
      const throat = (2 + build) * bump2(sn, 0.22) * bump2(v - 0.61, 0.105);
      const dip = -6 * bump2(sn, 0.24) * bump2(v - 0.9, 0.09);
      const ridge = 4 * bump2(v - 0.92 + 0.14 * Math.abs(sn), 0.052) * bump2(Math.abs(sn) - 0.54, 0.35);
      const x = 200 + sn * mix2(neck, collar, v ** 3.8);
      const y = mix2(382, edge[1], v);
      const z = cs * mix2(63 + build * 4, 87, v ** 3) - 6 - 10 * envelope + f * (tendon + throat + dip + ridge);
      return [x, y, z];
    });
    const stations = [
      [collar, 87, 526, drop],
      [collar + 34, 99, 537, drop - 3],
      [214, 119, 559, 42],
      [shoulder - 57, 132, 581, 34],
      [shoulder - 19, 142, 622, 27],
      [shoulder - 4, 149, 685, 22],
      [shoulder, 153, 758, 16],
      [shoulder + 6, 150, 855, 11]
    ];
    function interpolate(v, k) {
      const n = stations.length - 1, i = Math.min(n - 1, Math.floor(v * n)), t = v * n - i;
      const a = stations[Math.max(0, i - 1)][k], b = stations[i][k], c = stations[i + 1][k], d = stations[Math.min(n, i + 2)][k];
      return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
    }
    function cloth(a, v) {
      const sn = Math.sin(a), cs = Math.cos(a), f = Math.max(0, cs);
      const x = interpolate(v, 0) * sn;
      const y = interpolate(v, 2) + interpolate(v, 3) * f ** 1.65;
      const slope = sn * asym * Math.sin(v * Math.PI * 0.85);
      const side = Math.abs(x);
      const roll = 4 * Math.sin(10 * v + phase + sn * 2) * bump2(side - 170, 93);
      const sleeve = side - (shoulder - 101) + 0.16 * (y - 680) + sn * 8;
      const folds = -14 * bump2(sleeve, 13) + 6 * bump2(sleeve - 19, 20) - 5 * bump2(sleeve + 33, 11);
      const chest = 11 * bump2(side - 130, 85) * bump2(y - 700, 83) - 5 * bump2(x, 22) * bump2(y - 680, 96);
      const wrinkles = 3.5 * Math.sin(21 * v + sn * 7 + phase) * bump2(v - 0.24, 0.17);
      const z = interpolate(v, 1) * cs - 6 + Math.min(1, 5 * v) * f * (roll + chest + wrinkles + folds * bump2(y - 722, 94));
      return [200 + x, y + slope, z];
    }
    mesh.grid("fabric", 128, 70, (u, v) => cloth(tau * u, v));
    mesh.grid("trim", 96, 14, (u, v) => {
      const a = u * tau, b = v * tau;
      const [x, y, z] = collarPoint(a);
      const r = 4.8 + 4.9 * Math.sin(b);
      return [x + r * Math.sin(a), y + 5.4 * Math.cos(b) + 1.2, z + r * Math.cos(a)];
    });
    function garmentDepth(x, y) {
      let lo = 0, hi = 1;
      const angle = (v) => Math.asin(Math.max(-0.995, Math.min(0.995, (x - 200) / interpolate(v, 0))));
      for (let i = 0; i < 14; i++) {
        const mid = (lo + hi) * 0.5, sn = Math.sin(angle(mid));
        const height = interpolate(mid, 2) + interpolate(mid, 3) * (1 - sn * sn) ** 0.825 + sn * asym * Math.sin(mid * Math.PI * 0.85);
        if (height < y) lo = mid;
        else hi = mid;
      }
      return cloth(angle(hi), hi)[2] + 1.2;
    }
    function panel(name, shape, cols = 28, rows = 22) {
      mesh.grid(name, cols, rows, (u, v) => {
        const p = shape(u, v), z = garmentDepth(p[0], p[1]);
        return [p[0], p[1], z + (p[2] || 0)];
      });
    }
    function frontBand(name, y0, y1, width, depth = 1.8) {
      mesh.grid(name, 8, 32, (u, v) => {
        const t = 2 * u - 1, x = 200 + t * width;
        const y = y0 + (y1 - y0) * v + 1.3 * Math.sin(Math.PI * v) * (1 - t * t);
        return [x, y, garmentDepth(x, y) + depth * Math.sqrt(Math.max(0, 1 - t * t))];
      });
    }
    const outfit = person.outfit || "sweater";
    if (!Object.hasOwn(outfits, outfit)) return;
    if (outfit === "scarf") {
      mesh.grid("trim", 88, 20, (u, v) => {
        const a = tau * u, b = tau * v, [x, y, z] = collarPoint(a);
        const radial = 6 + 14 * Math.cos(b), lift = 23 * Math.sin(b) - 11 + 4 * Math.sin(a * 3 + b * 2);
        return [x + radial * Math.sin(a), y + lift, z + radial * Math.cos(a)];
      });
      for (const side of [-1, 1]) panel("trim", (u, v) => {
        const x = 213 + side * (17 + 17 * (u * 2 - 1)) + 12 * Math.sin(v * 2) + v * 15;
        const y = 566 + (side > 0 ? 91 : 123) * v + 8 * u;
        const z = 2.2 + 3 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
        return [x, y, z];
      }, 20, 28);
    } else if (outfit === "hoodie") {
      mesh.grid("fabric", 112, 26, (u, v) => {
        const a = tau * u, b = tau * v, f = Math.max(0, Math.cos(a));
        const [x, y, z] = collarPoint(a);
        const r = 33 - 20 * f, rr = r * (0.83 + Math.cos(b));
        return [x + rr * Math.sin(a), y + r * (1.15 * Math.sin(b) - 0.53) + 6 * Math.sin(a * 4), z + rr * Math.cos(a)];
      });
      for (const side of [-1, 1]) panel("trim", (u, v) => {
        const x = 200 + side * (24 + 5 * u + 8 * v + 3 * Math.sin(6 * v));
        return [x, 578 + v * 87, 4 + Math.sin(Math.PI * u)];
      }, 6, 24);
    } else if (outfit === "polo") {
      for (const side of [-1, 1]) panel("trim", (u, v) => {
        const x = 200 + side * mix2(6 + 84 * u, 48 + 56 * u, v);
        const y = mix2(524 + drop - 32 * u * u, 626 - 62 * u, v);
        return [x, y, 4 + 7 * Math.sin(Math.PI * u) * (1 - v)];
      }, 26, 20);
      frontBand("fabric", 576, 663, 9, 3.8);
      for (let i = 0; i < 3; i++) oval(mesh, "trim", [200, 598 + i * 23, garmentDepth(200, 598 + i * 23) + 6], [4, 4, 2], 12);
    } else if (outfit === "blazer") {
      panel("trim", (u, v) => [200 + (2 * u - 1) * 60 * (1 - v), 526 + drop + 154 * v, 1.9]);
      for (const side of [-1, 1]) {
        panel("fabric", (u, v) => {
          const x = 200 + side * (1 - v) * (56 + 78 * u);
          return [x, mix2(551 + 38 * u + 14 * Math.sin(Math.PI * u), 737, v), 5 + 9 * Math.sin(Math.PI * u)];
        }, 32, 26);
        panel("fabric", (u, v) => {
          const x = 200 + side * mix2(58 + 43 * u, 89 + 40 * u, v);
          return [x, mix2(551 - 12 * u, 625 - 31 * u, v), 10 + 8 * Math.sin(Math.PI * v)];
        }, 22, 18);
      }
    } else if (outfit === "zip") {
      frontBand("trim", 526 + drop, 781, 3.2, 3.3);
      oval(mesh, "frame", [200, 552 + drop, garmentDepth(200, 552 + drop) + 6], [5, 11, 3], 12);
    } else if (outfit === "denim") {
      for (const side of [-1, 1]) panel("fabric", (u, v) => {
        const x = 200 + side * (85 + 93 * u), y = 638 + 30 * v + 18 * v * Math.sin(Math.PI * u);
        return [x, y, 3.7 + 4 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v)];
      }, 18, 14);
    } else if (outfit === "sweater") {
      mesh.grid("fabric", 80, 8, (u, v) => {
        const a = tau * u, b = tau * v, [x, y, z] = collarPoint(a), r = 2.1 + 1.2 * Math.sin(b);
        return [x + r * Math.sin(a), y + 2.2 * Math.cos(b), z + r * Math.cos(a) + 1.1];
      });
    }
  }

  // studio/render/webgl/headwear-fit.js
  var styles2 = {
    beanie: { hairCuff: 228, top: 55, base: 193, rx: 147, rz: 150, round: 0.82, band: 38, frontDrop: 3 },
    cap: {
      hairCuff: 203,
      top: 73,
      base: 202,
      rx: 150,
      rz: 157,
      round: 0.82,
      band: 4,
      frontDrop: 5,
      brim: "front",
      brimX: 13,
      brimZ: 80,
      brimY: 228,
      pitch: -9
    },
    beret: { hairCuff: 205, top: 78, base: 199, rx: 145, rz: 156, round: 0.61, band: 11, frontDrop: 15, tilt: 22 },
    bucket: {
      hairCuff: 183,
      top: 79,
      base: 180,
      rx: 151,
      rz: 149,
      round: 0.88,
      band: 5,
      frontDrop: 4,
      brim: "full",
      brimX: 37,
      brimZ: 49,
      brimY: 234,
      pitch: 6,
      sag: 11
    },
    flatcap: {
      hairCuff: 205,
      top: 83,
      base: 204,
      rx: 145,
      rz: 159,
      round: 0.6,
      band: 4,
      frontDrop: 10,
      forward: 14,
      brim: "front",
      brimX: 8,
      brimZ: 57,
      brimY: 222,
      pitch: 7
    },
    fedora: {
      hairCuff: 202,
      top: 47,
      base: 173,
      rx: 151,
      rz: 155,
      round: 0.82,
      band: 32,
      frontDrop: 4,
      brim: "full",
      brimX: 50,
      brimZ: 64,
      brimY: 211,
      pitch: 3,
      sag: -13
    }
  };
  function headwearFit(head, id) {
    if (!Object.hasOwn(hats, id)) return;
    const shape = styles2[id];
    const apex = typeof head?.profile === "function" ? head.profile(95) : null;
    const centerX = Number.isFinite(apex?.center) ? apex.center : 200;
    const centerZ = Number.isFinite(apex?.front) ? apex.front + 3 : 0;
    return { shape, centerX, centerZ };
  }
  function hairCuff(id) {
    return Object.hasOwn(hats, id) ? styles2[id].hairCuff : 205;
  }

  // studio/render/webgl/sculpt-hair.js
  var tau2 = 2 * Math.PI;
  var mix3 = (a, b, t) => a + (b - a) * t;
  var bump3 = (x, w) => Math.exp(-x * x / (w * w));
  var smooth8 = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  var cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  var unit2 = (a) => {
    const length = Math.hypot(...a) || 1;
    return a.map((x) => x / length);
  };
  function strand(mesh, guide, width, depth, weight, phase, rows = 20, cols = 10) {
    const path = Array.from({ length: rows + 1 }, (_, i) => guide(i / rows));
    let axis;
    const rings = path.map((p, i) => {
      const a = path[Math.max(i - 1, 0)], b = path[Math.min(i + 1, rows)];
      const along = unit2([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      if (!axis) {
        const normal = unit2([p[0] - 200, Math.min(p[1] - 217, 0), p[2] + 10]);
        axis = Math.abs(normal.reduce((sum, n, k) => sum + n * along[k], 0)) > 0.96 ? Math.abs(along[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0] : normal;
      }
      const across = unit2(cross(along, axis));
      axis = cross(across, along);
      return { p, across, normal: axis };
    });
    mesh.grid("hair", cols, rows, (u, t) => {
      const { p, across, normal } = rings[Math.round(t * rows)];
      const angle = tau2 * u;
      const taper = smooth8(t / 0.23) * (1 - smooth8((t - 0.58) / 0.42)) ** 0.45;
      const size3 = taper * (1 + 0.07 * Math.cos(4 * angle + phase + 4 * t));
      const a = size3 * width * Math.cos(angle), b = size3 * depth * Math.sin(angle);
      const point = p.map((v, k) => v + a * across[k] + b * normal[k]);
      point.push(weight * smooth8((t - 0.35) / 0.65));
      return point;
    });
  }
  function addHair(mesh, head, person, underHat = false) {
    const rand = randomSource("hair3d/" + person.identity.phase);
    const cut = person.appearance?.cut ?? person.cut ?? person.hair;
    const curls = cut === "curls", buzz = cut === "buzz", tied = cut === "ponytail" || cut === "bun";
    const hanging = ["bob", "long", "waves"].includes(cut);
    const hat3 = underHat ? person.hat || "cap" : null;
    const start = hat3 ? hairCuff(hat3) : 95;
    const clear = hat3 === "bucket" ? 253 : hat3 ? start + 20 : 95;
    const initial = rand() * tau2, initialSide = rand() > 0.5 ? 1 : -1;
    const phase = person.appearance?.hairPhase ?? initial, sign = person.appearance?.partSide ?? initialSide;
    const part = sign * ((cut === "sidepart" ? 0.45 : 0.06) + rand() * 0.41);
    const lift = (0.78 + rand() * 0.43) * ({
      buzz: 4,
      curls: 26,
      pixie: 17,
      crop: 12,
      sidepart: 23,
      waves: 21,
      bob: 19,
      long: 16,
      bun: 11,
      ponytail: 12
    }[cut] ?? 14);
    const frontY = (tied ? 200 : buzz ? 216 : curls ? 213 : 207) + rand() * 22 - 11;
    const temple = 9 + rand() * 19, offset = rand() * 12 - 6;
    function edge(a) {
      const f = Math.cos(a), side = Math.sin(a);
      const angle = Math.acos(Math.max(-1, Math.min(1, f)));
      const shape = frontY + side * offset + 87 * smooth8((0.73 - f) / 0.68) + 98 * smooth8(-f / 0.91);
      const temples = -temple * bump3(angle - 0.82, 0.29) + 15 * bump3(angle - 1.24, 0.14);
      const fringe = 6 * Math.sin(a * 4 + phase) + 3 * Math.cos(a * 11 - phase) + 2 * Math.sin(a * 31 + phase);
      return Math.max(start + 1, shape + temples + fringe + (tied || buzz ? 4 : -6) * bump3(a - part, 0.17));
    }
    function scalp(a, y) {
      const row = head.profile(y), c = Math.cos(a);
      const x = row.center + Math.sin(a) * row.width;
      const z = c > 0 ? head.depth(x, y) : row.side + (row.side - row.back) * c;
      return [x, y, z];
    }
    function shell(a, v, amount2 = 1, extra = 0) {
      const y = mix3(start, edge(a), v * v);
      const [x, , z] = scalp(a, y);
      const s = Math.sin(a), c = Math.cos(a), t = Math.sin(v * Math.PI / 2);
      const swirl = a * 15 + 3 * Math.sin(v * 3 + phase) + v * sign * 2;
      const wave = 1.9 * Math.sin(swirl) + 1.4 * Math.cos(a * 31 + swirl * 0.6 + v * 5) + 0.78 * Math.sin(a * 62 + 6 * v);
      const curl = 6 * Math.sin(13 * a + v * 15) + 4 * Math.cos(18 * a - v * 21) + 3 * Math.cos(27 * a + v * 11);
      const grain = buzz ? 0.48 * Math.sin(68 * a + v * 42) + 0.45 * Math.sin(50 * a - 19 * v) : 0;
      const flow = 1 + 0.22 * c + 0.12 * s * Math.sin(phase) + 0.12 * Math.cos(3 * a + phase);
      const parting = buzz || curls || tied ? 0 : lift * 0.59 * bump3(a - part - 0.1 * Math.sin(v * 4), 0.072) * smooth8(c);
      const taper = 1 - smooth8((v - (buzz ? 0.81 : 0.91)) / (buzz ? 0.19 : 0.09));
      const band = hat3 === "beret" ? 210 + 15 * Math.max(0, c) + 6 * s : start;
      const rise = hat3 ? 4 * smooth8((y - band) / Math.max(14, clear - start)) : lift * mix3(1, flow, t) + t * ((curls ? curl : wave * (buzz ? 0.23 : 1)) + grain - parting);
      const h = (rise * taper - 0.38 * (1 - taper)) * amount2 + extra;
      const outward = hat3 ? 1 : t;
      return [x + s * h * outward, y - (hat3 ? 0 : h * Math.cos(v * Math.PI / 2)), z + c * h * outward];
    }
    mesh.grid("hair", buzz ? 192 : 160, 52, (u, v) => [...shell(tau2 * (u - 0.5), v), 0]);
    const fine = buzz ? 118 : 51;
    for (let i = 0; i < fine; i++) {
      const a = (i + rand()) / fine * 2.96 - 1.48;
      if (hat3 && edge(a) < clear + 3) continue;
      const width = buzz ? 0.9 + rand() * 1.7 : 1.05 + rand() * 2.2;
      const offset2 = (a > part ? 1 : -1) * (0.04 + rand() * (buzz ? 0.05 : 0.18));
      const length = (buzz ? 3 : 4) + rand() * (buzz ? 6 : 11);
      const arc = rand() * tau2;
      strand(mesh, (t) => {
        const az = a + offset2 * t;
        const p = shell(az, 0.85 + 0.15 * t, smooth8(t * 3), t * (buzz ? 1.7 : 4));
        p[1] += length * t * t;
        return p;
      }, width, width * 0.55, hat3 || buzz ? 0 : 0.08, arc, 8, 6);
    }
    if (buzz) return;
    if (curls && !hat3) {
      const count = 78 + Math.floor(rand() * 16);
      for (let i = 0; i < count; i++) {
        const a = i * 2.39996323 + rand() * 0.3;
        const centre = 0.23 + 0.69 * Math.sqrt((i + 0.5) / count);
        const radius = 9 + rand() * 11, turns2 = (0.68 + rand() * 0.61) * tau2;
        const phase0 = rand() * tau2, direction = rand() < 0.25 ? -1 : 1;
        const size3 = 5.8 + rand() * 6.1;
        const thickness = 8 + rand() * 12;
        strand(mesh, (t) => {
          const angle = phase0 + t * turns2 * direction;
          const az = a + Math.cos(angle) * radius / (45 + 90 * centre);
          const v = centre + Math.sin(angle) * radius / (2 * centre * (edge(az) - 95));
          const growth = smooth8(t * 3.4);
          const h = thickness * Math.sin(Math.PI * t) * growth;
          return shell(az, Math.max(0.09, Math.min(1, v)), growth, h);
        }, size3, size3 * 0.86, 0.11, phase0, 21, 10);
      }
    } else if (!hat3 && !tied) {
      const crop = cut === "crop", pixie = cut === "pixie";
      for (const s of [-1, 1]) {
        const across = s === -sign, n = across ? 19 : 12;
        for (let j = 0; j < n; j++) {
          const d = (j + 0.75 * rand()) / n;
          const root = part + 0.035 * s + 0.09 * Math.sin(phase + 2 * d);
          const sweep = (crop ? 0.55 : pixie ? 1.25 : across ? 1.92 : 1.13) * (0.65 + 0.53 * rand());
          const from = 0.21 + 0.57 * d, to = 0.58 + 0.39 * d + 0.07 * rand();
          const height = (crop ? 9 : pixie ? 15 : 19) * (0.56 + 0.66 * rand());
          const width = 7 + rand() * 11;
          const bend = rand() * tau2;
          strand(mesh, (t) => {
            const a = root + s * sweep * t + 0.045 * Math.sin(bend + 7 * t);
            const f = Math.sin(Math.PI * t);
            const v = mix3(from, to, t) + f * (pixie ? 0.13 * d : crop ? 0.06 : -0.04) + 0.024 * Math.sin(bend + 5 * t);
            return shell(a, Math.min(1, v), smooth8(t * 4), f * height);
          }, width, width * 0.54, crop ? 0.11 : 0.18, bend, 19, 10);
        }
      }
    }
    if (hanging) {
      const bob = cut === "bob", waves = cut === "waves";
      const bottom = (bob ? 458 : waves ? person.gender === "male" ? 384 : 484 : 532) + rand() * 36 - 18;
      const slope = rand() * 44 - 22, width = rand() * 12 + 9;
      const fringe = 1.04 + rand() * 0.16;
      const count = 51;
      for (let i = 0; i < count; i++) {
        const fraction = (i + 0.65 * rand()) / count;
        const a = mix3(fringe, tau2 - fringe, fraction);
        const side = Math.sin(a);
        const depth = i % 3 === 0 ? 1 : 0.45 * rand();
        const around = rand() * 0.15 - 0.075;
        const sway = rand() * 0.6 + phase;
        const startY = hat3 ? start + 4 : 149 + rand() * 65;
        const fall = bottom + slope * side + rand() * (bob ? 22 : 47) - 17 - (bob ? 23 : 38) * depth + Math.cos(a * 4 + phase) * (bob ? 11 : 18);
        const endY = Math.min(fall, 528 + 39 * smooth8(-Math.cos(a)) + 0.23 * (fall - bottom));
        const thickness = rand() * 7 + 10;
        const reach = (i % 3 === 0 ? 0.73 : 0.97) * (bob ? 0.66 : 1);
        const root = scalp(a, startY);
        const radius = head.profile(268).width;
        strand(mesh, (t) => {
          if (!t) return root;
          const y = mix3(startY, endY, t);
          const turn = a + around * t + 0.066 * Math.sin(phase + a * 4 + 5 * t) * smooth8((t - 0.52) / 0.48);
          const sn = Math.sin(turn), cs = Math.cos(turn);
          const arc = Math.sin(t * Math.PI);
          const wave = waves ? 14 * Math.sin(10 * t + sway + a * 3) : 5 * Math.sin(6 * t + sway + 4 * a);
          const curl = (bob ? -18 : 14 * Math.sin(phase + a * 6 + around * 15)) * smooth8((t - 0.7) / 0.3);
          const outward = width + 20 * depth + 10 * arc + wave + curl;
          const x = 200 + sn * (radius + outward);
          const z = -10 + cs * (153 + outward * 0.9) + (waves ? 10 : 4) * Math.sin(7 * t + sway) - 13 * t;
          const h = hat3 ? smooth8((y - clear) / 40) : smooth8(t / 0.36);
          if (h >= 1) return [x, y, z];
          const [sx, , sz] = scalp(turn, y);
          return [mix3(sx, x, h), y, mix3(sz, z, h)];
        }, thickness, thickness * 0.86, reach, sway, 24, 10);
      }
      for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
        const a = side * (0.98 + rand() * 0.23), y0 = hat3 ? clear + 3 : 181 + rand() * 34;
        const root = scalp(a, y0), wave = rand() * tau2;
        const endY = bottom - (26 + rand() * 65);
        const tip = rand() * 23;
        strand(mesh, (t) => {
          const arc = Math.sin(t * Math.PI);
          return [
            root[0] + side * (33 * arc + tip * t + 6 * Math.sin(t * 7 + wave) * arc),
            mix3(y0, endY, t),
            root[2] + 9 * arc + 10 * Math.sin(wave + t * 5) * t
          ];
        }, 3 + rand() * 4, 3, 0.83, wave, 17, 7);
      }
    }
    if (tied && !hat3) {
      for (let i = 0; i < 29; i++) {
        const a = tau2 * ((i + rand() * 0.4) / 29 - 0.5);
        const turn = Math.sign(a) * (0.34 + rand() * 0.42);
        const width = 6 + rand() * 10;
        strand(
          mesh,
          (t) => shell(a + t * turn, 0.97 - t * 0.75, smooth8(t * 5), Math.sin(t * Math.PI) * 4),
          width,
          4,
          0,
          a,
          16,
          8
        );
      }
    }
    if (cut === "bun" && !hat3) {
      const cx = 200 + sign * (17 + rand() * 27), cy = 90 + rand() * 17;
      const r = 48 + rand() * 13;
      for (let i = 0; i < 19; i++) {
        const a = tau2 * i / 19;
        const root = scalp(Math.PI + 0.33 * Math.sin(a), 119 + 9 * Math.cos(a));
        const radius = r * (0.81 + 0.22 * rand());
        strand(mesh, (t) => {
          const angle = a + 1.86 * t;
          const phi = t * Math.PI;
          const arc = radius * Math.sin(phi);
          const h = smooth8(t / 0.36);
          return [
            mix3(root[0], cx + arc * Math.cos(angle), h),
            mix3(root[1], cy + radius * 0.84 * Math.cos(phi), h),
            mix3(root[2], -91 + arc * 0.83 * Math.sin(angle), h)
          ];
        }, 13, 11, 0, a, 20, 10);
      }
    }
    if (cut === "ponytail") {
      const y0 = hat3 ? clear + 8 : 210 + rand() * 48;
      const tie = sign * (93 + rand() * 50);
      const length = 196 + rand() * 57;
      for (let i = 0; i < 19; i++) {
        const phase0 = rand() * tau2, width = 10 + rand() * 11;
        const root = scalp(Math.PI + 0.12 * Math.sin(phase0), y0 + 8 * Math.cos(phase0));
        const drop = length + rand() * 63 - 30;
        const curl = rand() * 30;
        strand(mesh, (t) => {
          const arc = Math.sin(Math.PI * t);
          const radius = (32 + curl * 0.42) * smooth8(t / 0.38);
          return [
            root[0] + tie * (1.2 * t - 0.2 * t * t) + radius * Math.cos(phase0 + 2 * t),
            root[1] + drop * t - (hat3 ? 0 : 54) * arc,
            root[2] - 55 * arc + radius * Math.sin(phase0 + 2 * t) + 58 * t * t
          ];
        }, width, width * 0.82, 1, phase0, 23, 10);
      }
    }
  }

  // studio/render/webgl/sculpt-hats.js
  var TAU = Math.PI * 2;
  var clamp21 = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  var smooth9 = (t) => {
    t = clamp21(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  function addHat(mesh, head, person = {}) {
    const fit = headwearFit(head, person.hat);
    if (!fit) return;
    const { shape, centerX, centerZ } = fit;
    const top = shape.top;
    const base = shape.base;
    const rx = shape.rx;
    const rz = shape.rz;
    const topDepth = Math.max(0.06, shape.round);
    const baseFrontDrop = shape.frontDrop;
    function baseY(a) {
      return base + baseFrontDrop * Math.max(0, Math.cos(a)) + (person.hat === "beret" ? 6 * Math.sin(a) : 0);
    }
    const crownEdgeWave = (a) => person.hat === "beanie" ? 1.2 * Math.sin(a * 24) : 0;
    mesh.grid("hat", 96, 48, (u, v) => {
      const a = u * TAU;
      const theta = v * Math.PI * 0.5;
      const sin = Math.sin(a), cos = Math.cos(a);
      const dome = Math.pow(Math.sin(theta), topDepth);
      const tailored = person.hat === "fedora" || person.hat === "bucket";
      const radial = tailored ? v < 0.35 ? 0.84 * Math.sin(v / 0.35 * Math.PI * 0.5) : 0.84 + 0.16 * (v - 0.35) / 0.65 : dome;
      const easeY = tailored ? v < 0.35 ? 0.13 * (v / 0.35) ** 3 : 0.13 + 0.87 * (v - 0.35) / 0.65 : 1 - Math.cos(theta);
      const beretOffset = (shape.tilt ?? 0) * (1 - smooth9(v));
      const forward = (shape.forward ?? 0) * (1 - smooth9(v));
      const bell3 = Math.sin(Math.PI * v);
      let extra = 0, height = 0;
      if (person.hat === "fedora") {
        height = 22 * Math.exp(-((radial * sin) ** 2 / 0.14 + radial ** 2 * 0.88)) * (1 - smooth9(v));
        extra = -18 * bell3 * Math.exp(-((Math.abs(sin) - 0.54) ** 2) / 0.06) * Math.max(0, cos);
      } else if (person.hat === "beret") {
        extra = (37 + 12 * sin) * bell3;
        height = 18 * sin * bell3;
      } else if (person.hat === "flatcap") {
        extra = (14 + 33 * Math.max(0, cos)) * bell3;
        height = 25 * cos * bell3;
      } else if (person.hat === "cap") {
        extra = -2.2 * Math.pow(Math.cos(3 * a), 36) * bell3;
      } else if (person.hat === "beanie") {
        extra = bell3 * (2.5 * Math.sin(16 * a) + 3 * Math.sin(4 * a + 5 * v));
      }
      return [
        centerX + beretOffset + (rx * radial + extra) * sin,
        top + (baseY(a) - top) * easeY + crownEdgeWave(a) * smooth9((v - 0.79) / 0.21) + height,
        centerZ + forward + (rz * radial + extra) * cos
      ];
    });
    const bandHeight = shape.band;
    mesh.grid("hat", 96, 8, (u, v) => {
      const a = u * TAU;
      const lower3 = smooth9(v);
      const radiusWave = person.hat === "beanie" ? (8 + 1.8 * Math.sin(a * 40)) * smooth9(v * 6) : 2 * Math.sin(Math.PI * v);
      return [
        centerX + (rx + radiusWave) * Math.sin(a),
        baseY(a) + crownEdgeWave(a) * (1 - lower3) + bandHeight * lower3,
        centerZ + (rz + radiusWave) * Math.cos(a)
      ];
    });
    mesh.grid("hat", 96, 4, (u, v) => {
      const a = TAU * u;
      const h = person.hat === "beanie" ? 8 + 1.8 * Math.sin(a * 40) : 0;
      return [centerX + (rx + h - 45 * v) * Math.sin(a), baseY(a) + bandHeight - 5 * v, centerZ + (rz + h - 45 * v) * Math.cos(a)];
    });
    if (person.hat === "cap" || person.hat === "beret") oval(mesh, "hat", [centerX + (shape.tilt ?? 0), top, centerZ], [8, 6, 8], 14);
    if (shape.brim) {
      let brimPoint = function(u, v, underside = 0) {
        const a = angleAt(u);
        const f = Math.max(0, Math.cos(a));
        const rX = rx + (shape.brimX ?? 0) * v;
        const rZ = rz + (shape.brimZ ?? 0) * v;
        const edgeY = shape.brimY + (shape.pitch ?? 0) * f + (shape.sag ?? 0) * Math.abs(Math.sin(a));
        const billArch = person.hat === "cap" || person.hat === "flatcap" ? 3.2 * f * v * (1 - v) : 1.6 * f * v * (1 - v);
        return [
          centerX + rX * Math.sin(a),
          baseY(a) + bandHeight + (edgeY - baseY(a) - bandHeight) * v + billArch + thickness * v * underside,
          centerZ + rZ * Math.cos(a) + billArch * 0.42 - 0.5 * underside * v
        ];
      };
      const frontOnly = shape.brim === "front";
      const angleAt = (u) => frontOnly ? (u - 0.5) * 2.56 : u * TAU;
      const thickness = person.hat === "cap" || person.hat === "flatcap" ? 3.2 : 2.8;
      mesh.grid("hat", 96, 16, (u, v) => brimPoint(u, v, 0));
      mesh.grid("hat", 96, 16, (u, v) => brimPoint(u, v, 1));
      mesh.grid("hat", 96, 5, (u, v) => {
        const topPoint = brimPoint(u, 1, 0), bottomPoint = brimPoint(u, 1, 1);
        return topPoint.map((p, i) => p + (bottomPoint[i] - p) * v);
      });
      if (frontOnly) {
        for (const end of [0, 1]) mesh.grid("hat", 5, 16, (u, v) => {
          const topPoint = brimPoint(end, u, 0), bottomPoint = brimPoint(end, u, 1);
          return topPoint.map((p, i) => p + (bottomPoint[i] - p) * v);
        });
      }
    }
  }

  // studio/render/webgl/spectacle-mount.js
  var TAU2 = Math.PI * 2;
  var clamp22 = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  var smooth10 = (t) => {
    t = clamp22(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  function spectacleMount(head, person) {
    const raw = person.glasses;
    const style = typeof raw === "string" ? raw : raw?.id;
    if (!raw || !style || style === "none") return;
    const anchors = head?.eyes;
    if (!Array.isArray(anchors) || anchors.length !== 2 || typeof head.depth !== "function" || typeof head.profile !== "function") return;
    const { rx, ry, stroke } = spectacleFit(person);
    const corner = style === "square" ? 0.39 : 1;
    let bridgeZ = head.depth(200, (anchors[0].y + anchors[1].y) * 0.5) + 9;
    const plane = (x) => bridgeZ - 11e-4 * (x - 200) ** 2;
    const lensCenterY = (anchors[0].y + anchors[1].y) * 0.5 + 1;
    function lensPoint(anchor, t) {
      const a = t * TAU2;
      const sx = Math.cos(a), sy = Math.sin(a);
      const x = anchor.x + rx * Math.sign(sx) * Math.pow(Math.abs(sx), corner);
      const y = lensCenterY + ry * Math.sign(sy) * Math.pow(Math.abs(sy), corner);
      return [x, y, plane(x)];
    }
    let clearance = 0;
    for (const anchor of anchors) for (let i = 0; i < 72; i++) {
      const [x, y, z] = lensPoint(anchor, i / 72);
      const lift = 13 * smooth10((y - lensCenterY + 3) / 29);
      clearance = Math.max(clearance, head.depth(x, y) + stroke / 2 + lift + 2 - z);
    }
    bridgeZ += clearance;
    const left = anchors[0], right = anchors[1];
    const lx = left.x + rx, rxInner = right.x - rx;
    const bridgeY = lensCenterY;
    const bridge = (t) => {
      const x = lx + (rxInner - lx) * t;
      const arch = Math.sin(Math.PI * t);
      const y = bridgeY - 6 * arch;
      return [x, y, plane(x) + 2.6 * arch];
    };
    const arms = anchors.map((anchor) => {
      const sign = anchor.sign ?? (anchor === left ? -1 : 1);
      const startX = anchor.x + sign * rx;
      const startY = lensCenterY;
      const startZ = plane(startX);
      const side = head.profile(startY);
      const endX = side.center + sign * (side.width + 2);
      const endY = startY - 3.5;
      const endSide = head.profile(endY);
      const endZ = endSide.side + 8;
      return (t) => {
        const ease2 = smooth10(t);
        const x = startX + (endX - startX) * (1 - (1 - t) ** 3);
        const y = startY - 2.4 * Math.sin(Math.PI * t) - 3.5 * t;
        const desired = startZ + (endZ - startZ) * ease2;
        const z = Math.max(desired, head.depth(x, y) + 5.5 * (1 - ease2) + 2.5 * ease2);
        return [x, y, z];
      };
    });
    return { rims: anchors.map((anchor) => (t) => lensPoint(anchor, t)), stroke, bridge, arms };
  }

  // studio/render/webgl/sculpt-glasses.js
  var TAU3 = Math.PI * 2;
  var unit3 = (v) => {
    const n = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / n, v[1] / n, v[2] / n];
  };
  function addTube(mesh, curve, closed, radius, columns = 64, rows = 8) {
    mesh.grid("frame", columns, rows, (u, v) => {
      const t = u;
      const eps = 1 / (columns * 4);
      const before = closed ? (t - eps + 1) % 1 : Math.max(0, t - eps);
      const after = closed ? (t + eps) % 1 : Math.min(1, t + eps);
      const p = curve(t), a = curve(before), b = curve(after);
      const tangent = unit3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      let normal = unit3([-tangent[1], tangent[0], 0]);
      if (Math.hypot(normal[0], normal[1]) < 0.1) normal = [1, 0, 0];
      const binormal = unit3([
        tangent[1] * normal[2] - tangent[2] * normal[1],
        tangent[2] * normal[0] - tangent[0] * normal[2],
        tangent[0] * normal[1] - tangent[1] * normal[0]
      ]);
      const phi = v * TAU3;
      const r = radius * (1 + 0.045 * Math.cos(phi * 3));
      const cn = Math.cos(phi) * r, cb = Math.sin(phi) * r;
      return [
        p[0] + normal[0] * cn + binormal[0] * cb,
        p[1] + normal[1] * cn + binormal[1] * cb,
        p[2] + normal[2] * cn + binormal[2] * cb
      ];
    });
  }
  function addGlasses2(mesh, head, person = {}) {
    const mount = spectacleMount(head, person);
    if (!mount) return;
    for (const rim of mount.rims) addTube(mesh, rim, true, mount.stroke / 2, 72, 8);
    addTube(mesh, mount.bridge, false, 2.1, 30, 8);
    for (const arm of mount.arms) addTube(mesh, arm, false, 1.65, 36, 7);
  }

  // studio/render/webgl/portrait-geometry.js
  function portraitGeometry(upload, onRebuild) {
    const mesh = meshBuffer(), skin = skinSurface();
    let head, person, orbits, contours2, lastActor, lastUnderHat, previousShape, previousFace;
    return function prepare2(source, pose, state) {
      const start = onRebuild ? performance.now() : 0;
      const actorDirty = lastActor !== source;
      if (actorDirty) person = portraitInput(source);
      const underHat = Boolean(state.extras && person.hat);
      const hairDirty = actorDirty || underHat !== lastUnderHat;
      let featuresDirty = actorDirty;
      const planes = { ...pose, brow: Math.round((pose.brow ?? 0) * 0.5) * 2 };
      const shape = ["jaw", "open", "smile", "brow", "asym", "worry", "cheek", "cheekL", "cheekR", "cornerL", "cornerR"].map((k) => planes[k] ?? 0).join("/");
      const { hairSwing: hairSwing2, followYaw, followPitch, tilt, nod, breath, ...facePose } = pose;
      const face = JSON.stringify(facePose);
      if (actorDirty) {
        mesh.clear();
        addBust(mesh, person);
        upload(0, mesh);
      }
      if (actorDirty || shape !== previousShape) {
        head = makeHead(person, planes);
        skin.rebuild(head);
        upload(1, skin.mesh);
        head = Object.assign(Object.create(head), { depth: skin.depth });
        featuresDirty = true;
        previousShape = shape;
      }
      if (hairDirty) {
        const rest = makeHead(person);
        mesh.clear();
        addHair(mesh, rest, person, underHat);
        upload(3, mesh);
        if (actorDirty) {
          mesh.clear();
          addGlasses2(mesh, rest, person);
          addHat(mesh, rest, person);
          upload(4, mesh);
        }
      }
      const faceChanged = face !== previousFace;
      if (featuresDirty || faceChanged) {
        orbits = head.eyes.map((anchor) => orbitFrame(head, anchor, person, pose));
        contours2 = lipContours(head, person, pose);
        mesh.clear();
        addEyes(mesh, head, person, pose, orbits);
        addFeatures(mesh, head, person, pose, contours2);
        upload(2, mesh);
        previousFace = face;
      }
      lastActor = source;
      lastUnderHat = underHat;
      if (onRebuild && (featuresDirty || faceChanged || hairDirty)) onRebuild(performance.now() - start);
      return { head, person, orbits, contours: contours2 };
    };
  }

  // studio/render/webgl/mesh-buffers.js
  function meshBuffers(gl) {
    const parts = ["bust", "head", "features", "hair", "extras"].map(() => {
      const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      for (let i = 0; i < 3; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, i === 2 ? 1 : 3, gl.FLOAT, false, 28, i * 12);
      }
      return { vao, vb, ib, count: 0, bytes: 0 };
    });
    function upload(index, mesh) {
      const part = parts[index];
      if (index === 1) part.grid = mesh.skinGrid;
      gl.bindVertexArray(part.vao);
      if (index === 3) {
        part.weights ??= gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, part.weights);
        gl.bufferData(gl.ARRAY_BUFFER, mesh.flexibility, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(3);
        gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, part.vb);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.DYNAMIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.DYNAMIC_DRAW);
      part.count = mesh.indices.length;
      part.bytes = mesh.vertices.byteLength + mesh.indices.byteLength + (index === 3 ? mesh.flexibility.byteLength : 0);
    }
    return {
      parts,
      upload,
      byteLength: () => parts.reduce((bytes, part) => bytes + part.bytes, 0),
      dispose() {
        for (const part of parts) {
          gl.deleteVertexArray(part.vao);
          gl.deleteBuffer(part.vb);
          gl.deleteBuffer(part.ib);
          if (part.weights) gl.deleteBuffer(part.weights);
          part.bytes = 0;
        }
      }
    };
  }

  // studio/render/webgl/decode-guide.js
  function decodeGuide(bytes, size3, samples, wantDepth, wantKinds) {
    const side = size3 * samples;
    const mid = samples >> 1;
    const depth = wantDepth ? new Float32Array(size3 * size3) : void 0;
    if (depth) for (let y = 0; y < size3; y++) for (let x = 0; x < size3; x++) {
      const i = (((size3 - 1 - y) * samples + mid) * side + x * samples + mid) * 4;
      depth[y * size3 + x] = bytes[i + 3] ? (bytes[i] * 256 + bytes[i + 1] - 32768) / 16 : NaN;
    }
    const kinds = wantKinds ? new Uint8Array(side * side) : void 0;
    if (kinds) for (let y = 0; y < side; y++) {
      const start = (side - 1 - y) * side * 4 + 2;
      const row = y * side;
      for (let x = 0; x < side; x++) kinds[row + x] = bytes[start + x * 4];
    }
    return { depth, kinds };
  }

  // studio/render/webgl/guide-target.js
  function guideTarget(gl, canvas, renderGuide) {
    let guide, guideReadback;
    function bind(size3) {
      guide ??= { buffer: gl.createFramebuffer(), color: gl.createRenderbuffer(), z: gl.createRenderbuffer() };
      gl.bindFramebuffer(gl.FRAMEBUFFER, guide.buffer);
      if (guide.size === size3) return;
      for (const [target2, format, attachment] of [
        [guide.color, gl.RGBA8, gl.COLOR_ATTACHMENT0],
        [guide.z, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]
      ]) {
        gl.bindRenderbuffer(gl.RENDERBUFFER, target2);
        gl.renderbufferStorage(gl.RENDERBUFFER, format, size3, size3);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, attachment, gl.RENDERBUFFER, target2);
      }
      gl.bindRenderbuffer(gl.RENDERBUFFER, null);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error("Brak bufora głębi FX");
      guide.size = size3;
      guide.bytes = new Uint8Array(size3 * size3 * 4);
    }
    function read(person, state, size3, samples = 1, { depth: wantDepth = true, kinds: wantKinds = true } = {}) {
      try {
        const side = size3 * samples;
        if (!guideReadback || guideReadback.state !== state || guideReadback.person !== person || guideReadback.side !== side) {
          guideReadback = void 0;
          bind(side);
          renderGuide(person, state, side);
          gl.readPixels(0, 0, side, side, gl.RGBA, gl.UNSIGNED_BYTE, guide.bytes);
          guideReadback = { person, state, side };
        }
        return decodeGuide(guide.bytes, size3, samples, wantDepth, wantKinds);
      } finally {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
    }
    return {
      read,
      invalidate() {
        guideReadback = void 0;
      },
      memoryUsage() {
        const pixels = (guide?.size ?? 0) ** 2;
        return { guideColor: pixels * 4, guideDepth: pixels * 3, cpuReadback: guide?.bytes.byteLength ?? 0 };
      },
      dispose() {
        if (guide) {
          gl.deleteFramebuffer(guide.buffer);
          gl.deleteRenderbuffer(guide.color);
          gl.deleteRenderbuffer(guide.z);
        }
        guide = guideReadback = void 0;
      }
    };
  }

  // studio/render/webgl/shaders.js
  var vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in float surface;
layout(location=3) in float flexibility;
uniform vec2 hairSwing;
uniform vec3 angles;
uniform vec3 key;
uniform vec3 camera;
uniform vec3 skinGrid;
out float restY;
uniform float heightOffset;
uniform bool shadowPass;
out vec3 world, n, projected, local;
flat out int kind;
mat2 turn(float a) { return mat2(cos(a),-sin(a),sin(a),cos(a)); }
vec3 rotate(vec3 v) {
  v.yz=turn(angles.y)*v.yz;
  v.xz=turn(angles.x)*v.xz;
  v.xy=turn(angles.z)*v.xy;
  return v;
}
void main() {
  vec3 source=position, direction=normal;
  if(flexibility>0.) {
    // Keep roots static, attenuate at temples and shoulders. The same
    // transformation is used for both visible and shadow geometry.
    float w=flexibility*(.2+.8*smoothstep(260.,360.,source.y))*
      (1.-smoothstep(484.,545.,source.y));
    mat2 horizontal=turn(w*hairSwing.x);
    mat2 vertical=turn(w*hairSwing.y);
    source.xz=vec2(200.,-10.)+horizontal*(source.xz-vec2(200.,-10.));
    source.yz=vec2(340.,-10.)+vertical*(source.yz-vec2(340.,-10.));
    direction.xz=horizontal*direction.xz;
    direction.yz=vertical*direction.yz;
  }
  vec3 p=rotate(source-vec3(200.,418.,0.))+vec3(0.,418.+heightOffset,0.);
  if(flexibility>0. && p.y>490.) {
    // Conservatively bend distal locks away from the collar ring (y=526)
    // after pitch, yaw and roll. The shoulders slope down with radius.
    float limit=511.+.27*max(length(p.xz)-102.,0.);
    float d=p.y-limit;
    float bend=max(d,0.)+pow(max(12.-abs(d),0.),2.)/48.;
    p.y-=bend;
    p.xz+=normalize(p.xz+vec2(.001,0.))*bend*.36;
  }
  n=rotate(direction);
  kind=int(surface);
  local=position;
  // The head grid keeps its vertex IDs as the mandible moves. A row is
  // constant in rest-space Y, and the hinge leaves X unchanged.
  restY=skinGrid.y+float(gl_VertexID/int(skinGrid.x))*skinGrid.z;
  world=p;
  vec3 h=normalize(cross(vec3(0.,1.,0.),key));
  vec3 v=cross(key,h);
  vec3 q=p-vec3(0.,400.,0.);
  projected=vec3(dot(h,q),dot(v,q),-dot(key,q))/vec3(520.,520.,680.);
  float w=1.-p.z/camera.z;
  gl_Position=shadowPass?vec4(projected,1.):vec4(p.x/camera.y,(camera.x-p.y)/camera.y,-p.z/900.,w);
}`;
  var aperture = `
uniform int part;
uniform vec4 lips;
uniform vec4 lipEdge[${LIP_SEGMENTS + 1}];
in vec3 local;
vec4 lipAt(float x) {
  float i=clamp(.5+(x-200.)/(2.*lips.x),0.,1.)*float(${LIP_SEGMENTS});
  int k=min(int(i),${LIP_SEGMENTS - 1});
  return mix(lipEdge[k],lipEdge[k+1],i-float(k));
}
bool oralOpening(){
  if(part!=1 || local.z<=45. || abs(local.x-200.)>=lips.x || lips.z-lips.y<.5) return false;
  vec2 edge=lipAt(local.x).xy;
  return local.y>edge.x && local.y<edge.y;
}
`;
  var fragment = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
uniform sampler2DShadow shadowMap;
uniform vec3 key;
uniform vec3 camera;
uniform vec3 pigments[${materials.length}];
uniform float fill;
uniform bool clay, shadows;
uniform vec4 eyeCenters;
uniform vec4 gaze;
uniform vec4 eyelid[17];
uniform float eyeWidth;
uniform vec4 noseTip;
uniform int beard, outfit, hatStyle;
${aperture}
uniform float seed;
uniform bool freckles;
in float restY;
in vec3 world, n, projected;
flat in int kind;
out vec4 outColor;
float hash2(vec2 uv) {
  vec3 p=fract(vec3(uv.xyx)*vec3(.1031,.1030,.0973)+seed);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float valueNoise(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),
             mix(hash2(i+vec2(0.,1.)),hash2(i+1.),f.x),f.y)-.5;
}
float visibility(float cosine) {
  vec3 p=projected*.5+.5;
  if(!shadows || any(lessThan(p,vec3(0.))) || any(greaterThan(p,vec3(1.)))) return 1.;
  float lit=0.;
  float bias=.0008+.0025*(1.-cosine);
  for(int x=-2;x<=2;x++) for(int y=-2;y<=2;y++){
    lit+=texture(shadowMap,vec3(p.xy+vec2(x,y)*.00115,p.z-bias));
  }
  return lit/25.;
}
void main(){
  if(oralOpening()) discard;
  vec3 V=normalize(vec3(0.,camera.x,camera.z)-world);
  vec3 N=normalize(n+vec3(0.,0.,.000001));
  if(dot(N,V)<0.) N=-N;
  float ndl=dot(N,key);
  float exposed=visibility(max(0.,ndl));
  float wrapped=max(0.,(ndl+.105)/1.105);
  float diff=wrapped*(.10+.90*exposed);
  float sky=.5-.5*N.y;
  vec3 albedo=pigments[kind];
  vec3 ambient=vec3(.76,.87,1.)*fill*(.52+.58*sky);
  vec3 direct=vec3(1.075,1.035,.985)*diff;
  vec3 bounce=vec3(.115,.076,.056)*max(0.,N.y);
  float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
  vec3 rimLight=normalize(vec3(-key.x,-.4,-.54));
  float rim=max(dot(N,rimLight),0.)*fresnel;
  vec3 H=normalize(V+key);
  bool eye=kind==${ids.sclera} || kind==${ids.iris} || kind==${ids.pupil};
  float gloss=clay ? .034 : eye ? .06 : kind==${ids.fabric} ? .014 : kind==${ids.hair} ? .035 : .043;
  float spec=clamp(dot(H,N),0.,1.);
  float shine=pow(spec,clay ? 27. : eye ? 105. : 36.)*gloss*exposed;
  // Fade fine detail before the projected samples become subpixel.
  float detail=1.-smoothstep(.85,3.8,length(fwidth(local)));
  vec2 center=local.x<200.?eyeCenters.xy:eyeCenters.zw;
  vec2 delta=local.xy-center;
  if(kind==${ids.skin} && part==0) {
    // Limit indirect sky light at the junction between jaw and throat.
    ambient*=.58+.42*smoothstep(435.,548.,local.y);
  }
  if(kind==${ids.skin} && !clay) {
    // Broaden the red response at grazing incidence. This approximates a
    // warm terminator without extending the cast-shadow visibility test.
    float wrap=max(0.,(ndl+.42)/1.42)-wrapped;
    direct+=vec3(.39,.119,.065)*wrap*(.29+.71*exposed);
    // Approximate soft red spill at a cast-shadow boundary and diffuse
    // skylight in the half-tone. Retain the silhouette of the nose shadow.
    float penumbra=4.*exposed*(1.-exposed)*max(ndl,0.);
    direct+=vec3(.105,.058,.042)*penumbra;
    ambient+=vec3(.063,.056,.055)*(1.-.52*diff)*sqrt(fill);
    shine*=.46;
  }
  if(kind==${ids.skin} && part!=0 && local.z>-32.) {
    vec2 d=(delta-vec2(0.,-4.))/vec2(37.,20.);
    float socket=exp(-dot(d,d));
    albedo*=1.-.24*socket;
    if(!clay) {
      float front=smoothstep(-32.,35.,local.z);
      float ear=part==2?smoothstep(103.,126.,abs(local.x-200.)):0.;
      vec2 c=(delta-vec2(sign(local.x-200.)*10.,46.))/vec2(47.,32.);
      float flush=front*exp(-dot(c,c));
      vec2 nose=(local.xy-noseTip.xy)/vec2(22.*noseTip.z,20.);
      float tip=exp(-dot(nose,nose));
      vec2 bridge=(local.xy-noseTip.xy+vec2(0.,34.))/vec2(17.,41.);
      vec2 forehead=(local.xy-vec2(200.,250.))/vec2(74.,49.);
      float oil=clamp(tip+.57*exp(-dot(bridge,bridge))+.52*exp(-dot(forehead,forehead)),0.,1.);
      // Use undeformed rows for the face. Avoid a hard left/right boundary
      // in the noise at the nose and avoid a screen-space grain overlay.
      vec2 uv=vec2(local.x+.21*local.z,part==1?restY:local.y);
      float mottling=valueNoise(uv*.088);
      float pores=(hash2(floor(uv*1.26))-.5)*detail;
      // Cool the thin skin under the eyes and warm the malar ridge.
      vec2 trough=(delta-vec2(0.,15.))/vec2(27.,9.);
      albedo*=1.-vec3(.118,.108,.045)*exp(-dot(trough,trough))*front;
      float blood=.64*flush+.67*tip+.93*ear+.45*socket;
      albedo*=vec3(.995,1.01,1.025)+blood*vec3(.072,-.132,-.068)
        +mottling*vec3(.037,.068,.071)+pores*.059;
      vec2 underLip=(local.xy-vec2(200.,lips.z+13.))/vec2(30.,9.);
      albedo*=1.-.105*exp(-dot(underLip,underLip));
      // A broad skin lobe and tighter, wetter reflection over the T-zone.
      float polish=clamp(oil+.12*mottling+.11*pores,0.,1.);
      float highlight=.019*pow(spec,14.)+(.012+.054*polish)*pow(spec,40.+55.*polish);
      shine=mix(shine,highlight*exposed*(1.+pores*.33),front);
      float thin=.76*ear+.38*tip;
      bounce+=vec3(.145,.029,.015)*thin*smoothstep(-.05,.82,-ndl)*(.45+.55*exposed);
      if(freckles && flush>.05) {
        vec2 uv=local.xy/7.;
        vec2 cell=floor(uv);
        float density=hash2(cell);
        vec2 spot=vec2(hash2(cell+17.),hash2(cell+32.))*.54+.23;
        float d=distance(fract(uv),spot);
        albedo*=1.-.33*(1.-smoothstep(.055,.25,d))*smoothstep(.46,.78,density)*flush;
      }
      if(beard>0 && part==1 && restY>290.) {
        float sx=local.x-200., x=abs(sx), y=local.y;
        // Signed distance to the external vermilion band in posed space.
        // Outside each corner the clamped end sample gives a rounded margin.
        vec4 rim=lipAt(local.x);
        float above=rim.z-y,below=y-rim.w;
        float clearance=length(max(vec2(x-lips.x,max(above,below)),vec2(0.)));
        float margin=smoothstep(.8,4.2,clearance);
        // Use angular distance around the jaw so stubble does not stretch
        // into horizontal stripes when viewed from the side.
        vec2 uv=vec2(128.*atan(sx,max(1.,local.z+28.)),restY);
        float patchiness=valueNoise(uv*.047);
        float tuft=valueNoise(uv*.194);
        float fleck=hash2(floor(mat2(.83,.56,-.56,.83)*uv*1.17))-.5;
        float irregular=patchiness*14.+tuft*6.+fleck*3.;
        float edge=437.-.0045*x*x-.000000106*x*x*x*x;
        float jaw=smoothstep(-14.,14.,restY-edge+irregular);
        // Thin out below the lip, preserving a small tuft at the midline.
        float hollow=smoothstep(6.,21.,x)*(1.-smoothstep(26.,52.,x));
        jaw*=1.-.77*hollow*(1.-smoothstep(1.,22.,below));
        if(beard==2) {
          float taper=1.-smoothstep(428.,485.,restY);
          jaw*=1.-smoothstep(19.,44.,x-18.*taper+irregular*.65);
        }
        // A short paired moustache follows the upper vermilion. The nasal
        // exclusion also limits cheek hair on wide vowels and raised smiles.
        float nasal=abs(local.x-noseTip.x)/noseTip.z;
        float base=19.*noseTip.w-7.*smoothstep(15.,29.,nasal);
        float guard=max(y-noseTip.y-base,nasal-26.);
        float moustache=smoothstep(0.,3.2,above)*
          (1.-smoothstep(11.,23.,above+irregular*.46))*
          (1.-smoothstep(.65,1.13,x/max(23.,lips.x)+tuft*.08))*
          (.69+.31*smoothstep(0.,8.,x));
        float sideburn=smoothstep(92.,120.,x)*smoothstep(300.,331.,restY);
        if(beard!=2) jaw=max(jaw,sideburn);
        float coverage=max(moustache,jaw)*margin*smoothstep(0.,3.5,guard+tuft*1.6)*
          smoothstep(-30.,7.,local.z)*smoothstep(290.,340.,restY);
        float density=beard==3?.38:beard==2?.87:.93;
        float alpha=coverage*clamp(density*(1.+.26*patchiness+.27*tuft+.25*fleck),0.,1.);
        vec3 pigment=pigments[${ids.hair}]*(1.+.28*tuft+.49*fleck);
        albedo=mix(albedo,pigment,alpha);
        shine*=1.-.66*alpha;
      }
    }
  }
  if(kind==${ids.nostril} && !clay) {
    // Invert the tilted nasal opening parameterization from addFeatures.
    // The thin alar rim merges with the surrounding skin at the perimeter.
    vec2 p=(local.xy-noseTip.xy)/noseTip.zw;
    float u=(abs(p.x)-12.)/6.6;
    float v=(p.y-14.+1.4*u)/3.1;
    float edge=smoothstep(.48,1.,length(vec2(u,v)));
    albedo=mix(albedo,pigments[${ids.skin}]*vec3(1.,.86,.8),.87*edge);
    shine*=.06+.33*edge;
  }
  if((kind==${ids.upper}||kind==${ids.lower})&&!clay) {
    vec4 rim=lipAt(local.x);
    float travel=kind==${ids.upper}?(rim.x-local.y)/max(.1,rim.x-rim.z):(local.y-rim.y)/max(.1,rim.w-rim.y);
    float moist=1.-smoothstep(.22,.96,travel);
    float groove=valueNoise(vec2(local.x*.78,travel*1.7))*detail;
    albedo*=.99+.09*groove;
    albedo=mix(albedo,pigments[${ids.skin}],.36*smoothstep(.72,1.,travel));
    shine=(.017*pow(spec,20.)+(.02+.065*moist)*pow(spec,95.))*
      exposed*(kind==${ids.lower}?1.:.60)*(1.+groove*.48);
    float seam=abs(local.y-.5*(rim.x+rim.y));
    float contact=(1.-smoothstep(.15,2.1,seam))*(1.-smoothstep(.2,3.,rim.y-rim.x));
    albedo*=1.-.76*contact;
    shine*=1.-contact;
  }
  if(kind==${ids.brow}&&!clay) {
    float fiber=valueNoise(vec2(local.x+sign(local.x-200.)*local.y*.57,local.y*.21));
    albedo*=1.+.41*fiber*detail;
    shine*=.39;
  }
  if(kind==${ids.crease}&&!clay) {
    // Crease strips include the upper lash line and the softer lid fold.
    float fold=1.-smoothstep(-17.,-10.,delta.y);
    albedo=mix(albedo,pigments[${ids.skin}],.085+.30*fold);
    shine*=.28;
  }
  if(kind==${ids.teeth} && !clay) {
    float x=abs(local.x-200.);
    vec4 gum=lipAt(local.x);
    float cavity=min(local.y-gum.x,gum.y-local.y);
    albedo*=.94*(1.-.47*smoothstep(12.,38.,x))*(.48+.52*smoothstep(0.,6.,cavity));
    shine*=.36;
  }
  if(kind==${ids.fabric} && !clay) {
    float seamY=local.y-.083*local.z+.00018*(local.x-200.)*(local.x-200.);
    if(outfit==1) albedo=mix(albedo,pigments[${ids.trim}],smoothstep(.39,.55,cos(seamY*.156)));
    if(outfit==2) albedo*=1.-.45*(1.-smoothstep(1.7,3.8,abs(local.x-200.)));
    if(outfit==3) albedo*=.92+.045*cos(local.x*.85+3.*sin(local.y*.045));
    albedo*=.975+.05*hash2(floor(local.xy*.85));
  }
  if(kind==${ids.hat} && !clay) {
    albedo*=.97+.06*hash2(floor(local.xy*1.1));
    float a=atan(local.x-200.,local.z+9.);
    if(hatStyle==1) albedo*=1.-.72*smoothstep(169.,172.,local.y)*(1.-smoothstep(198.,200.,local.y));
    if(hatStyle==2) albedo*=.91+.12*sin(89.*a+sin(local.y*.08));
    if(hatStyle==3&&local.y<206.) albedo*=1.-.31*pow(abs(cos(a*3.)),240.);
    if(hatStyle==4) albedo*=1.-.32*smoothstep(157.,159.,local.y)*(1.-smoothstep(178.,180.,local.y));
  }
  if(kind==${ids.hair} && !clay) {
    // Break up highlights at two scales without a repeating comb pattern.
    vec2 uv=local.xy+local.z*vec2(.51,-.24);
    float clump=valueNoise(uv*.052);
    float strand=valueNoise(vec2(uv.x*.57+clump*3.,uv.y*.095));
    albedo*=1.+.30*clump+.23*strand*detail;
    shine=(.009*pow(spec,11.)+.022*pow(spec,52.))*exposed*
      (1.+.32*clump+.42*strand*detail);
    rim*=.67;
  }
  if(eye && !clay) {
    vec2 offset=local.x<200.?gaze.xy:gaze.zw;
    vec2 iris=delta-offset;
    float r=length(iris);
    float lateral=clamp(delta.x*sign(local.x-200.)/eyeWidth,-1.,1.);
    float index=(lateral+1.)*8.;
    int j=min(15,int(index));
    vec4 bounds=mix(eyelid[j],eyelid[j+1],index-float(j));
    vec2 opening=local.x<200.?bounds.xy:bounds.zw;
    float contact=smoothstep(-1.,9.,local.y-opening.x);
    float meniscus=1.-smoothstep(0.,1.4,abs(opening.y-local.y));
    if(kind==${ids.sclera}) {
      float corner=smoothstep(.33,1.,abs(lateral));
      albedo*=mix(vec3(.94,.97,1.),vec3(.8,.66,.61),corner);
    }
    if(kind==${ids.iris}) {
      vec2 ray=iris/max(.1,r);
      float fibers=valueNoise(ray*17.+r*.12);
      albedo*=(.84+.42*fibers*detail+.37*smoothstep(-5.,8.,iris.y))*
        (1.-.47*smoothstep(9.,12.4,r));
      albedo*=1.-.25*(1.-smoothstep(6.,7.8,r));
    }
    albedo*=.54+.43*contact;
    vec2 spot=iris-vec2(5.5*key.x,4.5*key.y-1.45);
    float d2=dot(spot,spot);
    shine=(.035*pow(spec,52.)+.14*pow(spec,410.))*exposed;
    shine+=(.36+.64*exposed)*(.76*exp(-d2*.25)+.06*exp(-d2*.045));
    shine*=.44+.56*contact;
    shine+=.11*meniscus*contact*exposed*(1.-abs(lateral));
    rim*=.32;
  }
  vec3 color=albedo*(ambient+direct+bounce)+vec3(shine)+vec3(.37,.45,.53)*rim*.44;
  if(!clay && kind==${ids.skin}) {
    // Scale all channels together at the shoulder to preserve skin hue.
    float peak=max(color.r,max(color.g,color.b));
    float high=max(0.,peak-.76);
    color*=(peak-high+high/(1.+high/.24))/max(peak,.00001);
  }
  // The drawing buffer expects display-referred sRGB.
  color=max(color,vec3(0.));
  outColor=vec4(mix(12.92*color,1.055*pow(color,vec3(1./2.4))-.055,
    greaterThan(color,vec3(.0031308))),1.);
}`;

  // studio/render/webgl/portrait-programs.js
  function portraitPrograms(gl) {
    function program(frag) {
      const p = gl.createProgram();
      for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, frag]]) {
        const s = gl.createShader(kind);
        gl.shaderSource(s, source);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
        gl.deleteShader(s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      const loc = {};
      loc.skinGrid = gl.getUniformLocation(p, "skinGrid");
      for (const key of ["hairSwing", "angles", "key", "camera", "heightOffset", "shadowPass", "pigments[0]", "fill", "clay", "shadows", "eyeCenters", "eyelid[0]", "eyeWidth", "gaze", "part", "lips", "lipEdge[0]", "noseTip", "seed", "outfit", "hatStyle", "beard", "freckles"])
        loc[key] = gl.getUniformLocation(p, key);
      return { p, loc };
    }
    const main = program(fragment);
    const depth = program(`#version 300 es
precision highp float;
${aperture}
in vec3 world;
flat in int kind;
out vec4 packedZ;
void main(){
  if(oralOpening()) discard;
  // The shadow target ignores color. For the camera pass, record the
  // winning fragment's linear Z in sixteenths of a model unit.
  float z=floor(world.z*16.+32768.5);
  packedZ=vec4(floor(z/256.),mod(z,256.),float(kind),255.)/255.;
}`);
    return { main, depth };
  }

  // studio/render/webgl/material-colors.js
  function materialColors(person, clay = false) {
    const colors3 = {
      skin: person.skin,
      sclera: "#d5cec2",
      iris: person.irisColor,
      pupil: "#211a1b",
      brow: person.hairColor,
      crease: "#55322c",
      wet: "#b97768",
      fabric: person.top,
      trim: person.accent,
      upper: "#96564d",
      lower: "#bf776b",
      mouth: "#391d25",
      teeth: "#eee4d3",
      tongue: "#a85b5f",
      hair: person.hairColor,
      frame: spectacleFit(person).ink,
      hat: person.hatColor,
      nostril: "#52332e"
    };
    return materials.map((name) => {
      const hex = clay ? ["nostril", "mouth"].includes(name) ? "#706d69" : "#c4c0b9" : colors3[name] || "#8f7461";
      return hex.slice(1).match(/../g).map((channel, i) => {
        const tone = parseInt(channel, 16) / 255;
        return !clay && (name === "upper" || name === "lower") ? tone * 0.62 + parseInt(person.skin.slice(1 + i * 2, 3 + i * 2), 16) / 255 * 0.38 : tone;
      });
    });
  }

  // studio/render/webgl/sculpt-render.js
  var palette2 = (person, clay) => materialColors(person, clay).flat().map(decode);
  function renderer(canvas) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, preserveDrawingBuffer: true });
    if (!gl) throw Error("Ta próba wymaga WebGL 2.");
    const { main, depth } = portraitPrograms(gl);
    let shadowTarget;
    function shadowBuffer() {
      if (shadowTarget) return shadowTarget;
      const map = gl.createTexture(), buffer = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, map);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1024, 1024);
      for (const [key, value] of [
        [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
        [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
      ]) gl.texParameteri(gl.TEXTURE_2D, key, value);
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
      gl.drawBuffers([gl.NONE]);
      gl.readBuffer(gl.NONE);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error("Brak bufora cieni");
      shadowTarget = { map, buffer };
      return shadowTarget;
    }
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    const meshes = meshBuffers(gl);
    const { parts } = meshes;
    const radians = Math.PI / 180;
    const guide = guideTarget(gl, canvas, renderPass);
    function upload(index, mesh) {
      guide.invalidate();
      meshes.upload(index, mesh);
    }
    function draw(person, state) {
      guide.invalidate();
      renderPass(person, state);
    }
    function renderPass(person, state, guideSize = 0) {
      const { yaw, pitch, roll, body, azimuth, elevation, clay, fill, shadows, crop, nod, breath, hair: hair3 } = state;
      const key = lightVector(azimuth, elevation);
      const pigments = palette2(person, clay);
      const beardStyle = state.beard === "auto" ? hair3 ? person.beard : null : state.beard;
      const camera = cameraParameters(crop, state.distance);
      const target2 = !guideSize && shadows ? shadowBuffer() : null;
      for (const pass of guideSize ? [depth] : shadows ? [depth, main] : [main]) {
        const shadow = pass === depth && !guideSize;
        const { p, loc } = pass;
        gl.useProgram(p);
        if (!guideSize) gl.bindFramebuffer(gl.FRAMEBUFFER, shadow ? target2.buffer : null);
        gl.bindTexture(gl.TEXTURE_2D, shadow ? null : target2?.map ?? null);
        gl.viewport(0, 0, shadow ? 1024 : guideSize || canvas.width, shadow ? 1024 : guideSize || canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform2fv(loc.hairSwing, state.hairSwing ?? [0, 0]);
        gl.uniform3fv(loc.key, key);
        gl.uniform3fv(loc.camera, camera);
        gl.uniform3fv(loc.skinGrid, parts[1].grid);
        gl.uniform1i(loc.shadowPass, shadow);
        gl.uniform3fv(loc["pigments[0]"], pigments);
        gl.uniform1f(loc.fill, fill);
        gl.uniform1i(loc.clay, clay);
        gl.uniform1i(loc.shadows, shadows);
        gl.uniform4fv(loc.eyeCenters, state.eyeCenters);
        gl.uniform4fv(loc.gaze, state.gaze);
        gl.uniform4fv(loc["eyelid[0]"], state.lids);
        gl.uniform1f(loc.eyeWidth, state.eyeWidth);
        gl.uniform4fv(loc.lips, state.lips);
        gl.uniform4fv(loc["lipEdge[0]"], state.edges);
        gl.uniform4fv(loc.noseTip, state.noseTip);
        gl.uniform1i(loc.beard, { beard: 1, goatee: 2, stubble: 3 }[beardStyle] ?? 0);
        gl.uniform1i(loc.hatStyle, { fedora: 1, beanie: 2, cap: 3, bucket: 4 }[person.hat] ?? 0);
        gl.uniform1i(loc.outfit, outfits[person.outfit]?.shading ?? 0);
        gl.uniform1i(loc.freckles, person.appearance?.freckles ?? person.face.miscLine?.id === "freckles1");
        gl.uniform1f(loc.seed, person.identity.phase);
        if (shadow) {
          gl.enable(gl.POLYGON_OFFSET_FILL);
          gl.polygonOffset(1.45, 1);
        } else gl.disable(gl.POLYGON_OFFSET_FILL);
        for (let i = 0; i < parts.length; i++) {
          const part = parts[i];
          if (!part.count || i === 3 && !hair3 || i === 4 && !state.extras) continue;
          gl.uniform1i(loc.part, i);
          gl.uniform3f(loc.angles, (i ? yaw : body) * radians, i ? pitch * radians : 0, i ? roll * radians : 0);
          gl.uniform1f(loc.heightOffset, i ? nod : breath);
          gl.bindVertexArray(part.vao);
          gl.drawElements(gl.TRIANGLES, part.count, gl.UNSIGNED_INT, 0);
        }
      }
    }
    function memoryUsage() {
      return {
        meshBuffers: meshes.byteLength(),
        ...guide.memoryUsage(),
        shadowDepth: shadowTarget ? 1024 * 1024 * 3 : 0
      };
    }
    let disposed = false;
    function dispose() {
      if (disposed) return;
      disposed = true;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.useProgram(null);
      meshes.dispose();
      guide.dispose();
      if (shadowTarget) {
        gl.deleteFramebuffer(shadowTarget.buffer);
        gl.deleteTexture(shadowTarget.map);
      }
      shadowTarget = void 0;
      gl.deleteProgram(main.p);
      gl.deleteProgram(depth.p);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
    return { upload, draw, readGuide: guide.read, memoryUsage, dispose };
  }

  // studio/render/webgl/sculpt-scene.js
  var defaultView = Object.freeze({
    yaw: 0,
    pitch: 0,
    roll: 0,
    body: 0,
    crop: 0,
    distance: 2900,
    ...lightAngles(LIGHTS.window),
    shadows: true,
    hair: true,
    extras: true,
    beard: "auto",
    clay: false
  });
  function webglTarget(canvas, { onRebuild } = {}) {
    const gpu = renderer(canvas);
    const prepare2 = portraitGeometry(gpu.upload, onRebuild);
    const edges = new Float32Array(4 * (LIP_SEGMENTS + 1));
    const lids = new Float32Array(17 * 4);
    let person, lastState;
    const draw = ({ person: source, pose }, view = {}) => {
      const state = { ...defaultView, hairSwing: pose.hairSwing, ...view };
      const geometry = prepare2(source, pose, state);
      const { head, orbits, contours: contours2 } = geometry;
      person = geometry.person;
      state.nod = pose.nod ?? 0;
      state.breath = pose.breath ?? 0;
      state.eyeCenters = head.eyes.flatMap((eye2) => [eye2.x, eye2.y]);
      state.lids = lids;
      state.gaze = orbits.flatMap((orbit, index) => {
        state.eyeWidth = orbit.width;
        for (let i = 0; i <= 16; i++) lids.set(orbit.bounds(i / 8 - 1), 4 * i + index * 2);
        return orbit.offset;
      });
      const { lip, offset, half, bounds: bounds2 } = contours2;
      state.noseTip = [head.nose.x, head.nose.y, head.nose.width, head.nose.length];
      for (let i = 0; i <= LIP_SEGMENTS; i++) {
        const { top, bottom, upper: upper3, lower: lower3 } = bounds2(i / LIP_SEGMENTS);
        edges[i * 4] = top;
        edges[i * 4 + 1] = bottom;
        edges[i * 4 + 2] = top - upper3;
        edges[i * 4 + 3] = bottom + lower3;
      }
      state.edges = edges;
      state.lips = [half, edges[LIP_SEGMENTS * 2], edges[LIP_SEGMENTS * 2 + 1], (lip.left + lip.right) * 0.5 + offset];
      [state.yaw, state.pitch, state.roll] = headAngles(state, pose);
      gpu.draw(person, state);
      lastState = state;
    };
    draw.readGuide = (size3, samples, planes) => gpu.readGuide(person, lastState, size3, samples, planes);
    draw.readDepth = (size3) => draw.readGuide(size3, 1, { kinds: false }).depth;
    draw.memoryUsage = gpu.memoryUsage;
    draw.dispose = gpu.dispose;
    return draw;
  }

  // studio/render/portrait-source.js
  async function vectorKinds(snapshot, side) {
    const image = await svgImage(snapshot);
    const ctx = surface(side).getContext("2d", { willReadFrequently: true });
    ctx.drawImage(image, 0, 0, side, side);
    const data = ctx.getImageData(0, 0, side, side).data;
    const kinds = new Uint8Array(side * side);
    for (let i = 0; i < kinds.length; i++) kinds[i] = Math.round(data[i * 4 + 2] / 12);
    return kinds;
  }
  function portraitSource(draw, canvas, size3, samples, { guided, depth }) {
    if (canvas) {
      const guide = guided || depth ? draw.readGuide(size3, samples, { depth, kinds: guided }) : null;
      return { source: canvas, kinds: guide?.kinds, depth: guide?.depth };
    }
    const side = size3 * samples;
    return Promise.all([svgImage(draw.snapshot(800)), guided ? vectorKinds(draw.guide(side), side) : null]).then(([source, kinds]) => ({ source, kinds }));
  }

  // studio/render/portrait-tile.js
  var tileRegions = /* @__PURE__ */ new WeakMap();
  function processPortraitTile({ source, kinds, depth }, size3, samples, fx, guided, anchor, baseline) {
    const tile = raster(source, size3);
    const context = tile.getContext("2d");
    const pixels = context.getImageData(0, 0, size3, size3);
    const features = guided ? featureMap2(kinds, size3, samples) : null;
    const raw = baseline || anchor ? pixels.data.slice() : null;
    processPixels2(pixels, fx, depth, features);
    if (baseline) return { raw, printed: pixels.data, parts: features.regions };
    if (anchor) stabilize2(raw, pixels.data, features.regions, anchor, fx.stability, size3);
    context.putImageData(pixels, 0, 0);
    if (features) tileRegions.set(tile, features.regions);
    return tile;
  }

  // studio/render/post-portrait.js
  function capture(draw, canvas, size3, fx, reference = null, baseline = false) {
    const guided = fx.features > 0 || fx.stability > 0;
    const samples = guided ? sampleCount(size3) : 1;
    const source = portraitSource(draw, canvas, size3, samples, { guided, depth: Boolean(fx.depth && fx.edges) });
    const finish = (pixels, anchor) => processPortraitTile(pixels, size3, samples, fx, guided, anchor, baseline);
    if (canvas) return finish(source, reference);
    return Promise.all([source, reference]).then(([pixels, anchor]) => finish(pixels, anchor));
  }
  var references = /* @__PURE__ */ new WeakMap();
  function printKey(size3, fx) {
    const entries = Object.keys(fx).sort().map((key) => [key, fx[key]]);
    return JSON.stringify([size3, entries]);
  }
  function drawPortrait(draw, canvas, frame3, view, options2, crop) {
    function paint(sample, settings) {
      const svg = draw(sample, settings);
      if (svg && crop) svg.setAttribute("viewBox", crop);
      return svg;
    }
    if (options2?.fx.stability > 0) {
      const { size: size3, fx } = options2, { person } = frame3;
      const { playing, hairSwing: hairSwing2, ...fixed } = view;
      const print = printKey(size3, fx);
      const key = JSON.stringify([print, crop, fixed]);
      const cached = references.get(draw);
      if (cached?.person !== person || cached.key !== key) {
        paint({ person, pose: samplePerformance(person) }, fixed);
        const image = capture(draw, canvas, size3, fx, null, true);
        const reference = { person, key, print, image };
        references.set(draw, reference);
        if (!canvas) image.catch(() => {
          if (references.get(draw) === reference) references.delete(draw);
        });
      }
    } else references.delete(draw);
    return paint(frame3, view);
  }
  function portraitTile(draw, canvas, size3, fx) {
    const cached = fx.stability > 0 ? references.get(draw) : null;
    const anchor = cached && cached.print === printKey(size3, fx) ? cached.image : null;
    return capture(draw, canvas, size3, fx, anchor);
  }

  // studio/render/player-targets.js
  function frameView(renderer2, camera, style, playing) {
    if (renderer2 === "webgl") return { ...lightAngles(style.light), ...camera };
    return playing === void 0 ? { ...camera, style } : { ...camera, style, playing };
  }
  function mountPlayerTarget(renderer2, host, size3, camera) {
    let canvas;
    let target2;
    if (renderer2 === "webgl") {
      canvas = document.createElement("canvas");
      canvas.width = canvas.height = size3;
      canvas.style.cssText = "display:block;width:100%;height:auto";
      target2 = webglTarget(canvas);
      host.replaceChildren(canvas);
    } else {
      target2 = svgTarget(host);
    }
    return {
      draw(frame3, style, playing = false) {
        target2(frame3, frameView(renderer2, camera, style, playing));
      },
      snapshot() {
        return canvas ? canvas.toDataURL("image/png") : target2.snapshot();
      },
      tile(frame3, style, meta) {
        const { size: size4, fx } = meta;
        if (Object.keys(fx).length) {
          drawPortrait(target2, canvas, frame3, frameView(renderer2, camera, style), meta);
          return portraitTile(target2, canvas, size4, fx);
        }
        target2(frame3, frameView(renderer2, camera, style, false));
        return canvas ? raster(canvas, size4) : svgRaster(target2.snapshot(size4), size4);
      },
      dispose() {
        target2.dispose?.();
      }
    };
  }

  // studio/core/pixel/post-profiles.js
  var fxProfiles = {
    vga: {
      name: "VGA ’92",
      size: 128,
      hint: "Przygodówka PC. Ciepła skóra i delikatny raster w półcieniach.",
      fx: { palette: "vga", dither: "bayer", amount: 70, contrast: 9, saturation: 12, edges: 75, depth: true, alpha: 128, stability: 80, features: 62 }
    },
    amiga: {
      name: "Amiga ’91",
      size: 96,
      hint: "16 kolorów. Miedziane światło, fioletowe cienie i wyraźna kratka.",
      fx: { palette: "amiga", dither: "bayer2", amount: 96, contrast: 13, saturation: 22, edges: 85, depth: true, alpha: 128, stability: 85, features: 78 }
    },
    psx: {
      name: "PSX ’95",
      size: 192,
      hint: "Kolor 15-bitowy. Macierz PSX 4 × 4 zostawia drobne ziarno na gładkich powierzchniach.",
      fx: { palette: "none", levels: 32, dither: "psx", amount: 100, contrast: 12, saturation: 14, edges: 28, depth: true, alpha: 128, stability: 45, features: 25 }
    },
    neon: {
      name: "Neon ’97",
      size: 128,
      hint: "Nocne światło. Róż i turkus ze stałym ziarnem bez regularnej siatki.",
      fx: { palette: "neon", dither: "blue", amount: 85, contrast: 14, saturation: 24, edges: 80, depth: true, alpha: 128, stability: 75, features: 67 }
    },
    lcd: {
      name: "LCD · 4 tony",
      size: 64,
      hint: "Cztery odcienie zieleni i mocne kontury na małym ekranie.",
      fx: { palette: "handheld", dither: "bayer", amount: 72, contrast: 20, saturation: -100, edges: 95, depth: true, alpha: 128, stability: 92, features: 95 }
    },
    ink: {
      name: "Tusz · 1 bit",
      size: 128,
      hint: "Dwa kolory. Atkinson daje mocne plamy tuszu. Najlepszy do pojedynczych klatek.",
      fx: { palette: "ink", dither: "atkinson", amount: 100, contrast: 8, saturation: -100, edges: 65, depth: true, alpha: 128, stability: 90, features: 84 }
    }
  };

  // studio/core/character/human-appearance.js
  function freezeTree(value) {
    if (value && typeof value === "object") {
      for (const child of Object.values(value)) freezeTree(child);
      Object.freeze(value);
    }
    return value;
  }
  function resolvePerson(person, id = person.id, actorIndex = person.actorIndex) {
    if (typeof id !== "string" || !id.trim()) throw new TypeError("Expected a stable actor id");
    if (!Number.isInteger(actorIndex) || actorIndex < 0) throw new RangeError("Invalid actor index");
    const identity = person.identity ?? identityFor(id);
    const hair3 = randomSource("hair3d/" + identity.phase);
    const hairPhase = hair3() * (2 * Math.PI);
    const partSide = hair3() > 0.5 ? 1 : -1;
    const { face, gender, build = "athletic", stature = "average", top = "#48667b" } = person;
    const appearance = {
      cut: person.cut ?? person.hair,
      partSide,
      hairPhase,
      beard: person.beard ?? null,
      glasses: person.glasses ?? null,
      hat: person.hat ?? null,
      freckles: face.miscLine?.id === "freckles1",
      build,
      stature,
      outfit: person.outfit ?? (gender === "female" ? build === "slim" ? "v" : "scoop" : "crew"),
      skin: person.skin ?? face.body?.color,
      hairColor: person.hairColor ?? face.hair?.color,
      irisColor: person.irisColor ?? "#50392d",
      hatColor: person.hatColor ?? top,
      top,
      accent: person.accent ?? "#c6b79f"
    };
    const resolved = { ...person, id, actorIndex, identity, appearance };
    resolved.anatomy = anatomyFor(resolved);
    return freezeTree(JSON.parse(JSON.stringify(resolved)));
  }

  // studio/core/character/npc-faces.json
  var npc_faces_default = [
    {
      fatness: 0.34,
      teamColors: [
        "#89bfd3",
        "#7a1319",
        "#07364f"
      ],
      hairBg: {
        id: "none"
      },
      body: {
        id: "body",
        color: "#f0c5a3",
        size: 0.96
      },
      jersey: {
        id: "baseball"
      },
      ear: {
        id: "ear1",
        size: 0.57
      },
      head: {
        id: "head17",
        shave: "rgba(0,0,0,0)"
      },
      eyeLine: {
        id: "none"
      },
      smileLine: {
        id: "none",
        size: 0.58
      },
      miscLine: {
        id: "none"
      },
      facialHair: {
        id: "none"
      },
      eye: {
        id: "eye13",
        angle: 1,
        size: 0.88
      },
      eyebrow: {
        id: "eyebrow1",
        angle: 2
      },
      hair: {
        id: "bald",
        color: "#272421",
        flip: true
      },
      mouth: {
        id: "mouth3",
        flip: false
      },
      nose: {
        id: "nose2",
        size: 0.9,
        flip: false
      },
      glasses: {
        id: "none"
      },
      accessories: {
        id: "none"
      }
    },
    {
      fatness: 0.42,
      teamColors: [
        "#89bfd3",
        "#7a1319",
        "#07364f"
      ],
      hairBg: {
        id: "none"
      },
      body: {
        id: "body4",
        color: "#fedac7",
        size: 0.91
      },
      jersey: {
        id: "baseball"
      },
      ear: {
        id: "ear2",
        size: 0.98
      },
      head: {
        id: "female1",
        shave: "rgba(0,0,0,0)"
      },
      eyeLine: {
        id: "none"
      },
      smileLine: {
        id: "none",
        size: 0.5
      },
      miscLine: {
        id: "freckles1"
      },
      facialHair: {
        id: "none"
      },
      eye: {
        id: "female7",
        angle: 0,
        size: 0.88
      },
      eyebrow: {
        id: "female10",
        angle: 3
      },
      hair: {
        id: "female4",
        color: "#272421",
        flip: true
      },
      mouth: {
        id: "smile3",
        flip: false
      },
      nose: {
        id: "nose2",
        size: 0.78,
        flip: false
      },
      glasses: {
        id: "none"
      },
      accessories: {
        id: "none"
      }
    },
    {
      fatness: 0.76,
      teamColors: [
        "#89bfd3",
        "#7a1319",
        "#07364f"
      ],
      hairBg: {
        id: "none"
      },
      body: {
        id: "body4",
        color: "#5c3937",
        size: 1.1
      },
      jersey: {
        id: "baseball"
      },
      ear: {
        id: "ear1",
        size: 1.18
      },
      head: {
        id: "head7",
        shave: "rgba(0,0,0,0)"
      },
      eyeLine: {
        id: "none"
      },
      smileLine: {
        id: "none",
        size: 1.66
      },
      miscLine: {
        id: "none"
      },
      facialHair: {
        id: "none"
      },
      eye: {
        id: "eye9",
        angle: 3,
        size: 0.88
      },
      eyebrow: {
        id: "eyebrow7",
        angle: -3
      },
      hair: {
        id: "afro2",
        color: "#272421",
        flip: true
      },
      mouth: {
        id: "mouth2",
        flip: true
      },
      nose: {
        id: "nose3",
        size: 1,
        flip: false
      },
      glasses: {
        id: "none"
      },
      accessories: {
        id: "none"
      }
    },
    {
      fatness: 0.28,
      teamColors: [
        "#89bfd3",
        "#7a1319",
        "#07364f"
      ],
      hairBg: {
        id: "none"
      },
      body: {
        id: "body",
        color: "#eab687",
        size: 0.86
      },
      jersey: {
        id: "baseball"
      },
      ear: {
        id: "ear1",
        size: 0.79
      },
      head: {
        id: "head13",
        shave: "rgba(0,0,0,0)"
      },
      eyeLine: {
        id: "none"
      },
      smileLine: {
        id: "none",
        size: 1.33
      },
      miscLine: {
        id: "freckles1"
      },
      facialHair: {
        id: "none"
      },
      eye: {
        id: "female6",
        angle: -1,
        size: 0.88
      },
      eyebrow: {
        id: "eyebrow20",
        angle: -2
      },
      hair: {
        id: "afro2",
        color: "#0f0902",
        flip: true
      },
      mouth: {
        id: "smile3",
        flip: false
      },
      nose: {
        id: "nose2",
        size: 0.75,
        flip: false
      },
      glasses: {
        id: "none"
      },
      accessories: {
        id: "none"
      }
    }
  ];

  // studio/core/character/portrait-people.js
  var cast = [
    { id: "Marek", name: "Marek", gender: "male", hair: "crop", hairColor: "#735337", skin: "#eab98f", top: "#48667b", build: "slim", stature: "tall" },
    { id: "Marta", name: "Marta", gender: "female", hair: "bob", hairColor: "#302320", skin: "#f6d2b4", top: "#873f43", build: "athletic", stature: "average" },
    { id: "Robert", name: "Robert", gender: "male", hair: "buzz", hairColor: "#222020", skin: "#b8764a", top: "#646d43", build: "stocky", stature: "average" },
    { id: "Ania", name: "Ania", gender: "female", hair: "ponytail", hairColor: "#8b432d", skin: "#d69a6b", top: "#77598c", build: "slim", stature: "short" }
  ];
  var actors = cast.map((person, index) => resolvePerson({ ...person, face: npc_faces_default[index] }, person.id, index));

  // studio/core/character/portrait-cast.js
  var IRIS_PALETTE = Object.freeze([
    "#493126",
    "#63432f",
    "#77533b",
    "#8a6244",
    "#3e2b24",
    "#51402b",
    "#6e5933",
    "#897141",
    "#a1844e",
    "#544a35",
    "#46533a",
    "#596b42",
    "#718250",
    "#85885b",
    "#445c58",
    "#52736d",
    "#63827a",
    "#526b85",
    "#6f8494",
    "#798078"
  ]);
  var outfits2 = Object.keys(outfits);
  var colors2 = [
    ["#384f68", "#d7b983"],
    ["#843c48", "#edd4af"],
    ["#436457", "#d1c488"],
    ["#67547a", "#c8bad1"],
    ["#a25532", "#eedcc0"],
    ["#405563", "#97bec3"],
    ["#b08444", "#423035"],
    ["#56543d", "#d8d1b3"],
    ["#3b3948", "#b96c61"],
    ["#397178", "#dedcc6"],
    ["#794f42", "#e5b075"],
    ["#766966", "#e4d7b8"]
  ];
  var hairColors = ["#35251f", "#825236", "#4e3427", "#aa693e", "#b7905b", "#282026", "#773b2c", "#625049", "#c3a472"];
  function personById(people, id) {
    return people.find((person) => person.id === id);
  }
  function galleryPlan(seed) {
    const random = randomSource(seed);
    const draws = Array.from({ length: 78 }, random);
    function shuffle(offset, items) {
      const list = [...items];
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(draws[offset++] * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    }
    const iris3 = shuffle(0, IRIS_PALETTE);
    const headwear = [];
    const firstHat = Math.floor(draws[24] * 3);
    shuffle(19, Object.keys(hats)).forEach((hat3, i) => {
      headwear[firstHat + 3 * i] = hat3;
    });
    const wardrobe = shuffle(25, outfits2);
    const palette3 = shuffle(32, colors2);
    const cuts2 = {
      male: shuffle(43, ["crop", "buzz", "waves", "curls", "sidepart", "pixie", "crop", "buzz", "sidepart", "waves"]),
      female: shuffle(52, ["bob", "ponytail", "waves", "curls", "long", "bun", "pixie", "long", "bob", "ponytail"])
    };
    const specs = shuffle(61, ["round", "square", "oval", "round", "square"]).reverse();
    const framesAt = shuffle(65, [0, 1, 2, 3]).concat(Math.floor(draws[68] * 4));
    const beards = shuffle(69, ["stubble", "beard", "goatee", null, null, null, null, null, null, null]);
    return Array.from({ length: 20 }, (_, actorIndex) => {
      const gender = actorIndex % 2 === 0 ? "male" : "female";
      const slot = Math.floor(actorIndex / 2);
      const group = Math.floor(actorIndex / 4);
      const shift = [0, 3, 5][Math.floor(actorIndex / outfits2.length)];
      const beard = gender === "male" ? beards[slot] : null;
      const [base, skin, hair3, hatColor] = Array.from({ length: 4 }, random);
      const darkHair = beard ? random() : null;
      const [head, nose, eyebrow, fatness, eyeSize, noseSize] = Array.from({ length: 6 }, random);
      return {
        actorIndex,
        id: seed + "/" + actorIndex,
        gender,
        cut: cuts2[gender][slot],
        beard,
        hat: headwear[actorIndex],
        glasses: actorIndex % 4 === framesAt[group] ? specs[group] : null,
        outfit: wardrobe[(actorIndex + shift) % outfits2.length],
        colors: palette3[actorIndex < colors2.length ? actorIndex : actorIndex - colors2.length + 3],
        irisColor: iris3[actorIndex],
        base,
        skin,
        hair: hair3,
        hatColor,
        darkHair,
        head,
        nose,
        eyebrow,
        fatness,
        eyeSize,
        noseSize
      };
    });
  }
  var pick = (pool, draw) => pool[Math.floor(draw * pool.length)];
  var size2 = (draw, min, max) => Math.round((min + draw * (max - min)) * 100) / 100;
  function variants(cast2, seed) {
    if (typeof seed !== "string" || !seed.trim()) throw new TypeError("seed must be a nonempty string");
    if (!Array.isArray(cast2) || cast2.length < 2) throw new TypeError("cast must include male and female prototypes");
    const presets2 = [...cast2].sort((a, b) => {
      const order = (a.actorIndex ?? Infinity) - (b.actorIndex ?? Infinity);
      if (order) return order;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
    const pools = {
      male: presets2.filter((person) => person?.gender === "male"),
      female: presets2.filter((person) => person?.gender === "female")
    };
    if (!pools.male.length || !pools.female.length) throw new TypeError("cast must include both male and female prototypes");
    return galleryPlan(seed).map((plan) => {
      const { actorIndex, gender, cut } = plan;
      const base = pick(pools[gender], plan.base);
      const face = {
        ...base.face,
        head: pick(presets2, plan.head).face.head,
        nose: { ...pick(presets2, plan.nose).face.nose, size: size2(plan.noseSize, 0.72, 1.08) },
        eyebrow: pick(presets2, plan.eyebrow).face.eyebrow,
        fatness: size2(plan.fatness, 0.2, 0.76),
        eye: { ...base.face.eye, size: size2(plan.eyeSize, 0.82, 1.02) }
      };
      const customCut = !["crop", "buzz", "bob", "ponytail"].includes(cut);
      return resolvePerson({
        ...base,
        face,
        identity: void 0,
        name: "NPC " + String(actorIndex + 1).padStart(2, "0"),
        skin: pick(presets2, plan.skin).skin,
        cut: customCut ? cut : void 0,
        hair: customCut ? "crop" : cut,
        hairColor: plan.beard ? pick(hairColors.slice(0, 4), plan.darkHair) : pick(hairColors, plan.hair),
        outfit: plan.outfit,
        top: plan.colors[0],
        accent: plan.colors[1],
        hat: plan.hat,
        hatColor: pick(colors2, plan.hatColor)[0],
        glasses: plan.glasses,
        beard: plan.beard,
        irisColor: plan.irisColor
      }, plan.id, actorIndex);
    });
  }

  // studio/render/webgl/geometry-record.js
  function geometryRecord(frame3, { extras = true, clay = false, hair: hair3 = true, beard = "auto" } = {}) {
    const parts = [];
    let skinGrid;
    const prepare2 = portraitGeometry((part, mesh) => {
      if (part === 1) skinGrid = mesh.skinGrid;
      parts[part] = {
        vertices: mesh.vertices.slice(),
        indices: mesh.indices.slice(),
        flexibility: part === 3 ? mesh.flexibility.slice() : new Float32Array()
      };
    });
    const { head, person, orbits, contours: contours2 } = prepare2(frame3.person, frame3.pose, { extras });
    const { half, bounds: bounds2 } = contours2;
    const mouth3 = Array.from({ length: LIP_SEGMENTS + 1 }, (_, i) => bounds2(i / LIP_SEGMENTS));
    const colors3 = materialColors(person, clay);
    const size3 = 16 + 3 * colors3.length + 4 + (9 + 2 * 37 + 3 + 2 * mouth3.length) * 4 + 4 + mouth3.length * 8 + parts.reduce((sum, p) => sum + 12 + p.vertices.byteLength + p.indices.byteLength + p.flexibility.byteLength, 0);
    const bytes = new Uint8Array(size3);
    const view = new DataView(bytes.buffer);
    bytes.set([80, 67, 71, 69]);
    view.setUint16(4, 5, true);
    view.setUint16(6, parts.length, true);
    let offset = 8;
    const u32 = (value) => {
      view.setUint32(offset, value, true);
      offset += 4;
    };
    const f32 = (value) => {
      view.setFloat32(offset, value, true);
      offset += 4;
    };
    for (const { vertices, indices, flexibility } of parts) {
      u32(vertices.length / 7);
      u32(indices.length);
      u32(flexibility.length);
      for (const v of vertices) f32(v);
      for (const i of indices) u32(i);
      for (const w of flexibility) f32(w);
    }
    f32(half);
    u32(mouth3.length);
    for (const { top, bottom } of mouth3) {
      f32(top);
      f32(bottom);
    }
    for (const color of colors3) for (const channel of color) bytes[offset++] = Math.round(channel * 255);
    bytes[offset++] = outfits[person.outfit]?.shading ?? 0;
    bytes[offset++] = { fedora: 1, beanie: 2, cap: 3, bucket: 4 }[person.hat] ?? 0;
    bytes[offset++] = Number(clay);
    bytes[offset++] = Number(person.appearance?.freckles ?? person.face.miscLine?.id === "freckles1");
    for (const eye2 of head.eyes) {
      f32(eye2.x);
      f32(eye2.y);
    }
    f32(head.nose.x);
    f32(head.nose.y);
    f32(head.nose.width);
    f32(head.nose.length);
    f32(person.identity.phase);
    for (const orbit of orbits) {
      f32(orbit.offset[0]);
      f32(orbit.offset[1]);
      f32(orbit.width);
      for (let i = 0; i <= 16; i++) {
        const [top, bottom] = orbit.bounds(i / 8 - 1);
        f32(top);
        f32(bottom);
      }
    }
    const beardStyle = beard === "auto" ? hair3 ? person.beard : null : beard;
    u32({ beard: 1, goatee: 2, stubble: 3 }[beardStyle] ?? 0);
    u32(skinGrid[0]);
    f32(skinGrid[1]);
    f32(skinGrid[2]);
    for (const { top, bottom, upper: upper3, lower: lower3 } of mouth3) {
      f32(top - upper3);
      f32(bottom + lower3);
    }
    return bytes;
  }

  // studio/portrait-player.js
  function castFor(seed) {
    return seed === void 0 ? actors : variants(actors, seed);
  }
  var options = Object.freeze({
    moods: Object.freeze(Object.keys(moods)),
    reactions: Object.freeze(Object.keys(reactions)),
    lights: Object.freeze(Object.keys(LIGHTS)),
    styles: Object.freeze(Object.keys(PRESETS))
  });
  function select(values, key, kind) {
    if (!Object.hasOwn(values, key)) throw new RangeError("Unknown " + kind + " " + key);
    return values[key];
  }
  function createPortrait(target2, { seed, index = 0, person, style = "natural", light, renderer: renderer2 = "svg", view = {} } = {}) {
    if (person === void 0) {
      const people = castFor(seed);
      if (!Number.isInteger(index) || !people[index]) throw new RangeError("Invalid actor index");
      person = people[index];
    }
    const base = typeof style === "string" ? select(PRESETS, style, "style") : validateStyle(style);
    const initialLight = light === void 0 ? base.light : select(LIGHTS, light, "light");
    if (!person?.appearance || !person?.anatomy || !person?.identity) throw new TypeError("Expected a resolved person");
    if (!["svg", "webgl"].includes(renderer2)) throw new RangeError("Unknown portrait renderer");
    const camera = { ...view };
    let lastFrame, lastPlaying;
    const live = mountPlayerTarget(renderer2, target2, 800, camera);
    let currentStyle = { ...base, light: initialLight };
    let sampler, currentRecord;
    function setScene(settings) {
      const record = saveScene(settings);
      const next = prepareScene(person, record);
      sampler?.dispose();
      sampler = next;
      currentRecord = record;
      return createScene(record).duration;
    }
    function renderFrame(frame3, playing = false) {
      if (frame3 && Object.hasOwn(frame3, "version")) frame3 = loadFrame(frame3);
      live.draw(frame3, currentStyle, playing);
      lastFrame = frame3;
      lastPlaying = playing;
    }
    function render(timeMs, playing = false, { stepMs = 0 } = {}) {
      const frame3 = sampler.sample(timeMs, { stepMs });
      renderFrame(frame3, playing);
      return frame3;
    }
    async function bake(options2 = {}) {
      const meta = sheetPlan(options2);
      const { size: size3, fx, interval } = meta;
      const stage = document.createElement("div");
      stage.style.cssText = "position:fixed;left:-600px;top:0;width:512px;height:512px;pointer-events:none";
      stage.setAttribute("aria-hidden", "true");
      const record = currentRecord, style2 = currentStyle;
      const sample = createScene(record);
      meta.idleProfile = sample.idle ? sample.idleProfile : normalizeIdle("still");
      document.body.append(stage);
      let offline, exportSampler;
      try {
        exportSampler = prepareScene(person, record);
        offline = mountPlayerTarget(renderer2, stage, Object.keys(fx).length ? 800 : size3, camera);
        const { png } = await bakeSheet(meta, (time) => {
          const frame3 = exportSampler.sample(time, { stepMs: interval });
          return offline.tile(frame3, style2, meta);
        }, options2.progress, options2.signal);
        return { png, meta };
      } finally {
        exportSampler?.dispose();
        offline?.dispose();
        stage.remove();
      }
    }
    setScene();
    render(0);
    return {
      name: person.name,
      person,
      render,
      renderFrame,
      setScene,
      snapshot: live.snapshot,
      bake,
      setLight(key) {
        currentStyle = { ...base, light: select(LIGHTS, key, "light") };
        renderFrame(lastFrame, lastPlaying);
      },
      destroy() {
        sampler?.dispose();
        live.dispose();
        target2.replaceChildren();
      }
    };
  }
  return __toCommonJS(portrait_player_exports);
})();
