import { writeFileSync } from "node:fs";
import { castFor, createScene, sampleFrame, geometryRecord } from "procedural-characters";
const output=process.argv[2];
if(!output) throw Error("Provide an output PCGE file");
const person=castFor("2s6ur5")[13];
const scene=createScene({mode:"speech",text:"Mamo, bądź tu."});
writeFileSync(output,geometryRecord(sampleFrame(person,scene,Number(process.argv[4] ?? 375)), {beard:process.argv[3] ?? "auto"}));
