import {hats} from "./portrait-cast.js";
import {validateStyle} from "./portrait-styles.js";
import {moods,reactions} from "./portrait-performance.js";
import {paletteNames,palettes} from "./post-palettes.js";

// Editors share vocabulary and order. The initial selection belongs to
// the tool, e.g. a dialogue starts with speech and a portrait at rest.
const labels = keys => Object.fromEntries(keys.map(key => [key,key]));
const choices = {
  emotion: labels(Object.keys({...moods,...reactions})),
  mood: labels(Object.keys(moods)),
  reaction: labels(Object.keys(reactions)),
  activity: {idle:"Spoczynek",speech:"Mówienie",typing:"Pisanie"},
  language: labels(["PL","EN"]),
  light: {flat:"Płaskie",studio:"Studio neutralne",window:"Światło z okna",autumn:"Jesień",
    monitor:"Monitor CRT",lamp:"Lampka biurkowa",fluorescent:"Świetlówka",evening:"Zmierzch",cinematic:"Filmowe"},
  palette: {none:"Pełny kolor",...Object.fromEntries(Object.entries(paletteNames).map(([id,name]) =>
    [id,name+" · "+palettes[id].length]))},
  dither: {none:"Brak",bayer2:"Bayer 2 × 2",bayer:"Bayer 4 × 4",blue:"Blue noise",
    psx:"PSX · RGB555",floyd:"Floyd–Steinberg",atkinson:"Atkinson"},
};

export function populate(root) {
  for (const select of root.querySelectorAll("select[data-options]")) {
    const {options,initial,exclude} = select.dataset;
    for (const [key,label] of Object.entries(choices[options]))
      if (key !== exclude) select.add(new Option(label,key));
    if (initial) select.value = initial;
  }
}

export function withHat(person, choice) {
  if (choice !== "none" && !Object.hasOwn(hats, choice)) return person;
  const hat=choice==="none"?null:choice, hatColor=person.hatColor??person.top;
  return {...person,hat,hatColor,appearance:{...person.appearance,hat,hatColor}};
}
export function linkedStyle(params, key = "style") {
  if (!params.has(key)) return;
  try {
    return validateStyle(JSON.parse(params.get(key)));
  } catch {
    return undefined;
  }
}
