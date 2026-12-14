import * as player from "./portrait-player.js";
import {populate} from "./studio-controls.js";
import {studioClock} from "./studio-clock.js";
import {createIdleSettings,setupIdleChoice,setupIdleControls} from "./idle-controls.js";
import {startPortrait} from "./sculpt.js";
import {startStudio} from "./style-lab.js";
import {startLab} from "./expression-lab.js";
import {startConversation} from "./conversation.js";
import {startWalkers} from "./npc-appearance.js";

window.ProceduralCharacters = player;
const editors = {portrait:startPortrait, styles:startStudio, expressions:startLab,
  conversation:startConversation, walkers:startWalkers};
const byId = id => document.getElementById(id);
const clock = studioClock(byId("fps"));
const idleChoice = byId("idleChoice");
const idle = createIdleSettings(() => {refreshChoice(); refresh();});
const refreshChoice = setupIdleChoice(byId("idlePreset"),idle);
refreshChoice();
const workspace = byId("workspace");
const tabs = [...document.querySelectorAll(".studio-nav [data-tab]")];
const views = new Map();
const actor = byId("actor"), seedField = byId("seed");
const params = () => new URLSearchParams(location.hash.slice(1));
let active, cast, lastSeed, index, line, styleChoice = "B", animation;
const slots = new Map();
let noticeTimer;
function notice(message) {
  clearTimeout(noticeTimer);
  byId("notice").textContent = message;
  noticeTimer = setTimeout(() => byId("notice").textContent = "", 3500);
}

function setCast(seed, slot) {
  if (!cast || seed !== cast.seed) {
    cast = {seed, people:player.castFor(seed || undefined)};
    if (seed) lastSeed = seed;
    actor.replaceChildren(...cast.people.map((person,i) => new Option(person.name,i)));
    byId("seedTools").hidden = !seed;
  }
  byId("castMode").value = seed ? "npc" : "base";
  seedField.value = seed;
  index = Math.max(0, Math.min(cast.people.length-1, parseInt(slot,10) || 0));
  actor.value = String(index);
  slots.set(byId("castMode").value,index);
}
function select(slot, seed = cast.seed) {
  setCast(seed,slot);
  refresh();
  save();
}
const roll = () => crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
byId("castMode").onchange = e => {
  const group = e.target.value;
  select(slots.get(group) ?? 0, group === "npc" ? lastSeed || roll() : "");
};
byId("again").onclick = () => select(index,roll());
seedField.onchange = () => select(index,seedField.value.trim().slice(0,64) || cast.seed);
seedField.onkeydown = e => { if (e.key === "Enter") seedField.blur(); };
actor.onchange = () => select(actor.value);
byId("prev").onclick = () => select((index+cast.people.length-1) % cast.people.length);
byId("next").onclick = () => select((index+1) % cast.people.length);
clock.control.onchange = () => refresh();
byId("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    notice("Skopiowano adres widoku i obsady. Tekst kwestii pozostaje w sesji.");
  } catch { notice("Skopiuj adres z paska przeglądarki."); }
};

// A route contains the cast plus only the settings understood by this editor.
// Style A/B travels between the gallery and the expression preview.
function route(name, slot = index, side = styleChoice) {
  const options = new URLSearchParams({tab:name});
  if (cast.seed) options.set("seed",cast.seed);
  else options.set("cast","base");
  options.set("actor",slot);
  const own = views.get(name)?.options;
  if (name === "portrait" && !own) {
    for (const [k,v] of Object.entries({view:"both",color:1,extras:1,hair:1,yaw:0,pitch:0,body:0,live:1})) options.set(k,v);
  }
  if (own) for (const [k,v] of own) options.set(k,v);
  if (name === "expressions" || name === "styles") {
    const source = views.get("styles")?.options ?? views.get("expressions")?.options;
    for (const key of ["style","ref","hat","idle"]) {
      if (source?.has(key)) options.set(key,source.get(key));
      else options.delete(key);
    }
    options.delete("side");
    if (name === "expressions" && side === "A" && options.has("ref")) options.set("side","A");
  }
  if (name === "conversation" && !own && views.has("portrait")) {
    const view = views.get("portrait").options.get("view");
    if (!view || view === "webgl") options.set("renderer","webgl");
  }
  return options;
}
function save() {
  if (!active) return;
  for (const tab of tabs) {
    const hash = "#" + route(tab.dataset.tab);
    if (tab.hash !== hash) tab.hash = hash;
    if (tab.dataset.tab !== active.name) continue;
    if (location.hash !== hash || !history.state?.studio)
      history.replaceState({studio:true},"",hash);
  }
}

// Only the connected editor can schedule a frame. Keep the pending callback
// on its own view so a running animation can resume without a time jump.
function schedule() {
  if (animation || !active?.pending || document.hidden) return;
  animation = requestAnimationFrame(now => {
    animation = 0;
    const frame = active.pending;
    active.pending = null;
    frame?.(now);
  });
}
function suspend() {
  idle.setComparison(false);
  cancelAnimationFrame(animation);
  animation = 0;
  active?.editor?.suspend?.();
}
function snapshot() {
  const options = active.name === "expressions" ? route("expressions") : null;
  return {cast,index,fps:clock.fps,line,idle:active.idleProfile,
    style:options && JSON.stringify([options.get("style"),options.get("ref"),options.get("hat"),options.get("side")])};
}
function refresh() {
  const view = active, state = snapshot(), before = view.state;
  view.state = state;
  const changed = {};
  for (const key in state) changed[key] = before[key] !== state[key];
  view.editor.update(changed);
  view.idleControls?.refresh();
  schedule();
}

