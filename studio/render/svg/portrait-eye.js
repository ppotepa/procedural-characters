import { cheekAction, lidBounds } from "../../core/animation/human-expression.js";
import { PRESETS } from "../portrait-styles.js";
import { randomSource } from "../../core/character/random.js";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function stops(create, gradient, values) {
  gradient.replaceChildren(...values.map(([offset, color, opacity]) => create("stop", {
    offset: `${offset}%`, "stop-color": color, "stop-opacity": opacity,
  })));
}

export function addEyeDetail({eye, person, id, create, layer, defs}) {
  const [clipPath, sclera] = eye.paths;
  const apertureClip = `url(#${clipPath.parentElement.id})`;
  const detail = layer(create("g", {"pointer-events": "none", opacity: 0, "clip-path": apertureClip}), "eye-anatomy");
  const scleraShape = create("path", {
    d: "", fill: `url(#${id}-sclera-volume)`, "clip-path": apertureClip,
  });
  const upperContact = create("path", {
    d: "", fill: "none", stroke: "#77534b", "stroke-width": 3.2,
    "stroke-linecap": "round", opacity: .14, "clip-path": apertureClip,
  });
  const lowerRimClip = create("clipPath", {id: `${id}-lower-rim`});
  lowerRimClip.append(create("rect", {x: -50, y: 2, width: 100, height: 80}));
  defs.append(lowerRimClip);
  const lowerWet = create("path", {
    d: "", fill: "none", stroke: "#f3d8d1", "stroke-width": 1.45,
    "stroke-linecap": "round", opacity: .5, "clip-path": `url(#${id}-lower-rim)`,
  });
  const tearDuct = create("path", {
    d: "", fill: "#bd746d", stroke: "#a7645e", "stroke-width": .65,
    "stroke-linecap": "round", "stroke-linejoin": "round", opacity: .48,
  });
  detail.append(scleraShape, upperContact, lowerWet, tearDuct);
  // Keep the new surface treatment under the original iris and reflection.
  sclera.after(detail);

  const volume = create("radialGradient", {
    id: `${id}-sclera-volume`, r: ".62",
  });
  defs.append(volume);

  const iris = eye.iris;
  const irisBase = iris.firstElementChild;
  const pupil = irisBase.nextElementSibling;
  const pupilBias = (randomSource("pupil/" + person.identity.phase)() - .5) * 1.4;
  const irisDetail = layer(create("g", {"pointer-events":"none"}),"iris-fibers");
  const rng = randomSource(`iris/${person.identity.phase}/${eye.sign}`);
  const fiberD = [[], []];
  const fiberCount = 22;
  for (let i = 0; i < fiberCount; i++) {
    const angle = (i / fiberCount) * Math.PI * 2 + (rng() - .5) * .17;
    const inner = 8.45 + rng() * .8;
    const outer = 11.25 + rng() * 1.1;
    const bend = (rng() - .5) * .75;
    const x1 = Math.cos(angle) * inner;
    const y1 = Math.sin(angle) * inner;
    const x2 = Math.cos(angle + bend * .035) * outer;
    const y2 = Math.sin(angle + bend * .035) * outer;
    fiberD[i % 3 === 0 ? 0 : 1].push(
      `M${x1.toFixed(2)} ${y1.toFixed(2)} Q${((x1 + x2) / 2 + bend).toFixed(2)} ${((y1 + y2) / 2 - bend).toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    );
  }
  const fibers = fiberD.map((paths, i) => create("path", {
    d: paths.join(" "), fill: "none", stroke: i ? "#241b19" : "#ead1a0",
    "stroke-width": i ? .78 : .92, "stroke-linecap": "round", opacity: i ? .4 : .54,
  }));
  const limbalRing = create("circle", {
    r: 12.35, fill: "none", stroke: "#241a18", "stroke-width": 1.24, opacity: .72,
  });
  irisDetail.append(limbalRing, ...fibers);
  irisBase.after(irisDetail);
  let strength = 0, lastOpening, lastBlink;
  function setStyle(style) {
    const light = style.light;
    strength = style.eyeDetail * light.power;
    lastBlink = undefined;
    // Both eyes share a resting diameter and adapt to the same scene.
    const brightness = clamp(light.power * 2 ** light.exposure * (.7 + .3*light.fill),0,1);
    pupil.setAttribute("r",8 + strength * (pupilBias + 1.35 - brightness*3.6));
    if (!strength) return;
    volume.setAttribute("fx",.5 + light.direction*.25);
    volume.setAttribute("fy",.5 - light.elevation*.2);
    stops(create,volume,[
      [0,"#fffdf9",.06], [47,"#fffdf9",.015], [80,"#9d7874",.23], [100,"#764a46",.49],
    ]);
    lowerWet.setAttribute("stroke",light.warmth < 0 ? "#eef6ff" : "#ffede0");
    upperContact.setAttribute("opacity",.25 + .22 * light.contact);
    const sign = eye.sign;
    const inner = -sign * 30 * person.identity.eyeWidth * style.eyes;
    tearDuct.setAttribute("d",`M${inner} 2q${sign*6} -4 ${sign*7} 1l${-sign*1} 3Z`);
  }
  function draw(_pose,blink = 0) {
    if (blink !== lastBlink) {
      const opacity = strength * (1 - clamp(blink,0,1));
      detail.setAttribute("opacity",opacity);
      irisDetail.setAttribute("opacity",opacity);
      lastBlink = blink;
    }
    if (!strength) return;
    const aperture = sclera.getAttribute("d");
    if (lastOpening === aperture) return;
    lastOpening = aperture;
    scleraShape.setAttribute("d",aperture);
    lowerWet.setAttribute("d",aperture);
    upperContact.setAttribute("d",eye.paths[2].getAttribute("d"));
  }
  return {setStyle, draw};
}

const eyeAnchors = [{x: 140, y: 310}, {x: 260, y: 310}];

function eyePaths(person,pose,style,sign,width,follow,blink,cheekLift) {
  const bounds=lidBounds(person,pose,sign,0,follow,blink,cheekLift);
  const upper=[],lower=[];
  const count=style.eyeShape==="angular"?4:24;
  const scale=style.eyes/PRESETS.natural.eyes;
  for(let i=0;i<=count;i++) {
    const t=-Math.cos(i*Math.PI/count);
    const [a,b]=bounds(t);
    const x=(sign*width*t).toFixed(2);
    upper.push(x+" "+(a*scale).toFixed(2));
    lower.push(x+" "+(b*scale).toFixed(2));
  }
  return ["M"+upper.join("L"),"L"+lower.reverse().join("L")+"Z"];
}

export function addRigEyes({svg,person,id,left,right,browL,browR,create,layer,replace}) {
  const {spacing,eyeY,eyeSkew,eyeWidth}=person.identity;
  const blush = create("radialGradient", {id:id + "-blush"});
  blush.append(create("stop", {offset:0, "stop-color":"#bd483c"}),
    create("stop", {offset:1, "stop-color":"#bd483c", "stop-opacity":0}));
  svg.prepend(blush);
  return [left, right].map((node, i) => {
    const sign = i ? 1 : -1;
    const base = eyeAnchors[i];
    const dx = sign * spacing;
    const dy = eyeY + sign * eyeSkew;
    const anchor = {x: base.x + dx, y: base.y + dy};
    const side = i ? "right" : "left";
    const eye = replace(node, `eye-${side}`, anchor);
    const cheek = layer(create("ellipse", {
      cx: base.x + sign * 26 * eyeWidth + dx, cy: 369 + dy, rx: 43, ry: 26, fill: "url(#" + blush.id + ")",
    }), `cheek-${side}`);
    const lid = layer(create("g"), `lid-${side}`);
    lid.setAttribute("transform", `translate(${anchor.x} ${anchor.y})`);
    eye.append(cheek, lid);
    const lidClip = `${id}-lid-${i}`;
    lid.innerHTML = `<clipPath id="${lidClip}"><path/></clipPath>
      <path fill="#fff9ee"/><g clip-path="url(#${lidClip})"><g><circle r="13" fill="#50392d"/>
      <circle r="8" fill="#211e20"/><circle cx="-4" cy="-4" r="3" fill="white"/></g></g>
      <path fill="none" stroke="#382622" stroke-linecap="round" stroke-width="5"/>`;
    const brow = i ? browR : browL;
    const wrapper = layer(create("g"), `brow-${side}`, {x: anchor.x, y: 270 + dy});
    brow.before(wrapper);
    wrapper.append(brow);
    // Gaze moves the iris inside the stationary lid aperture.
    const iris = layer(lid.querySelector("g").firstElementChild, `iris-${side}`);
    if (person.irisColor) iris.firstElementChild.setAttribute("fill", person.irisColor);
    const browWidth = `translate(${base.x} 0) scale(${eyeWidth} 1) translate(${-base.x} 0)`;
    return {anchor, base, dx, dy, sign, browWidth, cheek, wrapper, lid, iris, paths: lid.querySelectorAll("path")};
  });
}

export function drawRigEyes(eyes,person,pose,style,blink) {
  const {eyeWidth}=person.identity;
  const {gaze=0,vertical=0,cheek=0,brow=0,asym=0,worry=0,smile=0,open=0}=pose;
  // A shared fixation point is in local head space. A flat rig can
  // represent the direction of gaze, but not perspective foreshortening.
  const [tx,ty,tz]=pose.target??[];
  const aimX=pose.target?clamp((tx-200)/((tz-110)*.00385),-100,100):gaze;
  const aimY=pose.target?clamp((ty-308)/((tz-110)*.00265),-100,100):vertical;
  for (const eye of eyes) {
    const {sign, base, dx, dy} = eye;
    const sideCheek=pose[sign<0?"cheekL":"cheekR"]??cheek;
    const liftCheek=Math.max(0,sideCheek)+.35*Math.max(0,pose[sign<0?"cornerL":"cornerR"]??0);
    const {cheekLift}=cheekAction(pose,sign);
    const [upper,lower]=eyePaths(person,pose,style,sign,30*eyeWidth*style.eyes,aimY*.10,blink,cheekLift);
    const outline = upper + " " + lower;
    eye.paths[0].setAttribute("d", outline);
    eye.paths[1].setAttribute("d", outline);
    eye.paths[2].setAttribute("d", upper);
    eye.iris.setAttribute("transform", `translate(${aimX * .14} ${aimY * .10-1.6}) scale(${style.eyes})`);
    eye.cheek.setAttribute("cy", 369 + dy - liftCheek*.055 - Math.max(0, smile) * .11 + open * .025);
    eye.cheek.setAttribute("opacity", clamp((sideCheek * .004 + (style.relief === "paint" ? 0 : .12 * style.light.power)) * style.blush, 0, 1));
    const lift = brow * .20 + sign * asym * .14;
    const squeeze = Math.max(0, -worry) * .075;
    eye.wrapper.setAttribute("transform", `translate(${dx - sign*squeeze} ${dy - lift}) rotate(${sign * worry * .2} ${base.x} 270) ${eye.browWidth}`);
  }
}
