export function faceLightRamp(x,y,softness,colors) {
  const range = 94 + softness*80;
  // Broaden the transition near frontal light to avoid a sudden left/right flip.
  const length = Math.hypot(x,y);
  const scale = range / Math.max(length,.001) * (.35 / Math.max(.02,Math.min(length,.35)));
  const dx = x*scale, dy = length ? -y*scale : -range*18;
  const bias = .08 * (1-softness);
  const axis={x1:200+dx,y1:316+dy,x2:200-dx,y2:316-dy};
  const stops = [
    [0,colors.lit],[.29+bias,colors.lit],[.53,colors.mid],
    [.86-bias,colors.shade],[1,colors.bounce],
  ];
  return {axis,stops,length};
}

export function noseShadow({nose,noseX,noseY,stretch,noseStyle,x,y,length,softness,shadowGain}) {
  const {size,id:noseType} = nose;
  const depth = (.42+.65*size)*stretch;
  const tipHeight = (noseType === "nose3" ? .91 : 1.04)*(.46+.6*size)*(1+(noseStyle-1)*.65);
  const cx = 200+noseX, cy = 370+noseY+tipHeight*19;
  const angle = Math.atan2(y,-x)*180/Math.PI;
  const reach = 6+Math.min(1.3,length)*depth*(62-20*softness);
  return {cx,cy,angle,reach,width:9+depth*7,softnessScale:1+softness*.45,
    opacity:shadowGain*Math.min(1,length*2)*(1.3-softness*.7)};
}
