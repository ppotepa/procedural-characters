import { saveFrame } from "../core/animation/frame-record.js";
import { portraitTile } from "../render/post-portrait.js";
import { download as downloadBlob } from "./download.js";

export function setupPortraitExport({get, canvas, state, effects, drawVector, draw, current}) {
  function download(image,suffix="",name=current().frame.person.name) {
    const a=document.createElement("a");
    a.href=image.toDataURL();
    a.download=name.replace(" ","-")+"-"+suffix+(state.clay&&suffix!=="2D-"?"glina":"kolor")+".png";
    a.click();
  }
  get("save").onclick=async()=>{
    const { frame, target, meshTarget } = current();
    if(!frame) return;
    if(effects.enabled.checked) {
      const viewMode=target,label=frame.person.name;
      const {size}=effects.settings();
      // Capture the same input frame on both sides even when the SVG
      // decoder is still working on a previous preview.
      const {flat,mesh}=await effects.captureTiles(viewMode,canvas,drawVector,meshTarget);
      const output=document.createElement("canvas");
      output.width=viewMode==="both"?size*2:size;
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
    const { frame, frameMotion } = current();
    if(!frame) return;
    const {yaw,pitch,roll,body,distance,crop,azimuth,elevation,fill,shadows,extras,hair,beard,clay}=state;
    const view={yaw,pitch,roll,body,distance,crop,azimuth,elevation,fill,shadows,extras,hair,beard,clay};
    const file=new Blob([JSON.stringify(saveFrame(frame,{...frameMotion,view,postFX:effects.settings(),retro:effects.metadata()}),null,2)],{type:"application/json"});
    downloadBlob(file, frame.person.name.replace(" ","-")+"-frame.json");
  };
  get("angles").onclick=()=>{
    const { frame, frameMotion, target, meshTarget } = current();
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
}
