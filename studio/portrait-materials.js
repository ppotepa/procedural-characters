import { facialHair } from "./portrait-accessories.js";
import { addEyeDetail } from "./portrait-eye.js";
import { addStrands } from "./portrait-strands.js";
import { lightAxis, palette } from "./portrait-light.js";

const paintRef = id => `url(#${id})`;
const named = (group, name) => group.querySelector(`[data-layer="${name}"]`);

function gradient(create, defs, id, type, offsets, attrs = {}) {
  const node = create(type, {id, ...attrs});
  const stops = offsets.map(offset => create("stop", {offset: offset + "%"}));
  node.append(...stops);
  defs.append(node);
  return {
    fill: paintRef(id),
    set(values) {
      for (const [i, [color, opacity = 1]] of values.entries()) {
        stops[i].setAttribute("stop-color", color);
        stops[i].setAttribute("stop-opacity", opacity);
      }
    },
    axis(x1, y1, x2, y2, unit = "%") {
      node.setAttribute("x1", x1 + unit);
      node.setAttribute("y1", y1 + unit);
      node.setAttribute("x2", x2 + unit);
      node.setAttribute("y2", y2 + unit);
    },
    focus(x, y) {
      node.setAttribute("fx", x + "%");
      node.setAttribute("fy", y + "%");
    },
    ellipse(x, y, angle, rx, ry) {
      node.setAttribute("gradientTransform", `translate(${x} ${y}) rotate(${angle}) scale(${rx} ${ry})`);
    },
  };
}

function withPaint(nodes, fill) {
  const originals = nodes.map(node => [node, node.getAttribute("fill")]);
  return enabled => {
    for (const [node, original] of originals) {
      const color = enabled ? fill : original;
      if (color == null) node.removeAttribute("fill");
      else node.setAttribute("fill", color);
    }
  };
}

function eyeMaterial({eye, person, id, create, layer, defs}) {
  const [lidClip, sclera, lidLine] = eye.paths;
  const iris = eye.iris.firstElementChild;
  const oldGlint = eye.iris.lastElementChild;
  const irisColor = iris.getAttribute("fill") ?? "#50392d";
  const scleraColor = sclera.getAttribute("fill") ?? "#fff9ee";
  const white = gradient(create, defs, id + "-white", "linearGradient", [0, 43, 74, 100]);
  const color = gradient(create, defs, id + "-iris", "radialGradient", [0, 48, 73, 100]);
  const lidShade = gradient(create, defs, id + "-lid-contact", "linearGradient", [0, 32, 63, 100], {
    x1: 0, y1: 0, x2: 0, y2: 1,
  });
  const applyWhite = withPaint([sclera], white.fill);
  const applyColor = withPaint([iris], color.fill);
  const clip = paintRef(lidClip.parentElement.id);
  const contact = layer(create("path", {fill: lidShade.fill, opacity: 0, "pointer-events": "none"}), "sclera-contact");
  const reflections = layer(create("g", {"clip-path": clip, opacity: 0, "pointer-events": "none"}), "corneal-reflection");
  const glint = create("g");
  glint.append(
    create("ellipse", {cx: 0, cy: 0, rx: 3.8, ry: 2.45, fill: "#fff8e9", transform: "rotate(-19)"}),
    create("circle", {cx: 4.6, cy: 4.5, r: 1.15, fill: "#edf4ff", opacity: .63}),
  );
  reflections.append(glint);
  lidLine.before(contact, reflections);
  let lighting;
  return {
    setLight(light) {
      lighting = light;
      const power = light.power;
      const enabled = power > 0;
      applyWhite(enabled);
      applyColor(enabled);
      if (!enabled) {
        oldGlint.removeAttribute("opacity");
        contact.setAttribute("opacity", 0);
        reflections.setAttribute("opacity", 0);
        return;
      }
      const skin = palette(person.skin, light);
      const scleraTone = palette(scleraColor, light);
      const irisTone = palette(irisColor, light);
      white.axis(...lightAxis(50, 50, light.direction, -light.elevation, 48));
      white.set([[scleraTone.lit], [scleraTone.mid], [scleraTone.mid], [scleraTone.shade]]);
      color.focus(50 - light.direction * 14, 53 + light.elevation * 15);
      color.set([[irisTone.shade], [irisTone.lit], [irisTone.mid], [irisTone.shade]]);
      lidShade.set([[skin.shade, .69], [skin.shade, .29 + light.softness * .13], [skin.bounce, .04], [skin.bounce, 0]]);
      oldGlint.setAttribute("opacity", 1 - power);
    },
    draw(pose, blink) {
      if (!lighting?.power) return;
      const {power, direction, elevation, contact: depth, sheen, fill} = lighting;
      contact.setAttribute("d", sclera.getAttribute("d"));
      contact.setAttribute("opacity", power * depth * (1 - fill * .46) * (1 - blink * .45));
      // The corneal reflection follows illumination more than iris tracking.
      glint.setAttribute("transform", `translate(${direction * 4.8 + (pose.gaze ?? 0) * .045} ${-3 - elevation * 3.3 + (pose.vertical ?? 0) * .026})`);
      reflections.setAttribute("opacity", power * (.45 + sheen * .55) * (1 - blink));
    },
  };
}

