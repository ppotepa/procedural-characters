import { randomSource } from "./portrait-identity.js";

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
