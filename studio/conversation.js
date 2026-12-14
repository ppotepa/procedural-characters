import * as ProceduralCharacters from "./portrait-player.js";

export function startConversation(studio) {
  const {get,clock:cadence,options:params} = studio;
  const {createPortrait} = ProceduralCharacters;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer=get("renderer");
  renderer.value=params.get("renderer")==="webgl"?"webgl":"svg";
  const people = [get("friend"), get("stranger")];
  const relations = [{trust:92,close:90,mask:4}, {trust:16,close:12,mask:69}];
  const phrases = {PL:get("phrase").defaultValue, EN:"Oh, it's you! Nice to see you."};
  let players = [], actor, duration, scene, clock = 0, playing = false;
  get("reaction").value = "Śmiech";

  function paint() {
    const {fps} = cadence;
    const sample = ProceduralCharacters.frameTime(clock,fps);
    const stepMs = fps ? 1000/fps : 0;
    for (const player of players) player.render(sample,playing,{stepMs});
    get("seek").value = clock;
    get("time").value = (clock/1000).toFixed(2) + " / " + (duration/1000).toFixed(2) + " s";
  }
  function tick(time) {
    const delta = cadence.advance(time, 1000/30);
    if (delta !== null) {
      clock = (clock + delta) % duration;
      paint();
    }
    studio.request(tick);
  }
  function play(value) {
    studio.cancel();
    playing = value;
    get("play").textContent = playing ? "Pauza" : "Odtwórz";
    cadence.reset();
    paint();
    if (playing) studio.request(tick);
  }
  function applyScene() {
    scene = {...scene,idleProfile:studio.idleProfile};
    players.forEach((player,i) => {
      duration = player.setScene({...scene,...relations[i]}) + 1250;
    });
    get("seek").max = duration;
  }
  function configure(run) {
    const text = get("phrase").value.trim();
    scene = {mood:get("mood").value, reaction:get("reaction").value,
      mode:text ? get("mode").value : "idle", language:get("language").value,
      text, reactionAt:460, activityAt:850};
    get("line").textContent = text ? "„" + text + "”" : "";
    applyScene();
    clock = run ? 0 : 920;
    snippet();
    clearExport();
    play(run);
  }
  function snippet() {
    const literal = value => JSON.stringify(value,null,2).replaceAll("<","\\u003c");
    get("snippet").textContent = '<div id="npc"></div>\n<script src="portrait-player.bundle.js"></script>\n<script>\n' +
      'const face = ProceduralCharacters.createPortrait(document.querySelector("#npc"), ' + literal(actor) + ');\n' +
      'const duration = face.setScene(' + literal({...scene,...relations[0]}) + ');\n' +
      `const fps = ${cadence.fps};
const stepMs = fps ? 1000/fps : 0;
const start = performance.now();
let last;
function draw(now) {
  const elapsed = Math.max(0, now-start) % (duration+1250);
  const time = ProceduralCharacters.frameTime(elapsed, fps);
  if (time !== last) {
    face.render(time, true, {stepMs});
    last = time;
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
</script>`;
  }
  let revision = 0;
  const files = get("files"), count = get("count");
  const calculated = new Option();
  let manual = count.value, baking = false;
  function sheetOptions() {
    return {duration,frames:Number(manual),size:Number(get("pixels").value),fps:cadence.fps};
  }
  function updateCount() {
    const {fps} = cadence;
    count.disabled = Boolean(fps);
    get("bake").disabled = baking;
    if (!fps) {
      calculated.remove();
      count.value = manual;
      return;
    }
    let frames;
    try {
      frames = ProceduralCharacters.sheetPlan(sheetOptions()).frames.length;
    } catch (error) {
      frames = Math.ceil(duration*fps/1000);
      files.textContent = error.message;
      get("bake").disabled = true;
    }
    calculated.text = calculated.value = String(frames);
    count.add(calculated);
    calculated.selected = true;
  }
  function clearExport() {
    revision++;
    for (const link of files.querySelectorAll("a")) URL.revokeObjectURL(link.href);
    files.replaceChildren();
    updateCount();
  }
  for (const id of ["side","pixels"]) get(id).onchange = clearExport;
  count.onchange = () => { manual = count.value; clearExport(); };
  get("bake").onclick = async () => {
    clearExport();
    const request = revision;
    const side = Number(get("side").value);
    const options = sheetOptions(), {size} = options;
    baking = get("bake").disabled = true;
    files.textContent = "Rysuję klatki…";
    try {
      const {png,meta} = await players[side].bake(options);
      if (request !== revision) return;
      files.replaceChildren();
      const name = "npc-" + (actor.index+1) + "-" + (side ? "obcy" : "bliski") + "-" + actor.renderer + "-" + size;
      for (const [type,blob] of [["png",png],["json",new Blob([JSON.stringify(meta,null,2)],{type:"application/json"})]]) {
        const link = document.createElement("a");
        link.download = name + "." + type;
        link.href = URL.createObjectURL(blob);
        link.textContent = type === "png" ? "Pobierz PNG" : "Opis klatek JSON";
        files.append(link);
      }
    } catch (error) {
      if (request === revision) files.textContent = "Nie udało się zapisać arkusza. Spróbuj mniejszego rozmiaru.";
      console.error(error);
    } finally { baking = false; updateCount(); }
  };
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
    play(playing);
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
  get("seek").oninput = () => { clock = get("seek").valueAsNumber; play(false); };
  get("play").onclick = () => play(!playing);
  get("replay").onclick = () => { clock=0; play(true); };
  mount();
  return {
    update(change) {
      if (change.cast || change.index) mount();
      else if (change.line) configure(playing);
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
