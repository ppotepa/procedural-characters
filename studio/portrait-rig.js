import { cheekAction, lidBounds } from "./human-expression.js";
import { svgInput } from "./portrait-input.js";
import { addShading } from "./portrait-shading.js";
import { addMaterials } from "./portrait-materials.js";
import { drawHat } from "./portrait-hats.js";
import { customHair } from "./portrait-hair.js";
import { addGlasses, addBeard } from "./portrait-accessories.js";
import { drawFeatures } from "./portrait-anatomy.js";
import { drawBust } from "./portrait-bust.js";
import { prepareGeometry } from "./portrait-geometry.js";
import { addDetails } from "./portrait-details.js";
import { renderPortrait } from "./portrait-base.js";

import { PRESETS } from "./portrait-styles.js";
import { randomSource } from "./portrait-identity.js";

const classic = PRESETS.classic;
const eyeAnchors = [{x: 140, y: 310}, {x: 260, y: 310}];
const mouthAnchor = {x: 200, y: 436};
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
let nextRig = 0;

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

function layer(node, name, anchor) {
  node.setAttribute("data-layer", name);
  if (anchor) node.setAttribute("data-anchor", `${anchor.x} ${anchor.y}`);
  return node;
}

function texturePath() {
  // Use a fixed texture field, independent of NPC generation and time.
  let state = 193;
  const sample = () => {
    state = Math.imul(1664525, state) + 1013904223 >>> 0;
    return state / 4294967296;
  };
  return Array.from({length: 360}, () => {
    const x = Math.round(50 + sample() * 300);
    const y = Math.round(100 + sample() * 400);
    const size = sample() < .76 ? 2 : 4;
    return `M${x} ${y}h${size}v${size}h${-size}z`;
  }).join("");
}
const grainPath = texturePath();

