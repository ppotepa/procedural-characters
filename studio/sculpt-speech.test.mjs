import test from "node:test";
import assert from "node:assert/strict";
import faces from "./core/character/npc-faces.json" with { type: "json" };
import { variants } from "./core/character/portrait-cast.js";
import { phraseTimeline } from "./core/animation/activity.js";
import { makeHead } from "./render/webgl/sculpt-head.js";
import { addFeatures } from "./render/webgl/sculpt-features.js";
import { lipContours, LIP_SEGMENTS } from "./render/webgl/lip-contours.js";

const presets = faces.map((face, i) => ({face, gender: i % 2 ? "female" : "male"}));
const letters = Object.fromEntries(Array.from("mbpfviua", letter =>
  [letter, phraseTimeline(letter).cues[0]]));

function sample(person, pose) {
  const head = makeHead(person, pose);
  const patches = {teeth:[], tongue:[], wet:[]};
  addFeatures({grid(name, cols, rows, at) {
    if (["upper", "lower", "mouth", "wet"].includes(name)) assert.equal(cols, LIP_SEGMENTS);
    (patches[name] ??= []).push(at);
  }}, head, person, pose);
  return {head, ...lipContours(head, person, pose), ...patches};
}

function matches(a, b, label) {
  assert.ok(Math.hypot(...a.map((v, i) => v - b[i])) < 1e-7, label);
}

for (const seed of ["2s6ur5", "Wierzbin"]) {
  const cast = variants(presets, seed);
  test(seed + " M/B/P seal even under conflicting vowel and smile controls", () => {
    for (const person of cast) for (const letter of "mbp") {
      const pose = {...letters[letter], open:90, smile:80, tongue:60, cornerR:65};
      const model = sample(person,pose);
      assert.equal(model.teeth.length + model.tongue.length + model.wet.length,0);
      for (let i=0; i<=LIP_SEGMENTS; i++) {
        const u = i/LIP_SEGMENTS;
        matches(model.upper[0](u,0),model.lower[0](u,0), person.name + " " + letter);
      }
    }
  });

  test(seed + " F/V tuck the lower lip, U protrudes farther and narrows relative to I", () => {
    for (const person of cast) {
      for (const letter of "fv") {
        const model = sample(person,letters[letter]);
        const offset = patch => {
          const [x,y,z] = patch(.5,0);
          return z - model.head.depth(x,y);
        };
        assert.ok(offset(model.upper[0]) > offset(model.lower[0])+1, person.name + " " + letter);
      }
      const i = sample(person,letters.i), u = sample(person,letters.u);
      assert.ok(i.half > u.half);
      assert.ok(u.upper[0](.5,0)[2] > i.upper[0](.5,0)[2]);
    }
  });

  test(seed + " independent corners and closed cross sections from lip roll to oral lining", () => {
    for (const person of cast) {
      const smile = {open:58, smile:85};
      const rest = sample(person,smile);
      const left = sample(person,{...smile, cornerL:70});
      const right = sample(person,{...smile, cornerR:70});
      assert.ok(left.bounds(0).top < rest.bounds(0).top);
      assert.ok(right.bounds(1).top < rest.bounds(1).top);
      assert.equal(left.bounds(1).top,rest.bounds(1).top);
      assert.equal(right.bounds(0).top,rest.bounds(0).top);
      for (const model of [left,right,sample(person,letters.a),sample(person,{open:100,round:100})]) {
        for (const [j, patch] of [model.upper[0],model.lower[0]].entries()) {
          const label = person.name + (j ? " lower" : " upper");
          // Maximum projection must occur inside the lip, not at a sharp free edge.
          const depths = Array.from({length:13},(_,k)=>patch(.5,k/12)[2]);
          assert.ok(Math.max(...depths) > Math.max(depths[0],depths.at(-1)),label);
          for (let i=0; i<=LIP_SEGMENTS; i++) {
            const u=i/LIP_SEGMENTS;
            const {x,top,bottom}=model.bounds(u);
            assert.ok(bottom >= top,label);
            matches(patch(u,0).slice(0,2),[x,j ? bottom : top],label);
            matches(patch(u,0),model.wet[j](u,0),label);
            matches(model.wet[j](u,1),model.mouth[0](u,j),label);
            const [,y,z]=patch(u,1);
            assert.ok(y > model.head.nose.y && y < model.head.point(.5,1)[1], label);
            assert.ok(Math.abs(z-model.head.depth(x,y)-.25)<1e-6,label);
          }
        }
      }
    }
  });
}
