import { mouthLandmarks } from "../mouth-landmarks.js";

export function beardPaths(styleWidth,pose,{mouthY,mouthWidth,root}) {
  const lip = mouthLandmarks(pose, {mouth:styleWidth});
  const half = lip.half * mouthWidth + 12;
  const leftY = lip.left + mouthY;
  const rightY = lip.right + mouthY;
  const upper = lip.upperMid + mouthY;
  const lower = lip.lowerMid + mouthY;
  const edgeY = lower + 10;
  // Follow the lip corners and jaw aperture. The short closed-mouth notch
  // leaves a natural moustache break instead of a fixed oval in the beard.
  const gap = [
    `M${200-half} ${leftY-9}`,
    `Q${200-half*.72} ${upper-10} 200 ${upper-10}`,
    `Q${200+half*.72} ${upper-10} ${200+half} ${rightY-9}`,
    `C${200+half+5} ${rightY+5} ${200+half*.76} ${edgeY+6} ${200+half*.52} ${edgeY+5}`,
    `Q200 ${edgeY-3} ${200-half*.52} ${edgeY+5}`,
    `C${200-half*.76} ${edgeY+6} ${200-half-5} ${leftY+5} ${200-half} ${leftY-9}Z`,
  ].join(" ");
  if (root === null) return {gap,moustache:null};
  // The roots stay below the nostrils, each tip follows its own
  // corner and the common mask trims the strands at the lip edge.
  const span=Math.max(32,half-10);
  const center=Math.max(root+4,upper-12);
  const crown=Math.max(root,center-11);
  const moustache=[-1,1].map(side=>{
    const x=t=>200+side*span*t;
    const tip=(side<0?leftY:rightY)-4;
    return "M"+x(.035)+" "+(center-1)+
      " Q"+x(.12)+" "+crown+" "+x(.36)+" "+crown+
      " Q"+x(.72)+" "+crown+" "+x(1)+" "+tip+
      " Q"+x(.78)+" "+(tip+3)+" "+x(.60)+" "+center+
      " Q"+x(.31)+" "+(center-2)+" "+x(.045)+" "+(center+4)+"Z";
  }).join(" ");
  return {gap,moustache};
}
