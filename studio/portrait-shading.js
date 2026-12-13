import { addRelief } from "./portrait-relief.js";
import { lightAxis, palette } from "./portrait-light.js";

const clamp = (value,min,max) => Math.min(max,Math.max(min,value));

// The existing skin clip follows the jaw. All illumination here is in head coordinates.
export function addShading({shadow, nose, eyes, mouth, hair, head, person, id, defs, create, layer}) {
  const {noseX,noseY,noseWidth,mouthY,mouthWidth} = person.identity;
  const set = (node, attrs) => {
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  };
  const url = node => "url(#"+node.id+")";
  function gradient(name, stops, radial = false) {
    const node = layer(create(radial ? "radialGradient" : "linearGradient", {
      id:id+"-"+name, "color-interpolation":"linearRGB",
      gradientUnits:radial ? "objectBoundingBox" : "userSpaceOnUse",
    }), name);
    for (const [offset,alpha] of stops) node.append(create("stop",{offset,"stop-opacity":alpha}));
    defs.append(node);
    return node;
  }
  const key = gradient("key-light",[[0,1],[.35,1],[.55,1],[.87,1],[1,1]]);
  const occlusion = gradient("occlusion",[[0,1],[.55,.47],[1,0]],true);
  const gleam = gradient("gleam",[[0,1],[.65,.23],[1,0]],true);
  const lamp = layer(create("g"),"face-light");
  shadow.after(lamp);
  // Fill the clip itself, so the same gradient continues across the entire face.
  lamp.append(create("rect",{x:0,y:50,width:400,height:510,fill:url(key)}));
  const ellipse = (name,cx,cy,rx,ry,ramp) => {
    const node = layer(create("ellipse",{cx,cy,rx,ry,fill:url(ramp)}),name);
    lamp.append(node);
    return node;
  };
  // A soft edge falloff rounds the jaw independently of the directional key.
  const rolloff = gradient("skin-falloff",[[0,0],[.57,0],[.83,.34],[1,1]],true);
  for (const stop of rolloff.children) stop.setAttribute("stop-color","#48212a");
  const volume = ellipse("face-volume",200,308,172,221,rolloff);
  const forehead = ellipse("forehead-light",180,219,95,88,gleam);
  const orbits = eyes.map(({anchor,sign}) => ({
    sign, anchor,
    socket:ellipse("eye-socket",anchor.x,anchor.y-10,63,40,occlusion),
    cheek:ellipse("cheek-light",anchor.x,anchor.y+42,59,32,gleam),
    cheekPlane:ellipse("cheek-plane",anchor.x+sign*(25+person.face.fatness*10),anchor.y+65,38+person.face.fatness*12,32,occlusion),
    temple:ellipse("temple-plane",anchor.x+sign*(62+person.face.fatness*9),anchor.y-4,24,49,occlusion),
  }));
  const castGradient = gradient("nose-cast",[[0,.2],[.24,.17],[.62,.06],[1,0]]);
  set(castGradient,{x1:0,y1:0,x2:1,y2:0});
  for (const stop of castGradient.children) stop.setAttribute("stop-color","#452027");
  const castShapes = [.95,.62,.34].map((scale,index) => {
    const node = layer(create("path",{d:"M0 -1 Q.45 -.86 1 -.15 Q1.1 0 1 .15 Q.45 .86 0 1 Z",fill:url(castGradient),opacity:0}),`nose-cast-${index}`);
    lamp.append(node);
    return {node,scale};
  });
  const lipShadow = ellipse("lip-shadow",200,449,35,11,occlusion);
  const chin = ellipse("chin-light",200,472,47,25,gleam);
  const tip = nose.querySelector('[data-layer="tip"]');
  const bridge = nose.querySelector('[data-layer="bridge"]');
  const near = nose.querySelector('[data-layer="bridge-glint"]');
  const highlight = nose.querySelector('[data-layer="tip-glint"]');
  const original = tip.getAttribute("fill");
  const hat = head.querySelector('[data-layer="headwear"]');
  const brimDepth = {cap:78, fedora:64, bucket:55, flatcap:49, beret:25, beanie:17}[person.hat] ?? 0;
  const brim = hat && gradient("brim-falloff", [[0,1],[.35,.86],[.7,.35],[1,0]]);
  const crown = hat?.querySelector("linearGradient");
  // Copy contours only, without gradient references, nested clips or live DOM IDs.
  const fringe = layer(create("g"),"fringe-shadow");
  const outline = create("g",{transform:hair.getAttribute("transform") ?? ""});
  for (const path of hair.querySelectorAll("path")) {
    if (path.closest("defs,clipPath,mask") || path.getAttribute("fill")==="none") continue;
    const group = path.parentNode;
    const transform = group === hair ? "" : group.getAttribute("transform") ?? "";
    outline.append(create("path",{d:path.getAttribute("d"),transform}));
  }
  fringe.append(outline);
  if (brim) {
    for (const stop of brim.children) stop.setAttribute("stop-color","#321c27");
    fringe.append(create("rect",{x:0,y:120,width:400,height:260,fill:url(brim)}));
  }
  lamp.after(fringe);
  // Retain a soft contour at the temples and under the chin. The cheek
  // gradients and nose strokes are already represented by the height field.
  const edge = layer(volume.cloneNode(false),"relief-edge");
  fringe.before(edge);
  const flush = ellipse("nose-warmth",200+noseX,376+noseY,31*noseWidth,27,occlusion);
  const tint = gradient("skin-tint",[[0,1],[.55,.4],[1,0]],true);
  for (const stop of tint.children) stop.setAttribute("stop-color","#b34236");
  flush.setAttribute("fill",url(tint));
  fringe.before(flush);
  const relief = addRelief({person, eyes, mouth, nose:{x:200+noseX,y:370+noseY}, lamp, create, layer});
  const paintedNose = [...nose.querySelectorAll('path:not([data-layer="nostrils"])')];
  let sculpted = false;
  let light, lastTilt, lastDrop, lastBrow;
  const opacity = (node,n) => node.setAttribute("opacity",Math.max(0,Math.min(1,n)));

  function setStyle(style) {
    light = style.light;
    const {direction:x,elevation:y,power,softness,fill,contact,sheen,warmth} = light;
    lastTilt = lastDrop = lastBrow = undefined;
    sculpted = relief.setStyle(style);
    for (const path of paintedNose) {
      if (sculpted) path.setAttribute("display","none");
      else path.removeAttribute("display");
    }
    opacity(shadow,sculpted ? 0 : style.shadow*.32*(1-power));
    opacity(lamp,sculpted ? 0 : Math.min(1,power*5));
    const colors = palette(person.skin,light);
    const range = 94 + softness*80;
    // Broaden the transition near frontal light to avoid a sudden left/right flip.
    const length = Math.hypot(x,y);
    const scale = range / Math.max(length,.001) * (.35 / Math.max(.02,Math.min(length,.35)));
    const dx = x*scale, dy = length ? -y*scale : -range*18;
    const bias = .08 * (1-softness);
    set(key,{x1:200+dx,y1:316+dy,x2:200-dx,y2:316-dy});
    const stops = [
      [0,colors.lit],[.29+bias,colors.lit],[.53,colors.mid],
      [.86-bias,colors.shade],[1,colors.bounce],
    ];
    stops.forEach(([offset,color],i)=>set(key.children[i],{offset,"stop-color":color}));
    const warm = warmth >= 0 ? "#fff0cd" : "#cbeaff";
    for (const stop of gleam.children) stop.setAttribute("stop-color",warm);
    for (const stop of occlusion.children) stop.setAttribute("stop-color","#3c202a");
    const shadowGain = power*contact*(1-.45*fill)*(.7+style.shadow);
    const glow = power*sheen;
    set(forehead,{cx:200+65*x,cy:233-22*y,rx:62+softness*58});
    opacity(forehead,glow*.42);
    for (const {socket,cheek,cheekPlane,temple,sign,anchor} of orbits) {
      opacity(socket,shadowGain*(.47-.13*sign*x));
      opacity(cheek,glow*(.42+.3*sign*x));
      set(cheek,{rx:40+softness*28});
      const away = clamp(.5-sign*x*.5,.08,1);
      opacity(cheekPlane,shadowGain*away*.23);
      opacity(temple,shadowGain*away*.15);
      set(cheekPlane,{cx:anchor.x+sign*(22+person.face.fatness*14)+x*5,cy:anchor.y+64+style.mouth*2,rx:32+person.face.fatness*15+softness*8,ry:27+softness*8});
      set(temple,{cx:anchor.x+sign*(58+person.face.fatness*11)+x*3,cy:anchor.y-5-y*5,rx:18+softness*9,ry:39+softness*13});
    }
    const stretch = style.nose*noseWidth;
    // The projected shadow begins at the actor-specific nose tip and extends
    // away from the key light. Larger noses cast longer, broader shadows.
    set(volume,{cx:200+22*x,cy:309-14*y,rx:160+person.face.fatness*30});
    opacity(volume,power*(.3-.14*fill));
    set(edge,{cx:200+18*x,cy:306-10*y,rx:143+person.face.fatness*30,ry:216});
    opacity(edge,sculpted ? power*(.29-.14*fill) : 0);
    opacity(flush,sculpted ? power*style.blush*.16 : 0);
    const {size,id:noseType} = person.face.nose;
    const depth = (.42+.65*size)*stretch;
    const tipHeight = (noseType === "nose3" ? .91 : 1.04)*(.46+.6*size)*(1+(style.nose-1)*.65);
    const cx = 200+noseX, cy = 370+noseY+tipHeight*19;
    const angle = Math.atan2(y,-x)*180/Math.PI;
    const reach = 6+Math.min(1.3,length)*depth*(62-20*softness);
    for (const {node,scale} of castShapes) {
      const width = (9+depth*7)*scale*(1+softness*.45);
      set(node,{transform:`translate(${cx} ${cy}) rotate(${angle}) scale(${reach} ${width})`});
      opacity(node,shadowGain*Math.min(1,length*2)*(1.3-softness*.7));
    }
    opacity(lipShadow,shadowGain*.65);
    set(lipShadow,{rx:34*mouthWidth*style.mouth,cx:200-x*4});
    set(chin,{cx:200+x*19});
    opacity(chin,glow*.29);
    const overhead = Math.max(0,y);
    set(fringe,{fill:"#331f29",transform:`translate(${-x*12} ${overhead*17})`});
    opacity(outline,hat ? .45 : 1);
    opacity(fringe,shadowGain*(hat ? .38+.74*overhead : .13+.33*overhead));
    if (brim) {
      const fall = 14 + brimDepth * overhead + softness * 23;
      set(brim,{x1:200,y1:215,x2:200-x*fall*.2,y2:215+fall});
      // The unlit fabric uses its original painted highlight.
      const [x1,y1,x2,y2] = lightAxis(.5,.46,x,-y,.47);
      set(crown,power ? {x1,y1,x2,y2}
        : {x1:"20%",y1:"5%",x2:"75%",y2:"98%"});
    }
    tip.setAttribute("fill",power ? colors.mid : original);
    const mirror = power && (x > 0) !== Boolean(person.face.nose.flip) ? -1 : 1;
    for (const part of [bridge,near,highlight]) part.setAttribute("transform","scale("+mirror+" 1)");
    opacity(near,power ? .15+glow*.58 : .32);
    opacity(highlight,power ? .2+glow*.75 : .32);
    opacity(bridge,.17+shadowGain*.19);
  }
  function draw(pose,blink,playing) {
    if (!light?.power) return;
    if (sculpted) return relief.draw(pose,blink,playing);
    const {tilt=0,open=0,jaw=open,smile=0,brow=0,round=0} = pose;
    if (lastTilt !== tilt) {
      key.setAttribute("gradientTransform",`rotate(${-tilt*.075} 200 316)`);
      lastTilt = tilt;
    }
    const gap = open*.01*(16+.34*open+.09*jaw+.12*Math.max(0,round));
    const drop = Math.round((gap*(.7-.0016*round)+jaw*.04)*2)/2;
    if (lastDrop !== drop) {
      lipShadow.setAttribute("cy",449+mouthY+drop);
      chin.setAttribute("cy",474+jaw*.22);
      lastDrop = drop;
    }
    const lift = Math.round(brow*.15) + ":" + Math.round(smile*.12);
    if (lastBrow !== lift) {
      for (const {socket,cheek,cheekPlane,anchor} of orbits) {
        socket.setAttribute("cy",anchor.y-12-Math.round(brow*.15));
        cheek.setAttribute("cy",anchor.y+46-Math.round(smile*.12));
        cheekPlane.setAttribute("cy",anchor.y+64-Math.round(smile*.08)+jaw*.06);
      }
      lastBrow = lift;
    }
  }
  return {setStyle,draw};
}
