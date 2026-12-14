import { lidBounds, lidSlope } from "../../core/animation/human-expression.js";
import { cameraParameters } from "./camera-projection.js";

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const pi=Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);

export function headAngles(view,pose) {
  return [
    clamp((view.yaw??0)+(pose.followYaw??0),-90,90),
    clamp((view.pitch??0)+(pose.followPitch??0),-18,18),
    (view.roll??0)-(pose.tilt??0)*.075
  ];
}

// The camera stays in world space. Undo roll, yaw and pitch around the
// renderer pivot to recover a binocular target in local head coordinates.
export function contactTarget(view,pose={}) {
  const [height,,distance]=cameraParameters(view.crop,view.distance);
  const [yaw,pitch,roll]=headAngles(view,pose);
  function inverse(a,b,degrees) {
    const t=degrees*pi/180, c=Math.cos(t), s=Math.sin(t);
    return [c*a-s*b,s*a+c*b];
  }
  let [x,y]=inverse(0,height-418-(pose.nod??0),roll),z=distance;
  [x,z]=inverse(x,z,yaw);
  [y,z]=inverse(y,z,pitch);
  // Release eye contact on the way to profile. A target behind the
  // temple must never make the eyes snap to their opposite limits.
  const blend=1-smooth((Math.abs(yaw)-22)/44);
  const depth=mix(distance,z,blend), range=depth-110;
  const dx=x*blend/range+.00385*(pose.gaze??0);
  const dy=(y+110)*blend/range+.00265*(pose.vertical??0);
  const limit=(v,edge,tail)=>Math.abs(v)<edge?v:
    Math.sign(v)*(edge+tail*Math.tanh((Math.abs(v)-edge)/tail));
  return [200+range*limit(dx,.305,.08),308+range*limit(dy,.32,.06),depth];
}

// Project a shared fixation point in head space onto the two fitted globes.
// Each visual axis starts behind the neutral pupil. The geometric center of
// the fitted sphere sits slightly nasal to that axis to match the orbit.
function aim(head,anchor,center,radius,pose) {
  const z=pose.target?.[2]??2900;
  const targetX=pose.target?.[0]??200+clamp(pose.gaze??0,-100,100)*.00385*(z-110);
  const targetY=pose.target?.[1]??(head.eyes[0].y+head.eyes[1].y)*.5-1.6+
    clamp(pose.vertical??0,-100,100)*.00265*(z-110);
  const slopeX=(targetX-anchor.x)/(z-center[2]);
  const slopeY=(targetY-center[1])/(z-center[2]);
  const offset=anchor.x-center[0];
  const a=1+slopeX*slopeX+slopeY*slopeY,b=offset*slopeX;
  const advance=(Math.sqrt(b*b+a*(radius*radius-offset*offset))-b)/a;
  return [slopeX*advance,slopeY*advance-1.6];
}

export function eyeOffsets(head,person,pose={}) {
  return head.eyes.flatMap(anchor=>orbitFrame(head,anchor,person,pose).offset);
}

// Facial coordinates, X right / Y down / Z toward the camera. The horizontal
// parameter t runs from the inner (-1) to the outer (+1) canthus on either eye.
export function orbitFrame(head,anchor,person,pose={}) {
  const {x:cx,y:cy,sign}=anchor;
  const {eyeWidth}=person.anatomy??person.identity;
  const width=person.anatomy?.eyeHalfWidth??(27.78+.38*(Math.abs(cx-200)-59))*(1+.61*(eyeWidth-1));
  const blink=clamp(pose.blink??0,0,1);
  const slope=lidSlope(person,sign);
  const inner=head.depth(cx-sign*width,cy+1.6+slope);
  const outer=head.depth(cx+sign*width,cy+1.6-slope);
  // A nasal offset seats the sphere between the two unequal orbital depths.
  const radius=width*1.49;
  const nasal=clamp((inner-outer)*.54,1,9);
  const center=[cx-sign*nasal,cy-1.6,head.depth(cx,cy)+13.4-Math.sqrt(radius*radius-nasal*nasal)];
  const offset=aim(head,anchor,center,radius,pose);
  const follow=offset[1]+1.6;
  function sphere(x,y,skin=head.depth(x,y)) {
    const arc=Math.sqrt(Math.max(0,radius*radius-(x-center[0])**2-(y-center[1])**2));
    const socket=skin+.48;
    const dz=center[2]+arc-socket;
    const edge=smooth((Math.abs(x-cx)/width-.76)/.24);
    // A shallow corneal cap follows fixation under both eyelids.
    const d2=(x-cx-offset[0])**2+(y-cy-offset[1])**2;
    const cap=.94*Math.max(0,1-d2/218)**2;
    return socket+(1-edge)*(.5*(dz+Math.sqrt(dz*dz+.85))+cap);
  }
  const bounds=lidBounds(person,pose,sign,cy,follow,blink,anchor.cheekLift??0);
  return {center,radius,width,sphere,bounds,blink,offset};
}
