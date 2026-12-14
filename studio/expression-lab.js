import { emotionalPose } from "./portrait-performance.js";
import { samplePerformance } from "./human-performance.js";
import { mouthOptions, cueAt, cueName } from "./speech-controls.js";
import { phraseTimeline } from "./activity.js";
import { makeRig } from "./portrait-rig.js";

import {linkedStyle,withHat} from "./studio-controls.js";
import {PRESETS} from "./portrait-styles.js";
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const groups = {
  Kontekst: [
    ["baseline","Wyraz spoczynkowy",100], ["express","Ekspresyjność",70], ["energy","Energia",65], ["stress","Stres",10],
    ["trust","Zaufanie",55], ["close","Bliskość",50], ["mask","Ukrywanie emocji",10],
    ["intensity","Siła reakcji",85],
  ],
  Oczy: [
    ["brow","Wysokość brwi",0,-100], ["worry","Kąt brwi",0,-100], ["asym","Asymetria",0,-100],
    ["lids","Powieki",0,-100], ["gaze","Wzrok ↔",0,-100], ["vertical","Wzrok ↕",0,-100],
  ],
  Usta: [
    ["smile","Kąciki ust",0,-100], ["open","Otwarcie ust",0], ["round","Zaokrąglenie",0],
    ["cornerL","Lewy kącik",0,-100], ["cornerR","Prawy kącik",0,-100],
    ["tension","Napięcie warg",12], ["teeth","Widoczność zębów",75],
    ["cheek","Rumieniec",0], ["tilt","Przechylenie głowy",0,-100],
  ],
  Ruch: [
    ["idleGain","Ruch spoczynkowy",80], ["blink","Częstość mrugania",45], ["speed","Tempo frazy",48], ["articulation","Artykulacja",85],
    ["jawRange","Ruch żuchwy",100], ["gestures","Gesty i ruch głowy",65],
    ["onset","Narastanie (ms)",220,50,900], ["holdMs","Trwanie (ms)",700,100,3000],
    ["release","Powrót (ms)",650,100,2500],
  ],
};

