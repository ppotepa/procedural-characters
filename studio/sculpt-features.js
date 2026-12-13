import { mouthLandmarks } from "./portrait-details.js";
import { oval } from "./sculpt-mesh.js";

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const exp=x=>Math.exp(-x*x);
const pi=Math.PI;
export const LIP_SEGMENTS=48;

function ear(mesh,head,side) {
  // A depressed concha surrounded by an outer helix, with a soft earlobe.
  const y0=head.eyes[side===1?1:0].y+22;
  const edge=head.profile(y0);
  const x0=edge.center+side*(edge.width+1.5);
  const z0=edge.side+3;
  function local(x,y,z) {
    return [x0+side*(x*.76+z*.65-y*.12),y0+y,z0+z*.76-x*.65];
  }
  mesh.grid("skin",44,32,(u,v)=>{
    const a=2*pi*u,r=Math.sin(pi*v);
    const y=43*r*Math.cos(a);
    const x=(23-y*.12)*r*Math.sin(a);
    const k=Math.cos(pi*v);
    const ridge=7*exp((r-.83)/.11) + 4*exp((r-.5)/.14)*exp((y+11)/30);
    const relief=k>0 ? (ridge-9*exp((x+4)/11)*exp(y/21)+4*exp((y-28)/12)) : 0;
    return local(x,y,k*11+relief);
  });
  oval(mesh,"skin",local(-7,5,10),[5,9,5],12);
}

export function lipContours(head,person,pose) {
  const {mouth}=head;
  const lip=mouthLandmarks(pose,{mouth:1.04});
  const half=lip.half*mouth.scale;
  const offset=mouth.y-436;
  const fullness=.87+.16*Math.sin(person.identity.phase*2*pi)+(person.gender==="female"?.23:0);
  const spread=clamp((pose.spread??0)/100,0,1);
  const smile=clamp((pose.smile??0)/100,0,1);
  const tension=clamp((pose.tension??0)/100,0,1);
  const stretch=1-.12*spread-.085*smile-.18*tension;
  const puff=fullness*stretch*(1-.28*lip.closure)*(1+.18*lip.rounding);
  const open=clamp(lip.gap/42,0,1);
  // A laughing upper lip rises over the fixed incisors. Do not lift
  // the lower lip or separate a sealed, bitten or tightly rounded mouth.
  const show=clamp((pose.teeth??100)/100,0,1);
  const raise=7.6*smile*show*clamp(lip.gap/16,0,1)*
    (1-lip.biteAmount)*(1-lip.rounding)*(1-lip.closure);
  const noseBase=head.nose.y+20*head.nose.length;
  const chin=head.point(.5,1)[1];
  function bounds(u) {
    const t=2*u-1, r=Math.abs(t), w=Math.max(0,1-t*t);
    const x=mouth.x+t*half;
    const corner=t<0?lip.left:lip.right;
    const shape=w**(.82-.23*lip.rounding);
    const bow=(.85*exp(t/.18)-.59*exp((r-.31)/.17))*(1-.36*open);
    const rawTop=offset+corner+(lip.upperMid-corner)*shape+bow*w;
    const rawBottom=rawTop+lip.gap*w**(.72-.18*lip.rounding);
    const lobe=exp((r-.29)/.22);
    const upper=(7.1+2.6*lobe+1.25*open)*puff*w**.71;
    const lower=(9.9+1.7*open)*puff*w**.68;
    // At combined maximal gape and rounding, respect the local philtrum
    // and chin instead of driving a lip beyond the available face.
    const top=Math.max(rawTop-raise*w,noseBase+upper+2-14*r*r);
    const bottom=lip.gap===0?top:Math.max(top,Math.min(rawBottom,chin-lower-9));
    return {x,top,bottom,w,r,upper,lower};
  }
  // v=0 is the visible lip seam, v=1 the skin. Both lips meet in depth
  // when sealed. A labiodental bite tucks only the lower lip inwards.
  function rim(b,sign) {
    const gap=b.bottom-b.top;
    const part=clamp(gap/8,0,1);
    const projection=(3.9+lip.rounding*5.2+.65*open)*stretch;
    const tuck=sign>0 ? part*(.6+lip.biteAmount*2.35) : 0;
    return .25+Math.sqrt(b.w)*(projection-tuck);
  }
  function surface(u,v,sign) {
    const b=bounds(u);
    const lower=sign>0;
    const edge=lower?b.bottom:b.top;
    const height=lower?b.lower:b.upper;
    // Start near tangent to the opening, then round the vermilion out
    // and ease it back into the moving skin at the border.
    const travel=v*(.28+v*(1.44-.72*v));
    const y=edge+sign*height*travel;
    const fall=1-v*v*(3-2*v);
    const arc=6.75*v*(1-v)**2;
    const roll=(lower?3.7:3.05)*Math.sqrt(puff*b.w)*(1+.24*open);
    const z=head.depth(b.x,y)+.25+(rim(b,sign)-.25)*fall+roll*arc;
    return [b.x,y,z];
  }
  return {half,lip,offset,bounds,rim,surface};
}

