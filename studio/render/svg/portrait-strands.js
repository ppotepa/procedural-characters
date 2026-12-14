import { randomSource } from "../../core/character/random.js";

function silhouette(root, create, defs, id, person, isBack) {
  if (!root) return null;
  // Match hairMaterial's base path: it is the painted mass, while later paths
  // are the old carved highlight shapes and should not enlarge the clip.
  const base = root.querySelector("path");
  if (!base) return null;
  // Multi-path cuts contain opposite windings. Paint their union into a
  // white mask so an inner lock cannot cancel the surrounding hair.
  const clip = create("mask", {id,maskUnits:"userSpaceOnUse",x:-30,y:0,width:500,height:680});
  // Custom back hair can be a mass plus a separate bun. Include those filled
  // outlined shapes, while excluding the unoutlined carved highlight paths.
  const shapes = new Set([base]);
  if (!person.cut) {
    for (const path of root.querySelectorAll("path")) {
      if (!path.closest("defs,clipPath,[data-layer=hair-light],[data-layer=hair-detail]")) shapes.add(path);
    }
  }
  if (person.cut && isBack) {
    for (const path of root.querySelectorAll('path[stroke]:not([stroke="none"]):not([fill="none"])')) shapes.add(path);
  }
  for (const shape of shapes) {
    const chain = [];
    for (let node = shape.parentElement; node && node !== root; node = node.parentElement) chain.unshift(node);
    const path = create("path", {d: shape.getAttribute("d") || "",fill:"#fff"});
    const transforms = chain.map(node => node.getAttribute("transform")).filter(Boolean);
    if (shape.hasAttribute("transform")) transforms.push(shape.getAttribute("transform"));
    if (transforms.length) path.setAttribute("transform", transforms.join(" "));
    for (const attr of ["fill-rule", "clip-rule"]) {
      if (shape.hasAttribute(attr)) path.setAttribute(attr, shape.getAttribute(attr));
    }
    clip.append(path);
  }
  defs.append(clip);
  return clip.id;
}

// Each guide is a cubic through a lock. Offset its control points along
// the local normal to fan the fibers without crossing the adjacent lock.
function guides(kind,back,random) {
  if (back) {
    if (kind === "ponytail") return [[300,192,370,200,290,410,402,515],[292,199,324,290,260,458,374,516]];
    if (kind === "bun") return [[180,112,142,36,309,28,318,114],[193,106,180,59,290,56,306,117]];
    return [[91,184,9,333,100,372,45,559],[291,166,425,270,271,469,385,611],
      [111,196,31,353,155,432,62,534],[278,223,352,368,243,493,348,561]];
  }
  if (kind === "curls") {
    const arcs = [];
    for (let row=0; row<4; row++) for (let col=0; col<6; col++) {
      const x=41+col*58+(row%2)*19+random()*15, y=80+row*46+Math.abs(col-2.5)*12+random()*14;
      const theta=(random()-.5)*2.8;
      const r=22+random()*19;
      const point=(a,b)=>[x+r*(a*Math.cos(theta)-b*Math.sin(theta)),y+r*(a*Math.sin(theta)+b*Math.cos(theta))];
      arcs.push([...point(-.83,.4),...point(-.92,-.88),...point(.38,-1.22),...point(.95,-.13)]);
      if (random()>.48) arcs.push([...point(.81,-.24),...point(.73,.59),...point(-.12,.91),...point(-.54,.32)]);
    }
    return arcs;
  }
  if (kind === "bob") return [
    [116,91,63,92,12,270,77,432],[115,108,58,150,34,297,87,401],
    [116,94,105,182,88,232,57,295],[109,115,98,233,196,280,309,212],
    [106,120,128,231,256,261,321,185],[112,104,161,188,253,228,330,191],
    [113,101,166,141,279,182,334,220],[110,91,229,75,379,190,333,418],
    [118,82,284,15,407,245,338,419],[129,71,235,25,364,151,341,326],
    [121,96,208,93,298,130,332,200]];
  if (kind === "crop") return [[57,205,97,62,293,85,344,202],[73,208,158,96,270,133,333,208],
    [62,217,155,130,263,178,319,226],[118,126,180,92,293,97,316,156]];
  if (kind === "sidepart" || kind === "pixie") return [
    [251,108,159,57,79,147,42,225],[242,113,179,93,136,188,65,191],
    [249,124,201,125,179,219,75,225],[246,122,232,193,210,210,157,228],
    [244,105,303,85,358,146,340,270],[249,117,302,135,305,201,348,237]];
  if (kind === "bun") return [[67,253,71,134,206,173,252,84],[55,204,86,109,159,147,201,83],
    [230,96,237,126,290,162,352,234],[245,88,330,131,344,200,355,264]];
  const part = kind==="waves" ? 156 : 201;
  return [[part,104,57,70,2,270,78,434],[part,109,109,115,23,274,76,399],
    [part,117,139,205,37,220,82,323],[part,108,261,8,407,219,333,423],
    [part,109,262,68,335,220,350,393],[part,123,238,167,245,273,356,301],
    [part,129,212,221,294,299,342,385],[part,96,207,67,304,58,367,211],
    [part,99,194,81,285,156,337,241],[part,94,153,155,261,218,316,258]];
}

