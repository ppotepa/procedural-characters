const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
let nextMouthClip = 0;

function colorMix(color, target, amount) {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(color ?? "");
  const source = hex
    ? (hex[1].length === 3 ? [...hex[1]].map(value => parseInt(value + value, 16))
      : [0, 2, 4].map(index => parseInt(hex[1].slice(index, index + 2), 16)))
    : [190, 145, 128];
  const mix = clamp(amount, 0, 1);
  return `#${source.map((value, index) => Math.round(value * (1 - mix) + target[index] * mix)
    .toString(16).padStart(2, "0")).join("")}`;
}

function lipPalette(person) {
  const phase = Number.isFinite(person.identity?.phase) ? person.identity.phase : .5;
  const hue = Math.sin(phase * Math.PI * 2);
  const warmth = Math.cos(phase * Math.PI * 2);
  const base = [112 + hue * 9, 48 + warmth * 5, 58 + hue * 6];
  const light = [171 + hue * 7, 94 + warmth * 8, 99 + hue * 5];
  return {
    upper: colorMix(person.skin, base, .54),
    lower: colorMix(person.skin, base.map((value, index) => value + [22, 16, 16][index]), .48),
    light: colorMix(person.skin, light, .46),
    shade: colorMix(person.skin, [77 + hue * 5, 37 + warmth * 3, 43 + hue * 4], .56),
    seam: colorMix(person.skin, [62, 33, 37], .66),
    tooth: colorMix(person.skin, [253, 244, 224], .82),
    toothShade: colorMix(person.skin, [182, 152, 137], .47),
  };
}

function lipArc(half, left, middle, right, rounding, bow = 0) {
  const outer = 200 - half;
  const inner = half * .42;
  const shoulder = half * (.35 - rounding * .29);
  return {
    start: `M${outer} ${left}`,
    forward: `C${outer + shoulder} ${left + (middle - left) * .54} ${200 - inner} ${middle + bow} 200 ${middle}
      C${200 + inner} ${middle + bow} ${200 + half - shoulder} ${right + (middle - right) * .54} ${200 + half} ${right}`,
    reverse: `C${200 + half - shoulder} ${right + (middle - right) * .54} ${200 + inner} ${middle + bow} 200 ${middle}
      C${200 - inner} ${middle + bow} ${outer + shoulder} ${left + (middle - left) * .54} ${outer} ${left}`,
  };
}

const between = (top, bottom) => `${top.start} ${top.forward} ${bottom.reverse} Z`;

export function mouthLandmarks({
  open = 0, round = 0, jaw = open, seal = 0, bite = 0, tongue: tonguePose = 0,
  spread = 0, smile = 0, cornerL = 0, cornerR = 0,
}, style) {
  const closure = clamp(seal / 100, 0, 1);
  const contact = 1 - closure;
  const rounding = clamp(round / 100, 0, 1);
  const biteAmount = clamp(bite / 100, 0, 1);
  const tongueAmount = clamp(tonguePose / 100, 0, 1);
  const gape = clamp(open / 100, 0, 1);
  const jawUnit = clamp(jaw / 100, 0, 1);
  const half = clamp(35 + smile * .067 + spread * .12 - round * .205, 11, 57) * (style.mouth ?? 1);
  const center = 436 + jawUnit * 4;
  const left = 436 + jawUnit * 3 - smile * .155 - cornerL * .11;
  const right = 436 + jawUnit * 3 - smile * .155 - cornerR * .11;
  const naturalGap = gape * (16 + 34 * gape + 9 * jawUnit + 12 * rounding);
  const gap = contact * Math.max(naturalGap * (1 - biteAmount * .59), 11 * biteAmount, 6 * tongueAmount);
  const upperMid = center - gap * (.30 + .16 * rounding + .13 * biteAmount);
  const lowerMid = upperMid + gap;
  return {closure,rounding,biteAmount,tongueAmount,half,left,right,gap,upperMid,lowerMid};
}

