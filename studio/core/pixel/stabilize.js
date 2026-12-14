// Use an independently rendered rest pose, never the last displayed frame.
// Seeking, dropped frames, offline baking and the first frame of a loop must
// all make exactly the same decision. Compare ungraded pixels, then reuse
// whole output colors so even error diffusion can't crawl down a still shirt.
export function stabilize(source,output,regions,reference,strength,width) {
  if(!strength)return;
  const {raw,printed,parts}=reference;
  for(let p=0;p<regions.length;p++) {
    const region=regions[p],i=p*4;
    if(region===1 || region!==parts[p] || !output[i+3] || output[i+3]!==printed[i+3])continue;
    let tolerance=region===2?24:region===0?7:11;
    const delta=Math.max(Math.abs(source[i]-raw[i]),Math.abs(source[i+1]-raw[i+1]),
      Math.abs(source[i+2]-raw[i+2]),Math.abs(source[i+3]-raw[i+3])*.4);
    // Breathing is vertical. Subpixel motion of a contrasting thread can
    // change its coverage much more than a fold in the same piece of cloth.
    if(region===2 && delta>tolerance*strength/100) {
      let gradient=0;
      for(const q of [p-width,p+width])if(parts[q]===2) {
        for(let c=0;c<3;c++)gradient=Math.max(gradient,Math.abs(raw[i+c]-raw[q*4+c]));
      }
      tolerance+=Math.min(62,gradient*.78);
    }
    if(delta>tolerance*strength/100)continue;
    output[i]=printed[i];
    output[i+1]=printed[i+1];
    output[i+2]=printed[i+2];
  }
}
