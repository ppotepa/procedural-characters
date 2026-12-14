import {surface,bakeSheet} from "../postfx.js";
import {drawPortrait,portraitTile} from "../render/post-portrait.js";
import {webglTarget} from "../render/webgl/sculpt-scene.js";
import {svgTarget} from "../render/svg/svg-target.js";

export function setupSheetDialog({get,plan,capture,source,schedule,crop,metadata}) {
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
    meta.retro=metadata();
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
  return releaseSheet;
}