function hairMaterial({hair, person, id, create, layer, defs}) {
  const base = (person.cut ? hair.firstElementChild : hair).querySelector("path");
  const color = gradient(create, defs, id + "-hair-volume", "linearGradient", [0, 49, 100]);
  const shine = gradient(create, defs, id + "-hair-sheen", "linearGradient", [0, 22, 38, 51, 61, 71, 100]);
  const overlay = layer(create("g", {opacity: 0, "pointer-events": "none"}), "hair-light");
  const geometry = {d: base.getAttribute("d"), stroke: "none"};
  overlay.append(create("path", {...geometry, fill: color.fill}), create("path", {...geometry, fill: shine.fill}));
  base.after(overlay);
  return light => {
    const {power, direction, elevation, softness, sheen, rim, fill} = light;
    overlay.setAttribute("opacity", power);
    if (!power) return;
    const tone = palette(person.hairColor, light);
    const buzz = person.hair === "buzz" && !person.cut;
    const weak = buzz ? .36 : 1;
    color.axis(50 + direction * 46, 28 - elevation * 24, 50 - direction * 46, 80 + elevation * 20);
    color.set([[tone.lit, .38 * weak], [tone.mid, .14 * weak], [tone.shade, (.54 - fill * .29) * weak]]);
    const tilt = direction * 31 + (person.cut === "sidepart" ? 14 : 0);
    const height = 50 - elevation * 23;
    shine.axis(50 - tilt, height - 33, 50 + tilt, height + 36);
    const bright = sheen * weak;
    shine.set([
      [tone.lit, 0], [tone.lit, bright * .05], [tone.lit, bright * (.19 + softness * .11)],
      [tone.lit, bright * .58], [tone.bounce, bright * .13],
      [tone.bounce, bright * (.18 + rim * .21)], [tone.bounce, 0],
    ]);
  };
}

