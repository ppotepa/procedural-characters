import { snapshotRelief } from "./portrait-relief.js";
import { samplePerformance } from "./human-performance.js";
import { LIGHTS, palette } from "./portrait-light.js";
import { PRESETS, FIELDS, MATERIAL_FIELDS, LIGHT_FIELDS, validateStyle } from "./portrait-styles.js";
import { variants, hats } from "./portrait-cast.js";
import { makeRig } from "./portrait-rig.js";
import { moods, reactions } from "./portrait-performance.js";
import { mouthOptions, cueAt, cueName } from "./speech-controls.js";
import { phraseTimeline } from "./activity.js";

const get = id => document.getElementById(id);
const params = new URLSearchParams(location.hash.slice(1));
export const linkedSeed = (params.get("seed") || "").trim().slice(0,64);
export function withHat(person, choice) {
  if (choice !== "none" && !Object.hasOwn(hats, choice)) return person;
  const hat=choice==="none"?null:choice, hatColor=person.hatColor??person.top;
  return {...person,hat,hatColor,appearance:{...person.appearance,hat,hatColor}};
}
export function linkedStyle(key = "style") {
  if (!params.has(key)) return;
  try {
    return validateStyle(JSON.parse(params.get(key)));
  } catch {
    return undefined;
  }
}

function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

async function png(svg, name) {
  const copy = svg.cloneNode(true);
  snapshotRelief(svg,copy);
  copy.setAttribute("width", "512");
  copy.setAttribute("height", "512");
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(copy));
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  canvas.getContext("2d").drawImage(img, 0, 0, 512, 512);
  canvas.toBlob(blob => download(blob, name + ".png"));
}