function flowPaths(kind,back,random) {
  const paths = ["","",""];
  const px = v=>Math.round(v*10)/10;
  if (kind==="buzz") {
    for(let i=0;i<620;i++) {
      const x=52+random()*299, y=94+random()*203;
      paths[i%2] += `M${px(x)} ${px(y)}l${px((200-x)*.022)} -4 1 4Z`;
    }
    return paths;
  }
  for (const curve of guides(kind,back,random)) {
    const curl = kind==="curls";
    const count = curl ? 8 : 15;
    for (let i=0;i<count;i++) {
      const band = i===0 ? 2 : i%2;
      const offset = (random()-.5)*(curl ? 25 : 39);
      const width = band===2 ? 9+random()*12 : .8+random()*2.6;
      const points = [];
      for(let j=0;j<8;j+=2){
        const prev=Math.max(0,j-2),next=Math.min(6,j+2);
        const dx=curve[next]-curve[prev],dy=curve[next+1]-curve[prev+1];
        const len=Math.hypot(dx,dy)||1;
        const d=offset+random()*5;
        const x=curve[j]-dy*d/len, y=curve[j+1]+dx*d/len;
        const point=w=>px(x-dy*w/len)+" "+px(y+dx*w/len);
        points.push([point(0),point(width)]);
      }
      const [a,b,c,d]=points;
      paths[band]+=`M${a[0]}C${b[0]} ${c[0]} ${d[0]}C${c[1]} ${b[1]} ${a[0]}Z`;
    }
  }
  return paths;
}

export function addStrands({hair,hairBack,person,id,create,layer,defs}) {
  const random=randomSource("strands/"+person.identity.phase);
  const kind=person.cut || person.hair;
  const overlays=[];
  for(const [root,back] of [[hair,false],[hairBack,true]]) {
    if (!root) continue;
    const name=back ? "back" : "front";
    const clipId=silhouette(root,create,defs,id+"-strands-"+name,person,back);
    if (!clipId) continue;
    const group=layer(create("g",{mask:"url(#"+clipId+")","pointer-events":"none"}),"hair-strands-"+name);
    const ramp=create("linearGradient",{id:id+"-shine-"+name,gradientUnits:"userSpaceOnUse"});
    const stops=[0,.38,.59,1].map(offset=>create("stop",{offset}));
    ramp.append(...stops);
    defs.append(ramp);
    const [light,dark,wide]=flowPaths(kind,back,random);
    const lock=(d,fill,opacity)=>create("path",{d,fill,opacity,stroke:"none"});
    const shine="url(#"+ramp.id+")";
    group.append(lock(wide,shine,.28),lock(dark,"#110912",kind==="curls" ? .26 : .36),lock(light,shine,.76));
    // Draw inside the cut's transform so hats compress the fibers with the hair.
    const transform=person.cut && root.firstElementChild?.getAttribute("transform");
    if (transform) for(const path of group.children) path.setAttribute("transform",transform);
    root.append(group);
    overlays.push({group,ramp,stops,back,mirror:root.getAttribute("transform")?.includes("scale(-1") ? -1 : 1});
  }
  const highlights=hair.querySelector('[data-layer="hair-highlights"],[data-layer="hair-detail"]');
  return ({light,strands,hairDetail})=>{
    const strength=strands*light.power;
    for(const {group,ramp,stops,back,mirror} of overlays){
      group.setAttribute("opacity",strength*(back ? .72 : 1));
      const x=light.direction*mirror;
      const y=back ? 329 : 175;
      ramp.setAttribute("x1",200+x*160);
      ramp.setAttribute("y1",y-120-light.elevation*40);
      ramp.setAttribute("x2",200-x*160);
      ramp.setAttribute("y2",y+180-light.elevation*60);
      const opacity=[.065,.235+light.sheen*.32,.115,.035];
      stops.forEach((s,i)=>{
        s.setAttribute("stop-color",light.warmth<0?"#dce4ff":"#ffdfb6");
        s.setAttribute("stop-opacity",opacity[i]);
      });
    }
    highlights?.setAttribute("opacity",hairDetail*(1-strength*(kind==="buzz" ? .28 : 1)));
  };
}
