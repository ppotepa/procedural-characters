import { writeFileSync } from "node:fs";
import { phraseTimeline } from "../studio/core/animation/activity.js";

const rows=[];
for(const [text,language,typing] of [
  ["  Dźwięk,\tDŻEM i SZCZĘŚCIE!?  ","PL",false],
  ["Maybe Bob wants this. What? Phone!","EN",false],
  ["Witaj  świecie 😊 — pisz dalej…","PL",true],
  ["", "EN", true],
]){
  const timeline=phraseTimeline(text,typing,language);
  rows.push(["timeline",language,+typing,timeline.duration,Buffer.from(text).toString("hex")]);
  for(const cue of timeline.cues) rows.push(["cue",cue.start,cue.ms,cue.label,
    +Boolean(cue.pause),+Boolean(cue.boundary),+Boolean(cue.sentenceEnd),+Boolean(cue.finalRelease),
    cue.wordIndex??0,Buffer.from(cue.text).toString("hex")]);
}
writeFileSync(new URL("../fixtures/speech.tsv",import.meta.url),rows.map(row=>row.join("\t")).join("\n")+"\n");