function bustMaterial({neck, shirt, silhouette, person, id, create, layer, defs}) {
  const neckSkin = named(neck, "neck-skin");
  const oldChin = named(neck, "under-chin-shadow");
  const oldNeckLight = named(neck, "neck-light");
  const oldShoulder = named(shirt, "shoulder-light");
  const shirtFabric = named(shirt, "shirt-fabric");
  const neckLight = gradient(create, defs, id + "-neck-light", "linearGradient", [0, 45, 70, 100]);
  const topLight = gradient(create, defs, id + "-fabric", "linearGradient", [0, 34, 69, 100], {
    gradientUnits: "userSpaceOnUse",
  });
  const trimLight = gradient(create, defs, id + "-fabric-trim", "linearGradient", [0, 34, 69, 100], {
    gradientUnits: "userSpaceOnUse",
  });
  const neckPaint = withPaint([neckSkin], neckLight.fill);
  const topNodes = [...shirt.querySelectorAll("[fill]")];
  // Give raised cloth panels a separate value so seams read without an ink border.
  const raised = new Set(["denim-pocket","denim-collar","left-lapel","right-lapel"]);
  const panels = topNodes.filter(node => raised.has(node.dataset.layer));
  const panelLight = panels.length && gradient(create, defs, id + "-fabric-panel", "linearGradient", [0,38,100]);
  const panelPaint = panels.length && withPaint(panels, panelLight.fill);
  const topPaint = withPaint(topNodes.filter(node => node.getAttribute("fill") === person.top && !raised.has(node.dataset.layer)), topLight.fill);
  const accent = person.accent ?? "#c6b79f";
  const trimPaint = withPaint(topNodes.filter(node => accent !== person.top && node.getAttribute("fill") === accent), trimLight.fill);
  const radialSpace = {gradientUnits: "userSpaceOnUse", cx: 0, cy: 0, r: 1};
  const volume = (name, contour, stops) => {
    const tone = gradient(create, defs, id + "-" + name, "radialGradient", stops, radialSpace);
    const shape = layer(create("path", {
      d: contour, fill: tone.fill, opacity: 0, "pointer-events": "none",
    }), name);
    return {tone, shape};
  };
  const neckVolume = volume("neck-volume", neckSkin.getAttribute("d"), [0, 29, 66, 100]);
  const collar = named(shirt, "outfit-collar");
  const shoulders = [-1, 1].map(side => {
    const highlight = volume(`shoulder-volume-${side < 0 ? "left" : "right"}`,
      shirtFabric.getAttribute("d"), [0, 42, 75, 100]);
    if (collar) collar.before(highlight.shape);
    else shirt.append(highlight.shape);
    return {side, ...highlight};
  });
  const clipId = id + "-neck-clip";
  const clip = create("clipPath", {id: clipId});
  clip.append(create("path", {d: neckSkin.getAttribute("d")}));
  defs.append(clip);
  const cast = layer(create("g", {"clip-path": paintRef(clipId), opacity: 0, "pointer-events": "none"}), "chin-cast-shadow");
  // Reuse the exact animated jaw silhouette. Nested offsets form the
  // penumbra without a blur filter on every live portrait.
  const jawId = id + "-jaw-caster";
  silhouette.setAttribute("id", jawId);
  silhouette.removeAttribute("fill");
  const movingJaw = create("g");
  cast.append(movingJaw);
  const projections = [0, .45, 1].map(t => {
    const node = create("use", {href: "#" + jawId, opacity: .43 - .26 * t});
    movingJaw.append(node);
    return {node, t};
  });
  neckSkin.after(neckVolume.shape, cast);
  const oldOpacity = [oldChin, oldNeckLight, oldShoulder].map(node => [node, node.getAttribute("opacity")]);
  let lighting;
  return {
    setLight(light) {
      lighting = light;
      const {power, direction, elevation, fill, softness, sheen, contact} = light;
      if (panelPaint) panelPaint(power > 0);
      for (const setPaint of [neckPaint, topPaint, trimPaint]) setPaint(power > 0);
      for (const [node, original] of oldOpacity) node.setAttribute("opacity", power ? Number(original) * (1 - power * (node === oldChin ? 1 : .7)) : original);
      cast.setAttribute("opacity", power * (.28 + contact * .72) * (1 - fill * .45));
      neckVolume.shape.setAttribute("opacity", power);
      for (const shoulder of shoulders) shoulder.shape.setAttribute("opacity", power);
      if (!power) return;
      const skin = palette(person.skin, light);
      neckLight.axis(50 + direction * 41, 27 - elevation * 17, 50 - direction * 41, 82);
      neckLight.set([[skin.lit], [skin.mid], [skin.shade], [skin.bounce]]);
      neckVolume.tone.ellipse(200 + direction * 31, 525 - elevation * 10, -direction * 12, 72, 81);
      neckVolume.tone.set([[skin.lit, .29], [skin.lit, .21], [skin.bounce, .1], [skin.shade, 0]]);
      const cloth = palette(person.top, light);
      if (panelLight) {
        const panel = palette(person.top, {...light,exposure:light.exposure-.52*power});
        panelLight.axis(50+direction*42,20-elevation*18,50-direction*42,96);
        panelLight.set([[panel.lit],[panel.mid],[panel.shade]]);
      }
      const thread = palette("#e9d8c1", light);
      for (const {side, tone} of shoulders) {
        const facing = .5 + side * direction * .5;
        const glow = .025 + facing * (.055 + sheen * .09);
        const falloff = (.13 - facing * .095) * (1 - fill * .65);
        tone.ellipse(200 + side * (154 + facing * 10), 613 - elevation * 18, side * 24, 173, 74 + softness * 26);
        tone.set([[thread.lit, glow], [cloth.lit, glow * .79], [cloth.shade, falloff], [cloth.shade, 0]]);
      }
      for (const [manager, base] of [[topLight, person.top], [trimLight, accent]]) {
        const tone = palette(base, light);
        manager.axis(...lightAxis(200, 619, direction, -elevation * .62, 187), "");
        manager.set([[tone.lit], [tone.mid, 1 - sheen * .035], [tone.shade], [tone.bounce]]);
      }
      cast.setAttribute("fill", skin.shade);
      for (const {node, t} of projections) {
        const depth = 14 + (t - .4) * (6 + 16 * softness);
        node.setAttribute("transform", `translate(${-direction * depth} ${6 + elevation * depth * 1.65 + t * 7})`);
      }
    },
    draw(pose) {
      if (!lighting?.power) return;
      const y = (pose.nod ?? 0) - (pose.breath ?? 0) * .35;
      movingJaw.setAttribute("transform", `translate(0 ${y}) rotate(${(pose.tilt ?? 0) * .075} 200 440)`);
    },
  };
}

export function addMaterials({eyes, hair, hairBack, surface, silhouette, neck, shirt, person, id, create, layer, defs}) {
  const eyeSurfaces = eyes.map((eye, index) => eyeMaterial({eye, person, id: `${id}-eye-${index}`, create, layer, defs}));
  const hairSurface = hairMaterial({hair, person, id, create, layer, defs});
  const bust = bustMaterial({neck, shirt, silhouette, person, id, create, layer, defs});
  let details, strands, fibers;
  return {
    setStyle(style) {
      const {light} = style;
      if (style.eyeDetail && !details) {
        details = eyes.map((eye,i) => addEyeDetail({eye,person,id:id+"-detail-"+i,create,layer,defs}));
      }
      if (style.strands && !strands) {
        strands = addStrands({hair,hairBack,person,id,create,layer,defs});
        fibers = facialHair({eyes,surface,person,id,create,layer,defs});
      }
      for (const eye of eyeSurfaces) eye.setLight(light);
      hairSurface(light);
      bust.setLight(light);
      if (details) for (const detail of details) detail.setStyle(style);
      strands?.(style);
      fibers?.(style);
    },
    draw(pose, blink = 0) {
      for (const eye of eyeSurfaces) eye.draw(pose, blink);
      if (details) for (const detail of details) detail.draw(pose,blink);
      bust.draw(pose);
    },
  };
}
