import { writeFileSync } from "node:fs";
import { idleAt, snappedBlink } from "../studio/core/animation/portrait-identity.js";
import { identityFor } from "../studio/core/character/identity.js";

const rows=[];
for(const phase of [identityFor("NPC 11").phase,identityFor("NPC 14").phase,.001953125]) {
  const identity={phase};
  for(let i=0;i<5000;i++){
    const time=i*40, speed=1.15, spacing=1.19, step=125;
    const offsets=idleAt(identity,time,speed,spacing);
    const snapped=snappedBlink(identity,time,speed,step);
    if(i%100 && !offsets.blink && !snapped && Math.abs(offsets.gaze)<6) continue;
    const values=[phase,time,speed,spacing,step,snapped,...Object.values(offsets)];
    const row=Buffer.alloc(values.length*8);
    values.forEach((value,k)=>row.writeDoubleLE(value,k*8));
    rows.push(row);
  }
}
writeFileSync(new URL("../fixtures/idle-sampler.bin",import.meta.url),Buffer.concat(rows));
