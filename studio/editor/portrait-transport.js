import { frameTime } from "../core/animation/frame-clock.js";

export function portraitTransport() {
  let time=null, playing=false, spinning=false, spinTime=0, spinRange=65;
  let last=0, screenAt=0, blinkStart=-Infinity;

  function resetTick() {
    last=screenAt=0;
  }

  return {
    get playing() { return playing; },
    get spinning() { return spinning; },
    get time() { return time; },
    get running() { return playing || spinning; },
    play(value) {
      if(value && !spinning) resetTick();
      if(value && time===null) time=0;
      playing=value;
    },
    spin(value,yaw) {
      if(value && !playing) resetTick();
      spinning=value;
      spinRange=Math.max(65,Math.abs(yaw));
      spinTime=Math.asin(yaw/spinRange)*2000;
    },
    stopSpin() { spinning=false; },
    seek(value) {
      time=value;
      blinkStart=-Infinity;
    },
    restart() { time=0; },
    blink(now) { blinkStart=now; },
    resetTick,
    screenDelta(now) {
      const delta=screenAt ? Math.max(0,now-screenAt) : 0;
      screenAt=now;
      return playing || spinning ? delta : 0;
    },
    advance(now,fps) {
      const delta=last ? Math.max(0,now-last) : 0;
      const elapsed=now-blinkStart;
      // The display advances every callback. Continuous pose sampling is capped.
      if(!fps && (playing || spinning) && last && delta<32 && elapsed>230) return null;
      last=now;
      const dt=fps ? delta : Math.min(180,delta);
      if(playing) time+=dt;
      if(spinning) spinTime+=dt;
      const tick=frameTime(playing ? time : spinning ? spinTime : now,fps);
      return {elapsed,tick,time:frameTime(time,fps),yaw:spinning ? spinRange*Math.sin(frameTime(spinTime,fps)/2000) : null};
    },
    yawBefore(ago) { return spinRange*Math.sin((spinTime-ago)/2000); },
  };
}
