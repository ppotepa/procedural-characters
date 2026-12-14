import { poseHairSwing } from "../core/animation/hair-motion.js";
import { samplePerformance, freezeFrame } from "../core/animation/human-performance.js";
import { contactTarget } from "../render/webgl/eye-geometry.js";

export function studioFrame(model,options,time,view,live) {
  const pose=samplePerformance(model,{...options,time});
  if(options.contact && options.mode!=="typing") pose.target=contactTarget(view,pose);
  const swing=view.hair && (time!==null||live?.moving)?poseHairSwing(
    ago=>!ago||time===null?pose:samplePerformance(model,{...options,time:Math.max(0,time-ago)}),
    {weight:options.idleProfile.weights.hair,turn:live?.turn,impulse:live?.impulse},
  ):[0,0];
  if(live?.elapsed>=0 && live.elapsed<225)pose.blink=Math.sin(Math.PI*live.elapsed/225)**2;
  return freezeFrame(model,time,{...pose,hairSwing:swing});
}