function mount(name, options, showcase) {
  const root = byId("view-"+name).content.firstElementChild.cloneNode(true);
  for (const key of ["tab","seed","actor","cast"]) options.delete(key);
  populate(root);
  const view = {
    name,root,clock,options,select,route,showcase,
    get: id => root.querySelector("#"+id),
    get cast() { return cast; },
    get index() { return index; },
    get line() { return line; },
    get idleProfile() { return name === "portrait" ? idle.preview : idle.profile; },
    get stepMs() { return clock.fps ? 1000 / clock.fps : 0; },
    request(callback) { view.pending = callback; if (active === view) schedule(); },
    cancel() { view.pending = null; },
    save(next) {
      view.options = next;
      if (active === view) save();
    },
  };
  views.set(name,view);
  active = view;
  workspace.replaceChildren(root);
  view.state = snapshot();
  const phrase = view.get("phrase"), language = view.get("language");
  if (phrase) {
    if (line) { phrase.value = line.text; language.value = line.language; }
    // Record explicit edits only. Preserve each tool's sample until the user
    // writes a line. Keep dialogue text out of browser history and links.
    function record() {
      line = {text:phrase.value,language:language.value};
      view.state.line = line;
    }
    phrase.addEventListener("input",record);
    phrase.addEventListener("change",record);
    language.addEventListener("change",() => queueMicrotask(record));
    if (name === "expressions") view.get("reset").addEventListener("click",() => queueMicrotask(record));
  }
  view.editor = editors[name](view);
  if (name === "portrait") view.idleControls = setupIdleControls(view,idle);
}
function show(name, {fresh, push = false, focus = false} = {}) {
  suspend();
  clock.reset();
  for (const tab of tabs) {
    const selected = tab.dataset.tab === name;
    tab.tabIndex = selected ? 0 : -1;
    tab.setAttribute("aria-selected",selected);
    if (selected) {
      workspace.setAttribute("aria-labelledby",tab.id);
      document.title = tab.textContent + " · Procedural Characters";
      if (focus) tab.focus();
    }
  }
  if (push) history.pushState({studio:true},"","#"+route(name));
  if (views.has(name)) {
    active = views.get(name);
    workspace.replaceChildren(active.root);
    if (active.state.line !== line && line && active.get("phrase")) {
      active.get("phrase").value = line.text;
      active.get("language").value = line.language;
    }
    refresh();
  } else {
    const showcase = !fresh || !["actor","seed","view"].some(key => fresh.has(key));
    mount(name,fresh ?? route(name),showcase);
  }
  const anchor = name === "portrait" ? active.get("idleEdit") : byId("idleHelp");
  if (anchor.previousElementSibling !== idleChoice) anchor.before(idleChoice);
  save();
  window.scrollTo(0,0);
}

function restore(fresh) {
  // A pasted link is a new study. Its saved A/B settings take precedence
  // over the previous gallery, even on a same-document file:// navigation.
  if (fresh && active) {
    suspend();
    for (const view of views.values()) {
      view.idleControls?.dispose();
      view.editor?.dispose?.();
    }
    views.clear();
    slots.clear();
    active = cast = line = lastSeed = undefined;
  }
  const query = params();
  const name = Object.hasOwn(editors,query.get("tab")) ? query.get("tab") : "portrait";
  const generated = ["portrait","conversation"].includes(name) && query.get("cast") !== "base";
  const seed = query.get("seed")?.trim().slice(0,64) || (generated ? "2s6ur5" : "");
  setCast(seed,query.get("actor") ?? (name === "portrait" ? 2 : name === "expressions" ? 1 : 0));
  styleChoice = query.get("side") === "A" ? "A" : "B";
  show(name,{fresh:fresh || !views.has(name) ? query : undefined});
}
for (const [i,tab] of tabs.entries()) {
  tab.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (tab.dataset.tab !== active.name) show(tab.dataset.tab,{push:true});
  };
  tab.onkeydown = event => {
    const target = {ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:tabs.length-1}[event.key];
    if (event.key === " ") { event.preventDefault(); tab.click(); }
    if (target === undefined) return;
    event.preventDefault();
    const name = tabs[(target+tabs.length)%tabs.length].dataset.tab;
    if (name !== active.name) show(name,{push:true,focus:true});
  };
}
workspace.addEventListener("click",event => {
  const link = event.target.closest("a[data-actor]");
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  styleChoice = link.dataset.side;
  setCast(cast.seed,link.dataset.actor);
  show("expressions",{push:true,focus:true});
});
window.addEventListener("popstate",e => restore(!e.state?.studio));
document.addEventListener("visibilitychange",() => {
  if (document.hidden) { cancelAnimationFrame(animation); animation = 0; }
  else { clock.reset(); refresh(); }
});
restore(true);
