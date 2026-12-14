import { mouthLandmarks } from "../mouth-landmarks.js";

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const exp=x=>Math.exp(-x*x);
const pi=Math.PI;
export const LIP_SEGMENTS=48;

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