export function startLab(studio) {
  const {get,clock:cadence,root} = studio;
  const mood = get("mood");
  const reaction = get("reaction");
  const listener = get("listener");
  const day = get("day");
  const hold = get("hold");
  const phrase = get("phrase");
  const progress = get("progress");
  const modes = [...get("activity").children];
  const seek = get("seek"), pause = get("pause"), viseme = get("viseme");
  const language = get("language"), loop = get("loop");
  mouthOptions(viseme);
  let mode = "rest", timeline, paused = false, activityTime = 0;
  let clock = 0, shownCue, dirty = true;
  for (const event of ["click", "input", "change"]) {
    root.addEventListener(event, () => { dirty = true; }, true);
  }
  function showTime() {
    seek.value = activityTime;
    progress.value = activityTime / (timeline.duration || 1);
    get("clock").value = (activityTime / 1000).toFixed(2) + " / " + (timeline.duration / 1000).toFixed(2) + " s";
    const index = mode === "rest" ? -1 : cueAt(timeline, activityTime);
    if (shownCue === index) return;
    shownCue = index;
    const cue = timeline.cues[index];
    const sample = get("sample");
    if (!cue) {
      sample.textContent = viseme.value === "AUTO" ? "Wybierz „Mówi” lub „Pisze”, aby odtworzyć tekst." : "Podgląd stałej pozycji ust";
      get("cueLabel").textContent = cueName(viseme.value === "AUTO" ? "REST" : viseme.value);
      return;
    }
    const before = timeline.cues.slice(0,index).map(c => c.text).join("");
    const after = timeline.cues.slice(index+1).map(c => c.text).join("");
    const mark = document.createElement("mark");
    mark.textContent = cue.text || " ";
    sample.replaceChildren(before, mark, after);
    get("cueLabel").textContent = (index+1) + " · " + (mode === "typing" ? "Pisze" : cueName(cue.label));
  }
  function setPaused(value) {
    paused = value;
    cadence.reset();
    pause.textContent = paused ? "Wznów" : "Pauza";
    pause.setAttribute("aria-pressed", paused);
  }
  function setMode(next, shape = "AUTO") {
    const empty = !phrase.value.trim();
    mode = empty ? "rest" : next;
    viseme.value = shape;
    for (const button of modes) {
      button.setAttribute("aria-pressed", String(button.id === mode));
      button.disabled = button.id !== "rest" && empty;
    }
    setPaused(false);
    activityTime = 0;
    timeline = phraseTimeline(phrase.value, mode === "typing", language.value);
    seek.max = timeline.duration;
    seek.disabled = get("prevCue").disabled = get("nextCue").disabled = empty;
    pause.disabled = mode === "rest";
    shownCue = undefined;
    showTime();
  }
  for (const button of modes) button.onclick = () => setMode(button.id);
  phrase.oninput = () => setMode("rest");
  language.onchange = () => {
    if (["Mamo, mam pomysł… może jutro?", "Maybe tomorrow? We can wait."].includes(phrase.value)) {
      phrase.value = language.value === "EN" ? "Maybe tomorrow? We can wait." : phrase.defaultValue;
    }
    setMode("rest");
  };
  viseme.onchange = () => setMode("rest",viseme.value);
  pause.onclick = () => setPaused(!paused);
  function scrub(ms) {
    if (mode === "rest") setMode("speech");
    setPaused(true);
    activityTime = clamp(ms, 0, timeline.duration);
    showTime();
  }
  seek.oninput = () => scrub(seek.valueAsNumber);
  function step(direction) {
    const index = mode === "rest" ? -1 : cueAt(timeline, activityTime);
    const current = mode === "rest" ? -1 : index < 0 ? timeline.cues.length : index;
    const cue = timeline.cues[clamp(current+direction, 0, timeline.cues.length-1)];
    if (cue) scrub(cue.start === 0 && direction < 0 ? 0 : cue.start + Math.round(cue.ms * .55));
  }
  get("prevCue").onclick = () => step(-1);
  get("nextCue").onclick = () => step(1);
  const idle = get("idle");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  idle.checked = !reduced;
  const defaults = Object.fromEntries(Object.values(groups).flat().map(([key,,value]) => [key,value]));
  const sessions = new Map();
  const relations = new Map();
  const baseline = [
    {mood:"Spokój"}, {mood:"Przygnębienie", energy:25, stress:70},
    {mood:"Ciepło", energy:78, stress:18},
  ];
  let actor, settings, relation, rigs, started, held = false;
  let tab = "Kontekst";
  function buttons(container, names, selected, change) {
    container.replaceChildren();
    for (const name of names) {
      const button = document.createElement("button");
      button.textContent = name;
      button.setAttribute("aria-pressed", String(name === selected));
      button.onclick = () => {
        for (const other of container.children) other.setAttribute("aria-pressed", String(other === button));
        change(name);
      };
      container.append(button);
    }
  }
  function sliders() {
    const panel = get("sliders");
    panel.replaceChildren();
    for (const [key,label,,min=0,max=100] of groups[tab]) {
      const owner = Object.hasOwn(relation,key) ? relation : settings;
      const row = document.createElement("label");
      row.className = "slider";
      const input = document.createElement("input");
      input.type = "range";
      input.id = key;
      input.min = min;
      input.max = max;
      input.value = owner[key];
      const output = document.createElement("output");
      output.value = input.value;
      input.oninput = () => {
        owner[key] = input.valueAsNumber;
        if (key === "intensity") freeze(true);
        output.value = input.value;
      };
      row.append(label,input,output);
      panel.append(row);
    }
  }
  function freeze(value) {
    held = value;
    started = undefined;
    hold.setAttribute("aria-pressed", String(held));
  }
  function load(reset = false) {
    const key = JSON.stringify([actor.id,day.value]);
    const pair = JSON.stringify([actor.id,listener.value]);
    if (reset || !sessions.has(key)) sessions.set(key, {...defaults,...baseline[day.selectedIndex]});
    if (reset || !relations.has(pair)) {
      const friend = [actor.name, listener.value].sort().join("/");
      const [trust,close] = ({"Ania/Marta":[90,88],"Marek/Marta":[78,75],
        "Marta/Robert":[53,48],"Ania/Marek":[74,56],"Marek/Robert":[55,48],
        "Ania/Robert":[55,50]})[friend] ?? [45,30];
      relations.set(pair,{trust,close,mask:Math.round((100-trust)*.55)});
    }
    setMode("rest");
    settings = sessions.get(key);
    relation = relations.get(pair);
    mood.value = settings.mood;
    freeze(false);
    sliders();
  }
  function selectActor(reload=true) {
    const params = studio.route("expressions");
    const style = linkedStyle(params, params.get("side") === "A" ? "ref" : "style") ?? PRESETS.painted;
    const cast = studio.cast.people;
    actor = withHat(cast[studio.index],params.get("hat"));
    const name = actor.name;
    const previous = listener.value;
    listener.replaceChildren();
    for (const other of ["It",...cast.map(person => person.name)]) {
      if (other !== name) listener.add(new Option(other));
    }
    if ([...listener.options].some(o => o.value === previous)) listener.value = previous;
    rigs = [get("face"),get("mini")].map(target => {
      const rig = makeRig(target, actor);
      rig.setStyle(style);
      return rig;
    });
    if (reload) load();
    dirty = true;
  }
  buttons(get("tabs"),Object.keys(groups),tab, name => { tab = name; sliders(); });
  selectActor();
  listener.onchange = day.onchange = () => load();
  mood.onchange = () => { settings.mood = mood.value; };
  hold.onclick = () => freeze(!held);
  function play() {
    freeze(reduced);
    if (!reduced && !paused) started = clock;
    else freeze(true);
  }
  reaction.onchange = () => { if (!held) play(); };
  get("play").onclick = play;
  get("reset").onclick = () => {
    reaction.selectedIndex = 0;
    language.value = "PL";
    loop.checked = false;
    phrase.value = phrase.defaultValue;
    idle.checked = !reduced;
    load(true);
  };

  function draw(time) {
    studio.request(draw);
    const delta = paused ? null : cadence.advance(time);
    if (delta === null && !dirty) return;
    dirty = false;
    const s = settings;
    clock += delta ?? 0;
    const elapsed = clock - started;
    if (elapsed >= s.onset + s.holdMs + s.release) started = undefined;
    const age = held ? Infinity : started === undefined ? null : elapsed;
    const pose = emotionalPose(s,relation,reaction.value,age,actor.identity);
    const phraseRate = .4 + s.speed/80;
    if (mode !== "rest") {
      activityTime += (delta ?? 0) * phraseRate;
      if (activityTime >= timeline.duration && !paused) {
        if (loop.checked) activityTime %= timeline.duration;
        else setMode("rest");
      }
    }
    const resting = mode === "rest";
    if (!resting) showTime();
    const motionTime = idle.checked && viseme.value === "AUTO" ? (resting ? clock : activityTime) : null;
    const sampled = samplePerformance(actor,{
      base:pose,mode:resting?"idle":mode,timeline,time:motionTime,activityTime,
      viseme:viseme.value,articulation:s.articulation,gestures:s.gestures,jawRange:s.jawRange,
      expression:s.baseline/100,motion:s.idleGain/100,blinkSpeed:.55+s.blink/100,
      idleProfile:studio.idleProfile,stepMs:studio.stepMs,motionRate:resting ? 1 : phraseRate
    });
    for (const rig of rigs) rig(sampled,sampled.blink,!paused);
  }
  studio.request(draw);
  return {
    update(change) {
      const reload = change.cast || change.index;
      if (reload || change.style) selectActor(reload);
      if (change.line && !reload) setMode("rest");
      dirty = true;
    }
  };
}
