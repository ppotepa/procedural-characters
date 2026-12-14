import { samplePerformance } from "./core/animation/human-performance.js";
import { makeRig } from "./render/svg/portrait-rig.js";
import { PRESETS } from "./render/portrait-styles.js";
import { walkerStudio } from "./editor/walker-fx.js";

export function startWalkers(studio) {
  const {get,clock:cadence} = studio;
  const root = get("cast"), controls = get("directions");
  const effects = walkerStudio(get,cadence);
  let page, cards, dirty = true;
  function showCast(force = false) {
    const people = studio.cast.people;
    const start = Math.floor(studio.index/4)*4;
    if (force || start !== page) {
      page = start;
      root.replaceChildren();
      cards = people.slice(page,page+4).map((appearance,i) => {
        const article = document.createElement("article");
        const heading = document.createElement("button");
        heading.textContent = appearance.name;
        heading.onclick = () => studio.select(start+i);
        const portrait = document.createElement("div");
        portrait.className = "portrait";
        const stage = document.createElement("canvas");
        stage.width = 120;
        stage.height = 80;
        stage.setAttribute("aria-label", "Figurka 2.5D · " + appearance.name);
        article.append(heading, portrait, stage);
        root.append(article);
        const rig = makeRig(portrait, appearance);
        rig.setStyle(PRESETS.painted);
        rig(samplePerformance(appearance));
        return {context:stage.getContext("2d"), rig, appearance, article, heading};
      });
      effects.mount(cards);
      get("walkPages").hidden = people.length <= 4;
      get("pageInfo").value = (start+1)+"–"+(start+cards.length)+" z "+people.length;
    }
    cards.forEach(({article,heading},i) => {
      article.toggleAttribute("data-selected",page+i === studio.index);
      heading.setAttribute("aria-pressed",page+i === studio.index);
    });
    dirty = true;
  }
  for (const [id,delta] of [["prevPage",-4],["nextPage",4]]) get(id).onclick = () => {
    const n = studio.cast.people.length;
    studio.select((studio.index+delta+n)%n);
  };
  showCast();
  const directions = [["front", "Przód"], ["back", "Tył"], ["left", "Lewo"], ["right", "Prawo"]];
  let facing = "front";
  for (const [direction, label] of directions) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.setAttribute("aria-pressed", String(direction === facing));
    button.addEventListener("click", () => {
      facing = direction;
      dirty = true;
      for (const control of controls.children) control.setAttribute("aria-pressed", String(control === button));
    });
    controls.append(button);
  }

  const walking = get("walking");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  walking.checked = !reducedMotion.matches;

  walking.onchange = () => { dirty = true; };
  let elapsed = 0;
  function paint(time) {
    studio.request(paint);
    const delta = cadence.advance(time, 30);
    if (delta === null && !dirty) return;
    dirty = false;
    elapsed += delta ?? 0;
    time = elapsed;
    const step = cadence.fps ? Math.floor(time*cadence.fps/1000+1e-8) : Math.floor(time/135);
    const motion = {time:reducedMotion.matches ? null : time,
      idleProfile:studio.idleProfile,stepMs:studio.stepMs};
    for (const {context, atlas, rig, appearance} of cards) {
      const pose = samplePerformance(appearance,motion);
      rig(pose, pose.blink);
      const sequence = atlas.rects[facing];
      const {x, y, width, height, origin} = sequence[walking.checked ? 1 + step % (sequence.length - 1) : 0];
      context.clearRect(0, 0, 120, 80);
      context.fillStyle = "#495552";
      context.fillRect(0, 65, 120, 15);
      context.fillStyle = "#414c49";
      for (let x = 0; x < 120; x += 16) context.fillRect(x, 68, 8, 1);
      const scale=Math.min(1,72/height);
      context.imageSmoothingEnabled=false;
      context.drawImage(atlas.canvas,x,y,width,height,Math.round(60-origin.x*scale),Math.round(67-origin.y*scale),width*scale,height*scale);
    }
  }
  studio.request(paint);
  return {
    update(change) {
      if (change.cast || change.index) showCast(change.cast);
      if (change.fps) effects.rebuild();
      dirty = true;
    }
  };
}
