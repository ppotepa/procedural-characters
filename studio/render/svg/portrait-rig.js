import { addRigEyes } from "./portrait-eye.js";
import { rigUpdates } from "./rig-updates.js";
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

import { PRESETS } from "../portrait-styles.js";
import { randomSource } from "../../core/character/random.js";

const classic = PRESETS.classic;
const mouthAnchor = {x: 200, y: 436};
let nextRig = 0;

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
    mouthY, mouthWidth} = person.identity;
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

  const headAnchor={x:200,y:440};
  const head = layer(create("g"), "head", headAnchor);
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
  const eyes = addRigEyes({svg,person,id,left,right,browL,browR,create,layer,replace});
  const lips = replace(mouth, "mouth", {x: mouthAnchor.x, y: mouthAnchor.y + mouthY});
  lips.setAttribute("transform", `translate(${mouthAnchor.x} ${mouthY}) scale(${mouthWidth} 1) translate(${-mouthAnchor.x} 0)`);
  const strokeNodes = [...svg.querySelectorAll("[stroke-width][stroke]:not([stroke='none'])")]
    .map(node => ({node, width: Number(node.getAttribute("stroke-width")), ink: node.getAttribute("stroke")}));
  const highlights = person.cut ? customHair({hair, hairBack, person, headAnchor, create, layer}) : null;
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
  return rigUpdates({person,svg,head,headAnchor,hairBack,shirt,neck,eyes,
    creases:{fore,frown,squint,folds},grain,contours,strokeNodes,
    moveJaw,applyStyle,fitBeard,drawDetails,shading,materials,lightGlasses});
}
