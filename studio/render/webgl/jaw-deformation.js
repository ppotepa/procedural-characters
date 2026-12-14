const clamp = t=>Math.min(1,Math.max(0,t));
function smooth(t) {const w=clamp(t);return w*w*(3-2*w);}

// The mobile tissue blends over a longer vertical span out on the cheeks.
// The inverse depth sampler must start on this same unmoved boundary.
function jawStart(x,seamY) {
  return seamY-21-19*smooth((Math.abs(x-200)-26)/66);
}

// Hinge the mandible around a transverse condylar axis. A short forward
// and downward slide accompanies rotation. Skin blends progressively from
// the upper lip to the chin. Dental surfaces use the full rigid transform.
export function jawMotion(amount,seamY) {
  const angle=.17*amount, c=Math.cos(angle), s=Math.sin(angle);
  const pivotY=339, pivotZ=-26;
  function transform([x,y,z],weight=1) {
    const dy=(c-1)*(y-pivotY)+s*(z-pivotZ)+5.4*amount;
    const dz=(c-1)*(z-pivotZ)-s*(y-pivotY)+6.2*amount;
    return [x,y+dy*weight,z+dz*weight];
  }
  function skin(p) {
    const start=jawStart(p[0],seamY);
    if(!amount||p[1]<=start) return p;
    return transform(p,smooth((p[1]-start)/(seamY+27-start)));
  }
  // Invert the deformed frontal strip so that anatomy attached at a
  // requested screen-row in local head space stays flush with the skin.
  function depth(x,y,restDepth) {
    const start=jawStart(x,seamY);
    if(!amount || y<=start) return restDepth(x,y);
    let hi=y, lo=Math.max(start,y-amount*40);
    let low=skin([x,lo,restDepth(x,lo)]);
    let high=skin([x,hi,restDepth(x,hi)]);
    if(low[1]>=y) return low[2];
    if(high[1]<=y) return high[2];
    // Near a narrow jawline the projected rows bunch up at full opening.
    for(let i=0;i<16;i++) {
      const t=(y-low[1])/(high[1]-low[1]);
      const row=lo+t*(hi-lo);
      const sample=skin([x,row,restDepth(x,row)]);
      if(Math.abs(sample[1]-y)<.003) return sample[2];
      if(sample[1]<y) {lo=row;low=sample;}
      else {hi=row;high=sample;}
    }
    return low[2]+(high[2]-low[2])*(y-low[1])/(high[1]-low[1]);
  }
  return {transform,skin,depth,angle,pivotY,pivotZ};
}
