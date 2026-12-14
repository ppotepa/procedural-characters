import {moods,reactions} from "../core/animation/emotion-presets.js";
import {paletteNames,palettes} from "../core/pixel/palette-catalog.js";

// Editors share vocabulary and order. The initial selection belongs to
// the tool, e.g. a dialogue starts with speech and a portrait at rest.
const labels = keys => Object.fromEntries(keys.map(key => [key,key]));
export const choices = {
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