export function makeRig(target, source) {
  const person=svgInput(source, PRESETS.natural);
  const {spacing, eyeY, eyeSkew, eyeWidth, noseX, noseY, noseWidth,
    mouthY, mouthWidth, jawWidth} = person.identity;
  renderPortrait(target, person);
  const svg = target.querySelector("svg");
  const id = `portrait-rig-${++nextRig}`;
  const create = (tag, attrs = {}) => {
    const node = document.createElementNS(svg.namespaceURI, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    return node;
  };
  // The pinned faces.js renderer emits unlabelled groups. Decode its layer
  // order here once, then use named references throughout the animation.
  const layers = [...svg.children];
  const hasBackHair = ["bob", "ponytail"].includes(person.hair);
  const bodyIndex = Number(hasBackHair);
  let hairBack = hasBackHair ? layer(layers[0], "hair-back") : null;
  if (hairBack?.localName === "path" && !person.cut) {
    const group = layer(create("g"),"hair-back");
    hairBack.removeAttribute("data-layer");
    hairBack.replaceWith(group);
    group.append(hairBack);
    hairBack = group;
  }
  if (person.cut) {
    hairBack?.remove();
    hairBack = create("g");
    svg.prepend(hairBack);
  }
  svg.setAttribute("viewBox", "-135 20 670 670");
  const neck = layer(layers[bodyIndex], "neck");
  const shirt = layer(layers[bodyIndex + 1], "shirt");
  drawBust({neck, shirt, person, create, layer});
  const firstHead = bodyIndex + 2;
  layer(layers[firstHead], "ear-left");
  layer(layers[firstHead + 1], "ear-right");
  const skin = layer(layers[firstHead + 2], "skin");
  layers.slice(firstHead + 3, -7).forEach((detail, index) => layer(detail, `detail-${index}`));
  // The source face's freckle flag selects a distribution, never a repeated
  // mirrored stamp. Keep paths in skin coordinates so the face clip applies.
  const stamp = person.face.miscLine?.id === "freckles1" && layers[firstHead + 3]?.dataset.layer === "detail-0";
  const [left, right, browL, browR, mouth, nose, hair] = layers.slice(-7);
  layer(nose, "nose", {x: 200 + noseX, y: 370 + noseY});
  layer(hair, "hair-front");
  hair.setAttribute("data-cut", person.cut ?? person.hair);
  drawFeatures({nose, ears:layers.slice(firstHead,firstHead+2), person, create, layer});
  nose.setAttribute("transform", `translate(${noseX} ${noseY}) ${nose.getAttribute("transform")} scale(${noseWidth} 1)`);

  const head = layer(create("g"), "head", {x: 200, y: 440});
  head.append(...layers.slice(firstHead));
  svg.append(head);

  const clip = create("clipPath", {id: `${id}-skin`});
  const skinShape = skin.firstElementChild;
  const silhouette = skinShape.cloneNode(false);
  silhouette.removeAttribute("stroke");
  silhouette.removeAttribute("stroke-width");
  const transforms = [skin.getAttribute("transform"), silhouette.getAttribute("transform")].filter(Boolean);
  if (transforms.length) silhouette.setAttribute("transform", transforms.join(" "));
  clip.append(silhouette);
  const surface = layer(create("g", {"clip-path": `url(#${id}-skin)`}), "skin-effects");
  const shadow = layer(create("path", {
    d: "M264 142 Q356 174 374 261 V508 H112 Q211 482 263 429 Q293 399 293 335 Q301 308 285 273 Q311 218 264 142 Z",
    fill: "#473040", opacity: 0,
  }), "shadow");
  const grain = layer(create("path", {d: grainPath, fill: "#382622", opacity: 0}), "grain");
  const fore = layer(create("path", {d: "M151 244 Q195 231 248 244 M164 228 Q195 219 234 228"}), "forehead-lines");
  const frown = layer(create("path", {d: "M189 267 Q193 274 192 286 M211 267 Q207 274 208 286"}), "frown-lines");
  fore.setAttribute("transform", `translate(0 ${eyeY * .65})`);
  frown.setAttribute("transform", `translate(0 ${eyeY})`);
  const squint = layer(create("path", {d:
    `M${140 - 34 * eyeWidth - spacing} ${320 + eyeY - eyeSkew} q-9 5 -12 11
      M${260 + 34 * eyeWidth + spacing} ${320 + eyeY + eyeSkew} q9 5 12 11`,
  }), "eye-lines");
  const folds = layer(create("path", {d: "M175 391 Q159 402 155 419 M225 391 Q241 402 245 419"}), "smile-lines");
  const creases = [fore, frown, squint, folds];
  for (const line of creases) {
    line.setAttribute("fill", "none");
    line.setAttribute("stroke", classic.ink);
    line.setAttribute("stroke-width", "3");
    line.setAttribute("stroke-linecap", "round");
    line.setAttribute("opacity", "0");
  }
  surface.append(shadow, grain, ...creases);
  if(stamp) layers[firstHead + 3].remove();
  if (person.appearance?.freckles ?? stamp) {
    const sample = randomSource("freckles/" + person.identity.phase);
    const dots = [[],[],[]];
    for (const sign of [-1,1]) {
      const count = 18 + Math.floor(sample()*27);
      for (let i=0; i<count; i++) {
        const distance = i < 6 ? sample()*48 : 38 + (sample()+sample())*35;
        const x = 200 + sign*distance;
        const y = 349 + eyeY*.55 + (sample()+sample()-1)*31 + distance*.15;
        const r = (.65 + sample()**2*1.85).toFixed(2);
        dots[Math.floor(sample()*3)].push(`M${x.toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 .1 0Z`);
      }
    }
    const marks = layer(create("g"),"freckles");
    dots.forEach((paths,i)=>marks.append(create("path",{d:paths.join(" "),fill:"#54261c",opacity:.105+i*.066})));
    surface.append(marks);
  }
  skin.after(clip, surface);
  const fitBeard = addBeard({surface, person, create, layer, id, mouthY, mouthWidth});

  function replace(node, name, anchor) {
    const group = layer(create("g"), name, anchor);
    node.replaceWith(group);
    return group;
  }
  const blush = create("radialGradient", {id:id + "-blush"});
  blush.append(create("stop", {offset:0, "stop-color":"#bd483c"}),
    create("stop", {offset:1, "stop-color":"#bd483c", "stop-opacity":0}));
  svg.prepend(blush);
  const eyes = [left, right].map((node, i) => {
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
  const lips = replace(mouth, "mouth", {x: mouthAnchor.x, y: mouthAnchor.y + mouthY});
  lips.setAttribute("transform", `translate(${mouthAnchor.x} ${mouthY}) scale(${mouthWidth} 1) translate(${-mouthAnchor.x} 0)`);
  const strokeNodes = [...svg.querySelectorAll("[stroke-width][stroke]:not([stroke='none'])")]
    .map(node => ({node, width: Number(node.getAttribute("stroke-width")), ink: node.getAttribute("stroke")}));
  const highlights = person.cut ? customHair({hair, hairBack, person, create, layer}) : null;
  if (person.cut && hairBack.childElementCount) layer(hairBack, "hair-back");
  const {moveJaw, applyStyle} = prepareGeometry({skinShape, silhouette, nose, hair, person, id, create, layer, highlights});
  const lightGlasses = addGlasses({hair, surface, person, create, layer, anchors: eyes.map(eye => eye.anchor), eyeWidth});
  drawHat({head, person, create, layer});
  const drawDetails = addDetails({eyes, lips, person, create, layer});
  const defs = create("defs");
  svg.prepend(defs);
  const shading = addShading({shadow, nose, eyes, hair, head, person, id, defs, create, layer,
    mouth:{x:mouthAnchor.x,y:mouthAnchor.y+mouthY}});
  const materials = addMaterials({eyes,hair,hairBack,surface,silhouette,neck,shirt,person,id,create,layer,defs});
  // Filled shapes carry drawn contours. Open paths carry expression, seams and frames.
  const contours = [...svg.querySelectorAll("[stroke]:not([stroke='none']):not([fill='none'])")]
    .filter(node => !node.closest('defs,[data-layer="glasses"]'))
    .map(node => ({node,opacity:node.getAttribute("stroke-opacity")}));
  // Back layers shear around the roots. Short hair and the knot stay fixed.
  const movableBack=["long","waves","bob","ponytail"].includes(person.cut??person.hair);
  let style = classic;
  let lastPose;
  let lastBlink, lastPlaying;
  let lastBreath;

  function draw(pose, blink = 0, playing = false) {
    lastPlaying = playing;
    lastPose = pose;
    lastBlink = blink;
    const {tilt = 0, nod = 0, lids = 0, gaze = 0, vertical = 0, cheek = 0,
      brow = 0, asym = 0, worry = 0, smile = 0, open = 0} = pose;
    // A shared fixation point is in local head space. A flat rig can
    // represent the direction of gaze, but not perspective foreshortening.
    const [tx,ty,tz]=pose.target??[];
    const aimX=pose.target?clamp((tx-200)/((tz-110)*.00385),-100,100):gaze;
    const aimY=pose.target?clamp((ty-308)/((tz-110)*.00265),-100,100):vertical;
    const headTransform = `translate(0 ${nod}) rotate(${tilt * .075} 200 440)`;
    head.setAttribute("transform", headTransform);
    const swing=movableBack ? pose.hairSwing?.[0] : 0;
    const lag=swing ? " translate(0 200) skewX("+(-swing*24)+") translate(0 -200)" : "";
    hairBack?.setAttribute("transform", headTransform+lag);
    const breath = clamp(pose.breath ?? 0, -3, 3);
    if (breath !== lastBreath) {
      if (breath) {
        shirt.setAttribute("transform", `translate(0 ${breath})`);
        neck.setAttribute("transform", `translate(0 ${breath * .35})`);
      } else {
        shirt.removeAttribute("transform");
        neck.removeAttribute("transform");
      }
      lastBreath = breath;
    }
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
    const jaw = clamp(pose.jaw ?? open, 0, 100);
    moveJaw(style.jaw * jawWidth, jaw);
    fitBeard?.(style.mouth, pose);
    drawDetails(pose, style, blink);
    shading.draw(pose,blink,playing);
    materials.draw(pose,blink);
    const foldShift = (noseY + mouthY) * .5 + jaw * .045 - smile * .04;
    folds.setAttribute("transform", `translate(${200 + noseX * .5} ${foldShift}) scale(${(mouthWidth + noseWidth) * .5} 1) translate(-200 0)`);
    const opacity = value => style.creases * clamp(value / 100, 0, .8);
    fore.setAttribute("opacity", opacity(brow));
    frown.setAttribute("opacity", opacity(-worry - Math.min(0, brow) * .6));
    squint.setAttribute("opacity", opacity(cheek * .7 + Math.max(0, -lids) * .4 + blink * 24));
    folds.setAttribute("opacity", opacity(smile * .72 + cheek * .24));
  }

  draw.setStyle = next => {
    style = next;
    svg.dataset.outlines = style.outlines ? "on" : "off";
    for (const {node,opacity} of contours) {
      if (!style.outlines) node.setAttribute("stroke-opacity",0);
      else if (opacity === null) node.removeAttribute("stroke-opacity");
      else node.setAttribute("stroke-opacity",opacity);
    }
    for (const {node, width, ink} of strokeNodes) {
      if (Number.isFinite(width)) node.setAttribute("stroke-width", width * style.outline);
      node.setAttribute("stroke", !style.outlines || style.ink === classic.ink ? ink : style.ink);
    }
    applyStyle(style);
    for (const eye of eyes) {
      const amount = style.eyeDetail * style.light.power;
      eye.paths[2].setAttribute("stroke-width", (5 - 1.6*amount) * style.outline);
      eye.paths[2].setAttribute("stroke-opacity", 1 - .25*amount);
    }
    lightGlasses?.(style.light);
    shading.setStyle(style);
    materials.setStyle(style);
    grain.setAttribute("opacity", style.grain * .26);
    svg.style.filter = style.saturation === 1 && style.contrast === 1
      ? "" : `saturate(${style.saturation}) contrast(${style.contrast})`;
    if (lastPose) draw(lastPose, lastBlink, lastPlaying);
  };
  draw.setStyle(style);
  draw({});
  return draw;
}
