import { writeFileSync } from "node:fs";
import { moods, reactions, emotionalPose } from "../studio/core/animation/portrait-performance.js";

const fields=["brow","worry","asym","lids","gaze","vertical","smile","open","round","cornerL","cornerR","tension","teeth","cheek","tilt"];
const table = entries => "&[\n"+Object.entries(entries).map(([name,pose])=>
  `    (${JSON.stringify(name)},[${fields.map(key=>(pose[key]??0).toFixed(1)).join(",")}]),`).join("\n")+"\n]";
writeFileSync(new URL("../rust/data/emotions.rs",import.meta.url),
  `// Generated from the JS portrait performance catalog.\nconst MOODS: Targets = ${table(moods)};\nconst REACTIONS: Targets = ${table(reactions)};\n`);
const rows=[];
for(const mood of Object.keys(moods)) for(const reaction of Object.keys(reactions)){
  for(const time of [-2,0,18,42,180,430,980,1169,1500,1700,Infinity]){
    const pose=emotionalPose({mood,energy:42,stress:17,intensity:93},{trust:30,close:85,mask:45},
      reaction,time,{phase:.23991});
    rows.push([mood,reaction,time,...fields.map(key=>pose[key])].join("\t"));
  }
}
writeFileSync(new URL("../fixtures/emotion.tsv",import.meta.url),rows.join("\n")+"\n");
