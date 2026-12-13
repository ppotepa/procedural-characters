import { spectacleFit } from "./portrait-input.js";
import { mouthLandmarks } from "./portrait-details.js";
import { randomSource } from "./portrait-identity.js";
import { lightAxis, palette } from "./portrait-light.js";

// Keep the fibers in the landmark's own coordinates so a moving brow carries
// its shading and the beard retains the existing opening around the lips.
export function facialHair({eyes,surface,person,id,create,layer,defs}) {
  const fibers = [];
  const random = randomSource("hair/" + person.identity.phase);
  function texture(path,name,sign) {
    const box = path.getBBox();
    if (!box.width || !box.height) return;
    const clip = create("clipPath",{id:id+"-"+name+"-clip"});
    const contour = create("path",{d:path.getAttribute("d")});
    if (path.hasAttribute("transform")) contour.setAttribute("transform",path.getAttribute("transform"));
    clip.append(contour);
    const ramp = create("linearGradient",{id:id+"-"+name+"-tone"});
    const stops = [0,.5,1].map(offset=>create("stop",{offset}));
    ramp.append(...stops);
    defs.append(clip,ramp);
    const group = layer(create("g",{"clip-path":"url(#"+clip.id+")","pointer-events":"none"}),name);
    const shade = create("rect",{x:box.x,y:box.y,width:box.width,height:box.height,fill:"url(#"+ramp.id+")",opacity:sign ? .39 : .78});
    const lines = ["",""];
    const px = v=>Math.round(v*10)/10;
    for (let i=0;i<(sign ? 48 : 680);i++) {
      const t = random();
      const x = box.x+t*box.width, y = box.y+random()*box.height;
      const dx = sign ? sign*(4+random()*9) : (200-x)*.04+random()*3-1.5;
      const dy = sign ? -2-random()*6 : 5+random()*10;
      lines[i%2] += `M${px(x)} ${px(y)}q${px(dx*.25)} ${px(dy*.7)} ${px(dx)} ${px(dy)}`;
    }
    group.append(shade,...lines.map((d,i)=>create("path",{d,fill:"none",stroke:i?"#ffdfa8":"#15111a",
      "stroke-width":sign ? 1.15 : 1.6,"stroke-linecap":"round",opacity:i ? .145 : .36})));
    path.after(group);
    fibers.push({group,ramp,stops,path,sign});
  }
  for (const {wrapper,sign} of eyes) {
    const path = wrapper.querySelector("path");
    if (path) texture(path,sign<0?"brow-fibers-left":"brow-fibers-right",sign);
  }
  const beard = surface.querySelector('[data-layer="beard"] g[mask] > path');
  if (beard && person.beard !== "stubble") texture(beard,"beard-fibers",0);
  return ({light,strands}) => {
    const colors = palette(person.hairColor,light);
    for (const {group,ramp,stops,path,sign} of fibers) {
      if (sign) path.setAttribute("fill-opacity",1-.58*strands*light.power);
      group.setAttribute("opacity",strands*light.power);
      const axis = lightAxis(.5,.5,light.direction,-light.elevation,.5);
      ["x1","y1","x2","y2"].forEach((key,i)=>ramp.setAttribute(key,axis[i]));
      [colors.lit,colors.mid,colors.shade].forEach((value,i)=>stops[i].setAttribute("stop-color",value));
    }
  };
}

// Spectacles move with the head, behind the fringe and in front of the eyes.
export function addGlasses({hair,surface,person,create,layer,anchors,eyeWidth}) {
  if (!person.glasses) return;
  const frame = layer(create("g"),"glasses");
  frame.setAttribute("data-shape",person.glasses);
  const square = person.glasses === "square";
  const {rx:radius,ry,stroke,ink}=spectacleFit(person);
  const lines = {stroke:ink,"stroke-width":stroke,fill:"none","stroke-linecap":"round"};
  const [left, right] = anchors;
  const bridgeY = (left.y + right.y) / 2 - 15;
  frame.append(create("path",{...lines,d:
    `M${left.x + radius - 1} ${left.y - 3} Q${(left.x + right.x) / 2} ${bridgeY} ${right.x - radius + 1} ${right.y - 3}
      M${left.x - radius} ${left.y - 6} L${left.x - radius - 31} ${left.y - 12}
      M${right.x + radius} ${right.y - 6} L${right.x + radius + 31} ${right.y - 12}`,
  }));
  for (const {x, y} of anchors) {
    const lens = {...lines,fill:"#c2e2eb","fill-opacity":.11};
    frame.append(square
      ? create("rect",{...lens,x:x-radius,y:y+2-ry,width:radius*2,height:ry*2,rx:14})
      : create("ellipse",{...lens,cx:x,cy:y+2,rx:radius,ry}));
    frame.append(create("path",{d:`M${x-30*eyeWidth} ${y-10} l10 -9 M${x-27*eyeWidth} ${y-5} l15 -13`,
      fill:"none",stroke:"#fff8ef","stroke-width":3,opacity:.65}));
  }
  // A small warm edge under the rims makes them sit on the skin without
  // turning the frames into a second outline.
  const contact = frame.cloneNode(true);
  layer(contact,"glasses-shadow");
  for (const glint of contact.querySelectorAll("path[opacity]")) glint.remove();
  contact.setAttribute("transform", "translate(0 1.35)");
  contact.setAttribute("opacity", ".13");
  contact.setAttribute("pointer-events", "none");
  for (const line of contact.querySelectorAll("path,rect,ellipse")) {
    line.setAttribute("stroke", "#302522");
    line.setAttribute("stroke-width", Number(line.getAttribute("stroke-width") || 0) + 2.4);
    if (line.getAttribute("fill") !== "none") line.setAttribute("fill", "#493c37");
  }
  surface.append(contact);
  hair.before(frame);
  return light => {
    const lift = light.power * light.contact * (1 - light.fill * .5);
    contact.setAttribute("opacity", .06 + lift * .45);
    contact.setAttribute("transform", `translate(${-light.direction * 9 * light.power} ${1.35 + light.elevation * 10 * light.power})`);
  };
}

