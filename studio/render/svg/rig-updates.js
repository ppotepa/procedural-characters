import { drawRigEyes } from "./portrait-eye.js";
import { PRESETS } from "../portrait-styles.js";

const classic = PRESETS.classic;
const clamp = (value,min,max) => Math.min(max,Math.max(min,value));

export function rigUpdates({person,svg,head,headAnchor,hairBack,shirt,neck,eyes,
  creases:{fore,frown,squint,folds},grain,contours,strokeNodes,
  moveJaw,applyStyle,fitBeard,drawDetails,shading,materials,lightGlasses}) {
  const {jawWidth,noseX,noseY,noseWidth,mouthY,mouthWidth}=person.identity;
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
    const {tilt = 0, nod = 0, lids = 0, cheek = 0,
      brow = 0, worry = 0, smile = 0, open = 0} = pose;
    const headTransform = `translate(0 ${nod}) rotate(${tilt * .075} ${headAnchor.x} ${headAnchor.y})`;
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
    drawRigEyes(eyes,person,pose,style,blink);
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

  function setColorFilter() {
    svg.style.filter = style.saturation === 1 && style.contrast === 1
      ? "" : `saturate(${style.saturation}) contrast(${style.contrast})`;
  }

  draw.setStyle = next => {
    const changedFilter=style.saturation!==next.saturation || style.contrast!==next.contrast;
    const filterOnly=changedFilter && Object.keys({...style,...next}).every(key=>
      key==="saturation" || key==="contrast" || style[key]===next[key]);
    style = next;
    if (filterOnly) {
      setColorFilter();
      return;
    }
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
    setColorFilter();
    if (lastPose) draw(lastPose, lastBlink, lastPlaying);
  };
  draw.setStyle(style);
  draw({});
  return draw;
}
