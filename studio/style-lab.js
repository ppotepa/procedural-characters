import { styleGallery } from "./editor/style-gallery.js";
import { mountStyleFields, styleFields } from "./editor/style-fields.js";
import { naturalMaterials, reliefComparison } from "./editor/style-comparison.js";
import { download } from "./editor/download.js";
import { samplePerformance } from "./core/animation/human-performance.js";
import { LIGHTS } from "./render/light-presets.js";
import { palette } from "./render/portrait-light.js";
import { PRESETS, LIGHT_FIELDS, validateStyle } from "./render/portrait-styles.js";
import {linkedStyle} from "./editor/studio-controls.js";
import { hats } from "./core/character/headwear.js";
import { moods, reactions } from "./core/animation/portrait-performance.js";
import { mouthOptions, cueAt, cueName } from "./editor/speech-controls.js";
import { phraseTimeline } from "./core/animation/activity.js";

export function startStudio(studio) {
  const {get,options:params,clock:cadence} = studio;
  const gallery = get("gallery"), focus = get("focusCast");
  focus.checked = matchMedia("(max-width:880px)").matches;
  focus.onchange = () => { highlight(); paint(); };
  const hat = get("hat");
  for (const [id,label] of Object.entries(hats)) hat.add(new Option(label,id));
  hat.value = params.get("hat") ?? "auto";
  if (!hat.value) hat.value = "auto";
  hat.onchange = rebuild;
  const poses = {...moods, ...reactions};
  const viseme = get("viseme"), seek = get("seek");
  mouthOptions(viseme);
  function speech() {
    const {text,language} = studio.line ?? {text:"Mamo, mam pomysł… może jutro?",language:"PL"};
    return {idle:{duration:30000,cues:[]}, speech:phraseTimeline(text,false,language), typing:phraseTimeline(text,true,language)};
  }
  let timelines = speech();
  let people = studio.cast.people;
  let playing = false;
  const previews=styleGallery(gallery,()=>{get("note").textContent="Nie udało się zapisać obrazu.";});
  const pinned = linkedStyle(params,"ref");
  let comparing = !!pinned;
  let reference = pinned ?? PRESETS.classic, referenceName = pinned ? "Przypięty styl" : "Klasyczny";
  let style = linkedStyle(params) ?? PRESETS.painted;
  const lighting = get("lighting");
  const relief = get("relief");
  relief.onchange = () => update({...style,relief:relief.value});
  function compare({reference: nextReference, name, style: nextStyle}) {
    reference = nextReference;
    referenceName = name;
    comparing = true;
    update(nextStyle);
    rebuild();
  }
  get("compareRelief").onclick = () => compare(reliefComparison(style));
  get("natural").onclick = () => update(naturalMaterials(style).style);
  get("compareMaterials").onclick = () => compare(naturalMaterials(style,true));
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
    const {shade,mid,lit} = palette(people[studio.index].skin,style.light);
    [...get("swatches").children].forEach((el,i) => el.style.backgroundColor = [shade,mid,lit][i]);
  }
  let elapsed = 0;
  function paint(visibleOnly = false) {
    const active=previews.activeIndices(visibleOnly);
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
    for (const {rig,index} of previews.rigs) {
      if (focus.checked ? index !== studio.index : active && !active.has(index)) continue;
      if (previous !== index) {
        sampled = samplePerformance(people[index], {
          base:pose, mode:elapsed && !fixed ? mode : "idle", timeline,
          time:motionTime, viseme:viseme.value, articulation:88, loop:true,
          idleProfile:studio.idleProfile, stepMs:studio.stepMs,
        });
        previous = index;
      }
      rig(sampled, sampled.blink, playing);
    }
  }

  function tick(now) {
    const delta = cadence.advance(now, 30);
    if (delta === null) {
      studio.request(tick);
      return;
    }
    elapsed += delta;
    const mode = get("mode").value;
    if (mode !== "idle") elapsed %= timelines[mode].duration;
    paint(true);
    studio.request(tick);
  }
  function play(value) {
    playing = value;
    get("play").setAttribute("aria-pressed", playing);
    get("play").textContent = playing ? "Ⅱ Pauza" : "▶ Animuj";
    if (playing) {
      viseme.value = "AUTO";
      cadence.reset();
      studio.request(tick);
    } else {
      studio.cancel();
      paint();
    }
  }
  get("play").onclick = () => play(!playing);
  viseme.onchange = () => { play(false); elapsed = 0; paint(); };
  seek.oninput = () => {
    // Pausing immediately paints and writes the playhead back to the range.
    elapsed = seek.valueAsNumber;
    viseme.value = "AUTO";
    play(false);
  };
  get("pose").onchange = paint;
  get("mode").onchange = () => { cadence.reset(); viseme.value = "AUTO"; elapsed = 0; paint(); syncLink(); };
  get("sizes").onchange = () => {
    gallery.style.setProperty("--size", get("sizes").value);
    gallery.classList.toggle("large", get("sizes").value === "256px");
  };
  function syncLink() {
    const query = new URLSearchParams({style:JSON.stringify(style)});
    if (get("mode").value === "idle") query.set("idle","1");
    if (hat.value !== "auto") query.set("hat",hat.value);
    if (comparing) query.set("ref",JSON.stringify(reference));
    studio.save(query);
    for (const {link,index,side} of previews.rigs) {
      link.href = "#" + studio.route("expressions",index,side);
    }
  }
  function highlight() {
    swatches();
    previews.highlight(studio.index,focus.checked);
  }
  function rebuild() {
    get("compare").setAttribute("aria-pressed", comparing);
    previews.mount({people,comparing,hat:hat.value,reference,style});
    highlight();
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
  const controls = styleFields;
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
    if (previews.rigs.length) syncLink();
    const lightName = Object.keys(LIGHTS).find(name =>
      LIGHT_FIELDS.every(([key]) => LIGHTS[name][key] === style.light[key]));
    lighting.value = lightName ?? "custom";
    swatches();
    const exact = Object.entries(PRESETS).find(([,preset]) =>
      Object.keys(preset).every(key => key === "light" ? preset.light === LIGHTS[lightName] : style[key] === preset[key]));
    if (exact) get("preset").value = exact[0];
    get("note").textContent = message || (style.relief !== "paint" && !style.light.power
      ? "Włącz światło, żeby zobaczyć relief." : "") || (exact ? "" : "Własne ustawienia. Reset przywróci wybrany preset.");
    for (const {rig,side} of previews.rigs) if (side === "B") rig.setStyle(style);
  }
  mountStyleFields(get,()=>style,update);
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
  const compareReliefOnLoad = params.get("compareRelief") === "1";
  const materialComparison = params.get("compareMaterials") === "1";
  if (materialComparison || compareReliefOnLoad) {
    const base = {...style,outlines:false};
    const pair = materialComparison ? naturalMaterials(base,true) : reliefComparison(base);
    ({style,reference,name:referenceName} = pair);
    comparing = true;
    if (materialComparison) get("materialTab").click();
  }
  update(style);
  rebuild();
  if (params.get("compareOutlines") === "1") {
    reference = {...style,outlines:true};
    comparing = true;
    update({...style,outlines:false});
    referenceName = "Z konturem";
    rebuild();
  }
  if (params.get("compareLight") === "1") get("compareLight").click();
  if (get("mode").value === "idle" && !matchMedia("(prefers-reduced-motion: reduce)").matches) play(true);
  return {
    update(change) {
      if (change.line) {
        timelines = speech();
        elapsed = 0;
      }
      if (change.cast) {
        people = studio.cast.people;
        rebuild();
      } else {
        if (change.index) highlight();
        if (change.line || change.idle || change.fps || (change.index && focus.checked)) paint();
      }
    },
    dispose() { previews.dispose(); }
  };
}