// The skin clip follows the jaw. Keep the central aperture clear during speech.
export function addBeard({surface,person,create,layer,id,mouthY,mouthWidth}) {
  if (!person.beard) return;
  const color = person.hairColor;
  const short = person.beard === "stubble";
  const goatee = person.beard === "goatee";
  const beard = layer(create("g"),"beard");
  const edge = goatee
    ? "M155 447 Q178 455 200 448 Q222 455 245 447 Q239 475 257 495 Q242 529 200 540 Q158 529 143 495 Q161 475 155 447Z"
    : "M30 304 Q60 321 79 333 C78 373 100 411 138 415 Q146 416 155 411 Q168 405 182 417 Q200 424 218 417 Q231 406 245 411 Q258 419 275 410 Q316 390 321 333 Q345 321 370 304 V550 H30 Z";
  const maskId = id + "-beard-mouth";
  const mask = create("mask", {id:maskId,maskUnits:"userSpaceOnUse",x:0,y:280,width:400,height:280});
  const mouthGap = create("path", {d:"",fill:"#000"});
  mask.append(create("rect",{x:0,y:280,width:400,height:280,fill:"#fff"}),mouthGap);
  const body = create("g",{mask:`url(#${maskId})`});
  body.append(create("path",{d:edge,fill:color,opacity:short ? .28 : .9}));
  beard.append(mask,body);
  const moustache = short ? null : layer(create("path",{fill:color}),"moustache");
  if (moustache) body.append(moustache);
  const strokes = [];
  for (let i=0;i<320;i++) {
    const x = Math.round(68 + ((i*179)%263));
    const y = Math.round(372 + ((i*i*31 + i*11)%147));
    if (goatee && Math.abs(x-200)>39) continue;
    if (y<425 - Math.abs(x-200)*.39) continue;
    strokes.push(`M${x} ${y}l${Math.sign(200-x)} 4`);
  }
  body.append(create("path",{d:strokes.join(""),stroke:"#271e21","stroke-width":2.5,opacity:.44}));
  surface.append(beard);
  return (styleWidth, pose = {}) => {
    const lip = mouthLandmarks(pose, {mouth:styleWidth});
    const half = lip.half * mouthWidth + 12;
    const leftY = lip.left + mouthY;
    const rightY = lip.right + mouthY;
    const upper = lip.upperMid + mouthY;
    const lower = lip.lowerMid + mouthY;
    const edgeY = lower + 10;
    // Follow the lip corners and jaw aperture. The short closed-mouth notch
    // leaves a natural moustache break instead of a fixed oval in the beard.
    mouthGap.setAttribute("d", [
      `M${200-half} ${leftY-9}`,
      `Q${200-half*.72} ${upper-10} 200 ${upper-10}`,
      `Q${200+half*.72} ${upper-10} ${200+half} ${rightY-9}`,
      `C${200+half+5} ${rightY+5} ${200+half*.76} ${edgeY+6} ${200+half*.52} ${edgeY+5}`,
      `Q200 ${edgeY-3} ${200-half*.52} ${edgeY+5}`,
      `C${200-half*.76} ${edgeY+6} ${200-half-5} ${leftY+5} ${200-half} ${leftY-9}Z`,
    ].join(" "));
    if(moustache) {
      // The roots stay below the nostrils, each tip follows its own
      // corner and the common mask trims the strands at the lip edge.
      const root=391+person.identity.noseY+19*(person.anatomy?.noseLength-1 || 0);
      const span=Math.max(32,half-10);
      const center=Math.max(root+4,upper-12);
      moustache.setAttribute("d",[-1,1].map(side=>{
        const x=t=>200+side*span*t;
        const tip=(side<0?leftY:rightY)-4;
        const crown=Math.max(root,center-11);
        return "M"+x(.035)+" "+(center-1)+
          " Q"+x(.12)+" "+crown+" "+x(.36)+" "+crown+
          " Q"+x(.72)+" "+crown+" "+x(1)+" "+tip+
          " Q"+x(.78)+" "+(tip+3)+" "+x(.60)+" "+center+
          " Q"+x(.31)+" "+(center-2)+" "+x(.045)+" "+(center+4)+"Z";
      }).join(" "));
    }
  };
}
