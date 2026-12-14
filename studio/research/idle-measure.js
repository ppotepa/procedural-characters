import {renderer} from "./idle-render.js";
import {profiles} from "./idle-motion.js";

const render=renderer();
window.measure=async ({profile,stable,key,slot})=>{
  const size=96,fps=8,frames=8*fps;
  const config=typeof key==="number"?{...profiles.retro,breath:key}:profiles[key];
  const stats=()=>({changes:0,shirt:0,edge:0,eyes:0,quiet:0});
  let previous,counts;
  for(let i=0;i<frames;i++) {
    const pair=await render({slot,config,t:i*1000/fps,size,fps,profile,stable});
    const samples=pair.map(tile=>new Uint32Array(tile.getContext("2d").getImageData(0,0,size,size).data.buffer));
    counts??=samples.map(stats);
    if(previous) samples.forEach((rgba,index)=>{
      const before=previous[index],row=counts[index];
      const last=row.changes;
      for(let p=0;p<rgba.length;p++) {
        if(rgba[p]===before[p])continue;
        row.changes++;
        const x=p%size/size,y=Math.floor(p/size)/size;
        if(y>=.82) {
          if((rgba[p]>>>24) && (before[p]>>>24))row.shirt++;
          else row.edge++;
        }
        if(x>.33 && x<.67 && y>=.30 && y<.47)row.eyes++;
      }
      if(last===row.changes)row.quiet++;
    });
    previous=samples;
  }
  return counts;
};
