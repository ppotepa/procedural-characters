import {bakeAtlas,renderFrames} from "../npc-renderer.js";
import {walkerBounds,walkerFit} from "../core/pixel/walker-atlas.js";
import {walkerFxAtlas} from "../render/walker-fx-atlas.js";

// Keep one baseline and scale across the cast. Measure every walking pose
// before trimming the renderer's transparent margins.
export function walkerStudio(get,clock) {
  let cards,fit;
  const palette=get("walkPalette"),dither=get("walkDither"),size=get("walkSize");
  function mount(group) {
    cards=group;
    let bounds;
    for(const card of cards) {
      const frames=renderFrames(card.appearance);
      bounds=walkerBounds(frames,bounds);
      card.raw=bakeAtlas(frames);
      const footer=document.createElement("footer");
      const link=ext=>{
        const a=document.createElement("a");
        a.download=card.appearance.name+"."+ext;
        a.textContent=ext.toUpperCase();
        footer.append(a);
        return a;
      };
      card.png=link("png");card.json=link("json");
      card.context.canvas.after(footer);
    }
    fit=walkerFit(bounds);
    rebuild();
  }
  function rebuild() {
    const side=+size.value||fit.span;
    const fx={palette:palette.value,dither:dither.value,amount:+get("walkAmount").value,alpha:128};
    get("walkAmount").disabled=dither.value==="none";
    const bake=walkerFxAtlas(fit,side,fx);
    for(const card of cards) {
      const {raw,png,json}=card;
      const {canvas,rects}=card.atlas=bake(raw);
      png.href=canvas.toDataURL();
      const meta={image:png.download,size:side,fx,fps:clock.fps||1000/135,stand:0,walk:[1,2,3,4,5,6,7,8],rects};
      json.href="data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(meta,null,2));
    }
    get("walkInfo").textContent=side+" × "+side+" px · 4 kierunki · postój + 8 klatek chodu";
  }
  get("walkFX").addEventListener("change",rebuild);
  return {mount,rebuild};
}
