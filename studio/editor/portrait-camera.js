export function setupPortraitCamera({get, canvas, state, set, spin, sliders, manual, invalidate, schedule}) {
  const round = Math.round;
  get("flip").onclick=()=>{set("azimuth",-state.azimuth);schedule();};
  for(const [key,yaw] of [["front",0],["three",38],["profile",86]]) {
    get(key).onclick=()=>{invalidate();spin(false);set("yaw",yaw);set("pitch",0);set("roll",0);schedule();};
  }
  get("reset").onclick=()=>{
    invalidate();
    spin(false);
    for(const [section,key,,,,value] of sliders) {
      if(section==="pose" || section==="light") set(key,value);
    }
    state.shadows=get("shadows").checked=true;
    schedule();
  };
  let drag;
  canvas.onpointerdown=e=>{
    spin(false);
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,yaw:state.yaw,pitch:state.pitch};
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.onpointermove=e=>{
    if(!drag) return;
    const x=state.yaw,y=state.pitch;
    set("yaw",round(drag.yaw+(e.clientX-drag.x)*.42));
    set("pitch",round(drag.pitch+(e.clientY-drag.y)*.17));
    manual.add(performance.now(),state.yaw-x,state.pitch-y);
    schedule();
  };
}
