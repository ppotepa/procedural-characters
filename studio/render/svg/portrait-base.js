import { display } from "../../facesjs.generated.js";

const portraitHair = {crop:"crop", bob:"female4", buzz:"short-fade", ponytail:"female5"};

export function renderPortrait(target, appearance) {
  const {face, skin, hair, hairColor, top} = appearance;
  display(target, face, {
    body: {color: skin},
    hair: {id: portraitHair[hair], color: hairColor},
    teamColors: [top, top, top],
  });
  const svg = target.querySelector("svg");
  svg.setAttribute("viewBox", "-90 20 580 580");
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  // Match the outline behind the ears to the full-body hairstyle.
  const backHair = {
    ponytail: "M270 180 Q370 135 360 285 Q340 425 408 525 Q292 500 296 372 Z",
    bob: "M68 240 Q45 350 57 479 Q200 501 343 479 Q355 350 332 240 Q200 80 68 240 Z",
  };
  if (backHair[hair]) {
    const silhouette = document.createElementNS(svg.namespaceURI, "path");
    silhouette.setAttribute("d", backHair[hair]);
    silhouette.setAttribute("fill", hairColor);
    silhouette.setAttribute("stroke", "#251c20");
    silhouette.setAttribute("stroke-width", "5");
    svg.prepend(silhouette);
  }
}
