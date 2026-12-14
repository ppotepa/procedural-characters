import {presets,screenProfiles as screenChoices} from "../retro-presets.js";
import {palettes,paletteNames} from "../core/pixel/palette-catalog.js";

const sections = {
  grid:"Siatka", color:"Kolor", tone:"Tonacja", dither:"Dithering",
  smart:"Czytelność", screen:"Ekran",
};
const screenNames={off:"Czysty",short:"Krótki",retro:"Retro",pc:"PC ’94",arcade:"Arcade RGB",terminal:"Terminal"};

export function setupRetroControls(get, dispatch) {
  const remove=[];
  let displayed;
  const listen=(element,type,handler)=>{
    if(!element)return;
    element.addEventListener(type,handler);
    remove.push(()=>element.removeEventListener(type,handler));
  };
  const preset=get("retroPreset");
  if(preset) {
    preset.replaceChildren(...Object.entries(presets).map(([id,item])=>new Option(item.name,id)));
    const changed=()=>{if(preset.value!==displayed?.base)dispatch({type:"preset",id:preset.value});};
    listen(preset,"input",changed);
    listen(preset,"change",changed);
  }
  const bind=(id,section,field,read=value=>value.value)=>{
    const element=get(id);
    if(!element)return;
    const changed=()=>{
      const value=read(element);
      if(value!==displayed?.[section]?.[field])
        dispatch({type:"patch",changes:{[section]:{[field]:value}}});
    };
    listen(element,"input",changed);
    listen(element,"change",changed);
  };

  const enabled=get("fxOn");
  if(enabled) {
    const changed=()=>{
      if(enabled.checked!==displayed?.enabled)dispatch({type:"patch",changes:{enabled:enabled.checked}});
    };
    listen(enabled,"input",changed);
    listen(enabled,"change",changed);
  }
  const palette=get("fxPalette");
  if(palette&&!Array.from(palette.options).some(option=>option.value==="psx"))
    palette.add(new Option("PSX · RGB555","psx"));
  const dither=get("fxDither");
  if(dither&&!Array.from(dither.options).some(option=>option.value==="psx")) {
    const option=new Option("PSX · macierz 4 × 4","psx");
    option.disabled=true;
    dither.add(option);
  }
  bind("fxSize","grid","size",value=>+value.value);
  bind("fxPalette","color","target",value=>value.value);
  bind("fxLevels","color","levels",value=>+value.value);
  bind("fxDither","dither","method",element=>element.value==="psx"?displayed.dither.method:element.value);
  bind("fxSmartOn","smart","enabled",value=>value.checked);
  bind("fxDepth","smart","depth",value=>value.checked);
  const optics=[["retroLines","lines"],["retroMask","mask"],["retroGlow","glow"]];
  for(const [id,key] of optics)bind(id,"screen",key,value=>+value.value);
  bind("retroTint","screen","tint",value=>value.value);
  bind("retroProtect","screen","protect",value=>value.checked);
  bind("retroScreenStrength","screen","strength",value=>+value.value);
  bind("retroHalfLife","screen","halfLifeMs",value=>+value.value);

  const sliders=[
    ["amount","Siła ditheringu",0,100,"dither","amount","fxSliders"],
    ["alpha","Próg alfa",0,255,"grid","alpha","fxGridSliders"],
    ["contrast","Kontrast",-100,100,"tone","contrast","fxToneSliders"],
    ["saturation","Nasycenie",-100,100,"tone","saturation","fxToneSliders"],
    ["edges","Kontur",0,100,"smart","edges","fxSmart"],
    ["stability","Stabilizacja",0,100,"smart","stability","fxSmart"],
    ["features","Rysy twarzy",0,100,"smart","features","fxSmart"],
  ];
  for(const [id,name,min,max,section,field,containerId] of sliders) {
    const row=document.createElement("label");
    row.className="slider";
    row.innerHTML=name+'<input type="range" id="fx-'+id+'" min="'+min+'" max="'+max+'"><output></output>';
    get(containerId)?.append(row);
    const input=row.querySelector("input"),output=row.querySelector("output");
    listen(input,"input",()=>{
      output.value=input.value;
      dispatch({type:"patch",changes:{[section]:{[field]:input.valueAsNumber}}});
    });
  }
  for(const button of get("retroScreenPresets")?.querySelectorAll("[data-screen-preset]")??[]) {
    listen(button,"click",()=>dispatch({type:"patch",changes:{screen:{...screenChoices[button.dataset.screenPreset]}}}));
  }
  for(const button of get("effects")?.querySelectorAll("[data-retro-reset]")??[]) {
    listen(button,"click",()=>dispatch({type:"reset",section:button.dataset.retroReset}));
  }
  listen(get("retroRestore"),"click",()=>dispatch({type:"reset"}));
  listen(get("fxPixel"),"click",()=>dispatch({type:"pixel"}));
  listen(get("fxReset"),"click",()=>dispatch({type:"clear"}));

  function refresh(state,view,fps) {
    if(!state)return;
    displayed=state;
    const base=presets[state.base]?.state??presets.off.state;
    const put=(id,value)=>{
      const element=get(id);
      if(element)element.value=String(value);
    };
    const check=(id,value)=>{const element=get(id);if(element)element.checked=!!value;};
    const set=(id,value)=>{const element=get(id);if(element)element.disabled=!!value;};
    put("retroPreset",state.base);
    check("fxOn",state.enabled);
    put("fxSize",state.grid.size);
    put("fxPalette",state.color.target);
    put("fxLevels",state.color.levels);
    put("fxDither",state.color.target==="psx"?"psx":state.dither.method);
    check("fxSmartOn",state.smart.enabled);
    check("fxDepth",state.smart.depth);
    for(const [id,key] of optics) {
      put(id,state.screen[key]);
      get(id+"Out").value=state.screen[key]+"%";
    }
    put("retroScreenStrength",state.screen.strength);
    put("retroHalfLife",state.screen.halfLifeMs);
    const strengthOut=get("retroScreenStrengthOut"),halfLifeOut=get("retroHalfLifeOut");
    if(strengthOut)strengthOut.value=state.screen.strength+"%";
    if(halfLifeOut)halfLifeOut.value=state.screen.halfLifeMs+" ms";
    put("retroTint",state.screen.tint);
    check("retroProtect",state.screen.protect);
    for(const [id] of sliders) {
      const input=get("fx-"+id);
      if(input)input.value=String(
        id==="amount"?state.dither.amount:id==="alpha"?state.grid.alpha:
        id==="contrast"?state.tone.contrast:id==="saturation"?state.tone.saturation:state.smart[id]);
      if(input)input.nextElementSibling.value=input.value;
    }
    set("fxDither",state.color.target==="psx");
    set("fxLevels",state.color.target!=="none");
    const psx=get("retroPsxHint");
    if(psx)psx.hidden=state.color.target!=="psx";
    set("fx-stability",!state.smart.enabled);
    set("fx-features",!state.smart.enabled);
    const swatches=get("swatches"),target=state.color.target;
    if(swatches&&swatches.dataset.target!==target) {
      swatches.dataset.target=target;
      swatches.replaceChildren(...(palettes[target]??[]).map(hex=>{
        const chip=document.createElement("span");
        chip.style.background=hex;chip.title=hex;chip.setAttribute("aria-label",hex);
        return chip;
      }));
    }
    if(swatches)swatches.hidden=target==="none"||target==="psx";
    const dirty=[];
    for(const [section,name] of Object.entries(sections)) {
      const edited=JSON.stringify(state[section])!==JSON.stringify(base[section]);
      const mark=get("retro"+section[0].toUpperCase()+section.slice(1)+"Dirty");
      if(mark)mark.textContent=edited?"· zmieniono":"";
      if(edited)dirty.push(name.toLowerCase());
    }
    const summary=get("retroSummary");
    if(summary) {
      const target=state.color.target==="psx"?"PSX":state.color.target==="none"?"RGB":paletteNames[state.color.target]??state.color.target;
      const screen=state.screen.mode==="crt"?"CRT "+state.screen.strength+"%":"bez CRT";
      const method=state.dither.method==="bayer"?"Bayer 4 × 4":state.dither.method==="bayer2"?"Bayer 2 × 2":state.dither.method;
      summary.textContent=(presets[state.base]?.name??state.base)+" · "+state.grid.size+" px · "+target+" · "+method+" · "+screen+
        (dirty.length?" · zmieniono "+dirty.join(", "):"");
    }
    for(const button of get("retroScreenPresets")?.querySelectorAll("[data-screen-preset]")??[]) {
      const expected=screenChoices[button.dataset.screenPreset];
      const selected=Object.entries(expected).every(([key,value])=>state.screen[key]===value);
      button.setAttribute("aria-pressed",String(selected));
    }
    const info=get("retroTraceInfo");
    if(info) {
      if(state.screen.mode!=="crt")info.textContent="Ekran jest czysty.";
      else if(state.screen.strength===0)info.textContent="Powidok wyłączony.";
      else if(Number(fps)>0) {
        const remaining=Math.round(100*2**(-(1000/Number(fps))/state.screen.halfLifeMs));
        info.textContent="Przy "+fps+" FPS do kolejnej klatki zostaje "+remaining+"% śladu.";
      } else info.textContent="Podgląd płynny · zanik "+state.screen.halfLifeMs+" ms.";
    }
    const depth=get("fxDepth");
    if(depth)depth.disabled=view==="svg"||!state.smart.edges;
  }
  return {refresh,dispose(){for(const off of remove.splice(0))off();}};
}
