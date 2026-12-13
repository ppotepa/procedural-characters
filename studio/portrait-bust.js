const ink = "#382622";
const builds = {
  slim: {neck: 65, shoulders: 293},
  athletic: {neck: 68, shoulders: 307},
  stocky: {neck: 86, shoulders: 323},
};

function neckline(kind, left, right, y, inset = 0) {
  const start = left + inset * .45;
  const end = right - inset * .45;
  const edge = y + inset;
  if (kind === "v") {
    return `M${start} ${edge} Q${start + 18} ${edge + 22} 200 ${edge + 52}
      Q${end - 18} ${edge + 22} ${end} ${edge}`;
  }
  const depth = kind === "scoop" ? 45 : 32;
  return `M${start} ${edge} C${start + 6} ${edge + depth - 7} 171 ${edge + depth} 200 ${edge + depth}
    S${end - 6} ${edge + depth - 7} ${end} ${edge}`;
}

let nextClothingClip = 0;
const outfitNecklines = {
  hoodie: "crew", blazer: "v", zip: "crew", stripes: "crew",
  scarf: "crew", polo: "scoop", sweater: "crew", denim: "v",
};

function addOutfit({shirt, person, create, layer, path, collarL, collarR, outerLeft, outerRight, stripeBow, stripeTilt}) {
  const outfit = person.outfit;
  const accent = person.accent ?? "#c6b79f";
  const seam = {stroke: ink, "stroke-width": 3.5, "stroke-linecap": "round", "stroke-linejoin": "round"};
  const detail = (name, d, fill = "none", attrs = {}) => path(name, d, fill, {...seam, ...attrs});
  const disc = (name, cx, cy, r, fill = accent) => layer(create("circle", {cx, cy, r, fill, ...seam}), name);
  const clipId = `clothing-${++nextClothingClip}`;
  const clip = create("clipPath", {id: clipId});
  clip.append(create("path", {d: shirt.firstElementChild.getAttribute("d")}));
  const fabric = layer(create("g", {"clip-path": `url(#${clipId})`}), "outfit-" + outfit);
  const collar = layer(create("g"), "outfit-collar");
  shirt.append(clip, fabric, collar);
  const l = collarL;
  const r = collarR;
  const lo = outerLeft + 72;
  const ro = outerRight - 72;

  switch (outfit) {
    case "hoodie":
      collar.append(
        detail("hood", `M${l - 54} 573 Q${l - 16} 493 ${l + 27} 526
          Q158 558 200 580 Q242 558 ${r - 27} 526 Q${r + 16} 493 ${r + 54} 573
          C253 570 239 598 200 609 C161 598 147 570 ${l - 18} 569 Z`, accent),
        detail("hood-opening", `M${l + 17} 545 Q158 578 200 596 Q242 578 ${r - 17} 545`,
          "none", {opacity: .45}),
        detail("drawstrings", "M169 585 Q161 619 168 647 M231 585 Q239 611 231 635",
          "none", {stroke: "#eee3cb", "stroke-width": 4}),
      );
      fabric.append(detail("hood-seams", "M68 580 Q105 623 109 696 M332 580 Q295 623 291 696",
        "none", {opacity: .35}));
      break;
    case "blazer":
      fabric.append(detail("blazer-shirt", "M132 558 Q200 583 268 558 L214 692 L186 692 Z", accent));
      collar.append(
        detail("left-lapel", `M${l - 6} 547 L155 561 Q170 599 201 681
          L126 617 L144 603 L112 586 Z`, person.top),
        detail("right-lapel", `M${r + 6} 547 L245 561 Q230 599 199 681
          L274 617 L256 603 L288 586 Z`, person.top),
        detail("welt-pocket", "M265 638 h43", "none", {"stroke-width": 6}),
        disc("blazer-button", 200, 677, 5),
      );
      break;
    case "zip":
      fabric.append(
        detail("zip-placket", "M190 574 H210 V706 H190 Z", accent),
        detail("zip-teeth", "M200 581 V706", "none", {"stroke-dasharray": "2 4", "stroke-width": 5}),
        detail("zip-pockets", "M111 652 L148 634 M289 652 L252 634", "none", {"stroke-width": 5}),
      );
      collar.append(
        detail("stand-collar", `M${l - 4} 554 L${l + 8} 527 Q160 556 199 565
          L201 565 Q240 556 ${r - 8} 527 L${r + 4} 554
          Q247 582 200 586 Q153 582 ${l - 4} 554 Z`, accent),
        detail("zip-pull", "M195 590 H205 L207 605 H193 Z", "#ddd2b9"),
      );
      break;
    case "stripes":
      for (const y of [587, 621, 655, 689, 723]) {
        fabric.append(path("stripe", `M-135 ${y - stripeTilt} Q200 ${y + stripeBow} 535 ${y + stripeTilt}
          V${y + 14 + stripeTilt} Q200 ${y + 14 + stripeBow} -135 ${y + 14 - stripeTilt} Z`, accent));
      }
      break;
    case "scarf":
      collar.append(
        detail("scarf-tail", "M224 562 Q253 553 260 568 L277 654 L271 667 L262 661 L253 669 L244 663 L236 668 Z", accent),
        detail("scarf-wrap", `M${l + 9} 529 Q158 540 198 543 Q244 540 ${r - 8} 524
          L${r + 7} 550 Q263 579 205 584 Q144 582 ${l - 8} 553 Z`, accent),
        detail("scarf-folds", `M${l + 5} 542 Q173 566 221 551 M188 573 Q242 571 ${r - 1} 546
          M251 591 L262 651`, "none", {opacity: .5}),
      );
      break;
    case "polo":
      collar.append(
        detail("polo-placket", "M187 578 H213 V632 H187 Z", accent),
        detail("polo-collar", `M${l + 2} 543 Q159 561 197 579 L164 609 Q${l + 16} 590 ${l - 11} 553 Z
          M${r - 2} 543 Q241 561 203 579 L236 609 Q${r - 16} 590 ${r + 11} 553 Z`, accent),
        disc("polo-button", 200, 603, 4, "#eee3cb"),
        disc("polo-button", 200, 622, 4, "#eee3cb"),
      );
      break;
    case "sweater":
      collar.append(detail("ribbed-neckband", neckline("crew", l, r, 548),
        "none", {stroke: accent, "stroke-width": 11}));
      fabric.append(
        detail("sweater-yoke", `M${lo} 594 Q112 596 200 624 Q288 596 ${ro} 594
          L${ro} 606 Q288 609 200 638 Q112 609 ${lo} 606 Z`, accent),
        detail("sweater-knit", `M${lo} 623 Q112 625 200 654 Q288 625 ${ro} 623`,
          "none", {stroke: accent, "stroke-width": 5, "stroke-dasharray": "4 9"}),
      );
      break;
    case "denim":
      fabric.append(
        detail("denim-yoke", `M${lo} 593 L132 619 H268 L${ro} 593`,
          "none", {stroke: accent, "stroke-width": 4}),
        detail("denim-pocket", "M100 631 H156 V666 L128 677 L100 666 Z M244 631 H300 V666 L272 677 L244 666 Z",
          person.top),
        detail("denim-topstitch", "M105 637 H151 M249 637 H295 M194 620 V701 M207 620 V701",
          "none", {stroke: accent, "stroke-width": 2.5, "stroke-dasharray": "5 4"}),
      );
      collar.append(
        detail("denim-collar", `M${l - 6} 544 Q155 566 194 589 L153 615 L119 565 Z
          M${r + 6} 544 Q245 566 206 589 L247 615 L281 565 Z`, person.top),
        disc("denim-snap", 200, 650, 5, "#dad2b9"),
        disc("denim-snap", 200, 677, 5, "#dad2b9"),
      );
      break;
  }
}

