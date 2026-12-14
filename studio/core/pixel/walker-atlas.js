export const FACINGS = ["front", "left", "back", "right"];

export function walkerAtlasPlan(frames,tile) {
  const {width,height}=tile ?? frames.front[0];
  const columns=frames.front.length;
  const rects=Object.fromEntries(FACINGS.map((facing,row)=>[
    facing,
    frames[facing].map(({origin},column)=>({x:width*column,y:height*row,width,height,origin:tile?.origin??origin})),
  ]));
  return {width:width*columns,height:height*FACINGS.length,rects};
}

export function walkerBounds(frames,{radius=0,above=0,below=0}={}) {
  for(const facing of FACINGS) {
    for(const {pixels,width,origin} of frames[facing]) {
      for(let i=0;i<pixels.length/4;i++) {
        if(!pixels[i*4+3]) continue;
        const y=Math.floor(i/width)-origin.y;
        radius=Math.max(radius,Math.abs(i%width-origin.x));
        above=Math.max(above,-y);
        below=Math.max(below,y);
      }
    }
  }
  return {radius,above,below};
}

export function walkerFit({radius=0,above=0,below=0}={}) {
  const span=Math.ceil(Math.max(above+below+5,2*radius+6)/8)*8;
  return {span,baseline:span-below-3};
}
