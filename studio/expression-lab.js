import { expressionSessions } from "./editor/expression-session.js";
import { expressionTransport } from "./editor/expression-transport.js";
import { groups } from "./editor/expression-controls.js";
import { emotionalPose } from "./core/animation/portrait-performance.js";
import { samplePerformance } from "./core/animation/human-performance.js";
import { makeRig } from "./render/svg/portrait-rig.js";

import {linkedStyle,withHat} from "./editor/studio-controls.js";
import {PRESETS} from "./render/portrait-styles.js";
export function startLab(studio) {
  const {get,clock:cadence,root} = studio;
  const mood = get("mood");
  const reaction = get("reaction");
  const listener = get("listener");
  const day = get("day");
  const hold = get("hold");
  const transport = expressionTransport(get,cadence);
  let clock = 0, dirty = true;
  for (const event of ["click", "input", "change"]) {
    root.addEventListener(event, () => { dirty = true; }, true);
  }
  const idle = get("idle");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  idle.checked = !reduced;
  const loadSession=expressionSessions();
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
    transport.setMode("rest");
    ({settings,relation}=loadSession(actor,listener.value,day.value,day.selectedIndex,reset));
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
    if (!reduced && !transport.paused) started = clock;
    else freeze(true);
  }
  reaction.onchange = () => { if (!held) play(); };
  get("play").onclick = play;
  get("reset").onclick = () => {
    reaction.selectedIndex = 0;
    transport.resetInputs();
    idle.checked = !reduced;
    load(true);
  };

  function draw(time) {
    studio.request(draw);
    const delta = transport.paused ? null : cadence.advance(time);
    if (delta === null && !dirty) return;
    dirty = false;
    const s = settings;
    clock += delta ?? 0;
    const elapsed = clock - started;
    if (elapsed >= s.onset + s.holdMs + s.release) started = undefined;
    const age = held ? Infinity : started === undefined ? null : elapsed;
    const pose = emotionalPose(s,relation,reaction.value,age,actor.identity);
    const phraseRate = .4 + s.speed/80;
    const {mode,timeline,activityTime,resting,viseme} = transport.advance(delta,phraseRate);
    const motionTime = idle.checked && viseme === "AUTO" ? (resting ? clock : activityTime) : null;
    const sampled = samplePerformance(actor,{
      base:pose,mode:resting?"idle":mode,timeline,time:motionTime,activityTime,
      viseme:viseme,articulation:s.articulation,gestures:s.gestures,jawRange:s.jawRange,
      expression:s.baseline/100,motion:s.idleGain/100,blinkSpeed:.55+s.blink/100,
      idleProfile:studio.idleProfile,stepMs:studio.stepMs,motionRate:resting ? 1 : phraseRate
    });
    for (const rig of rigs) rig(sampled,sampled.blink,!transport.paused);
  }
  studio.request(draw);
  return {
    update(change) {
      const reload = change.cast || change.index;
      if (reload || change.style) selectActor(reload);
      if (change.line && !reload) transport.setMode("rest");
      dirty = true;
    }
  };
}
