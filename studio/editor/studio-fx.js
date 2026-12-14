import {sheetPlan} from "../postfx.js";
import {portraitTile} from "../render/post-portrait.js";
import {thumbnailSource} from "../render/portrait-thumbnails.js";
import {createRetro,patchRetro,resetSection,spriteSettings} from "../retro-presets.js";
import {portraitScreenPreview} from "./portrait-screen-preview.js";
import {setupRetroControls} from "./retro-controls.js";
import {readRetro,writeRetro,retroMetadata} from "../retro-codec.js";
import {fxPresetGallery} from "./fx-preset-gallery.js";
import {setupSheetDialog} from "./sheet-dialog.js";

export const crop="-148 42 696 696";

export function setupEffects({get,clock},schedule,capture,initial) {
  const fps=clock.control,enabled=get("fxOn"),source=get("fxSource"),duration=get("fxDuration");
  let state=readRetro(initial);
  let view;
  const preview=portraitScreenPreview(get,()=>state.screen);
  const presets=fxPresetGallery(get("fxProfiles"),id=>dispatch({type:"preset",id}));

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
    presets.refresh(state);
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
  let serial=0,displayed=0;
  function invalidate() {
    displayed=++serial;
    preview.reset();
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
    const publishThumbnails=get("effects").hidden?null:presets.begin(person,target);
    if(publishThumbnails && target!=="svg") publishThumbnails(thumbnailSource(meshTarget,canvas));
    if(!enabled.checked) {
      displayed=stamp;
      get("stage").classList.remove("processed");
      if(publishThumbnails && target==="svg")publishThumbnails(await thumbnailSource(vector,null));
      return;
    }
    const sampleImage=publishThumbnails && target==="svg"?thumbnailSource(vector,null):null;
    const {flat,mesh}=await captureTiles(target,canvas,vector,meshTarget);
    if(sampleImage)publishThumbnails(await sampleImage);
    if(displayed>stamp)return {flat,mesh};
    displayed=stamp;
    get("stage").classList.add("processed");
    for(const [id,tile] of [["fxVector",flat],["fxMesh",mesh]]) {
      if(tile)preview.submit(id,tile);
    }
    return {flat,mesh};
  }
  const releaseSheet=setupSheetDialog({get,plan,capture,source,schedule,crop,metadata:()=>retroMetadata(state)});
  return {
    mode,render,settings,enabled,fps,captureTiles,advanceScreen:preview.advance,invalidate,
    metadata:()=>retroMetadata(state),
    writeLink:params=>writeRetro(params,state),
    dispose(){
      displayed=++serial;
      presets.invalidate();
      preview.dispose();
      controls.dispose();
      releaseSheet();
    },
    refreshThumbnails(){presets.invalidate();schedule();},
  };
}
