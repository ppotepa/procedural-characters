// Sample a short damped impulse response in milliseconds. Using pose deltas
// keeps a held angle still, including when seeking directly to a timestamp.
const delays=[0,80,170,270,390,540];
const gain=[1,.72,.16,-.19,-.065];
export const settle=delays.at(-1);
export function hairSwing(at,[yaw,pitch]=[0,0]) {
  let prev=at(0);
  for(let i=0;i<gain.length;i++) {
    const next=at(delays[i+1]);
    yaw+=(next[0]-prev[0])*gain[i];
    pitch+=(next[1]-prev[1])*gain[i];
    prev=next;
  }
  return [.081*Math.tanh(yaw*.19),.047*Math.tanh(pitch*.25)];
}

// Pointer and slider input use wall time. Motion authored on the performance
// clock is sampled separately, so a pause never advances the animation.
export function manualAngles() {
  const events=[];
  function trim(now) {
    while(events.length && now-events[0][0]>=settle) events.shift();
  }
  return {
    add(now,x,y) {
      trim(now);
      if(x||y) events.push([now,x,y]);
    },
    active(now) { trim(now); return events.length>0; },
    clear() { events.length=0; },
    impulse(now) {
      trim(now);
      let x=0,y=0;
      // A discrete drag event crosses the same damping curve continuously
      // between taps, even when the pointer stops producing events.
      for(const [stamp,dx,dy] of events) {
        const age=Math.max(0,now-stamp);
        const i=delays.findIndex(t=>t>age)-1;
        const t=(age-delays[i])/(delays[i+1]-delays[i]);
        const amplitude=gain[i]+((gain[i+1]??0)-gain[i])*t;
        x-=dx*amplitude; y-=dy*amplitude;
      }
      return [x,y];
    }
  };
}
