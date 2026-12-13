import { closedBlink, lidBounds, lidSlope } from "./human-expression.js";
import { cameraParameters } from "./sculpt-render.js";
export { attentionAt } from "./human-attention.js";

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const pi=Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const bell=t=>Math.exp(-t*t);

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

function eye(mesh,head,anchor,person,pose) {
  const {x:cx,y:cy,sign}=anchor;
  const {phase}=person.identity;
  const {width,sphere,bounds,blink,offset,radius}=orbitFrame(head,anchor,person,pose);
  const delicate=person.gender==="female"?1:0;
  const worry=(pose.worry??0)/100,asym=(pose.asym??0)/100;
  const xAt=t=>cx+sign*t*width;
  function ball(u,v) {
    const t=u*2-1,x=xAt(t);
    const [upper,lower]=bounds(t);
    const y=mix(upper,lower,v);
    return [x,y,sphere(x,y)];
  }
  if(blink<closedBlink) {
    mesh.grid("sclera",48,12,ball);
    const gx=cx+offset[0],gy=cy+offset[1];
    function disc(name,x0,y0,r,lift) {
      // Foreshorten the iris and pupil in the direction of their turn.
      // The tear tissue remains fixed at the inner corner.
      const nx=name==="wet"?0:offset[0]/radius;
      const ny=name==="wet"?0:(offset[1]+1.6)/radius;
      const rx=r*Math.sqrt(1-nx*nx);
      const ry=r*Math.sqrt((1-nx*nx-ny*ny)/(1-nx*nx));
      const skew=-r*r*nx*ny/rx;
      // Clip each disc to visible scanlines. Omit occluded portions rather
      // than projecting zero-width triangles onto the eyelid.
      function interval(t) {
        const x=x0+rx*t,y=y0+skew*t;
        const [upper,lower]=bounds(clamp((x-cx)*sign/width,-1,1));
        const half=ry*Math.sqrt(Math.max(0,1-t*t));
        return [x,Math.max(y-half,upper),Math.min(y+half,lower)];
      }
      const visible=t=>{const [,lo,hi]=interval(t); return hi>lo;};
      let middle=0;
      if(!visible(0)) {
        while(middle<16 && !visible(middle/8-1)) middle++;
        if(middle===16) return;
        middle=middle/8-1;
      }
      function limit(end) {
        let start=middle;
        for(let i=0;i<12;i++) {
          const t=(start+end)*.5;
          if(visible(t)) start=t;
          else end=t;
        }
        return start;
      }
      const left=limit(-1), right=limit(1);
      mesh.grid(name,32,8,(u,v)=>{
        const t=mix(left,right,.5-.5*Math.cos(pi*u));
        const [x,lo,hi]=interval(t);
        const y=mix(lo,hi,v);
        return [x,y,sphere(x,y)+lift];
      });
    }
    disc("iris",gx,gy,12.4,.22);
    disc("pupil",gx,gy,6.1,.42);
    const [a,b]=bounds(-.875);
    disc("wet",xAt(-.875),mix(a,b,.58),3.35,.27);
  }
  for(const side of [-1,1]) {
    const top=side<0;
    function lid(u,v) {
      const t=2*u-1;
      const shape=Math.sqrt(Math.max(0,1-t*t));
      const x0=xAt(t);
      const seam=bounds(t)[top?0:1];
      const x=x0+sign*t*v*4.5;
      const y=seam+side*v*(5+(top?17+9*blink:21)*shape);
      const skin=head.depth(x,y);
      // Start against the globe and turn outward through the first row.
      // This also seals the lid in profile as the iris moves underneath.
      const near=sphere(x,y,skin)+.055+smooth(v*16)*(.59+.33*shape);
      const roll=(top?1.32:.58)*bell((v-.18)/.21)*smooth(v/.13);
      const groove=(top?.91:.21)*bell((v-.49)/.12)*(1-blink*.7)*smooth(v/.18);
      const contour=mix(near,skin-.21,smooth((v-.08)/.86))+shape*(roll-groove);
      return [x,y,mix(contour,skin-.21,smooth((Math.abs(t)-.91)/.09)*smooth(v*4))];
    }
    mesh.grid("skin",48,16,lid);
    if(!top) continue;
    mesh.grid("crease",48,2,(u,v)=>{
      const [x,y,z]=lid(u,.49+.027*v*Math.sin(pi*u)*(1-.8*blink));
      return [x,y,z+.13];
    });
    const lashes=delicate?20:14;
    for(let i=0;i<lashes;i++) {
      const t=.16+.81*i/lashes;
      const size=(delicate?5.8:3.1)*(.68+.3*Math.sin(i*1.7+phase)+.44*t);
      mesh.grid("brow",2,4,(u,v)=>{
        const [x,y,z]=lid(t+.012*u*(1-v),.04);
        return [x+sign*size*t*v,y+size*v*(blink-.74*v),z+size*v];
      });
    }
    mesh.grid("crease",48,3,(u,v)=>{
      const [x,y,z]=lid(u,v*.079*Math.sin(pi*u)**.55*(.76+.4*u)*(1-.28*blink));
      return [x,y,z+.17];
    });
  }
  const lift=(pose.brow??0)*.20+sign*asym*13;
  mesh.grid("brow",40,7,(u,v)=>{
    const t=2*u-1;
    const x=cx+sign*(t*(width+12)+2+Math.min(0,worry)*7*(1-u));
    const taper=(.64+.36*smooth(u/.15))*(1-smooth((u-.41)/.59));
    const hairline=.9+.07*Math.sin(37*u+phase)+.055*Math.cos(73*u+sign);
    const thickness=(12.1-2.7*delicate+1.6*Math.cos(phase*2*pi))*taper*hairline;
    const arch=(6+4*delicate+Math.cos(phase*2*pi)*3)*Math.sin(u*2.7);
    const y=cy-28-delicate*3-arch+7*t*t+12*worry*t-lift+(v-.5)*thickness;
    return [x,y,head.depth(x,y)+.52+.87*taper*Math.sin(pi*v)];
  });
}

export function addEyes(mesh,head,person,pose={}) {
  for(const anchor of head.eyes) eye(mesh,head,anchor,person,pose);
}
