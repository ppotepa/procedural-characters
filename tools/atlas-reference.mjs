import { writeFileSync } from "node:fs";
import { sheetPlan } from "../studio/core/pixel/sheet-plan.js";

const rows=[];
for(const [duration,size,frames,fps] of [
  [251,16,48,8],[1001,96,48,24],[833.33,128,48,6],[775,64,7,0],
  [20000,16,48,60],[4000,512,48,16],[4001,512,48,16],[20001,16,48,60],
]){
  const input=[duration,size,frames,fps];
  let plan;
  try {plan=sheetPlan({duration,size,frames,fps});} catch {rows.push(["invalid",...input]);continue;}
  rows.push(["plan",...input,plan.columns,plan.rows,plan.interval,plan.fps,plan.frames.length]);
  for(const frame of plan.frames) rows.push(["cell",frame.x,frame.y,frame.time,frame.duration]);
}
writeFileSync(new URL("../fixtures/atlas.tsv",import.meta.url),rows.map(row=>row.join("\t")).join("\n")+"\n");
