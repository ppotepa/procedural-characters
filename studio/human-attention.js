import { randomSource } from "./portrait-identity.js";

const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);

// A seeded shift, fixation and return. Every event fits entirely inside
// its time slot, so a seek needs neither integration nor previous frames.
export function attentionAt(identity,timeMs,spacing=1) {
  const neutral={gaze:0,vertical:0,yaw:0,pitch:0};
  if(!Number.isFinite(timeMs) || timeMs<=0) return neutral;
  const period=(3650+identity.phase*480)*spacing;
  const slot=Math.floor(timeMs/period);
  const rand=randomSource("attention/"+identity.phase+"/"+slot);
  const t=timeMs-slot*period-550-1430*rand();
  const hold=440+575*rand();
  if(t<=0 || t>=hold+525) return neutral;
  // The first two shifts in each group explore opposite sides. The third
  // is unconstrained, avoiding a metronomic left/right loop.
  const first=randomSource("side/"+identity.phase+"/"+Math.floor(slot/3))()<.5?-1:1;
  const sign=slot%3===2?(rand()<.5?-1:1):slot%3===0?first:-first;
  const horizontal=sign*(slot%3===0?73+5*rand():28+43*rand());
  const vertical=rand()*45-18;
  const shift=68+rand()*39, release=78+rand()*38;
  const eyes=smooth(t/shift)*(1-smooth((t-hold)/release));
  const delay=110+55*rand();
  const turn=smooth((t-delay)/247)*(1-smooth((t-hold-delay)/355));
  const yaw=turn*horizontal*.038;
  const pitch=turn*vertical*.044;
  // Counter-rotate slightly while the head catches up to the fixation.
  return {gaze:horizontal*eyes-yaw*4,vertical:vertical*eyes-pitch*6,yaw,pitch};
}
