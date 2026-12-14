import test from "node:test";
import assert from "node:assert/strict";
import faces from "./core/character/npc-faces.json" with { type: "json" };
import { identityFor } from "./core/animation/portrait-identity.js";
import { anatomyFor } from "./core/character/human-anatomy.js";
import { prepareGeometry } from "./render/svg/portrait-geometry.js";
import { makeHead } from "./render/webgl/sculpt-head.js";

const raw = {face:faces[0], gender:"male", identity:identityFor("Wierzbin/0")};

// Sample cheek, jaw, chin and midline through the same path writer as the SVG.
function silhouetteFor(person, width=1, opening=0) {
  const samples = [[330,378],[300,430],[250,470],[200,500]];
  let path;
  const skinShape = {
    getTotalLength:()=>256,
    getPointAtLength(i) {
      const [x,y] = samples[i % samples.length];
      return {x,y};
    },
    setAttribute(name,value) { path=value; },
  };
  const geometry = prepareGeometry({person, skinShape, highlights:{},
    silhouette:{setAttribute(){}}, nose:{getAttribute(){ return ""; }}});
  geometry.moveJaw(width, opening);
  return path.slice(1).split("L",4).map(pair=>pair.split(" ").map(Number));
}

test("anatomy is deterministic, immutable and independent of appearance", () => {
  const anatomy = anatomyFor(raw);
  assert.ok(Object.isFrozen(anatomy));
  assert.deepEqual(anatomyFor({...raw,hair:"buzz",hat:"cap"}),anatomy);
  assert.notDeepEqual(anatomyFor({...raw,identity:identityFor("Wierzbin/1")}),anatomy);
  for (const [field,value] of Object.entries(anatomy))
    assert.ok(typeof value==="boolean" || Number.isFinite(value),field);
});

test("replayed anatomy overrides phase and legacy preset in both renderers", () => {
  const anatomy = anatomyFor(raw);
  const replay = {anatomy,identity:identityFor("another"),face:faces[1],gender:"female"};
  const a = makeHead(raw), b = makeHead(replay);
  assert.deepEqual(b.restLandmarks,a.restLandmarks);
  assert.deepEqual(b.eyes,a.eyes);
  assert.deepEqual(b.mouth,a.mouth);
  assert.deepEqual(silhouetteFor(replay),silhouetteFor(raw));
  const span = 2*(anatomy.eyeHalfSpan+anatomy.eyeHalfWidth);
  assert.ok(Math.abs(70*1.04*b.mouth.scale/span-anatomy.mouthSpan)<1e-10);
});

test("both chin positions follow face length while SVG style and articulation still apply", () => {
  const anatomy = anatomyFor(raw);
  const longer = {...raw,anatomy:{...anatomy,faceLength:anatomy.faceLength+6}};
  const base = silhouetteFor(raw);
  assert.ok(Math.abs(silhouetteFor(longer)[3][1]-base[3][1]-6)<1e-8);
  assert.ok(Math.abs(makeHead(longer).point(.5,1)[1]-makeHead(raw).point(.5,1)[1]-6)<1e-8);
  assert.ok(silhouetteFor(raw,1.1)[1][0]>base[1][0]);
  assert.ok(silhouetteFor(raw,1,80)[3][1]>base[3][1]);
});
