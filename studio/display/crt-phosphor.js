const linear = Float32Array.from({length:256},(_,i)=>{
  const value=i/255;
  return value<=0.04045?value/12.92:((value+0.055)/1.055)**2.4;
});
const encoded = new Uint8Array(65536);
for(let i=0;i<encoded.length;i++) {
  const value=i/65535;
  const srgb=value<=0.0031308?12.92*value:1.055*value**(1/2.4)-0.055;
  encoded[i]=Math.round(Math.max(0,Math.min(1,srgb))*255);
}
const tintFor={native:[1,1,1],green:[0.18,1,0.28],amber:[1,0.57,0.12]};
const luminance=(r,g,b)=>r*0.2126+g*0.7152+b*0.0722;

function localContrast(data,width,height,x,y) {
  const here=(y*width+x)*4;
  const center=luminance(linear[data[here]],linear[data[here+1]],linear[data[here+2]]);
  let contrast=0;
  // A 1–3 px radius catches isolated strokes without treating a broad, flat
  // highlight as a detail. Sampling the square perimeter keeps the work small.
  for(let radius=1;radius<=3;radius++) {
    for(let offset=-radius;offset<=radius;offset++) {
      for(const [dx,dy] of [[offset,-radius],[offset,radius],[-radius,offset],[radius,offset]]) {
        const px=x+dx,py=y+dy;
        if(px<0||py<0||px>=width||py>=height)continue;
        const i=(py*width+px)*4;
        const neighbor=luminance(linear[data[i]],linear[data[i+1]],linear[data[i+2]]);
        contrast=Math.max(contrast,Math.abs(center-neighbor));
      }
    }
  }
  return contrast;
}

function protectAt(data,previous,width,height,x,y,regions,previousRegions) {
  const p=y*width+x;
  if(regions?.[p]===1||previousRegions?.[p]===1)return 0.28;
  const contrast=Math.max(localContrast(data,width,height,x,y),localContrast(previous,width,height,x,y));
  return 1-0.72*Math.min(1,contrast/0.55);
}

export function decayAt(age, halfLife) {
  return 2**(-age/halfLife);
}

export function composePhosphor(data, width, height, energy, energyAlpha, decay, tintName, scratch) {
  let pending=false;
  const tint=tintFor[tintName]||tintFor.native;
  for(let p=0,i=0;p<width*height;p++,i+=4) {
    const alpha=data[i+3]/255;
    const trailA=energyAlpha[p]*decay;
    const outA=Math.max(alpha,trailA);
    for(let c=0;c<3;c++) {
      const base=linear[data[i+c]]*alpha;
      const trail=energy[i+c]*decay*tint[c];
      const premultiplied=Math.min(outA,base+trail);
      const value=outA?premultiplied/outA:0;
      const fixed=Math.max(0,Math.min(65535,Math.round(value*65535)));
      scratch[i+c]=encoded[fixed];
    }
    scratch[i+3]=Math.round(outA*255);
    if(scratch[i]!==data[i]||scratch[i+1]!==data[i+1]||
       scratch[i+2]!==data[i+2]||scratch[i+3]!==data[i+3])pending=true;
  }
  return pending;
}

export function excitePhosphor({data, previous, width, height, energy, energyAlpha, strength, protect, regions, previousRegions}) {
  for(let p=0,i=0;p<data.length/4;p++,i+=4) {
    const oldA=previous[i+3]/255,newA=data[i+3]/255;
    const oldLuma=luminance(linear[previous[i]],linear[previous[i+1]],linear[previous[i+2]])*oldA;
    const newLuma=luminance(linear[data[i]],linear[data[i+1]],linear[data[i+2]])*newA;
    if(oldLuma===newLuma&&oldA===newA)continue;
    const dimmed=oldLuma>newLuma||oldA>newA;
    const x=p%width,y=Math.floor(p/width);
    const guard=protect&&dimmed
      ?protectAt(data,previous,width,height,x,y,regions,previousRegions):1;
    for(let c=0;c<3;c++) {
      const oldValue=linear[previous[i+c]]*oldA;
      const newValue=linear[data[i+c]]*newA;
      const change=oldValue-newValue;
      energy[i+c]=change>0
        ?energy[i+c]+(dimmed?change*strength*guard:0)
        :Math.max(0,energy[i+c]+change);
    }
    const alphaChange=oldA-newA;
    energyAlpha[p]=Math.max(0,energyAlpha[p]+(alphaChange>0?alphaChange*strength*guard:alphaChange));
  }
}
