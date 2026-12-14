import { setupEffects,crop } from "./studio-fx.js";
import { frameTime } from "./postfx.js";
import { drawPortrait,portraitTile } from "./post-portrait.js";
import { poseHairSwing, manualAngles } from "./sculpt-motion.js";
import { samplePerformance, expressionAt, freezeFrame } from "./human-performance.js";
import { normalizeIdle } from "./idle-profiles.js";
import { phraseTimeline } from "./activity.js";
import { moods,reactions } from "./portrait-performance.js";
import { contactTarget } from "./sculpt-eyes.js";
import { webglTarget } from "./sculpt-scene.js";
import { svgTarget } from "./svg-target.js";

const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
const round=Math.round;

// The rig consumes scalar controls and a few small vectors (hair and gaze).
// Equality is exact. Even a subpixel change can cross a palette threshold.
function samePose(a,b) {
  const keys=Object.keys(a);
  if(keys.length!==Object.keys(b).length) return false;
  for(const key of keys) {
    const x=a[key],y=b[key];
    if(x===y) continue;
    if(!Array.isArray(x)||!Array.isArray(y)||x.length!==y.length) return false;
    if(x.some((v,i)=>v!==y[i])) return false;
  }
  return true;
}

export function startPortrait(studio) {
  const {get,options:query,showcase,root}=studio;
  const canvas=get("portrait"),mini=get("mini").getContext("2d");
  let meshTarget;
  const draw=(frame,view,options)=>drawPortrait(meshTarget,canvas,frame,view,options);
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
  const targets=[...root.querySelectorAll("[data-view]")];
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
  let playing=false,spinning=false,blinkStart=-Infinity,clock=null,spinTime=0,last=0,timeline;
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
      if(["crop","distance","azimuth","elevation","fill"].includes(key)) effects.invalidate();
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
  function choose() {
    cast=studio.cast;
    person=cast.people[studio.index];
    manual.clear();
    transition=null;
    clock=playing?0:null; blinkStart=-Infinity; schedule();
  }
  let needsLink=true,dirty=true;
  function link() {
    const params=new URLSearchParams();
    if(target!=="webgl") params.set("view",target);
    if(!state.clay) params.set("color",1);
    else if(target!=="webgl") params.set("color",0);
    if(!get("autoLook").checked) params.set("aim",1);
    else if(get("contact").checked) params.set("contact",1);
    if(!state.shadows) params.set("shadows",0);
    if(state.beard!=="auto") params.set("beard",state.beard);
    effects.writeLink(params);
    if(playing && get("action").value==="idle") params.set("live",1);
    for(const key of ["hair","extras"]) if(state[key]) params.set(key,1);
    for(const [,key,,,,value] of sliders) {
      const current=get(key).valueAsNumber;
      if(current!==value) params.set(key,current);
    }
    if(get("emotion").selectedIndex>0) params.set("emotion",get("emotion").value);
    studio.save(params);
  }
  if(Object.hasOwn(moods,query.get("emotion"))||Object.hasOwn(reactions,query.get("emotion")))
    get("emotion").value=query.get("emotion");
  const tabs=[...root.querySelectorAll(".panes [role=tab]")];
  function selectPanel(selected) {
    if(selected===get("fxTab"))effects.refreshThumbnails();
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
  function updateFX() { effects.mode(target,get("action").value==="idle"?0:timeline?.duration??0); }
  function switchTarget(next) {
    target=next;
    updateFX();
    const flat=next==="svg";
    if(flat && spinning) spin(false);
    for(const button of targets) button.setAttribute("aria-pressed",button.dataset.view===next);
    get("stage").dataset.view=next;
    for(const id of ["materials","rotations","spin","angles","pose"])
      get(id).hidden=flat;
    get("contact").parentElement.hidden=flat;
    get("viewHint").textContent=flat?"SVG · widok z przodu":next==="both"?
      "Wspólna klatka i światło. Obrót dotyczy 3D.":"Przeciągnij portret, żeby obrócić głowę.";
    schedule();
  }
  for(const button of targets) button.onclick=()=>switchTarget(button.dataset.view);
  get("spin").onclick=()=>spin(!spinning);
  get("flip").onclick=()=>{set("azimuth",-state.azimuth);schedule();};
  for(const [key,yaw] of [["front",0],["three",38],["profile",86]]) {
    get(key).onclick=()=>{effects.invalidate();spin(false);set("yaw",yaw);set("pitch",0);set("roll",0);schedule();};
  }
  get("reset").onclick=()=>{
    effects.invalidate();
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
  let frame,frameMotion;
  get("save").onclick=async()=>{
    if(!frame) return;
    if(effects.enabled.checked) {
      const current=target,label=frame.person.name;
      const {size}=effects.settings();
      // Capture the same input frame on both sides even when the SVG
      // decoder is still working on a previous preview.
      const {flat,mesh}=await effects.captureTiles(current,canvas,drawVector,meshTarget);
      const output=document.createElement("canvas");
      output.width=current==="both"?size*2:size;
      output.height=size;
      const ctx=output.getContext("2d");
      if(flat)ctx.drawImage(flat,0,0);
      if(mesh)ctx.drawImage(mesh,flat?size:0,0);
      return download(output,"fx-"+size+"px-",label);
    }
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
    const file=new Blob([JSON.stringify({...frame,...frameMotion,view,postFX:effects.settings(),retro:effects.metadata()},null,2)],{type:"application/json"});
    a.href=URL.createObjectURL(file);
    a.download=frame.person.name.replace(" ","-")+"-frame.json";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  get("angles").onclick=()=>{
    if(!frame) return;
    const strip=document.createElement("canvas");
    const {size,fx}=effects.settings();
    const side=effects.enabled.checked?size:canvas.width;
    strip.width=side*3; strip.height=side;
    const ctx=strip.getContext("2d");
    for(const [i,yaw] of [0,38,86].entries()) {
      draw(frame,{...state,yaw,pitch:0,roll:0},{size,fx});
      ctx.drawImage(effects.enabled.checked?portraitTile(meshTarget,canvas,size,fx):canvas,side*i,0);
    }
    draw(frame,state,{size,fx});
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
    effects.invalidate();
    spin(false);
    play(false);
    blinkStart=-Infinity;
    clock=time;
  }
  get("time").oninput=()=>{
    const time=get("time").valueAsNumber;
    const fps=studio.clock.fps;
    // The slider stores whole milliseconds. Recover a fractional frame it
    // displayed rounded down, while keeping other seeks at their input time.
    const sample=frameTime(time+.5,fps);
    seek(fps && round(sample)===time?sample:time);
  };
  get("time").onkeydown=event=>{
    const fps=studio.clock.fps;
    if(!fps || event.altKey || event.ctrlKey || event.metaKey) return;
    const direction={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[event.key];
    if(!direction) return;
    event.preventDefault();
    // A native 1 ms nudge would immediately snap back to the same frame.
    // Update the range synchronously so rapid key repeats each take one step.
    const range=event.currentTarget;
    const index=round(range.valueAsNumber*fps/1000);
    const next=clamp(index+direction,0,Math.floor(Number(range.max)*fps/1000));
    const time=next*1000/fps;
    range.value=round(time);
    seek(time);
  };
  get("rest").onclick=()=>{
    get("action").value="idle";
    get("contact").disabled=!get("autoLook").checked;
    get("phraseRow").hidden=true;
    get("open").disabled=false;
    set("open",state.open);
    get("time").max=20000;
    transition=null;
    updateFX();
    seek(null);
  };
  get("blink").onclick=()=>{blinkStart=performance.now(); schedule();};
  function activity(run=true) {
    const mode=get("action").value;
    get("contact").disabled=!get("autoLook").checked || mode==="typing";
    get("phraseRow").hidden=mode==="idle";
    get("open").disabled=mode==="speech";
    set("open",state.open);
    timeline=phraseTimeline(get("phrase").value,mode==="typing",get("language").value);
    get("time").max=mode==="idle"?20000:timeline.duration;
    transition=null;
    clock=0;
    updateFX();
    play(run);
  }
  get("action").onchange=get("phrase").onchange=get("language").onchange=()=>activity();

  function schedule(updateLink=true) {
    if(updateLink) {needsLink=true;dirty=true;}
    studio.request(paint);
  }

  function sceneOptions(view,stepMs) {
    return {emotion,mode:get("action").value,timeline,loop:true,open:view.open,
      adjustments:view,aim:get("autoLook").checked?null:[view.lookX,view.lookY],
      contact:get("autoLook").checked&&get("contact").checked,
      idleProfile:normalizeIdle(studio.idleProfile),stepMs};
  }
  function studioFrame(model,options,time,view,live) {
    const pose=samplePerformance(model,{...options,time});
    if(options.contact && options.mode!=="typing") pose.target=contactTarget(view,pose);
    const turn=live?.spinning?ago=>spinRange*Math.sin((spinTime-ago)/2000):undefined;
    const swing=view.hair && (time!==null||live?.moving)?poseHairSwing(
      ago=>!ago||time===null?pose:samplePerformance(model,{...options,time:Math.max(0,time-ago)}),
      {weight:options.idleProfile.weights.hair,turn,impulse:live?.impulse},
    ):[0,0];
    if(live?.elapsed>=0 && live.elapsed<225)pose.blink=Math.sin(Math.PI*live.elapsed/225)**2;
    return freezeFrame(model,time,{...pose,hairSwing:swing});
  }
  let previousTick;
  const effects=setupEffects(studio,schedule,stepMs=>{
    const model=person,view={...state},options=sceneOptions(view,stepMs);
    delete view.hairSwing;
    return {id:model.id,index:model.actorIndex+1,view,idleProfile:options.idleProfile,
      sample:time=>studioFrame(model,options,time,view)};
  },query);
  if(effects.enabled.checked || query.has("fx"))selectPanel(get("fxTab"));
  function paint(now) {
    if(dialog.open||get("sheet").open) {last=0;return;}
    const fps=+effects.fps.value;
    const delta=last?Math.max(0,now-last):0;
    effects.advanceScreen(playing||spinning ? delta : 0);
    const elapsed=now-blinkStart;
    const settling=manual.active(now) && state.hair;
    if(!fps && (playing||spinning)&&last&&delta<32 && elapsed>230) {schedule(false);return;}
    last=now;
    if(playing)clock+=fps?delta:Math.min(180,delta);
    if(spinning)spinTime+=fps?delta:Math.min(180,delta);
    const tick=frameTime(playing?clock:spinning?spinTime:now,fps);
    if(fps && previousTick===tick && !dirty && !settling && elapsed>240) {
      if(playing||spinning)schedule(false);
      return;
    }
    const previous=!dirty && playing && !spinning && !settling && frame?.person===person ? frame.pose : null;
    previousTick=tick;dirty=false;
    if(spinning) {
      const yaw=spinRange*Math.sin(frameTime(spinTime,fps)/2000);
      set("yaw",round(yaw));
      state.yaw=yaw;
    }
    const stepMs=fps?1000/fps:0;
    const options={...sceneOptions(state,stepMs),transition};
    const mode=options.mode;
    const time=frameTime(clock,fps);
    frame=studioFrame(person,options,time,state,{spinning,moving:spinning||settling,elapsed,impulse:manual.impulse(now)});
    frameMotion={idleProfile:options.idleProfile,stepMs};
    state.hairSwing=frame.pose.hairSwing;
    const range=get("time"), shown=round(time??0);
    const interval=mode==="idle"?20000:timeline.duration;
    if(shown>Number(range.max) || clock===null) range.max=interval*Math.max(1,Math.ceil(shown/interval));
    range.value=shown;
    get("timeOut").value=(shown/1000).toFixed(2).replace(".",",")+" s";
    if(!spinning && needsLink) {link();needsLink=false;}
    // Keep the playhead and JSON frame current through a hold. User input,
    // including FX edits and seeks, always requests a fresh render.
    if(previous && samePose(previous,frame.pose)) {schedule(false);return;}
    if(target!=="svg" && !meshTarget) {
      try { meshTarget=webglTarget(canvas); }
      catch(error) {
        get("error").hidden=false;
        get("error").textContent="Widok 3D jest niedostępny. Włączono 2D. "+error.message;
        for(const button of targets) button.disabled=button.dataset.view!=="svg";
        switchTarget("svg");
      }
    }
    const optionsFX=effects.enabled.checked?effects.settings():null;
    if(target!=="webgl")drawPortrait(drawVector,null,frame,{...state,playing},optionsFX,crop);
    if(target!=="svg") {
      draw(frame,state,optionsFX);
      mini.clearRect(0,0,64,64);
      mini.drawImage(canvas,0,0,64,64);
    }
    effects.render(target,canvas,drawVector,meshTarget,person).catch(e=>{get("error").hidden=false;get("error").textContent=e.message;});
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
        studio.select(index);
        state.hair=get("hair").checked=true;
        state.extras=get("extras").checked=true;
        material(false);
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
  link();
  return {
    seek,
    pause() {
      if(spinning) spin(false);
      play(false);
    },
    sampleIdle(time,stepMs) {
      // Gesture navigation needs only the primary pose, not the hair history.
      return samplePerformance(person,{...sceneOptions(state,stepMs),transition,time});
    },
    update(change) {
      if(change.idle || change.cast || change.index || change.fps || change.line) effects.invalidate();
      if(change.cast || change.index) choose();
      if(change.line && get("action").value!=="idle") activity(playing);
      if(change.fps) updateFX();
      if(!change.idle || change.cast || change.index || change.line || change.fps) last=0;
      schedule();
    },
    suspend() {
      effects.invalidate();
      if(dialog.open) dialog.close();
      if(get("sheet").open) get("sheet").close();
      last=0;
    },
    dispose() {
      effects.dispose();
      meshTarget?.dispose();
      renderPreview?.dispose();
    }
  };
}
