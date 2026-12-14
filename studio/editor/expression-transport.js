import { mouthOptions, cueAt, cueName } from "./speech-controls.js";
import { phraseTimeline } from "../core/animation/activity.js";

const clamp = (x, min, max) => Math.min(max, Math.max(min, x));

export function expressionTransport(get, cadence) {
  const phrase = get("phrase");
  const progress = get("progress");
  const modes = [...get("activity").children];
  const seek = get("seek"), pause = get("pause"), viseme = get("viseme");
  const language = get("language"), loop = get("loop");
  mouthOptions(viseme);
  let mode = "rest", timeline, paused = false, activityTime = 0;
  let shownCue;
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
  function advance(delta, phraseRate) {
    if (mode !== "rest") {
      activityTime += (delta ?? 0) * phraseRate;
      if (activityTime >= timeline.duration && !paused) {
        if (loop.checked) activityTime %= timeline.duration;
        else setMode("rest");
      }
    }
    const resting = mode === "rest";
    if (!resting) showTime();
    return {mode,timeline,activityTime,resting,viseme:viseme.value};
  }
  return {
    advance, setMode,
    get paused() { return paused; },
    resetInputs() {
      language.value = "PL";
      loop.checked = false;
      phrase.value = phrase.defaultValue;
    },
  };
}
