import { materials } from "./sculpt-mesh.js";

// Each material has the same ID in the SVG coverage pass and the 3D Z pass.
const ids = Object.fromEntries(materials.map((key,i)=>[key,i]));
const {sclera,iris,pupil,brow,crease,fabric,trim,upper,lower,mouth,teeth,hair,frame,hat,nostril} = ids;

export function sampleCount(size) {
  return size<=48 ? 7 : size<=96 ? 5 : size<=192 ? 3 : 1;
}

// Rasterize the actual curved paths, in paint order, preserving viewBox,
// pose transforms, eyelid clips and any occluding fringe. Crisp samples
// keep the material IDs discrete. Only the reduction below mixes coverage.
export function svgGuide(svg,side) {
  const copy=svg.cloneNode(true);
  copy.setAttribute("width",side);
  copy.setAttribute("height",side);
  copy.removeAttribute("style");
  for(const node of copy.querySelectorAll("image,foreignObject,[data-layer=iris-fibers],[data-layer=hair-detail]"))
    node.remove();
  const paint=(selector,kind,line=false)=>{
    for(const node of copy.querySelectorAll(selector)) {
      if(node.closest("defs,clipPath,mask"))continue;
      node.style.cssText="visibility:visible;opacity:1;stroke-opacity:1;fill-opacity:1;"+
        (line?"fill:none;stroke:":"stroke:none;fill:")+"rgb(0,0,"+(kind*12)+")";
    }
  };
  // Hide decorative layers, keeping the geometry in clipping definitions.
  const style=document.createElementNS(svg.namespaceURI,"style");
  style.textContent="svg{shape-rendering:crispEdges} path,rect,circle,ellipse,polygon{visibility:hidden} clipPath *,mask *{visibility:visible}";
  copy.prepend(style);
  paint('[data-layer="hair-back"] path,[data-layer="hair-back"]:is(path)',hair);
  paint('[data-layer="neck-skin"],[data-layer="skin"] path,[data-layer="skin"]:is(path)',ids.skin);
  paint('[data-layer="shirt-fabric"]',fabric);
  paint('[data-layer="outfit-collar"] path:not([fill=none])',trim);
  paint('[data-layer="beard"] g[mask]>path:first-child,[data-layer="moustache"]',hair);
  paint('[data-layer^="brow-"] path:not([fill=none])',brow);
  paint('[data-layer^="lid-"]>path:not([data-layer]):not([fill=none])',sclera);
  paint('[data-layer^="iris-"]>circle:first-child',iris);
  paint('[data-layer^="iris-"]>circle:not(:first-child)',pupil);
  paint('[data-layer^="lid-"]>path[fill=none]:not([data-layer])',crease,true);
  paint('[data-layer="nostrils"]',nostril);
  paint('[data-layer="upper-lip"]',upper);
  paint('[data-layer="lower-lip"]',lower);
  paint('[data-layer="mouth-interior"]',mouth);
  paint('[data-layer="upper-teeth"]:not([opacity="0"])',teeth);
  paint('[data-layer="lip-seam"]:not([opacity="0"])',upper,true);
  paint('[data-layer="glasses"]>:is(ellipse,rect,path:not([opacity]))',frame,true);
  paint('[data-layer="hair-front"] path:not([fill=none])',hair);
  paint('[data-layer="headwear"] path:not([fill=none])',hat);
  return new XMLSerializer().serializeToString(copy);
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
