import { writeFileSync } from "node:fs";
import { phraseTimeline } from "../studio/core/animation/activity.js";
import { samplePerformance } from "../studio/core/animation/human-performance.js";
const person={actorIndex:3,identity:{phase:.23991,smile:7,lids:-4,brow:6,asym:2,corner:3}};
const base={open:14,round:2,jaw:11,gaze:8,vertical:2,lids:-4,tilt:1,brow:2,nod:0,cheek:5};
const fields=["open","round","seal","jaw","spread","tongue","bite","gaze","vertical","lids",
  "tilt","brow","nod","cheek","smile","asym","cornerL","cornerR","breath","blink","followYaw","followPitch"];
const lines=[];
for (const mode of ["idle","speech","typing"]) {
  const timeline=phraseTimeline("Mamo, bądź tu.",mode==="typing","PL");
  for(let i=0;i<200;i++){
    const time=i*1250/3;
    const pose=samplePerformance(person,{base,time,activityTime:time,mode,timeline,loop:true,stepMs:125,
      idleProfile:{preset:"full",snap:true},articulation:81,gestures:62,jawRange:83,
      expression:.73,motion:.85,aim:i%3===0 ? [12,-8] : null});
    lines.push([mode,i,...fields.map(k=>pose[k]??0)].join("\t"));
  }
}
writeFileSync(new URL("../fixtures/performance.tsv",import.meta.url),lines.join("\n")+"\n");
