import { closedBlink } from "../../core/animation/human-expression.js";
import { orbitFrame } from "./eye-geometry.js";

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const pi=Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const bell=t=>Math.exp(-t*t);

function eye(mesh,head,anchor,person,pose,orbit) {
  const {x:cx,y:cy,sign}=anchor;
  const {phase}=person.identity;
  const {width,sphere,bounds,blink,offset,radius}=orbit;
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

export function addEyes(mesh,head,person,pose={},orbits=head.eyes.map(anchor=>orbitFrame(head,anchor,person,pose))) {
  for(const [index,anchor] of head.eyes.entries()) eye(mesh,head,anchor,person,pose,orbits[index]);
}
