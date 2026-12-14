import { frameTime } from "../core/animation/frame-clock.js";

const { round } = Math;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function bindPortraitTimeline(range, getFps, seek) {
  range.oninput=()=>{
    const time=range.valueAsNumber;
    const fps=getFps();
    // The slider stores whole milliseconds. Recover a fractional frame it
    // displayed rounded down, while keeping other seeks at their input time.
    const sample=frameTime(time+.5,fps);
    seek(fps && round(sample)===time?sample:time);
  };
  range.onkeydown=event=>{
    const fps=getFps();
    if(!fps || event.altKey || event.ctrlKey || event.metaKey) return;
    const direction={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[event.key];
    if(!direction) return;
    event.preventDefault();
    // A native 1 ms nudge would immediately snap back to the same frame.
    // Update the range synchronously so rapid key repeats each take one step.
    const index=round(range.valueAsNumber*fps/1000);
    const next=clamp(index+direction,0,Math.floor(Number(range.max)*fps/1000));
    const time=next*1000/fps;
    range.value=round(time);
    seek(time);
  };
}
