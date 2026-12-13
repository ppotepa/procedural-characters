import { hairSwing, manualAngles } from "./sculpt-motion.js";
import { actors } from "./portrait-people.js";
import { variants } from "./portrait-cast.js";
import { samplePerformance, expressionAt, freezeFrame } from "./human-performance.js";
import { phraseTimeline } from "./activity.js";
import { moods,reactions } from "./portrait-performance.js";
import { contactTarget } from "./sculpt-eyes.js";
import { webglTarget } from "./sculpt-scene.js";
import { svgTarget } from "./svg-target.js";

const get=id=>document.getElementById(id);
const query=new URLSearchParams(location.hash.slice(1));
const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
const round=Math.round;
function start() {
  const canvas=get("portrait"),mini=get("mini").getContext("2d");
  let meshTarget;
  const draw=(frame,view)=>meshTarget(frame,view);
  const drawVector=svgTarget(get("vector"));
  const sliders=[
    ["pose","yaw","Obrót głowy",-90,90,25,"°"],
    ["pose","pitch","Pochylenie",-18,18,-2,"°"],
    ["pose","roll","Przechył",-12,12,0,"°"],
    ["pose","body","Barki",-35,35,-12,"°"],
    ["pose","distance","Dystans",1200,4200,2900,""],
    ["pose","crop","Zbliżenie",0,100,0,"%"],
    ["light","azimuth","Kierunek",-110,110,-49,"°"],
    ["light","elevation","Wysokość",-60,80,34,"°"],
    ["light","fill","Wypełnienie",5,100,38,"%"],
    ["look","lookX","Lewo / prawo",-100,100,0,"%"],
    ["look","lookY","Góra / dół",-100,100,0,"%"],
    ["muscles","cornerL","Kącik L",-100,100,0,"%"],
    ["muscles","cornerR","Kącik P",-100,100,0,"%"],
    ["muscles","cheekL","Policzek L",-100,100,0,"%"],
    ["muscles","cheekR","Policzek P",-100,100,0,"%"],
    ["features","open","Usta",-1,100,-1,"%"],
  ];
  // A direct visit opens the live portrait. Parameterized study links
  // open a reproducible still unless playback was requested explicitly.
  const showcase=query.size===0;
  const targets=[...document.querySelectorAll("[data-view]")];
  const initial=targets.find(b=>b.dataset.view===query.get("view"));
  let target=initial?.dataset.view??(showcase?"both":"webgl");
  const state={
    clay:query.has("color")?query.get("color")==="0":target==="webgl" && !showcase,
    shadows:query.get("shadows")!=="0",
    hair:showcase || query.get("hair")==="1",
    extras:showcase || query.get("extras")==="1",
    beard:"auto"
  };
  if([...get("beard").options].some(o=>o.value===query.get("beard")))
    state.beard=get("beard").value=query.get("beard");
  get("beard").onchange=()=>{state.beard=get("beard").value;schedule();};
  let person,cast;
  const manual=manualAngles();
  let spinRange=65,transition;
  let playing=false,spinning=false,blinkStart=-Infinity,clock=null,spinTime=0,last=0,request=0,timeline;
  for (const [section,key,label,min,max,value,unit] of sliders) {
    const row=document.createElement("label");
    row.className="slider";
    row.innerHTML=label+'<input type="range" id="'+key+'" min="'+min+'" max="'+max+'"><output id="'+key+'Out"></output>';
    get(section).append(row);
    if(key==="distance") {
      get(key).step=25;
      row.title="Odległość kamery w jednostkach modelu. Kadr zachowuje skalę na wysokości oczu.";
    }
    const frontal=showcase && ["yaw","pitch","body"].includes(key);
    set(key,query.has(key)?Number(query.get(key)):frontal?0:value);
    get(key).oninput=()=>{
      if(key==="yaw" && spinning) { spinning=false; get('spin').setAttribute('aria-pressed',false); }
      const x=state.yaw,y=state.pitch;
      set(key,get(key).valueAsNumber);
      manual.add(performance.now(),state.yaw-x,state.pitch-y);
      schedule();
    };
  }
  function set(key,value) {
    const input=get(key);
    input.value=value;
    const unit=sliders.find(s=>s[1]===key)[6];
    get(key+"Out").value=key==="open" && get("action").value==="speech"?"Mowa":
      key==="open" && input.valueAsNumber===-1?"Auto":input.value+unit;
    state[key]=input.valueAsNumber/(key==="crop"||key==="fill"?100:1);

  }
  for(const name of Object.keys({...moods,...reactions})) get("emotion").add(new Option(name));
  for(let i=0;i<20;i++) get("actor").add(new Option("NPC "+String(i+1).padStart(2,"0"),i));
  get("actor").value=String(clamp(parseInt(query.get("actor")??"2",10)||0,0,19));
  get("seed").value=query.get("seed")?.trim().slice(0,64)||"2s6ur5";
  function choose() {
    const seed=get("seed").value.trim()||"2s6ur5";
    get("seed").value=seed;
    const actor=Number(get("actor").value);
    if(cast?.seed!==seed) cast={seed,people:variants(actors,seed)};
    person=cast.people[actor];
    manual.clear();

    get("expressionLink").hash=new URLSearchParams({seed,actor});
    get("original").hash=new URLSearchParams({seed,compareRelief:1});
    get("dialogue").hash=new URLSearchParams({seed,actor,renderer:target==="webgl"?"webgl":"svg"});

    transition=null;
    clock=playing?0:null; blinkStart=-Infinity; schedule();
  }
  let lastHash="",needsLink=true;
  function link() {
    const params=new URLSearchParams({seed:cast.seed,actor:get("actor").value});
    if(target!=="webgl") params.set("view",target);
    if(!state.clay) params.set("color",1);
    else if(target!=="webgl") params.set("color",0);
    if(!get("autoLook").checked) params.set("aim",1);
    else if(get("contact").checked) params.set("contact",1);
    if(!state.shadows) params.set("shadows",0);
    if(state.beard!=="auto") params.set("beard",state.beard);
    if(playing && get("action").value==="idle") params.set("live",1);
    for(const key of ["hair","extras"]) if(state[key]) params.set(key,1);
    for(const [,key,,,,value] of sliders) {
      const current=get(key).valueAsNumber;
      if(current!==value) params.set(key,current);
    }
    if(get("emotion").selectedIndex>0) params.set("emotion",get("emotion").value);
    const hash="#"+params;
    if(hash!==lastHash) {
      history.replaceState(null,"",hash);
      lastHash=hash;
    }
  }
  if(Object.hasOwn(moods,query.get("emotion"))||Object.hasOwn(reactions,query.get("emotion")))
    get("emotion").value=query.get("emotion");
  get("actor").onchange=get("seed").onchange=choose;
  for(const [id,delta] of [["prev",-1],["next",1]]) get(id).onclick=()=>{
    const actor=get("actor");
    actor.selectedIndex=(actor.selectedIndex+delta+actor.length)%actor.length;
    choose();
  };
  const tabs=[...document.querySelectorAll(".panes [role=tab]")];
  function selectPanel(selected) {
    for(const tab of tabs) {
      const active=tab===selected;
      tab.setAttribute("aria-selected",active);
      tab.tabIndex=active?0:-1;
      get(tab.getAttribute("aria-controls")).hidden=!active;
    }
  }
  for(const [i,tab] of tabs.entries()) {
    tab.onclick=()=>selectPanel(tab);
    tab.onkeydown=event=>{
      const index={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:tabs.length-1}[event.key];
      if(index===undefined) return;
      event.preventDefault();
      const next=tabs[(index+tabs.length)%tabs.length];
      selectPanel(next);
      next.focus();
    };
  }
  selectPanel(tabs[0]);
  function material(clay) {
    state.clay=clay;
    get("clay").setAttribute("aria-pressed",clay);
    get("color").setAttribute("aria-pressed",!clay);
    schedule();
  }
  get("clay").onclick=()=>material(true);
  get("color").onclick=()=>material(false);
  for(const key of ["shadows","hair","extras"]) {
    get(key).checked=state[key];
    get(key).onchange=()=>{ state[key]=get(key).checked; schedule(); };
  }
  function updateLook(automatic) {
    get("autoLook").checked=automatic;
    get("contact").disabled=!automatic || get("action").value==="typing";
    for(const key of ["lookX","lookY"]) get(key).disabled=automatic;
    schedule();
  }
  get("autoLook").onchange=()=>updateLook(get("autoLook").checked);
  get("contact").checked=query.get("contact")==="1";
  get("contact").onchange=()=>schedule();
  updateLook(query.get("aim")!=="1");
  function spin(value) {
    if(!value && spinning) set("yaw",round(state.yaw));
    if(value&&!playing) last=0;
    manual.clear();
    spinning=value;
    spinRange=Math.max(65,Math.abs(state.yaw));
    spinTime=Math.asin(state.yaw/spinRange)*2000;
    get("spin").setAttribute("aria-pressed",value);
    schedule();
  }
  function switchTarget(next) {
    target=next;
    const flat=next==="svg";
    if(flat && spinning) spin(false);
    for(const button of targets) button.setAttribute("aria-pressed",button.dataset.view===next);
    get("stage").dataset.view=next;
    for(const id of ["materials","rotations","spin","angles","pose"])
      get(id).hidden=flat;
    get("contact").parentElement.hidden=flat;
    get("dialogue").hash=new URLSearchParams({seed:get("seed").value,actor:get("actor").value,renderer:next==="webgl"?"webgl":"svg"});
    get("viewHint").textContent=flat?"SVG · widok z przodu":next==="both"?
      "Wspólna klatka i światło. Obrót dotyczy 3D.":"Przeciągnij portret, żeby obrócić głowę.";
    schedule();
  }
  for(const button of targets) button.onclick=()=>switchTarget(button.dataset.view);
  get("spin").onclick=()=>spin(!spinning);
  get("flip").onclick=()=>{set("azimuth",-state.azimuth);schedule();};
  for(const [key,yaw] of [["front",0],["three",38],["profile",86]]) {
    get(key).onclick=()=>{spin(false);set("yaw",yaw);set("pitch",0);set("roll",0);schedule();};
  }
  get("reset").onclick=()=>{
    spin(false);
    for(const [section,key,,,,value] of sliders) {
      if(section==="pose" || section==="light") set(key,value);
    }
    state.shadows=get("shadows").checked=true;
    schedule();
  };
  let drag;
  canvas.onpointerdown=e=>{
    spin(false);
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,yaw:state.yaw,pitch:state.pitch};
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.onpointermove=e=>{
    if(!drag) return;
    const x=state.yaw,y=state.pitch;
    set("yaw",round(drag.yaw+(e.clientX-drag.x)*.42));
    set("pitch",round(drag.pitch+(e.clientY-drag.y)*.17));
    manual.add(performance.now(),state.yaw-x,state.pitch-y);
    schedule();
  };
  function download(image,suffix="",name=person.name) {
    const a=document.createElement("a");
    a.href=image.toDataURL();
    a.download=name.replace(" ","-")+"-"+suffix+(state.clay&&suffix!=="2D-"?"glina":"kolor")+".png";
    a.click();
  }
  let frame;
  get("save").onclick=async()=>{
    if(!frame) return;
    if(target==="webgl") return download(canvas);
    // Copy the WebGL framebuffer and serialize the SVG before yielding.
    const pair=target==="both", sheet=document.createElement("canvas");
    sheet.width=pair?1600:800;
    sheet.height=800;
    const ctx=sheet.getContext("2d");
    if(pair) ctx.drawImage(canvas,800,0);
    const image=new Image(), label=frame.person.name;
    image.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(drawVector.snapshot(800));
    await image.decode();
    ctx.drawImage(image,0,0,800,800);
    download(sheet,pair?"2D-3D-":"2D-",label);
  };
  get("data").onclick=()=>{
    if(!frame) return;
    const a=document.createElement("a");
    const {yaw,pitch,roll,body,distance,crop,azimuth,elevation,fill,shadows,extras,hair,beard,clay}=state;
    const view={yaw,pitch,roll,body,distance,crop,azimuth,elevation,fill,shadows,extras,hair,beard,clay};
    const file=new Blob([JSON.stringify({...frame,view},null,2)],{type:"application/json"});
    a.href=URL.createObjectURL(file);
    a.download=frame.person.name.replace(" ","-")+"-frame.json";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  get("angles").onclick=()=>{
    if(!frame) return;
    const strip=document.createElement("canvas");
    strip.width=canvas.width*3; strip.height=canvas.height;
    const ctx=strip.getContext("2d");
    for(const [i,yaw] of [0,38,86].entries()) {
      draw(frame,{...state,yaw,pitch:0,roll:0});
      ctx.drawImage(canvas,canvas.width*i,0);
    }
    draw(frame,state);
    download(strip,"3x-");
  };
  let emotion=get("emotion").value;
  get("emotion").onchange=()=>{
    transition=playing?{from:expressionAt(emotion,clock,transition),start:clock}:null;
    emotion=get("emotion").value;
    schedule();
  };
  function play(value) {
    if(value&&!spinning) last=0;
    if(value && clock===null) clock=0;
    playing=value;
    get("motion").dataset.playing=String(value);
    get("motion").textContent=value?"Pauza":"Animuj";
    schedule();
  }
  get("motion").onclick=()=>play(!playing);
  function seek(time) {
    spin(false);
    play(false);
    blinkStart=-Infinity;
    clock=time;
  }
  get("time").oninput=()=>seek(get("time").valueAsNumber);
  get("rest").onclick=()=>{
    get("action").value="idle";
    get("contact").disabled=!get("autoLook").checked;
    get("phraseRow").hidden=true;
    get("open").disabled=false;
    set("open",state.open);
    get("time").max=20000;
    transition=null;
    seek(null);
  };
  get("blink").onclick=()=>{blinkStart=performance.now(); schedule();};
  function activity() {
    const mode=get("action").value;
    get("contact").disabled=!get("autoLook").checked || mode==="typing";
    get("phraseRow").hidden=mode==="idle";
    get("open").disabled=mode==="speech";
    set("open",state.open);
    timeline=phraseTimeline(get("phrase").value,mode==="typing");
    get("time").max=mode==="idle"?20000:timeline.duration;
    transition=null;
    clock=0;
    play(true);
  }
  get("action").onchange=get("phrase").onchange=activity;

  function schedule(updateLink=true) {
    if(updateLink) needsLink=true;
    if(!request) request=requestAnimationFrame(paint);
  }

  function paint(now) {
    request=0;
    if(dialog.open) return;
    const delta=last?Math.min(180,now-last):0;
    if((playing||spinning)&&last&&delta<32 && now-blinkStart>230) {schedule(false);return;}
    last=now;
    if(playing) clock+=delta;
    if(spinning) {
      spinTime+=delta;
      const yaw=spinRange*Math.sin(spinTime/2000);
      set("yaw",round(yaw));
      state.yaw=yaw;
    }
    const mode=get("action").value;
    const options={emotion,transition,mode,timeline,loop:true,
      time:clock,open:state.open,
      adjustments:state,aim:get("autoLook").checked?null:[state.lookX,state.lookY]};
    const pose=samplePerformance(person,options);
    if(get("autoLook").checked && get("contact").checked && mode!=="typing")
      pose.target=contactTarget(state,pose);
    const wallTime=performance.now();
    const settling=manual.active(wallTime) && state.hair;
    state.hairSwing=state.hair && (settling||spinning||clock!==null)?hairSwing(ago=>{
      const turn=spinning?spinRange*Math.sin((spinTime-ago)/2000):0;
      const previous=!ago||clock===null?pose:samplePerformance(person,{...options,time:Math.max(0,clock-ago)});
      return [turn+previous.followYaw,previous.followPitch+(previous.nod??0)*.32];
    },manual.impulse(wallTime)):[0,0];
    const range=get("time"), shown=round(clock??0);
    const interval=mode==="idle"?20000:timeline.duration;
    if(shown>Number(range.max) || clock===null) range.max=interval*Math.max(1,Math.ceil(shown/interval));
    range.value=shown;
    get("timeOut").value=(shown/1000).toFixed(2).replace(".",",")+" s";
    const elapsed=now-blinkStart;
    if(elapsed>=0 && elapsed<225) pose.blink=Math.sin(Math.PI*elapsed/225)**2;
    frame=freezeFrame(person,clock,{...pose,hairSwing:state.hairSwing});
    if(!spinning && needsLink) {link();needsLink=false;}
    if(target!=="svg" && !meshTarget) {
      try { meshTarget=webglTarget(canvas); }
      catch(error) {
        get("error").hidden=false;
        get("error").textContent="Widok 3D jest niedostępny. Włączono 2D. "+error.message;
        for(const button of targets) button.disabled=button.dataset.view!=="svg";
        switchTarget("svg");
      }
    }
    if(target!=="webgl") {
      const svg=drawVector(frame,{...state,playing});
      svg.setAttribute("viewBox","-148 42 696 696");
    }
    if(target!=="svg") {
      draw(frame,state);
      mini.clearRect(0,0,64,64);
      mini.drawImage(canvas,0,0,64,64);
    }
    get("badge").textContent=person.name+(target==="svg"?"":"  /  "+round(state.yaw)+"°");
    if(playing||spinning||settling||elapsed<240) schedule(false);
  }
  // Paint a single thumbnail per frame. Only the open contact sheet uses
  // a second context. Its clock and pose are independent of the live view.
  const dialog=get("gallery");
  let preview, renderPreview, nextThumb;
  get("show").onclick=()=>{
    if(target!=="svg" && !preview) {
      preview=document.createElement("canvas");
      preview.width=preview.height=240;
      renderPreview=webglTarget(preview);
    }
    const grid=get("thumbnails");
    grid.replaceChildren();
    dialog.showModal();
    let i=0;
    function next() {
      if(!dialog.open) return;
      const index=i++, model=cast.people[index];
      const sample=freezeFrame(model,null,samplePerformance(model));
      const tile=document.createElement("button");
      if(target==="svg") {
        grid.append(tile);
        svgTarget(tile)(sample,{azimuth:state.azimuth,elevation:state.elevation,fill:state.fill,shadows:state.shadows});
      } else {
        renderPreview(sample,{...state,clay:false,hair:true,extras:true,beard:"auto",
          hairSwing:[0,0],yaw:index%2?18:-18,pitch:0,roll:0,crop:0,body:0});
        const img=document.createElement("canvas");
        img.width=img.height=preview.width;
        img.getContext("2d").drawImage(preview,0,0);
        tile.append(img);
      }
      tile.append(model.name);
      tile.setAttribute("aria-pressed",model===person);
      tile.onclick=()=>{
        dialog.close();
        get("actor").value=index;
        state.hair=get("hair").checked=true;
        state.extras=get("extras").checked=true;
        material(false);
        choose();
      };
      if(!tile.isConnected) grid.append(tile);
      if(i<cast.people.length) nextThumb=requestAnimationFrame(next);
    }
    nextThumb=requestAnimationFrame(next);
  };
  get("close").onclick=()=>dialog.close();
  dialog.onclose=()=>{cancelAnimationFrame(nextThumb);last=0;schedule();};
  get("fine").open=sliders.some(([section,key])=>section==="muscles"&&state[key]);
  choose();material(state.clay);switchTarget(target);
  if((showcase || query.get("live")==="1") && !matchMedia("(prefers-reduced-motion: reduce)").matches) play(true);
}
try {start();} catch (error) {
  get("error").hidden=false;
  get("error").textContent=error.message;
  console.error(error);
}
