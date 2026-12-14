import { composePhosphor, decayAt, excitePhosphor } from "./crt-phosphor.js";

function dimensions(tile) {
  return {width:tile.width,height:tile.height};
}

function readPixels(tile) {
  const {width,height}=dimensions(tile);
  const context=tile.getContext("2d",{willReadFrequently:true});
  if(!context)throw new TypeError("Screen tile must provide a 2D canvas context");
  return {width,height,data:context.getImageData(0,0,width,height).data};
}

function makeCanvas(width,height) {
  const canvas=document.createElement("canvas");
  canvas.width=width;
  canvas.height=height;
  return canvas;
}

/** Create one independent CRT afterglow buffer for a renderer. */
export function createScreen() {
  let width=0,height=0,canvas=null;
  let previous=null,previousRegions=null,source=null;
  let energy=null,energyAlpha=null,energyAt=0,active=false,screenSettings=null;
  let context=null,image=null,settingsKey=null;

  function clearHistory(keepSource=false) {
    previous=null;previousRegions=null;
    energy=null;energyAlpha=null;energyAt=0;active=false;
    if(!keepSource)source=null;
  }

  function setSize(w,h) {
    if(w===width&&h===height)return;
    width=w;height=h;
    canvas=makeCanvas(width,height);
    context=canvas.getContext("2d",{willReadFrequently:true});
    image=context.createImageData(width,height);
    clearHistory();
  }

  function output(nowMs) {
    if(!source)return {canvas:null,pending:false};
    if(!active||!energy)return {canvas:source.canvas,pending:false};
    const age=Math.max(0,nowMs-energyAt);
    const halfLife=screenSettings?.halfLifeMs||1;
    const decay=decayAt(age,halfLife);
    const pending=composePhosphor(source.data,width,height,energy,energyAlpha,decay,screenSettings?.tint,image.data);
    if(!pending) {
      active=false;
      energy=null;energyAlpha=null;
      return {canvas:source.canvas,pending:false};
    }
    context.putImageData(image,0,0);
    return {canvas,pending:true};
  }

  function submit(tile,nowMs,settings,regions) {
    if(!tile||!Number.isFinite(nowMs))throw new TypeError("submit requires a canvas tile and finite monotonic time");
    const nextSettings=settings||{mode:"off",strength:0};
    const nextKey=JSON.stringify(nextSettings);
    if(settingsKey!==null&&nextKey!==settingsKey)clearHistory(true);
    settingsKey=nextKey;
    screenSettings=nextSettings;
    const enabled=screenSettings.mode==="crt"&&Number(screenSettings.strength)>0;
    if(!enabled) {
      source={canvas:tile,data:null};
      clearHistory(true);
      return {canvas:tile,pending:false};
    }
    const {width:w,height:h,data}=readPixels(tile);
    setSize(w,h);
    source={canvas:tile,data};

    const strength=Math.max(0,Math.min(100,Number(screenSettings.strength)||0))/100;
    const halfLife=Math.max(1,Number(screenSettings.halfLifeMs)||1);
    const validPrevious=previous&&previous.length===data.length;
    if(!energy||energy.length!==data.length) {
      energy=new Float32Array(data.length);
      energyAlpha=new Float32Array(data.length/4);
      energyAt=nowMs;
    } else {
      const elapsed=Math.max(0,nowMs-energyAt);
      const decay=decayAt(elapsed,halfLife);
      for(let i=0;i<energy.length;i++)energy[i]*=decay;
      for(let p=0;p<energyAlpha.length;p++)energyAlpha[p]*=decay;
      energyAt=nowMs;
    }

    if(validPrevious) excitePhosphor({data,previous,width,height,energy,energyAlpha,strength,
      protect:screenSettings.protect!==false,regions,previousRegions});
    // getImageData already returned an independent snapshot.
    previous=data;
    previousRegions=regions?.slice()||null;
    active=energy.some(value=>value>0)||energyAlpha.some(value=>value>0);
    return output(nowMs);
  }

  return {
    submit,
    // Borrow the original readback only for a settled tile. The active
    // trail goes through Canvas premultiplication before display.
    sourcePixels(tile) { return tile === source?.canvas ? source.data : null; },
    draw(nowMs) {
      if(!Number.isFinite(nowMs))throw new TypeError("draw requires finite monotonic time");
      if(!screenSettings||screenSettings.mode!=="crt"||Number(screenSettings.strength)<=0) {
        clearHistory(true);
        return {canvas:source?.canvas||null,pending:false};
      }
      return output(nowMs);
    },
    reset() {
      clearHistory();
      width=height=0;canvas=null;context=null;image=null;screenSettings=null;settingsKey=null;
    }
  };
}
