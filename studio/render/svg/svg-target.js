import { projectedStyle } from "./light-projection.js";
import { makeRig } from "./portrait-rig.js";
import { PRESETS } from "../portrait-styles.js";
import { snapshotRelief } from "./portrait-relief.js";
import { svgGuide } from "../post-guides.js";

// Render exactly the supplied sample. The host can switch people without
// regenerating their identities or advancing an animation clock.
export function svgTarget(host) {
  let last,rig,svg,style,variant,lighting;
  function draw({person,pose},{hair=true,extras=true,beard="auto",playing=false,
    style:next=PRESETS.natural,azimuth,elevation,fill,shadows}={}) {
    const key=[hair,extras,beard].join("/");
    if(last!==person || variant!==key) {
      const a=person.appearance;
      const visible={...a,
        beard:beard==="auto"?(hair?a.beard:null):beard==="none"?null:beard,
        hat:extras?a.hat:null,glasses:extras?a.glasses:null};
      host.replaceChildren();
      rig=makeRig(host,{...person,appearance:visible});
      svg=host.querySelector("svg");
      if(!hair) {
        for(const node of svg.querySelectorAll('[data-layer="hair-front"],[data-layer="hair-back"]'))
          node.setAttribute("display","none");
      }
      last=person;
      variant=key;
      style=null;
    }
    const lightKey=[azimuth,elevation,fill,shadows].join("/");
    if(style!==next || lighting!==lightKey) {
      const overrides=Object.fromEntries(Object.entries({azimuth,elevation,fill,shadows}).filter(([,v])=>v!==undefined));
      rig.setStyle(Object.keys(overrides).length?projectedStyle(next,overrides):next);
      lighting=lightKey;
      style=next;
    }
    rig(pose,pose.blink,playing);
    return svg;
  }
  draw.guide=side=>svgGuide(svg,side);
  draw.snapshot=(size)=>{
    const copy=svg.cloneNode(true);
    snapshotRelief(svg,copy);
    if(size) {
      copy.setAttribute("width",size);
      copy.setAttribute("height",size);
    }
    return new XMLSerializer().serializeToString(copy);
  };
  return draw;
}
