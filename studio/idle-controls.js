import {channels,normalizeIdle,profiles} from "./idle-profiles.js";

const basic = ["blink","eyes","turn","breath"];
const extra = Object.keys(channels).filter(key => !basic.includes(key));

export function createIdleSettings(change) {
  const full = normalizeIdle();
  let selected = full, custom = false, comparing = false, remembered = {};

  function choose(preset) {
    selected = normalizeIdle(preset);
    remembered = {};
    custom = false;
    comparing = false;
    change();
  }
  function edit(overrides) {
    selected = normalizeIdle({...selected,...overrides});
    custom = true;
    comparing = false;
    change();
  }
  return {
    get profile() { return selected; },
    get preview() { return comparing ? full : selected; },
    get comparing() { return comparing; },
    get custom() { return custom; },
    choose,
    edit,
    setComparison(value) {
      if (value === comparing) return;
      comparing = value;
      change();
    },
    gain(key) { return selected.weights[key] || remembered[key] || 1; },
    setWeight(key, weight) {
      if (weight) remembered[key] = weight;
      else if (selected.weights[key]) remembered[key] = selected.weights[key];
      edit({weights:{...selected.weights,[key]:weight}});
    },
  };
}

// A single select travels with the active editor. Only Portrait owns the
// detailed controls, even when a session starts on a different tab.
export function setupIdleChoice(choice, settings) {
  for (const [key,label] of Object.entries(profiles)) choice.add(new Option(label,key));
  const own = new Option("Własny","custom");
  own.hidden = true;
  own.disabled = true;
  choice.add(own);
  choice.onchange = () => settings.choose(choice.value);
  return () => {
    const {preset} = settings.profile;
    choice.value = settings.custom ? "custom" : preset;
    choice.title = (settings.custom ? "Własne ustawienia profilu „"+profiles[preset]+"”" : profiles[preset]) +
      " · Dostosuj w Portrecie";
  };
}

