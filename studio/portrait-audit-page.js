import { auditPortraits } from "./portrait-audit.js";
import { actors } from "./core/character/portrait-people.js";
import { variants } from "./core/character/portrait-cast.js";

export function run() {
  const host=document.createElement("div");
  host.style.width="580px";
  document.body.append(host);
  const cohorts=seeds=>seeds.map(seed=>[seed,variants(actors,seed)]);
  try {
    return auditPortraits(host,cohorts(["2s6ur5","Wierzbin"]),
      cohorts(Array.from({length:10},(_,i)=>"portrait-transfer-"+i)));
  } finally {host.remove();}
}