// Each crown runs from gum to biting edge. The two arches are defined in
// rest space, independent of how much the lips part or stretch sideways.
function dentalArch(mesh,head,lower) {
  const {mouth,jaw,restDepth}=head;
  const scale=mouth.scale/1.32;
  const z=restDepth(mouth.x,mouth.y)-(lower?16:10);
  const edges=lower?[0,10,20,30,39]:[0,13,24,34,42];
  for(const sign of [-1,1]) for(let i=0;i<edges.length-1;i++) {
    const start=edges[i], width=edges[i+1]-start;
    mesh.grid("teeth",10,8,(u,v)=>{
      const t=2*u-1;
      const dx=sign*scale*(start+width*(.5+.497*t*(1-.09*(1-v)**2)));
      const edge=(lower?3:.6)+(lower?1:-1)*(.85*t**4+(i===1?1.1:0));
      const y=mouth.y+edge+(lower?1:-1)*(1-v)*(lower?14:17);
      const depth=z-.010*dx*dx-1.6*t**4-1.8*(2*v-1)**2;
      const p=[mouth.x+dx,y,depth];
      return lower?jaw.transform(p):p;
    });
  }
}

export function addFeatures(mesh,head,person,pose) {
  const {depth,nose,mouth}=head;
  for (const sign of [-1,1]) {
    ear(mesh,head,sign);
    mesh.grid("nostril",24,5,(u,v)=>{
      const a=2*pi*u;
      const x=nose.x+sign*(12+6.6*v*Math.cos(a))*nose.width;
      const y=nose.y+(14+3.1*v*Math.sin(a)-1.4*v*Math.cos(a))*nose.length;
      return [x,y,depth(x,y)+.52*(1-v*v)+.19];
    });
  }
  const {lip,bounds,rim,surface}=lipContours(head,person,pose);
  const liningWidth=b=>Math.min((b.bottom-b.top)*.12,1.55*b.w);
  function lining(b,sign,v) {
    const y=(sign<0?b.top:b.bottom)-sign*liningWidth(b)*v*v;
    const z=depth(b.x,y)+rim(b,sign)*(1-v)+v*.25;
    return [b.x,y,z];
  }
  for(const sign of [-1,1]) {
    mesh.grid(sign<0?"upper":"lower",LIP_SEGMENTS,12,(u,v)=>surface(u,v,sign));
    if(lip.gap>0) mesh.grid("wet",LIP_SEGMENTS,4,(u,v)=>lining(bounds(u),sign,v));
  }
  // The dark lining returns to the skin at the lip edges. It exposes the
  // stationary crowns progressively instead of stretching them with the gap.
  const reveal=clamp((pose.teeth??75)/100,0,1);
  mesh.grid("mouth",LIP_SEGMENTS,16,(u,v)=>{
    const b=bounds(u);
    const {x,top,bottom,w}=b;
    const width=liningWidth(b);
    const y=top+width+(bottom-top-2*width)*v;
    const recess=Math.min(1,lip.gap/12)*w*(1-(2*v-1)**4);
    // Pursed lips cover the teeth. A labiodental bite raises the lower
    // wall against the fixed upper incisors instead of lowering the crown.
    const purse=clamp((lip.rounding-.46)/.36,0,1);
    const lowerWall=clamp((v-.3)*2.5,0,1)*lip.biteAmount;
    const inset=(49-15*(1-reveal)*(1-v))*(1-.92*purse)*(1-.91*lowerWall);
    return [x,y,depth(x,y)+.25-recess*inset];
  });
  if(lip.gap>3 && reveal>.05) {
    dentalArch(mesh,head,false);
    dentalArch(mesh,head,true);
  }
  if(lip.gap>8) {
    // The tongue moves forward and rises from the floor of the mouth.
    const lift=lip.tongueAmount;
    const z=head.restDepth(mouth.x,mouth.y)-30+lift*9;
    mesh.grid("tongue",28,12,(u,v)=>{
      const t=2*u-1;
      const x=mouth.x+t*27;
      const y=mouth.y+2-11*lift+8*t*t+v*20;
      return head.jaw.transform([x,y,z-15*t*t-9*(2*v-1)**2-1.7*exp(t/.12)]);
    });
  }
}
