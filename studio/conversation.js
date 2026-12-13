(() => {
  const get = id => document.getElementById(id);
  const {createPortrait, options} = ProceduralCharacters;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const params = new URLSearchParams(location.hash.slice(1));
  const renderer=get("renderer");
  renderer.value=params.get("renderer")==="webgl"?"webgl":"svg";
  const people = [get("friend"), get("stranger")];
  const relations = [{trust:92,close:90,mask:4}, {trust:16,close:12,mask:69}];
  const phrases = {PL:get("phrase").value, EN:"Oh, it's you! Nice to see you."};
  let players = [], actor, duration, scene, clock = 0, last = 0, playing = false, frame;
  get("seed").value = params.get("seed")?.trim().slice(0,64) || "2s6ur5";
  for (let i=0;i<20;i++) get("actor").add(new Option("NPC " + String(i+1).padStart(2,"0"),i));
  get("actor").value = String(Math.max(0, Math.min(19,parseInt(params.get("actor"),10)||0)));
  for (const name of options.moods) get("mood").add(new Option(name));
  for (const name of options.reactions) get("reaction").add(new Option(name));
  get("reaction").value = "Śmiech";

  function paint() {
    for (const player of players) player.render(clock,playing);
    get("seek").value = clock;
    get("time").value = (clock/1000).toFixed(2) + " / " + (duration/1000).toFixed(2) + " s";
  }
  function tick(time) {
    if (time-last >= 1000/30) {
      clock = (clock + time-last) % duration;
      last = time;
      paint();
    }
    frame = requestAnimationFrame(tick);
  }
  function play(value) {
    cancelAnimationFrame(frame);
    playing = value;
    get("play").textContent = playing ? "Pauza" : "Odtwórz";
    last = performance.now();
    paint();
    if (playing) frame = requestAnimationFrame(tick);
  }
  function configure(run) {
    const text = get("phrase").value.trim();
    scene = {mood:get("mood").value, reaction:get("reaction").value,
      mode:text ? get("mode").value : "idle", language:get("language").value,
      text, reactionAt:460, activityAt:850};
    get("line").textContent = text ? "„" + text + "”" : "";
    players.forEach((player,i) => {
      duration = player.setScene({...scene,...relations[i]}) + 1250;
    });
    get("seek").max = duration;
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
      'const start = performance.now();\nfunction draw(now) {\n  face.render(Math.max(0, now-start) % (duration+1250), true);\n  requestAnimationFrame(draw);\n}\nrequestAnimationFrame(draw);\n</script>';
  }
  let revision = 0;
  const files = get("files");
  function clearExport() {
    revision++;
    for (const link of files.querySelectorAll("a")) URL.revokeObjectURL(link.href);
    files.replaceChildren();
  }
  for (const id of ["side","count","pixels"]) get(id).onchange = clearExport;
  get("bake").onclick = async () => {
    clearExport();
    const request = revision;
    const side = Number(get("side").value);
    const frames = Number(get("count").value), size = Number(get("pixels").value);
    get("bake").disabled = true;
    files.textContent = "Rysuję klatki…";
    try {
      const {png,meta} = await players[side].bake({duration,frames,size});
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
    } finally { get("bake").disabled = false; }
  };
  function mount(keepTime=false) {
    const seed = get("seed").value.trim() || "2s6ur5";
    get("seed").value = seed;
    actor = {seed,index:Number(get("actor").value),light:get("light").value,renderer:renderer.value};
    const person=keepTime?players[0].person:ProceduralCharacters.castFor(seed)[actor.index];
    for (const player of players) player.destroy();
    players = people.map(target => createPortrait(target,{...actor,person}));
    const query = new URLSearchParams({seed,actor:actor.index});
    get("lab").hash=query;
    get("pairLab").hash=new URLSearchParams({seed,actor:actor.index,view:"both",hair:1,extras:1,color:1,yaw:0,pitch:0});
    if(renderer.value==="webgl") query.set("renderer","webgl");
    history.replaceState(null,"","#"+query);
    get("studio").hash = new URLSearchParams({seed, compareMaterials:1});
    if(!keepTime) return configure(!reduced);
    players.forEach((p,i)=>p.setScene({...scene,...relations[i]}));
    snippet();
    clearExport();
    play(playing);
  }
  get("seed").onchange = get("actor").onchange = ()=>mount();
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
  document.addEventListener("visibilitychange",()=>{last=performance.now();});
  mount();
})();
