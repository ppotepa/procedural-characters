import { ids } from "../core/pixel/material-ids.js";

const {sclera,iris,pupil,brow,crease,fabric,trim,upper,lower,mouth,teeth,hair,frame,hat,nostril} = ids;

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
