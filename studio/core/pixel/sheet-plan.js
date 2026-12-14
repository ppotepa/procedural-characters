export { frameTime } from "../animation/frame-clock.js";

export function sheetPlan({duration, size=128, frames=48, fps=0, fx={}}) {
  if(!Number.isFinite(duration)||duration<=0||!Number.isInteger(size)||size<16||size>512||
     !Number.isInteger(fps)||fps<0||fps>60) throw new RangeError("Invalid duration, resolution or FPS");
  const count=fps?Math.ceil(duration*fps/1000):frames;
  const columns=Math.ceil(Math.sqrt(count)),rows=Math.ceil(count/columns);
  if(!Number.isInteger(count)||count<1||count>1200||columns*size>4096)
    throw new RangeError("Za duży arkusz. Zmniejsz rozdzielczość, czas lub FPS (limit 4096 px i 1200 klatek).");
  const interval=fps?1000/fps:duration/count;
  // The final cell may be shorter. Sample every gesture with the nominal
  // interval, including sheets requested by frame count instead of FPS.
  const meta={duration,size,columns,rows,interval,fps:fps||count*1000/duration,fx:{...fx},frames:[]};
  for(let i=0;i<count;i++) {
    const time=i*interval;
    meta.frames.push({x:i%columns*size,y:Math.floor(i/columns)*size,time,duration:Math.min(interval,duration-time)});
  }
  return meta;
}
