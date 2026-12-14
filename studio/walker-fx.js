import {bakeAtlas,renderFrames,FACINGS} from "./npc-renderer.js";
import {raster,surface} from "./postfx.js";

// Keep one baseline and scale across the cast. Measure every walking pose
// before trimming the renderer's transparent margins.
export function walkerStudio(get,clock) {
  let cards,span,baseline,src,ctx;
  const palette=get("walkPalette"),dither=get("walkDither"),size=get("walkSize");
  function mount(group) {
    cards=group;
    let radius=0,above=0,below=0;
    for(const card of cards) {
      const frames=renderFrames(card.appearance);
      for(const frame of Object.values(frames).flat()) {
        const {pixels,width,origin}=frame;
        for(let i=0;i<pixels.length/4;i++)if(pixels[i*4+3]) {
          const y=Math.floor(i/width)-origin.y;
          radius=Math.max(radius,Math.abs(i%width-origin.x));
          above=Math.max(above,-y);
          below=Math.max(below,y);
        }
      }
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
    span=Math.ceil(Math.max(above+below+5,2*radius+6)/8)*8;
    baseline=span-below-3;
    src=surface(span);
    ctx=src.getContext("2d");
    rebuild();
  }
  function rebuild() {
    const side=+size.value||span;
    const origin={x:side/2,y:Math.round(baseline*side/span)};
    const fx={palette:palette.value,dither:dither.value,amount:+get("walkAmount").value,alpha:128};
    get("walkAmount").disabled=dither.value==="none";
    for(const card of cards) {
      const {raw,png,json}=card;
      const canvas=surface(9*side);canvas.height=FACINGS.length*side;
      const output=canvas.getContext("2d");
      const rects={};
      FACINGS.forEach((facing,row)=>{
        rects[facing]=raw.rects[facing].map((cell,column)=>{
          const x=column*side,y=row*side;
          ctx.clearRect(0,0,span,span);
          ctx.drawImage(raw.canvas,cell.x,cell.y,cell.width,cell.height,
            span/2-cell.origin.x,baseline-cell.origin.y,cell.width,cell.height);
          output.drawImage(raster(src,side,fx),x,y);
          return {x,y,width:side,height:side,origin};
        });
      });
      card.atlas={canvas,rects};
      png.href=canvas.toDataURL();
      const meta={image:png.download,size:side,fx,fps:clock.fps||1000/135,stand:0,walk:[1,2,3,4,5,6,7,8],rects};
      json.href="data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(meta,null,2));
    }
    get("walkInfo").textContent=side+" × "+side+" px · 4 kierunki · postój + 8 klatek chodu";
  }
  get("walkFX").addEventListener("change",rebuild);
  return {mount,rebuild};
}
