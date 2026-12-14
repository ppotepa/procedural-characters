import { writeFileSync } from "node:fs";
import { phraseTimeline, applyActivity } from "../studio/core/animation/activity.js";

const mouth=["open","round","seal","jaw","spread","tongue","bite"];
const face=["gaze","vertical","lids","tilt","brow","nod","cheek"];
const rows=[];
for(const [text,language,typing] of [
  ["Mamo, po prostu bądź tu.","PL",false],
  ["Maybe Bob wants this.","EN",false],
  ["Pismo, klawisze i pauza.","PL",true],
]){
  const mode=typing ? "typing" : "speech";
  const timeline=phraseTimeline(text,typing,language);
  rows.push(["timeline",timeline.duration,+typing]);
  for(const cue of timeline.cues) rows.push(["cue",cue.start,cue.ms,
    ...mouth.map(k=>cue[k]),+Boolean(cue.pause),+Boolean(cue.boundary),+Boolean(cue.sentenceEnd),cue.wordIndex??0]);
  const times=[...new Set(timeline.cues.flatMap(cue=>[cue.start,cue.start+1,cue.start+18,cue.start+cue.ms-1]))];
  for(const time of times) {
    const pose={open:14,round:2,jaw:11,gaze:8,vertical:2,lids:-4,tilt:1,brow:2,nod:0,cheek:5};
    const progress=applyActivity(pose,mode,timeline,time,81,62,3);
    rows.push(["sample",time+timeline.duration,progress,...[...mouth,...face].map(k=>pose[k]??0)]);
  }
}
writeFileSync(new URL("../fixtures/articulation.tsv",import.meta.url),rows.map(row=>row.join("\t")).join("\n")+"\n");
