import test from "node:test";
import assert from "node:assert/strict";
import faces from "./core/character/npc-faces.json" with { type: "json" };
import { variants } from "./core/character/portrait-cast.js";
import { makeHead } from "./render/webgl/sculpt-head.js";
import { addFeatures } from "./render/webgl/sculpt-features.js";
import { lipContours } from "./render/webgl/lip-contours.js";
import { VISEMES } from "./core/animation/activity.js";

const presets = faces.map((face, i) => ({face, gender: i % 2 ? "female" : "male"}));

function sample(person, pose) {
  const head = makeHead(person, pose);
  const contours = lipContours(head, person, pose);
  const patches = { teeth: [], tongue: [] };
  addFeatures({grid(name, cols, rows, at) { (patches[name] ??= []).push(at); }}, head, person, pose);
  return {head, contours, ...patches};
}

function near(a, b, label) {
  assert.ok(Math.hypot(...a.map((v, i) => v - b[i])) < 1e-6, label);
}

// Probe exposure through the frontal aperture against its curved lining.
// This does not claim to measure pixel visibility at an oblique camera angle.
function exposed(model, surfaces, label) {
  const {head, contours, mouth} = model;
  let visible = false;
  for (const patch of surfaces) {
    for (const u of [.05, .5, .95]) for (const v of [0, .5, 1]) {
      const [x,y,z] = patch(u,v);
      assert.ok(z < head.depth(x,y), label + " penetrates the facial surface");
      const t = .5 + (x-head.mouth.x)/(2*contours.half);
      if (t <= 0 || t >= 1) continue;
      const {top, bottom} = contours.bounds(t);
      const height = (y-top)/(bottom-top);
      if (height > 0 && height < 1 && z > mouth[0](t,height)[2]) visible = true;
    }
  }
  return visible;
}

for (const seed of ["2s6ur5", "Wierzbin"]) {
  const cast = variants(presets, seed);
  test(seed + " laughter exposes the fixed upper arch without breaking a seal",()=>{
    for(const person of cast) {
      const pose={open:58,smile:85,cheek:60};
      const laughing=sample(person,pose);
      const muted=sample(person,{...pose,teeth:0});
      const a=laughing.contours.bounds(.5),b=muted.contours.bounds(.5);
      assert.ok(b.top-a.top>3,person.name+" lip lift");
      assert.equal(a.bottom,b.bottom);
      assert.ok(exposed(laughing,laughing.teeth.slice(0,8),person.name+" laughing"));
      const closed=sample(person,{...pose,seal:100});
      assert.equal(closed.teeth.length,0);
      for(let i=0;i<=48;i++) {
        const rim=closed.contours.bounds(i/48);
        assert.equal(rim.top,rim.bottom);
      }
    }
  });
  test(seed + " upper teeth stay fixed while chin and lower arch hinge together", () => {
    for (const person of cast) {
      const label = seed + " " + person.name;
      // Separate lip opening from jaw angle to observe the resting dental arches.
      const rest = sample(person, {open:50, jaw:0});
      assert.equal(rest.teeth.length,16);
      const chin = rest.head.point(.5,1);
      for (const jaw of [50,100]) {
        const model = sample(person, {open:jaw, jaw});
        const {head, teeth} = model;
        const transform = head.jaw.transform;
        near(head.point(.5,1), transform(chin), label + " chin");
        assert.ok(head.point(.5,1)[1] > chin[1]);
        assert.equal(teeth.length,rest.teeth.length);
        for (const [i, crown] of teeth.entries()) {
          for (const u of [0,.5,1]) for (const v of [0,.5,1]) {
            const p = rest.teeth[i](u,v);
            near(crown(u,v), i < 8 ? p : transform(p), label + " crown " + i);
          }
        }
        for (const u of [.1,.5,.9]) {
          const [x,y,z] = model.lower[0](u,1);
          near([z], [head.depth(x,y)+.25], label + " lower lip joins moving skin");
        }
      }
    }
  });

  test(seed + " aperture occludes the recessed dental arches and tongue", () => {
    for (const person of cast) {
      const closed = sample(person, {...VISEMES.OPEN, seal:100});
      assert.equal(closed.teeth.length + closed.tongue.length,0);
      for (const [pose, expected] of [
        ["OPEN",[true,true,true]], ["BITE",[true,false,false]],
        ["TONGUE",[true,false,true]], ["ROUND",[false,false,false]],
      ]) {
        const model = sample(person, VISEMES[pose]);
        const label = seed + " " + person.name + " " + pose;
        const groups = [model.teeth.slice(0,8), model.teeth.slice(8), model.tongue];
        assert.deepEqual(groups.map(p => exposed(model,p,label)), expected, label);
      }
    }
  });
}