function addMouth(lips, person, create, layer) {
  const path = (name, fill, attrs = {}) => layer(create("path", {fill, ...attrs}), name);
  const clipId = `portrait-mouth-${++nextMouthClip}`;
  const colors = lipPalette(person);
  const phase = Number.isFinite(person.identity?.phase) ? person.identity.phase : .5;
  const trait = Math.sin(phase * Math.PI * 2);
  const defs = create("defs");
  const gradient = (id, stops, x2 = "0%", y2 = "100%") => {
    const node = create("linearGradient", {id, x1: "0%", y1: "0%", x2, y2});
    for (const [offset, color, opacity = 1] of stops) {
      node.append(create("stop", {offset, "stop-color": color, "stop-opacity": opacity}));
    }
    defs.append(node);
    return `url(#${id})`;
  };
  const upperFill = gradient(`${clipId}-upper`, [["0%", colors.light, .72], ["44%", colors.upper], ["100%", colors.shade]]);
  const lowerFill = gradient(`${clipId}-lower`, [["0%", colors.shade, .9], ["43%", colors.lower], ["100%", colors.light, .88]]);
  const toothFill = gradient(`${clipId}-teeth`, [["0%", colors.toothShade, .58], ["19%", colors.tooth], ["50%", "#fff8e9"], ["81%", colors.tooth], ["100%", colors.toothShade, .58]], "100%", "0%");
  const clip = create("clipPath", {id: clipId});
  const opening = create("path");
  clip.append(opening);
  const highlightClip = create("clipPath", {id: `${clipId}-highlight`});
  const lowerLipBounds = create("path");
  highlightClip.append(lowerLipBounds);
  const clipped = {"clip-path": `url(#${clipId})`};
  const upperLip = path("upper-lip", upperFill);
  const lowerLip = path("lower-lip", lowerFill);
  const cavity = path("mouth-interior", "#43282d");
  const teeth = path("upper-teeth", toothFill, clipped);
  const tongue = path("tongue", "#c47376", clipped);
  const shine = path("lower-lip-volume", "none", {
    "stroke-linecap": "round", "stroke-width": 2.4, "clip-path": `url(#${clipId}-highlight)`,
  });
  const seam = path("lip-seam", "none", {"stroke-linecap": "round"});
  const corners = [-1, 1].map((sign, index) => path(`mouth-corner-${index ? "right" : "left"}`, "none", {
    "stroke-linecap": "round", "stroke-linejoin": "round",
  }));
  lips.replaceChildren(defs, clip, highlightClip, upperLip, lowerLip, cavity, tongue, teeth, shine, seam, ...corners);

  return (pose, style) => {
    const {tension = 0, teeth: toothPose = 75} = pose;
    const lipAmount = clamp(style.lips ?? 0, 0, 1);
    const gape = clamp((pose.open ?? 0) / 100, 0, 1);
    const {closure,rounding,biteAmount,tongueAmount,half,left,right,gap,upperMid,lowerMid} = mouthLandmarks(pose,style);
    const cornerLift = trait * .62;
    const leftY = left + cornerLift;
    const rightY = right - cornerLift * .7;
    const cupidBow = .9 + Math.cos(phase * Math.PI * 2) * .75;
    const upper = lipArc(half, leftY, upperMid, rightY, rounding, cupidBow);
    const lower = lipArc(half, leftY, lowerMid, rightY, rounding);
    const thickness = (1 - clamp(tension / 100, 0, 1) * .55) * (1 - closure * .42);
    const fullness = 1 + trait * .055;
    const upperOuter = lipArc(half, leftY, upperMid - (4.4 + fullness * .65) * thickness, rightY, rounding, -2.7 * thickness);
    const lowerDepth = (6.4 + rounding * 1.8 - biteAmount * 1.8) * thickness * fullness;
    const lowerOuter = lipArc(half, leftY, lowerMid + lowerDepth, rightY, rounding, lowerDepth * .08);
    upperLip.setAttribute("d", between(upperOuter, upper));
    const lowerLipPath = between(lower, lowerOuter);
    lowerLip.setAttribute("d", lowerLipPath);
    lowerLipBounds.setAttribute("d", lowerLipPath);
    upperLip.setAttribute("opacity", lipAmount * .82);
    lowerLip.setAttribute("opacity", lipAmount * .77);

    const hasGap = gap > .15;
    const interior = hasGap ? between(upper, lower) : "";
    opening.setAttribute("d", interior);
    cavity.setAttribute("d", interior);
    cavity.setAttribute("opacity", Number(hasGap));
    seam.setAttribute("d", `${upper.start} ${upper.forward}`);
    seam.setAttribute("stroke", colors.seam);
    seam.setAttribute("stroke-width", (1.45 + closure * .48 + lipAmount * .38) * (style.outline ?? 1));
    seam.setAttribute("opacity", (1 - clamp(gap / 8, 0, 1)) * (.68 + lipAmount * .18));

    // Fit a soft incisor sweep inside the live opening; the clip follows every viseme.
    const toothHalf = Math.min(half * (.74 - rounding * .23), 33);
    const toothTop = Math.max(upperMid + 1.8, 421 + (1 - gape) * 8);
    const toothEdge = Math.min(lowerMid - 1.4, upperMid + gap * (.30 + biteAmount * .34 - tongueAmount * .08));
    const toothHeight = Math.max(0, toothEdge - toothTop);
    const toothInset = Math.min(2.4, toothHeight * .42);
    teeth.setAttribute("d", toothHeight > .7 ? `M${200 - toothHalf + 1.8} ${toothTop}
      Q200 ${toothTop - .8} ${200 + toothHalf - 1.8} ${toothTop}
      C${200 + toothHalf} ${toothTop + toothHeight * .3} ${200 + toothHalf - toothInset} ${toothEdge - toothInset} ${200 + toothHalf - toothInset} ${toothEdge}
      Q200 ${toothEdge + .65} ${200 - toothHalf + toothInset} ${toothEdge}
      C${200 - toothHalf + toothInset} ${toothEdge - toothInset} ${200 - toothHalf} ${toothTop + toothHeight * .3} ${200 - toothHalf + 1.8} ${toothTop} Z` : "");
    teeth.setAttribute("opacity", hasGap
      ? clamp(toothPose / 100, 0, 1) * clamp(gap / 8, 0, 1) * (1 - rounding * .94) * (1 - tongueAmount * .38) : 0);

    const tongueHalf = half * (.37 + tongueAmount * .11);
    const tongueTip = lowerMid - gap * (.27 + tongueAmount * .45);
    tongue.setAttribute("d", `M${200 - tongueHalf} ${lowerMid + 1}
      Q${200 - tongueHalf * .66} ${tongueTip} 200 ${tongueTip}
      Q${200 + tongueHalf * .69} ${tongueTip} ${200 + tongueHalf} ${lowerMid + 1} Z`);
    tongue.setAttribute("opacity", hasGap ? tongueAmount * clamp(gap / 6, 0, 1) * .84 : 0);

    // Use the same coordinates as the lip arcs and clip the highlight to the lower lip.
    const highlightArc = lipArc(half * .34, lowerMid + lowerDepth * .41,
      lowerMid + lowerDepth * .58, lowerMid + lowerDepth * .41, 0);
    shine.setAttribute("d", `${highlightArc.start} ${highlightArc.forward}`);
    shine.setAttribute("stroke", colors.light);
    shine.setAttribute("stroke-width", 1.55 + fullness * .42);
    shine.setAttribute("opacity", lipAmount * thickness * .32);
    for (let index = 0; index < corners.length; index++) {
      const sign = index ? 1 : -1;
      const node = corners[index];
      const x = 200 + sign * half;
      const y = index ? rightY : leftY;
      const turn = (pose.smile ?? 0) * sign + (index ? pose.cornerR ?? 0 : pose.cornerL ?? 0);
      const rise = clamp(turn * -.018, -1.5, 1.5) + (index ? -cornerLift * .12 : cornerLift * .12);
      node.setAttribute("d", `M${x - sign * 2.2} ${y + rise * .28} Q${x} ${y + rise + 1.1} ${x + sign * 3.2} ${y + rise + .5}`);
      node.setAttribute("stroke", colors.seam);
      node.setAttribute("stroke-width", 1.15 * (style.outline ?? 1));
      node.setAttribute("opacity", lipAmount * (.4 + closure * .22) * (1 - clamp(gap / 22, 0, .75)));
    }
  };
}

