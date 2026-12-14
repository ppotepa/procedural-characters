export function decodeGuide(bytes,size,samples,wantDepth,wantKinds) {
  const side=size*samples;
  // Odd supersampling keeps the Z sample at the original pixel center.
  const mid=samples>>1;
  const depth = wantDepth ? new Float32Array(size*size) : undefined;
  if (depth) for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const i=(((size-1-y)*samples+mid)*side+x*samples+mid)*4;
    depth[y*size+x]=bytes[i+3]?(bytes[i]*256+bytes[i+1]-32768)/16:NaN;
  }
  const kinds = wantKinds ? new Uint8Array(side*side) : undefined;
  if (kinds) for(let y=0;y<side;y++) {
    const start = ((side-1-y)*side)*4+2;
    const row = y*side;
    for(let x=0;x<side;x++) kinds[row+x]=bytes[start+x*4];
  }
  return {depth,kinds};
}