export function setupIdleControls(studio, settings) {
  const {root,get} = studio;
  const edit = get("idleEdit"), panel = get("idlePanel");
  const close = get("idleClose"), previous = get("portraitPanels");
  const stage = get("stage"), spacing = get("idleSpacing"), snap = get("idleSnap");
  const compare = get("idleCompare"), blink = get("idleJumpBlink"), turn = get("idleJumpTurn");
  const feedback = get("idlePreviewNote");
  const full = normalizeIdle();
  const knobs = new Map();
  let scroll;

  function addKnob(key, list) {
    const row = document.createElement("div");
    row.className = "idle-control";
    row.innerHTML = `<label><input type="checkbox" data-idle-toggle="${key}">${channels[key]}</label>
      <input id="idle-${key}" type="range" min="1" max="100" data-idle-weight="${key}" aria-label="Siła ruchu · ${channels[key]}">
      <output for="idle-${key}"></output><p id="idle-${key}-note" class="hint" hidden></p>`;
    const [toggle, slider] = row.querySelectorAll("input");
    const out = row.querySelector("output"), note = row.querySelector("p");
    const gain = () => slider.valueAsNumber / 100;
    slider.oninput = () => settings.setWeight(key,gain());
    toggle.onchange = () => settings.setWeight(key,toggle.checked ? gain() : 0);
    knobs.set(key,{toggle,slider,out,note});
    list.append(row);
  }
  for (const key of basic) addKnob(key,get("idleBasic"));
  for (const key of extra) addKnob(key,get("idleExtra"));

  function blockingReason(key) {
    if (key === "turn" && stage.dataset.view === "svg") return "Obrót głowy działa w widoku 3D.";
    if (key !== "turn" && key !== "eyes") return "";
    if (get("action").value === "typing") return "";
    if (!get("autoLook").checked) return "Ręczny cel zastępuje automatyczne spojrzenie i obrót.";
    if (key === "eyes" && get("contact").checked) return "Kontakt wzrokowy ustala kierunek spojrzenia.";
    return "";
  }

  function refresh() {
    const {preset,weights,spacing:periods,snap:align} = settings.profile;
    get("idleReset").title = "Przywróć „"+profiles[preset]+"”";
    spacing.value = periods;
    snap.checked = align;
    snap.disabled = !weights.blink;
    const fps = studio.clock.fps;
    get("idleSnapHint").textContent = !weights.blink ? "Włącz mruganie, aby wyrównać je do klatki."
      : !align ? "Wyrównanie działa przy 4–12 FPS."
      : !fps ? "Podgląd płynny. Wyrównanie zadziała w arkuszu 12 FPS."
      : fps > 12 ? "Przy "+fps+" FPS mruganie jest płynne. Wybierz 4–12 FPS, aby je wyrównać."
      : "Przy "+fps+" FPS mrugnięcie zajmuje jedną klatkę ("+Math.round(1000/fps)+" ms).";
    spacing.disabled = !["eyes","turn"].some(key => weights[key] && !blockingReason(key));
    let activeCount = 0;
    for (const [key,{toggle,slider,out,note}] of knobs) {
      const reason = blockingReason(key);
      if (weights[key] && !reason) activeCount++;
      toggle.checked = !!weights[key];
      toggle.disabled = !!reason;
      slider.disabled = !!reason || !weights[key];
      slider.value = Math.round(settings.gain(key)*100);
      const percent = slider.value+"%";
      slider.setAttribute("aria-valuetext",percent);
      const value = weights[key] ? percent : "—";
      if (out.value !== value) out.value = value;
      note.textContent = reason;
      note.hidden = !reason;
      for (const input of [toggle,slider]) {
        if (reason) input.setAttribute("aria-describedby",note.id);
        else input.removeAttribute("aria-describedby");
      }
    }
    const extraCount = extra.filter(key => weights[key]).length;
    const counter = get("idleCount"), count = activeCount+" / "+knobs.size;
    if (counter.value !== count) counter.value = count;
    get("idleExtraCount").textContent = "· "+extraCount+" z "+extra.length;
    const active = settings.preview.weights;
    blink.disabled = !active.blink;
    turn.disabled = !active.turn || !!blockingReason("turn");
    turn.title = blockingReason("turn");
    compare.disabled = settings.profile === full;
    compare.setAttribute("aria-pressed",settings.comparing);
    compare.textContent = settings.comparing ? "Wróć do ustawień" : "Porównaj z pełnym";
    const message = settings.comparing ? "Pełny ruch na tej samej klatce." : "";
    if (feedback.textContent !== message) feedback.textContent = message;
  }

  function togglePanel(open) {
    if (open) scroll = [window.scrollX, window.scrollY];
    previous.hidden = open;
    panel.hidden = !open;
    get("idleActions").hidden = !open;
    edit.setAttribute("aria-expanded",open);
    if (open) {
      refresh();
      close.focus({preventScroll:true});
      if (matchMedia("(max-width:880px)").matches) stage.scrollIntoView({block:"start"});
      close.scrollIntoView({block:"nearest"});
    } else {
      settings.setComparison(false);
      edit.focus({preventScroll:true});
      window.scrollTo(...scroll);
    }
  }
  function jump(key) {
    const {editor,stepMs} = studio;
    const step = stepMs || 1000/60;
    const start = Math.round(get("time").valueAsNumber/step);
    const end = start + Math.ceil(20000/step);
    function strength(index) {
      const pose = editor.sampleIdle(index*step,stepMs);
      return key === "blink" ? pose.blink : Math.hypot(pose.followYaw,pose.followPitch);
    }
    const threshold = .001;
    let inside = strength(start)>threshold;
    let peak = 0, picked;
    for (let frame = start+1; frame <= end; frame++) {
      const amount = strength(frame);
      if (amount <= threshold) {
        if (peak) break;
        inside = false;
      } else if (!inside && amount > peak) {
        peak = amount;
        picked = frame*step;
      }
    }
    if (picked !== undefined) editor.seek(picked);
    else feedback.textContent = "Brak kolejnego akcentu w ciągu 20 s.";
  }
  blink.onclick = () => jump("blink");
  turn.onclick = () => jump("turn");
  compare.onclick = () => {
    studio.editor.pause();
    settings.setComparison(!settings.comparing);
  };
  edit.onclick = () => togglePanel(panel.hidden);
  close.onclick = () => togglePanel(false);
  root.addEventListener("keydown",event => {
    if (event.key !== "Escape" || panel.hidden || event.defaultPrevented || event.target.closest("dialog")) return;
    event.preventDefault();
    togglePanel(false);
  });
  root.addEventListener("change",event => {
    if (["action","autoLook","contact"].includes(event.target.id)) refresh();
  });
  get("idleReset").onclick = () => settings.choose(settings.profile.preset);
  spacing.onchange = () => settings.edit({spacing:+spacing.value});
  snap.onchange = () => settings.edit({snap:snap.checked});
  const observer = new MutationObserver(refresh);
  observer.observe(stage,{attributes:true,attributeFilter:["data-view"]});
  refresh();
  return {refresh,dispose:() => observer.disconnect()};
}
