import {surface,sheetPlan,bakeSheet} from "./postfx.js";
import {drawPortrait,portraitTile,portraitTileRegions,thumbnailSource} from "./post-portrait.js";
import {createRetro,patchRetro,resetSection,spriteSettings} from "./retro-presets.js";
import {createScreen} from "./retro-screen.js";
import {createOptics} from "./retro-optics.js";
import {setupRetroControls} from "./retro-controls.js";
import {readRetro,writeRetro,retroMetadata} from "./retro-codec.js";
import {fxProfiles} from "./post-profiles.js";
import {webglTarget} from "./sculpt-scene.js";
import {svgTarget} from "./svg-target.js";

export const crop="-148 42 696 696";

export function setupEffects({get,clock},schedule,capture,initial) {
  const fps=clock.control,enabled=get("fxOn"),source=get("fxSource"),duration=get("fxDuration");
  let state=readRetro(initial);
  let view,previewPerson,previewView;
  const screens=new Map(["fxVector","fxMesh"].map(id=>[id,createScreen()]));
  const optics=new Map([...screens.keys()].map(id=>[id,createOptics()]));
  let screenTime=0;
  const screenPending=new Set();
  const buttons=new Map();
  for(const [key,{name,hint,size}] of Object.entries(fxProfiles)) {
    const button=document.createElement("button");
    button.dataset.profile=key;
    button.title=size+" px · "+hint;
    button.append(surface(size),name);
    button.onclick=()=>dispatch({type:"preset",id:key});
    get("fxProfiles").append(button);
    buttons.set(key,button);
  }
  // A contact sheet of this actor, frozen while the large preview animates.
  function thumbnails(sample,person,target) {
    if(previewPerson!==person||previewView!==target)return;
    for(const [key,button] of buttons) {
      const {size,fx}=fxProfiles[key];
      button.firstChild.replaceWith(sample(size,fx));
    }
  }

  const settings=()=>spriteSettings(state,+fps.value);
  const controls=setupRetroControls(get,dispatch);
  let phrase=0;
  function plan() {
    const options=settings();
    return sheetPlan({...options,duration:duration.disabled?phrase:Math.round(+duration.value*1000),fps:options.fps||12});
  }
  function refresh() {
    controls.refresh(state,view,+fps.value);
    const stage=get("stage");
    const {mode,tint}=state.screen;
    stage.dataset.screen=state.enabled&&mode==="crt"?tint:"off";
    const side=state.enabled?state.grid.size:800;
    get("angles").title="PNG "+side*3+" × "+side;
    for(const [key,button] of buttons)
      button.setAttribute("aria-pressed",String(state.enabled&&state.base===key));
    get("fxPhrase").disabled=!phrase;
    duration.disabled=!!phrase && get("fxPhrase").checked;
    try {
      if(!duration.disabled && !duration.validity.valid)throw Error("Czas od 0,1 do 40 s, co 0,1 s.");
      const m=plan();
      get("fxSummary").textContent=m.frames.length+" kl. · "+m.fps+" FPS · "+m.columns*m.size+" × "+m.rows*m.size+" px"+(state.enabled?"":" · bez FX");
      get("fxBake").disabled=false;
    } catch(e) {get("fxSummary").textContent=e.message;get("fxBake").disabled=true;}
  }
  function dispatch(action) {
    switch(action.type) {
      case "preset": state=createRetro(action.id); break;
      case "patch": state=patchRetro(state,action.changes); break;
      case "reset": state=action.section?resetSection(state,action.section):createRetro(state.base); break;
      case "clear": state=createRetro("off"); break;
      case "pixel":
        state=patchRetro(createRetro("off"),{enabled:true,grid:{size:64,alpha:128},
          color:{target:"retro"},dither:{method:"bayer"},smart:{enabled:true,stability:85,features:90}});
        fps.value="8";
        fps.dispatchEvent(new Event("change"));
        break;
    }
    invalidate();
    refresh();
    schedule();
  }
  for(const input of [source,duration,get("fxPhrase")])input.addEventListener("input",refresh);
  function mode(target,ms) {
    if(view!==target)invalidate();
    view=target;
    phrase=ms;
    source.disabled=target!=="both";
    if(source.disabled)source.value=target;
    refresh();
  }
  for(const id of ["fxVector","fxMesh"]) {
    const el=document.createElement("div");
    el.id=id;el.className="fx-preview";el.setAttribute("aria-hidden","true");
    get("stage").append(el);
  }
  let serial=0,displayed=0;
  function invalidate() {
    displayed=++serial;
    screenPending.clear();
    for(const screen of screens.values())screen.reset();
  }
  function publish(id,{canvas,pending}) {
    const host=get(id);
    if(host.firstChild!==canvas)host.replaceChildren(canvas);
    optics.get(id).draw(host,canvas,state.screen);
    if(pending)screenPending.add(id);
    else screenPending.delete(id);
  }
  function advanceScreen(delta) {
    if(!delta)return;
    screenTime+=delta;
    for(const id of screenPending)publish(id,screens.get(id).draw(screenTime));
  }
  // Capture tiles before presentation so exports never read the screen history.
  async function captureTiles(target,canvas,vector,meshTarget) {
    const {size,fx}=settings();
    const mesh=target!=="svg"?portraitTile(meshTarget,canvas,size,fx):null;
    const flat=target!=="webgl"?await portraitTile(vector,null,size,fx):null;
    return {flat,mesh};
  }
  async function render(target,canvas,vector,meshTarget,person) {
    const stamp=++serial;
    const samples=!get("effects").hidden && (previewPerson!==person||previewView!==target);
    if(samples) {
      previewPerson=person;
      previewView=target;
      if(target!=="svg")thumbnails(thumbnailSource(meshTarget,canvas),person,target);
    }
    if(!enabled.checked) {
      displayed=stamp;
      get("stage").classList.remove("processed");
      if(samples && target==="svg")thumbnails(await thumbnailSource(vector,null),person,target);
      return;
    }
    const sampleImage=samples && target==="svg"?thumbnailSource(vector,null):null;
    const {flat,mesh}=await captureTiles(target,canvas,vector,meshTarget);
    if(sampleImage)thumbnails(await sampleImage,person,target);
    if(displayed>stamp)return {flat,mesh};
    displayed=stamp;
    get("stage").classList.add("processed");
    for(const [id,tile] of [["fxVector",flat],["fxMesh",mesh]]) {
      if(tile)publish(id,screens.get(id).submit(tile,screenTime,state.screen,portraitTileRegions(tile)));
    }
    return {flat,mesh};
  }
  const sheet=get("sheet");
  let controller,loopId,urls=[];
  function link(id,blob,name) {
    const a=get(id);
    a.href=URL.createObjectURL(blob);urls.push(a.href);a.download=name;
  }
  function replay({canvas,meta,png},name) {
    const loop=get("sheetLoop"),ctx=loop.getContext("2d");
    get("sheetGrid").replaceChildren(canvas);
    loop.width=loop.height=meta.size;
    link("sheetPNG",png,name+".png");
    link("sheetJSON",new Blob([JSON.stringify(meta,null,2)],{type:"application/json"}),name+".json");
    let start=performance.now(),paused=false,position=0,last=-1;
    const button=get("sheetPlay");
    function tick(now) {
      position=Math.max(0,now-start)%meta.duration;
      const i=Math.min(meta.frames.length-1,Math.floor(position*meta.fps/1000));
      if(i!==last) {
        const {x,y}=meta.frames[i],s=meta.size;
        ctx.clearRect(0,0,s,s);ctx.drawImage(canvas,x,y,s,s,0,0,s,s);last=i;
      }
      if(!paused)loopId=requestAnimationFrame(tick);
    }
    button.onclick=()=>{
      paused=!paused;
      button.textContent=paused?"Odtwórz":"Pauza";
      if(paused)cancelAnimationFrame(loopId);
      else {start=performance.now()-position;tick(performance.now());}
    };
    button.textContent="Pauza";
    tick(start);
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)button.click();
    get("sheetResult").hidden=false;
  }
  get("sheetClose").onclick=()=>sheet.close();
  function releaseSheet() {
    controller?.abort();
    controller=null;
    cancelAnimationFrame(loopId);
    get("sheetPlay").onclick=null;
    for(const url of urls)URL.revokeObjectURL(url);
    urls=[];
    get("sheetGrid").replaceChildren();
  }
  sheet.onclose=()=>{
    // The browser queues 'close'. A newer export may already own the dialog.
    if(sheet.open) return;
    releaseSheet();
    schedule();
  };
  get("fxBake").onclick=async()=>{
    if(sheet.open) return;
    releaseSheet();
    const meta=plan(),scene=capture(meta.interval),mesh=source.value==="webgl";
    meta.retro=retroMetadata(state);
    meta.renderer=source.value;meta.actor=scene.id;meta.idleProfile=scene.idleProfile;
    const request=new AbortController();
    controller=request;
    const progress=get("sheetProgress"),status=get("sheetStatus");
    get("sheetResult").hidden=true;
    progress.hidden=false;progress.value=0;progress.max=meta.frames.length;
    status.textContent="Przygotowanie klatek…";
    sheet.showModal();
    const host=mesh?surface(800):document.createElement("div");
    host.style.cssText="position:fixed;left:-900px;top:0;width:800px;pointer-events:none";
    document.body.append(host);
    let draw;
    try {
      draw=mesh?webglTarget(host):svgTarget(host);
      const result=await bakeSheet(meta,time=>{
        const canvas=mesh?host:null;
        drawPortrait(draw,canvas,scene.sample(time),scene.view,meta,crop);
        return portraitTile(draw,canvas,meta.size,meta.fx);
      },(i,n)=>{
        if(request.signal.aborted)return;
        progress.value=i;
        status.textContent="Klatka "+i+" / "+n;
      },request.signal);
      if(request.signal.aborted)return;
      const name="npc-"+scene.index+"-"+(mesh?"3d":"2d")+"-"+meta.size+"px-"+meta.fps+"fps";
      meta.image=name+".png";
      replay(result,name);
      status.textContent=meta.frames.length+" kl. · "+meta.fps+" FPS · "+meta.size+" × "+meta.size+" px na klatkę";
    } catch(e) {
      if(!request.signal.aborted)status.textContent=e.message;
    } finally {draw?.dispose?.();host.remove();if(controller===request)progress.hidden=true;}
  };
  return {
    mode,render,settings,enabled,fps,captureTiles,advanceScreen,invalidate,
    metadata:()=>retroMetadata(state),
    writeLink:params=>writeRetro(params,state),
    dispose(){
      invalidate();
      for(const layers of optics.values())layers.dispose();
      controls.dispose();
      releaseSheet();
    },
    refreshThumbnails(){previewPerson=null;schedule();},
  };
}
