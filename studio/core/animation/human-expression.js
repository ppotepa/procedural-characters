// Facial actions in head-local space. Side is image-left (-1) or right (+1).
const clamp=t=>Math.max(0,Math.min(1,t));
const bell=t=>Math.exp(-t*t);
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
export const closedBlink=.987;

export function cheekAction(pose,sign) {
  const smile=Math.max(-1,Math.min(1,(Number(pose.smile)||0)/100));
  const unit=value=>clamp((Number(value)||0)/100);
  const signedUnit=value=>Math.max(-1,Math.min(1,(Number(value)||0)/100));

  const side=sign<0?"L":"R";
  const cheek=unit(pose["cheek"+side]??pose.cheek);
  const corner=signedUnit(pose["corner"+side]);
  const positiveSmile=Math.max(0,smile),frown=Math.max(0,-smile);
  return {cheek,corner,drive:clamp(.58*cheek+.23*positiveSmile+.36*Math.max(0,corner)),
    frown:clamp(.24*frown+.14*Math.max(0,-corner)),
    cheekLift:clamp(.72*cheek+.20*positiveSmile+.30*Math.max(0,corner)-.18*frown)};
}

export function lidSlope(person,sign) {
  const traits=person.anatomy??person.identity;
  const slope=traits.eyeSlope??(1.8+3.8*Math.sin(person.identity.phase*2*Math.PI));
  return 1.95+(slope-1.8)*2.1/3.8+traits.eyeSkew*sign*.18;
}

// t travels from tear duct to temple. Follow is vertical gaze displacement
// from neutral. Both lids converge on the same curve for a complete blink.
export function lidBounds(person,pose,sign,cy,follow,blink,cheekLift) {
  const {lidSkew,eyeSize}=person.anatomy??person.identity;
  const slope=lidSlope(person,sign);
  const cheek=clamp(Math.max((pose.smile??0)/100,cheekLift));
  const size=(eyeSize??person.face.eye.size)*(person.gender==="female"?1.09:1);
  const opening=Math.min(1.52,Math.max(.15,1+((pose.lids??0)+lidSkew*sign)/125))*size;
  const squint=cheek*smooth((1-opening)/.65);
  const closure=clamp(blink/closedBlink);
  return function bounds(t) {
    const w=Math.max(0,1-t*t);
    const seam=cy+1.6-t*slope+1.5*bell((t+.86)/.13)-4.5*squint*w*(1+.25*t);
    const aperture=opening*w**(.32*squint);
    const innerNotch=1-.4*bell((t+.81)/.14);
    const upper=seam-12.18*aperture*w**.84*(1-.26*t)*innerNotch+follow*w*.34;
    const lower=seam+(8.15-3*cheek)*aperture*w**.95*(1+.26*t)+follow*w*.19;
    // Upper lid travels farther than the lower during closure.
    const gap=Math.max(0,lower-upper);
    const closed=upper+.76*gap;
    return [closed-.76*gap*(1-closure),closed+.24*gap*(1-closure)];
  };
}
