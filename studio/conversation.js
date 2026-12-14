import { setupConversationSheet } from "./editor/conversation-sheet.js";
import { dialogueRelations, dialogueScene } from "./editor/conversation-scene.js";
import { conversationTransport } from "./editor/conversation-transport.js";
import { embedSnippet } from "./editor/embed.js";
import * as ProceduralCharacters from "./portrait-player.js";

export function startConversation(studio) {
  const {get,clock:cadence,options:params} = studio;
  const {createPortrait} = ProceduralCharacters;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer=get("renderer");
  renderer.value=params.get("renderer")==="webgl"?"webgl":"svg";
  const people = [get("friend"), get("stranger")];
  const phrases = {PL:get("phrase").defaultValue, EN:"Oh, it's you! Nice to see you."};
  let players = [], actor, scene;
  const transport=conversationTransport(studio,paint);
  get("reaction").value = "Śmiech";

  function paint() {
    const {fps} = cadence;
    const {time,duration,playing}=transport;
    const sample = ProceduralCharacters.frameTime(time,fps);
    const stepMs = fps ? 1000/fps : 0;
    for (const player of players) player.render(sample,playing,{stepMs});
    get("seek").value = time;
    get("time").value = (time/1000).toFixed(2) + " / " + (duration/1000).toFixed(2) + " s";
  }
  function play(value) {
    get("play").textContent = value ? "Pauza" : "Odtwórz";
    transport.play(value);
  }
  function applyScene() {
    scene = {...scene,idleProfile:studio.idleProfile};
    players.forEach((player,i) => {
      transport.setDuration(player.setScene({...scene,...dialogueRelations[i]}) + 1250);
    });
    get("seek").max = transport.duration;
  }
  function configure(run) {
    scene=dialogueScene({mood:get("mood").value,reaction:get("reaction").value,
      mode:get("mode").value,language:get("language").value,text:get("phrase").value});
    const {text}=scene;
    get("line").textContent = text ? "„" + text + "”" : "";
    applyScene();
    transport.setTime(run ? 0 : 920);
    snippet();
    clearExport();
    play(run);
  }
  function snippet() {
    get("snippet").textContent = embedSnippet(actor, {...scene,...dialogueRelations[0]}, cadence.fps);
  }
  const clearExport = setupConversationSheet(get, cadence, () => ({players,actor,duration:transport.duration}));
  function mount(keepTime=false) {
    const {seed,people:cast} = studio.cast;
    actor = {seed:seed || undefined,index:studio.index,light:get("light").value,renderer:renderer.value};
    const person = cast[studio.index];
    for (const player of players) player.destroy();
    players = [];
    try {
      for (const target of people) players.push(createPortrait(target,{...actor,person}));
    } catch (error) {
      if (renderer.value !== "webgl") throw error;
      // Either context can fail. The next mount destroys the first one too.
      renderer.value = "svg";
      renderer.querySelector('[value="webgl"]').disabled = true;
      get("rendererNote").hidden = false;
      get("rendererNote").textContent = "Widok 3D jest niedostępny. Włączono 2D. " + error.message;
      return mount(keepTime);
    }
    studio.save(new URLSearchParams({renderer:renderer.value}));
    if(!keepTime) return configure(!reduced);
    applyScene();
    snippet();
    clearExport();
    play(transport.playing);
  }
  renderer.onchange=()=>mount(true);
  get("light").onchange = () => {
    actor.light = get("light").value;
    for (const player of players) player.setLight(actor.light);
    snippet();
    clearExport();
    paint();
  };
  get("language").onchange = () => {
    if (Object.values(phrases).includes(get("phrase").value)) get("phrase").value = phrases[get("language").value];
    configure(!reduced);
  };
  for (const id of ["mood","mode","reaction"]) get(id).onchange = () => configure(!reduced);
  get("apply").onclick = () => configure(true);
  get("seek").oninput = () => { transport.setTime(get("seek").valueAsNumber); play(false); };
  get("play").onclick = () => play(!transport.playing);
  get("replay").onclick = () => { transport.setTime(0); play(true); };
  mount();
  return {
    update(change) {
      if (change.cast || change.index) mount();
      else if (change.line) configure(transport.playing);
      else if (change.fps || change.idle) {
        if (change.idle) applyScene();
        paint();
        snippet();
        clearExport();
      }
    },
    dispose() {
      clearExport();
      for (const player of players) player.destroy();
    }
  };
}
