import { materials, ids } from "./material-ids.js";

const {sclera,iris,pupil,brow,crease,fabric,trim,upper,lower,mouth,teeth,hair,frame,hat,nostril} = ids;

export function sampleCount(size) {
  return size<=48 ? 7 : size<=96 ? 5 : size<=192 ? 3 : 1;
}

// Convert a supersampled visibility buffer to coverage at the target scale.
// Center-weighting makes a narrow rim crossing a pixel center stronger than
// a wider one grazing its corner. A local ridge breaks ties on grid lines.
export function featureMap(kinds,size,samples) {
  const side=size*samples, count=size*size;
  const coverage=()=>new Float32Array(count);
  const rims=coverage(), lips=coverage(), dark=coverage(), light=coverage();
  const regions=new Uint8Array(count);
  const weights=Array.from({length:samples},(_,i)=>1-Math.abs((i+.5)/samples-.5)*1.5);
  const total=weights.reduce((a,b)=>a+b)**2;
  const bins=new Float32Array(materials.length);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    bins.fill(0);
    for(let v=0;v<samples;v++) {
      const start=(y*samples+v)*side+x*samples;
      for(let u=0;u<samples;u++)bins[kinds[start+u]]+=weights[u]*weights[v]/total;
    }
    const i=y*size+x;
    rims[i]=bins[frame];
    lips[i]=bins[upper];
    dark[i]=Math.max(bins[pupil]*2+bins[iris]*.65,bins[brow]*.62,bins[crease]*1.4,
      bins[nostril]*2.2,bins[mouth]*1.4);
    light[i]=Math.max(bins[sclera]*1.9,bins[teeth]*1.35,bins[lower]*.35);
    if(dark[i]+light[i]+rims[i]+lips[i]>.025)regions[i]=1; // expression or accessory
    else if(bins[fabric]+bins[trim]>.5)regions[i]=2;
    else if(bins[hair]>.5)regions[i]=3;
    else if(bins[hat]>.5)regions[i]=4;
  }
  const ink=coverage(),lift=coverage();
  for(let i=0;i<count;i++) {
    const x=i%size;
    const l=x?i-1:i,r=x<size-1?i+1:i,u=i>=size?i-size:i,d=i+size<count?i+size:i;
    const edge=rims[i];
    const ridge=(edge>rims[l] && edge>=rims[r]) || (edge>rims[u] && edge>=rims[d]);
    if(edge>.44 || (ridge && edge>.115)) {
      ink[i]=1;
    } else if(lips[i]>.13 && lips[i]>lips[u] && lips[i]>=lips[d]) {
      ink[i]=.93;
    } else if(dark[i]>.19 && dark[i]>=light[i]*.72) {
      ink[i]=Math.min(.94,dark[i]*1.22);
    } else if(light[i]>.16) {
      lift[i]=Math.min(1,light[i]);
    } else if(Math.max(rims[l],rims[r],rims[u],rims[d])>.24) {
      // Separate a dark frame from the shadow on the face underneath.
      lift[i]=regions[i]===3?.16:.32;
    } else if(regions[i]===3 || regions[i]===4) {
      // Resolve hair/hat and hair/skin boundaries even in a four-tone ramp.
      if([l,r,u,d].some(j=>regions[j]!==regions[i]))ink[i]=.25;
    }
  }
  return {ink,lift,regions};
}