export function startStudio(cast) {
  const gallery = get("gallery");
  const hat = get("hat");
  for (const [id,label] of Object.entries(hats)) hat.add(new Option(label,id));
  hat.value = params.get("hat") ?? "auto";
  if (!hat.value) hat.value = "auto";
  hat.onchange = rebuild;
  const poses = {...moods, ...reactions};
  for (const name of Object.keys(poses)) get("pose").add(new Option(name));
  get("pose").value = "Spokój";
  const viseme = get("viseme"), seek = get("seek");
  mouthOptions(viseme);
  const phrase = "Mamo, mam pomysł… może jutro?";
  const timelines = {idle:{duration:30000,cues:[]}, speech:phraseTimeline(phrase,false), typing:phraseTimeline(phrase,true)};
  let seed = linkedSeed;
  let people = seed ? variants(cast, seed) : cast;
  let rigs = [], playing = false;
  const pinned = linkedStyle("ref");
  let comparing = !!pinned;
  let reference = pinned ?? PRESETS.classic, referenceName = pinned ? "Przypięty styl" : "Klasyczny";
  let style = linkedStyle() ?? PRESETS.painted;
  const lighting = get("lighting");
  const relief = get("relief");
  relief.onchange = () => update({...style,relief:relief.value});
  function compareRelief(current) {
    const light = current.light.power ? current.light : LIGHTS.window;
    reference = {...current,light,relief:"paint"};
    referenceName = "Cieniowanie SVG";
    comparing = true;
    return {...reference,relief:current.relief === "paint" ? "cast" : current.relief};
  }
  get("compareRelief").onclick = () => {
    update(compareRelief(style));
    rebuild();
  };
  function materials(current,compare) {
    const {skinDetail,eyeDetail,strands} = PRESETS.natural;
    const base = {...current, light:current.light.power ? current.light : LIGHTS.window,
      relief:current.relief === "paint" ? "cast" : current.relief};
    if (compare) {
      reference = {...base,skinDetail:0,eyeDetail:0,strands:0};
      referenceName = "Bez detali materiałów";
      comparing = true;
      if (base.skinDetail || base.eyeDetail || base.strands) return base;
    }
    return {...base,skinDetail,eyeDetail,strands};
  }
  get("natural").onclick = () => update(materials(style,false));
  get("compareMaterials").onclick = () => {
    update(materials(style,true));
    rebuild();
  };
  const names = {flat:"Płaskie",studio:"Studio neutralne",window:"Światło z okna",autumn:"Jesień",
    monitor:"Monitor CRT",lamp:"Lampka biurkowa",fluorescent:"Świetlówka",evening:"Zmierzch",cinematic:"Filmowe"};
  for (const [key,label] of Object.entries(names)) lighting.add(new Option(label,key));
  const custom = new Option("Własne ustawienia","custom");
  custom.disabled = true;
  lighting.add(custom);
  lighting.onchange = () => update({...style,light:LIGHTS[lighting.value]});
  const tabs = ["light","material","face"];
  for (const tab of tabs) get(tab+"Tab").onclick = () => {
    for (const panel of tabs) {
      get(panel+"Panel").hidden = tab !== panel;
      get(panel+"Tab").setAttribute("aria-pressed",tab === panel);
    }
  };
  function swatches() {
    const {shade,mid,lit} = palette(people[0].skin,style.light);
    [...get("swatches").children].forEach((el,i) => el.style.backgroundColor = [shade,mid,lit][i]);
  }
  let elapsed = 0, last = 0, frame;
  // Skip whole offscreen pairs during playback. A pause samples every rig at the shared time.
  const visible = new Set();
  const viewport = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (isIntersecting && gallery.contains(target)) visible.add(target);
      else visible.delete(target);
    }
  }, {rootMargin:"80px"});
  function paint(visibleOnly = false) {
    const active = visibleOnly === true && rigs.length > 8 && visible.size
      ? new Set(rigs.filter(({card}) => visible.has(card)).map(({index}) => index)) : null;
    const pose = {smile:0, brow:0, worry:0, asym:0, lids:0, gaze:0, vertical:0,
      cheek:12, open:0, round:0, tilt:0, ...poses[get("pose").value]};
    const mode = get("mode").value;
    const timeline = timelines[mode];
    seek.max = timeline.duration;
    seek.value = elapsed % timeline.duration;
    const cue = timeline.cues[cueAt(timeline,elapsed)];
    const fixed = viseme.value !== "AUTO";
    get("cueLabel").textContent = fixed ? cueName(viseme.value)
      : !elapsed || !cue ? "Spoczynek" : mode === "typing" ? "Pisze" : cueName(cue.label);
    const motionTime = fixed || elapsed === 0 ? null : elapsed;
    let sampled, previous;
    for (const {rig,index} of rigs) {
      if (active && !active.has(index)) continue;
      if (previous !== index) {
        sampled = samplePerformance(people[index], {
          base:pose, mode:elapsed && !fixed ? mode : "idle", timeline,
          time:motionTime, viseme:viseme.value, articulation:88, loop:true,
        });
        previous = index;
      }
      rig(sampled, sampled.blink, playing);
    }
  }

  function tick(now) {
    if (now - last < 30) {
      frame = requestAnimationFrame(tick);
      return;
    }
    elapsed += now - last;
    const mode = get("mode").value;
    if (mode !== "idle") elapsed %= timelines[mode].duration;
    last = now;
    paint(true);
    frame = requestAnimationFrame(tick);
  }
  function play(value) {
    playing = value;
    get("play").setAttribute("aria-pressed", playing);
    get("play").textContent = playing ? "Ⅱ Pauza" : "▶ Animuj";
    if (playing) {
      viseme.value = "AUTO";
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      paint();
    }
  }
  get("play").onclick = () => play(!playing);
  viseme.onchange = () => { play(false); elapsed = 0; paint(); };
  seek.oninput = () => { play(false); viseme.value = "AUTO"; elapsed = seek.valueAsNumber; paint(); };
  get("pose").onchange = paint;
  get("mode").onchange = () => { viseme.value = "AUTO"; elapsed = 0; paint(); syncLink(); };
  get("sizes").onchange = () => {
    gallery.style.setProperty("--size", get("sizes").value);
    gallery.classList.toggle("large", get("sizes").value === "256px");
  };
  let initialized = false;
  function syncLink() {
    const query = new URLSearchParams({style:JSON.stringify(style)});
    if (seed) query.set("seed",seed);
    if (get("mode").value === "idle") query.set("idle","1");
    if (hat.value !== "auto") query.set("hat",hat.value);
    if (comparing) query.set("ref",JSON.stringify(reference));
    const hash = "#" + query;
    if (initialized) history.replaceState(null, "", hash);
    get("sculpt").hash = seed ? new URLSearchParams({seed,actor:2}) : "";
    get("conversation").hash = seed ? new URLSearchParams({seed}) : "";
    get("lab").href = "expressions.html" + hash;
    for (const {link,index,side} of rigs) {
      link.href = get("lab").href + "&actor=" + index + "&side=" + side;
    }
  }
  function rebuild() {
    get("seed").value = seed;
    get("seedTools").hidden = !seed;
    get("crowd").textContent = seed ? "Wróć do obsady" : "Losuj 20 NPC";
    get("crowd").setAttribute("aria-pressed", !!seed);
    get("compare").setAttribute("aria-pressed", comparing);
    swatches();
    viewport.disconnect();
    visible.clear();
    gallery.replaceChildren();
    rigs = [];
    for (const [i,person] of people.entries()) {
      for (const side of comparing ? ["A","B"] : ["B"]) {
        const card = document.createElement("article");
        card.classList.toggle("ref", side === "A");
        card.innerHTML = '<div class="stage"><div class="portrait"></div></div><footer><span class="tag"></span><a></a><button>PNG</button></footer>';
        const target = card.querySelector(".portrait");
        target.id = "preview-" + i + side;
        const footer = card.querySelector("footer");
        footer.children[0].textContent = side;
        const link = footer.children[1];
        link.textContent = person.name;
        link.title = "Otwórz w laboratorium mimiki";
        const name = person.name + "-" + side;
        footer.lastChild.title = "Eksportuj " + name + " (512 px)";
        footer.lastChild.onclick = () => png(target.querySelector("svg"), name)
          .catch(() => get("note").textContent = "Nie udało się zapisać obrazu.");
        gallery.append(card);
        const rig = makeRig(target, withHat(person, hat.value));
        rig.setStyle(side === "A" ? reference : style);
        viewport.observe(card);
        rigs.push({rig,side,link,card,index:i});
      }
    }
    syncLink();
    get("legend").textContent = comparing
      ? "A · " + referenceName + "   /   B · Edytowany styl. Oba portrety mają tę samą mimikę."
      : "Porównaj z wariantem A (" + referenceName + ") lub przypnij własny punkt odniesienia.";
    paint();
  }
  get("compare").onclick = () => {
    comparing = !comparing;
    rebuild();
  };
  get("compareLight").onclick = () => {
    if (!style.light.power) update({...style,light:LIGHTS.window});
    reference = {...style, light:LIGHTS.flat};
    referenceName = "Płaskie światło";
    comparing = true;
    rebuild();
  };
  get("pin").onclick = () => {
    reference = {...style};
    referenceName = "Przypięty styl";
    if (!comparing) get("compare").click();
    else rebuild();
  };
  function setSeed(value) {
    seed = value;
    people = seed ? variants(cast, seed) : cast;
    rebuild();
  }
  const roll = () => setSeed(crypto.getRandomValues(new Uint32Array(1))[0].toString(36));
  get("crowd").onclick = () => seed ? setSeed("") : roll();
  get("again").onclick = roll;
  get("seed").onchange = event => {
    const value = event.target.value.trim();
    if (value && value !== seed) setSeed(value);
    else event.target.value = seed;
  };
  get("seed").onkeydown = event => {
    if (event.key === "Enter") event.target.blur();
  };
  get("copy").onclick = async () => {
    try {
      syncLink();
      await navigator.clipboard.writeText(location.href);
      get("note").textContent = "Skopiowano link do porównania na tym komputerze.";
    } catch {
      get("note").textContent = "Skopiuj adres strony z paska przeglądarki.";
    }
  };

  const controls = [...FIELDS,...MATERIAL_FIELDS,...LIGHT_FIELDS];
  function update(next, message = "") {
    style = next;
    for (const [key] of controls) {
      const value = style[key] ?? style.light[key];
      get(key).value = value;
      get(key + "Value").value = value.toFixed(2);
    }
    relief.value = style.relief;
    get("materialHint").textContent = !style.light.power ? "Aby zobaczyć detale, włącz światło."
      : style.relief === "paint" ? "Suwak skóry włączy relief. Oczy i włosy działają też w trybie SVG."
      : "Skóra zmienia odcienie i połysk. Oczy i włosy reagują na kierunek światła.";
    get("eyeShape").value = style.eyeShape;
    get("ink").value = style.ink;
    get("outlines").checked = style.outlines;
    get("ink").disabled = get("outline").disabled = !style.outlines;
    if (rigs.length) syncLink();
    const lightName = Object.keys(LIGHTS).find(name =>
      LIGHT_FIELDS.every(([key]) => LIGHTS[name][key] === style.light[key]));
    lighting.value = lightName ?? "custom";
    swatches();
    const exact = Object.entries(PRESETS).find(([,preset]) =>
      Object.keys(preset).every(key => key === "light" ? preset.light === LIGHTS[lightName] : style[key] === preset[key]));
    if (exact) get("preset").value = exact[0];
    get("note").textContent = message || (style.relief !== "paint" && !style.light.power
      ? "Włącz światło, żeby zobaczyć relief." : "") || (exact ? "" : "Własne ustawienia. Reset przywróci wybrany preset.");
    for (const {rig,side} of rigs) if (side === "B") rig.setStyle(style);
  }
  for (const [key,label,min,max,step] of controls) {
    const row = document.createElement("label");
    row.htmlFor = key;
    row.textContent = label;
    const input = document.createElement("input");
    Object.assign(input,{type:"range",id:key,min,max,step});
    const output = document.createElement("output");
    output.id = key + "Value";
    const isLight = Object.hasOwn(LIGHTS.flat,key);
    const isMaterial = MATERIAL_FIELDS.some(([name]) => name === key);
    input.oninput = () => {
      const value = input.valueAsNumber;
      const next = isLight ? {...style,light:{...style.light,[key]:value}} : {...style,[key]:value};
      if (isMaterial && value > 0) {
        if (!next.light.power) next.light = LIGHTS.window;
        if (key === "skinDetail" && next.relief === "paint") next.relief = "cast";
      }
      update(next);
    };
    row.append(input,output);
    get(isLight ? "lightFields" : isMaterial ? "materialFields" : "fields").append(row);
  }
  get("outlines").onchange = event => update({...style,outlines:event.target.checked});
  for (const key of ["ink","eyeShape"]) get(key).oninput = () => update({...style,[key]:get(key).value});
  get("preset").onchange = get("reset").onclick = () => update(PRESETS[get("preset").value]);
  get("save").onclick = () => download(new Blob([JSON.stringify(style,null,2)],{type:"application/json"}),"styl-portretu.json");
  get("load").onclick = () => get("file").click();
  get("file").onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      update(validateStyle(JSON.parse(await file.text())), "Wczytano " + file.name);
    } catch {
      get("note").textContent = "Nieprawidłowy plik stylu. Zachowano bieżące ustawienia.";
    }
    event.target.value = "";
  };
  if (params.get("idle") === "1") get("mode").value = "idle";
  const reliefComparison = params.get("compareRelief") === "1";
  const materialComparison = params.get("compareMaterials") === "1";
  if (materialComparison) {
    style = materials({...style,outlines:false},true);
    get("materialTab").click();
  } else if (reliefComparison) style = compareRelief({...style,outlines:false});
  update(style);
  rebuild();
  initialized = true;
  if (reliefComparison || materialComparison) syncLink();
  if (params.get("compareOutlines") === "1") {
    reference = {...style,outlines:true};
    comparing = true;
    update({...style,outlines:false});
    referenceName = "Z konturem";
    rebuild();
  }
  if (params.get("compareLight") === "1") get("compareLight").click();
  if (get("mode").value === "idle" && !matchMedia("(prefers-reduced-motion: reduce)").matches) play(true);
}
