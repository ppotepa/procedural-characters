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

export const DEFAULT_SETTINGS = Object.freeze({
  mood:"Spokój", baseline:100, express:70, energy:65, stress:10, intensity:85,
  brow:0, worry:0, asym:0, lids:0, gaze:0, vertical:0,
  smile:0, open:0, round:0, cornerL:0, cornerR:0, tension:12, teeth:75, cheek:0, tilt:0,
  idleGain:80, blink:45, speed:48, articulation:85, jawRange:100, gestures:65,
  onset:220, holdMs:700, release:650,
});

export const DEFAULT_RELATION = Object.freeze({trust:55, close:50, mask:10});
