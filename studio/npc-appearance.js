import { samplePerformance } from "./human-performance.js";
import { variants } from "./portrait-cast.js";
import { startStudio, linkedStyle, linkedSeed, withHat } from "./style-lab.js";
import { startLab } from "./expression-lab.js";
import { makeRig } from "./portrait-rig.js";
import { PRESETS } from "./portrait-styles.js";
import { bakeAtlas, renderFrames } from "./npc-renderer.js";
import { actors } from "./portrait-people.js";

if (document.querySelector("#actors, #gallery")) {
  window.addEventListener("hashchange", () => location.reload());
}
if (document.querySelector("#gallery")) {
  startStudio(actors);
} else if (document.querySelector("#actors")) {
  const params = new URLSearchParams(location.hash.slice(1));
  const people = (linkedSeed ? variants(actors, linkedSeed) : actors).map(p => withHat(p, params.get("hat")));
  const chosen = people[Number(params.get("actor") ?? 1)]?.name ?? people[1].name;
  const style = linkedStyle(params.get("side") === "A" ? "ref" : "style");
  params.delete("actor");
  params.delete("side");
  document.getElementById("studio").hash = params.toString();
  startLab(people, style ?? PRESETS.painted, chosen);
} else {
  const directions = [["front", "Przód"], ["back", "Tył"], ["left", "Lewo"], ["right", "Prawo"]];
  const root = document.querySelector("#cast");
  const controls = document.querySelector("#directions");
  const cards = actors.map(appearance => {
    const {name} = appearance;
    const article = document.createElement("article");
    const heading = document.createElement("h2");
    heading.textContent = name;
    const portrait = document.createElement("div");
    portrait.className = "portrait";
    const stage = document.createElement("canvas");
    stage.width = 120;
    stage.height = 80;
    stage.setAttribute("aria-label", "Figurka 2.5D: " + name);
    article.append(heading, portrait, stage);
    root.append(article);
    const rig = makeRig(portrait, appearance);
    rig.setStyle(PRESETS.painted);
    rig(samplePerformance(appearance));
    const atlas = bakeAtlas(renderFrames(appearance));
    return {context: stage.getContext("2d"), atlas, rig, appearance};
  });

  let facing = "front";
  for (const [direction, label] of directions) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.setAttribute("aria-pressed", String(direction === facing));
    button.addEventListener("click", () => {
      facing = direction;
      for (const control of controls.children) control.setAttribute("aria-pressed", String(control === button));
    });
    controls.append(button);
  }

  const walking = document.querySelector("#walking");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  walking.checked = !reducedMotion.matches;

  let lastFrame = -Infinity;
  function paint(time) {
    requestAnimationFrame(paint);
    if (time - lastFrame < 30) return;
    lastFrame = time;
    const step = Math.floor(time / 135);
    for (const {context, atlas, rig, appearance} of cards) {
      const pose = samplePerformance(appearance,{time:reducedMotion.matches ? null : time});
      rig(pose, pose.blink);
      const sequence = atlas.rects[facing];
      const {x, y, width, height, origin} = sequence[walking.checked ? 1 + step % (sequence.length - 1) : 0];
      context.clearRect(0, 0, 120, 80);
      context.fillStyle = "#495552";
      context.fillRect(0, 65, 120, 15);
      context.fillStyle = "#414c49";
      for (let x = 0; x < 120; x += 16) context.fillRect(x, 68, 8, 1);
      context.drawImage(atlas.canvas, x, y, width, height, 60 - origin.x, 67 - origin.y, width, height);
    }
  }
  requestAnimationFrame(paint);
}