export function addDetails({eyes, lips, person, create, layer}) {
  const eyelids = eyes.map(({lid, paths}, i) => {
    const side = i ? "right" : "left";
    const shade = layer(create("path", {
      transform: "translate(0 8) scale(.9 1)",
      opacity: 0,
    }), `lower-eye-shade-${side}`);
    const fold = layer(create("path", {
      transform: "translate(0 -9) scale(.79 .86)",
      fill: "none", "stroke-width": 3.6, "stroke-linecap": "round", opacity: 0,
    }), `eyelid-fold-${side}`);
    paths[1].before(shade);
    lid.append(fold);
    return {shade, fold, contour: paths[1], upper: paths[2]};
  });

  const mouth = addMouth(lips, person, create, layer);
  return (pose, style, blink = 0) => {
    const {lids = 0} = pose;
    const lidAmount = style.eyelid ?? 0;
    const ink = style.ink ?? "#382622";
    for (const {shade, fold, contour, upper} of eyelids) {
      const visible = lidAmount * (1 - blink);
      shade.setAttribute("opacity", visible * (.15 + Math.max(0, -lids) * .0016));
      fold.setAttribute("opacity", visible * .55);
      if (visible <= 0) continue;
      shade.setAttribute("fill", ink);
      shade.setAttribute("d", contour.getAttribute("d"));
      fold.setAttribute("stroke", ink);
      fold.setAttribute("d", upper.getAttribute("d"));
    }

    mouth(pose, style);
  };
}
