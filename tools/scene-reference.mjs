import { writeFileSync } from "node:fs";
import { createScene, sampleFrame } from "procedural-characters/core";
const actor={actorIndex:3,identity:{phase:.23991,smile:7,lids:-4,brow:6,asym:2,corner:3}};
const fields=["open","round","seal","jaw","spread","tongue","bite","gaze","vertical","lids",
  "tilt","brow","nod","cheek","smile","asym","cornerL","cornerR","breath","blink","followYaw","followPitch",
  "worry","teeth","tension"];
const rows=[];
for(const [mode,idleProfile,loop,muted,idle] of [
  ["idle","full",false,false,true],
  ["speech","full",true,false,true],
  ["speech","retro",true,true,true],
  ["typing","noBreath",false,false,true],
  ["speech","still",false,false,false],
]){
  const scene=createScene({mode,idleProfile,loop,muted,idle,mood:"Ciepło",reaction:"Zaskoczenie",
    reactionAt:460,activityAt:850,text:"Mamo, bądź tu.",energy:42,stress:17,intensity:93,trust:30,close:85,mask:45});
  rows.push(["scene",mode,idleProfile,+loop,+muted,+idle,scene.duration]);
  for(let i=0;i<200;i++){
    const time=i*1250/3;
    const {pose}=sampleFrame(actor,scene,time,{stepMs:125});
    rows.push(["frame",time,...fields.map(k=>pose[k]??0),...(pose.hairSwing??[])]);
  }
}
writeFileSync(new URL("../fixtures/scenes.tsv",import.meta.url),rows.map(row=>row.join("\t")).join("\n")+"\n");
