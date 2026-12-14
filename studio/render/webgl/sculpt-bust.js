import { randomSource } from "../../core/character/random.js";
import { outfits } from "../../core/character/wardrobe.js";
import { oval } from "./sculpt-mesh.js";

const tau=Math.PI*2;
const bump=(x,w)=>Math.exp(-(x*x)/(w*w));
const mix=(a,b,t)=>a+(b-a)*t;

export function addBust(mesh,person) {
  const rand=randomSource("bust/"+person.identity.phase);
  const asym=rand()*18-9;
  const phase=rand()*tau;
  const build={slim:-1,athletic:0,stocky:1}[person.build]??0;
  const neck=61+build*7+rand()*5;
  const collar=94+build*7;
  const shoulder=333+build*17+rand()*12;
  const drop=46+rand()*15;
  function collarPoint(a) {
    const f=Math.max(0,Math.cos(a));
    return [200+collar*Math.sin(a),526+drop*f**1.65,87*Math.cos(a)-6];
  }
  mesh.grid("skin",88,36,(u,v)=>{
    const a=tau*u, sn=Math.sin(a),cs=Math.cos(a),f=Math.max(0,cs);
    const edge=collarPoint(a);
    const envelope=Math.sin(Math.PI*v);
    const tendon=4.4*bump(Math.abs(sn)-(.96-.68*v),.17)*envelope;
    const throat=(2+build)*bump(sn,.22)*bump(v-.61,.105);
    const dip=-6*bump(sn,.24)*bump(v-.90,.09);
    const ridge=4*bump(v-.92+.14*Math.abs(sn),.052)*bump(Math.abs(sn)-.54,.35);
    const x=200+sn*mix(neck,collar,v**3.8);
    const y=mix(382,edge[1],v);
    const z=cs*mix(63+build*4,87,v**3)-6-10*envelope+f*(tendon+throat+dip+ridge);
    return [x,y,z];
  });

  // Cubic sections share tangents through the shoulder cap. The neckline
  // is a single closed ring common to skin, trim and cloth.
  const stations=[
    [collar,87,526,drop],[collar+34,99,537,drop-3],[214,119,559,42],
    [shoulder-57,132,581,34],[shoulder-19,142,622,27],
    [shoulder-4,149,685,22],[shoulder,153,758,16],[shoulder+6,150,855,11],
  ];
  function interpolate(v,k) {
    const n=stations.length-1, i=Math.min(n-1,Math.floor(v*n)), t=v*n-i;
    const a=stations[Math.max(0,i-1)][k],b=stations[i][k],c=stations[i+1][k],d=stations[Math.min(n,i+2)][k];
    return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
  }
  function cloth(a,v) {
    const sn=Math.sin(a),cs=Math.cos(a),f=Math.max(0,cs);
    const x=interpolate(v,0)*sn;
    const y=interpolate(v,2)+interpolate(v,3)*f**1.65;
    const slope=sn*asym*Math.sin(v*Math.PI*.85);
    const side=Math.abs(x);
    const roll=4*Math.sin(10*v+phase+sn*2)*bump(side-170,93);
    const sleeve=side-(shoulder-101)+.16*(y-680)+sn*8;
    const folds= -14*bump(sleeve,13)+6*bump(sleeve-19,20)-5*bump(sleeve+33,11);
    const chest=11*bump(side-130,85)*bump(y-700,83)-5*bump(x,22)*bump(y-680,96);
    const wrinkles=3.5*Math.sin(21*v+sn*7+phase)*bump(v-.24,.17);
    const z=interpolate(v,1)*cs-6+Math.min(1,5*v)*f*(roll+chest+wrinkles+folds*bump(y-722,94));
    return [200+x,y+slope,z];
  }
  mesh.grid("fabric",128,70,(u,v)=>cloth(tau*u,v));
  mesh.grid("trim",96,14,(u,v)=>{
    const a=u*tau,b=v*tau;
    const [x,y,z]=collarPoint(a);
    const r=4.8+4.9*Math.sin(b);
    return [x+r*Math.sin(a),y+5.4*Math.cos(b)+1.2,z+r*Math.cos(a)];
  });

  // Outfit pieces sit on the same front garment surface and share the fixed
  // collar ring. Sampling that surface keeps lapels and pockets from floating.
  function garmentDepth(x,y) {
    let lo=0,hi=1;
    const angle=v=>Math.asin(Math.max(-.995,Math.min(.995,(x-200)/interpolate(v,0))));
    for(let i=0;i<14;i++) {
      const mid=(lo+hi)*.5, sn=Math.sin(angle(mid));
      const height=interpolate(mid,2)+interpolate(mid,3)*(1-sn*sn)**.825
        +sn*asym*Math.sin(mid*Math.PI*.85);
      if(height<y) lo=mid; else hi=mid;
    }
    return cloth(angle(hi),hi)[2]+1.2;
  }
  function panel(name,shape,cols=28,rows=22) {
    mesh.grid(name,cols,rows,(u,v)=>{
      const p=shape(u,v), z=garmentDepth(p[0],p[1]);
      return [p[0],p[1],z+(p[2]||0)];
    });
  }
  function frontBand(name,y0,y1,width,depth=1.8) {
    mesh.grid(name,8,32,(u,v)=>{
      const t=2*u-1, x=200+t*width;
      const y=y0+(y1-y0)*v+1.3*Math.sin(Math.PI*v)*(1-t*t);
      return [x,y,garmentDepth(x,y)+depth*Math.sqrt(Math.max(0,1-t*t))];
    });
  }

  const outfit=person.outfit||"sweater";
  if(!Object.hasOwn(outfits,outfit)) return;
  if(outfit==="scarf") {
    // A soft tube follows the established neckline; two short ends fall over
    // the shirt, with their depth sampled from its chest rather than in air.
    mesh.grid("trim",88,20,(u,v)=>{
      const a=tau*u,b=tau*v,[x,y,z]=collarPoint(a);
      const radial=6+14*Math.cos(b), lift=23*Math.sin(b)-11+4*Math.sin(a*3+b*2);
      return [x+radial*Math.sin(a),y+lift,z+radial*Math.cos(a)];
    });
    for(const side of [-1,1]) panel("trim",(u,v)=>{
      const x=213+side*(17+17*(u*2-1))+12*Math.sin(v*2)+v*15;
      const y=566+(side>0?91:123)*v+8*u;
      const z=2.2+3*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
      return [x,y,z];
    },20,28);
  } else if(outfit==="hoodie") {
    // The hood is a padded roll at the back and sides of the neck. The front
    // collar remains in place and the roll tapers into the shoulder seam.
    mesh.grid("fabric",112,26,(u,v)=>{
      const a=tau*u,b=tau*v, f=Math.max(0,Math.cos(a));
      const [x,y,z]=collarPoint(a);
      const r=33-20*f, rr=r*(.83+Math.cos(b));
      return [x+rr*Math.sin(a),y+r*(1.15*Math.sin(b)-.53)+6*Math.sin(a*4),z+rr*Math.cos(a)];
    });
    for(const side of [-1,1]) panel("trim",(u,v)=>{
      const x=200+side*(24+5*u+8*v+3*Math.sin(6*v));
      return [x,578+v*87,4+Math.sin(Math.PI*u)];
    },6,24);
  } else if(outfit==="polo") {
    // Folded collar leaves flare out from the anchored neckline into a soft V.
    for(const side of [-1,1]) panel("trim",(u,v)=>{
      const x=200+side*mix(6+84*u,48+56*u,v);
      const y=mix(524+drop-32*u*u,626-62*u,v);
      return [x,y,4+7*Math.sin(Math.PI*u)*(1-v)];
    },26,20);
    frontBand("fabric",576,663,9,3.8);
    for(let i=0;i<3;i++) oval(mesh,"trim",[200,598+i*23,garmentDepth(200,598+i*23)+6],[4,4,2],12);
  } else if(outfit==="blazer") {
    panel("trim",(u,v)=>[200+(2*u-1)*60*(1-v),526+drop+154*v,1.9]);
    for(const side of [-1,1]) {
      panel("fabric",(u,v)=>{
        const x=200+side*(1-v)*(56+78*u);
        return [x,mix(551+38*u+14*Math.sin(Math.PI*u),737,v),5+9*Math.sin(Math.PI*u)];
      },32,26);
      panel("fabric",(u,v)=>{
        const x=200+side*mix(58+43*u,89+40*u,v);
        return [x,mix(551-12*u,625-31*u,v),10+8*Math.sin(Math.PI*v)];
      },22,18);
    }
  } else if(outfit==="zip") {
    frontBand("trim",526+drop,781,3.2,3.3);
    oval(mesh,"frame",[200,552+drop,garmentDepth(200,552+drop)+6],[5,11,3],12);
  } else if(outfit==="denim") {
    for(const side of [-1,1]) panel("fabric",(u,v)=>{
      const x=200+side*(85+93*u),y=638+30*v+18*v*Math.sin(Math.PI*u);
      return [x,y,3.7+4*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)];
    },18,14);
  } else if(outfit==="sweater") {
    // A fine rib at the neck gives knitwear a distinct, softly rolled finish.
    mesh.grid("fabric",80,8,(u,v)=>{
      const a=tau*u,b=tau*v,[x,y,z]=collarPoint(a),r=2.1+1.2*Math.sin(b);
      return [x+r*Math.sin(a),y+2.2*Math.cos(b),z+r*Math.cos(a)+1.1];
    });
  }
}