export function drawBust({neck, shirt, person, create, layer}) {
  const {neck: halfNeck, shoulders} = builds[person.build] ?? builds.athletic;
  const phase = Number.isFinite(person.identity?.phase) ? person.identity.phase : .5;
  const wave = offset => Math.sin(phase * Math.PI * 2 + offset);
  const neckBias = wave(0) * 2.6;
  const leftHalfNeck = halfNeck + neckBias;
  const rightHalfNeck = halfNeck - neckBias * .68;
  const shoulderShift = wave(1.7) * 6.5;
  const leftShoulders = shoulders + shoulderShift;
  const rightShoulders = shoulders - shoulderShift * .72;
  const shoulderDropL = wave(2.4) * 2.3;
  const shoulderDropR = wave(4.1) * 2.3;
  const left = 200 - leftHalfNeck;
  const right = 200 + rightHalfNeck;
  const outerLeft = 200 - leftShoulders;
  const outerRight = 200 + rightShoulders;
  const outfitKind = outfitNecklines[person.outfit];
  const kind = outfitKind ?? (person.gender === "female" ? (person.build === "slim" ? "v" : "scoop") : "crew");
  const collarY = 548;
  const spread = kind === "scoop" ? 24 : 14;
  const collarL = left - spread;
  const collarR = right + spread;
  const stripeBow = 20 + wave(2.9) * 4;
  const stripeTilt = wave(5.2) * 1.8;
  const drape = wave(.8) * 7;
  const path = (name, d, fill, attrs = {}) => layer(create("path", {d, fill, ...attrs}), name);
  const outline = {stroke: ink, "stroke-width": 4, "stroke-linejoin": "round"};
  const seam = {stroke: ink, "stroke-width": 3, "stroke-linecap": "round"};

  neck.removeAttribute("transform");
  shirt.removeAttribute("transform");
  neck.replaceChildren(
    path("neck-skin", `M${left - 8} 413 Q200 398 ${right + 8} 413
      C${right - 3} 470 ${right - 8} 516 ${right + 4} 537
      Q${right + 14} 554 ${right + 52 + drape * .2} 569 L${right + 61 + drape * .25} 645 H${left - 61 + drape * .25}
      L${left - 52 + drape * .2} 569 Q${left - 14} 554 ${left - 4} 537
      C${left + 8} 516 ${left + 3} 470 ${left - 8} 413 Z`, person.skin, outline),
    path("under-chin-shadow", `M${left + 1} 453 Q200 480 ${right - 1} 451
      L${right - 7} 497 Q${right - 13} 520 ${right - 4} 534
      C${right - 37} 507 ${left + 26} 551 ${left + 5} 503 Z`, "#5d3c3a", {opacity: .24}),
    path("neck-light", `M${left + 13} 508 C${left + 22} 540 174 552 190 557
      Q169 563 ${left + 15} 543 Q${left + 23} 526 ${left + 13} 508 Z`, "#fff2db", {opacity: .18}),
  );
  const opening = neckline(kind, collarL, collarR, collarY);
  shirt.replaceChildren(
    path("shirt-fabric", `${opening}
      C${right + 41} ${554 + shoulderDropR * .25} ${right + 110} ${561 + shoulderDropR} ${outerRight - 49} ${603 + shoulderDropR * 1.1}
      Q${outerRight - 15} ${626 + shoulderDropR * .6} ${outerRight} ${654 + shoulderDropR * .35} L${outerRight + 7} 752 H${outerLeft - 7}
      L${outerLeft} ${654 + shoulderDropL * .35} Q${outerLeft + 15} ${626 + shoulderDropL * .6} ${outerLeft + 49} ${603 + shoulderDropL * 1.1}
      C${left - 110} ${561 + shoulderDropL} ${left - 41} ${554 + shoulderDropL * .25} ${collarL} ${collarY} Z`, person.top, outline),
    path("collar-trim", neckline(kind, collarL, collarR, collarY, 8), "none",
      {...seam, opacity: .38}),
    path("shoulder-light", `M${collarL - 8} 556 Q${left - 86} ${569 + shoulderDropL * .35} ${outerLeft + 68} ${599 + shoulderDropL}
      Q${left - 70} ${580 + shoulderDropL * .45} ${collarL - 3} 566 Z`, "#fff2db", {opacity: .12}),
    path("fabric-fold", `M${outerRight - 71} 614 Q${outerRight - 91 - drape * .25} ${644 + shoulderDropR} ${outerRight - 91 - drape * .25} 688
      M${outerLeft + 78} 621 Q${outerLeft + 103 + drape * .2} ${650 + shoulderDropL} ${outerLeft + 106 + drape * .2} 689`, "none",
      {...seam, opacity: .18}),
  );
  if (outfitKind) {
    addOutfit({shirt, person, create, layer, path, collarL, collarR, outerLeft, outerRight, stripeBow, stripeTilt});
  } else if (kind === "crew" && person.build === "slim") {
    shirt.append(
      path("shirt-placket", "M191 581 V625 Q200 630 209 625 V581", "none", {...seam, opacity: .32}),
      layer(create("circle", {cx: 200, cy: 605, r: 2.5, fill: "#fff2db", opacity: .43}), "shirt-button"),
    );
  }
}
