import test from "node:test";
import assert from "node:assert/strict";
import faces from "./core/character/npc-faces.json" with { type: "json" };
import { variants } from "./core/character/portrait-cast.js";
import { makeHead } from "./render/webgl/sculpt-head.js";
import { mouthLandmarks } from "./render/mouth-landmarks.js";
import { addFeatures } from "./render/webgl/sculpt-features.js";
import { materials, meshBuffer } from "./render/webgl/sculpt-mesh.js";

const prototypes = [
  {gender:"male",hair:"crop",build:"slim",face:faces[0]},
  {gender:"female",hair:"bob",build:"athletic",face:faces[1]},
  {gender:"male",hair:"buzz",build:"stocky",face:faces[2]},
  {gender:"female",hair:"ponytail",build:"slim",face:faces[3]},
];
const casts = ["2s6ur5","Wierzbin"].map(seed => variants(prototypes,seed));

function cheekChange(person,pose,region) {
  const base=makeHead(person), moved=makeHead(person,pose);
  let max=0;
  for(let j=0;j<=96;j++) for(let i=0;i<=128;i++) {
    const p=base.point(i/128,j/96);
    if(region(p[0],p[1])) max=Math.max(max,moved.point(i/128,j/96)[2]-p[2]);
  }
  return max;
}

function cheekMinimum(person,pose,region) {
  const base=makeHead(person),moved=makeHead(person,pose);
  let min=Infinity;
  for(let j=0;j<=96;j++) for(let i=0;i<=128;i++) {
    const p=base.point(i/128,j/96);
    if(region(p[0],p[1])) min=Math.min(min,moved.point(i/128,j/96)[2]-p[2]);
  }
  return min;
}

function earSkin(mesh) {
  const skin=materials.indexOf("skin"),points=[];
  for(let i=0;i<mesh.vertices.length;i+=7) if(mesh.vertices[i+6]===skin)
    points.push(...mesh.vertices.slice(i,i+3));
  return points;
}

test("cheek activation lifts only its image side and supports the lower lid",()=>{
  for(const cast of casts) {
    const person=cast[2],neutral=makeHead(person),left=makeHead(person,{cheekL:100});
    assert.ok(left.eyes[0].cheekLift>.65 && left.eyes[0].cheekLift<=1);
    assert.equal(left.eyes[1].cheekLift,0);
    const leftRise=cheekChange(person,{cheekL:100},(x,y)=>x>95&&x<172&&y>330&&y<395);
    const rightRise=cheekChange(person,{cheekL:100},(x,y)=>x>228&&x<305&&y>330&&y<395);
    assert.ok(leftRise>2.5,`left cheek rise ${leftRise}`);
    assert.ok(rightRise<.05,`right cheek changed ${rightRise}`);
    const both=makeHead(person,{cheek:100});
    assert.ok(both.eyes.every(eye=>eye.cheekLift>.65&&eye.cheekLift<=1));
    assert.deepEqual(neutral.eyes.map(({x,y})=>[x,y]),left.eyes.map(({x,y})=>[x,y]));
    assert.equal(neutral.jaw.pivotY,left.jaw.pivotY);
    assert.equal(neutral.jaw.pivotZ,left.jaw.pivotZ);
    assert.ok(Math.abs(neutral.restDepth(neutral.nose.x,neutral.nose.y)-
      left.restDepth(left.nose.x,left.nose.y))<1e-3,"nasal root stays stable");
  }
});

test("independent image-left and image-right smile corners move their matching cheek",()=>{
  for(const cast of casts) {
    const person=cast[2],head=makeHead(person);
    const left=mouthLandmarks({cornerL:100},{mouth:1}),right=mouthLandmarks({cornerR:100},{mouth:1});
    assert.ok(left.left<right.left,"positive cornerL lifts the image-left mouth corner");
    assert.ok(right.right<left.right,"positive cornerR lifts the image-right mouth corner");
    const mouthY=head.mouth.y;
    const leftRise=cheekChange(person,{cornerL:100},(x,y)=>x>140&&x<190&&y>mouthY-17&&y<mouthY+17);
    const opposite=cheekChange(person,{cornerL:100},(x,y)=>x>210&&x<260&&y>mouthY-17&&y<mouthY+17);
    const rightRise=cheekChange(person,{cornerR:100},(x,y)=>x>210&&x<260&&y>mouthY-17&&y<mouthY+17);
    assert.ok(leftRise>2.5,`left corner support ${leftRise}`);
    assert.ok(opposite<.05,`left control affected right corner ${opposite}`);
    assert.ok(rightRise>2.5,`right corner support ${rightRise}`);
    const lowered=cheekMinimum(person,{cornerL:-100},(x,y)=>x>140&&x<190&&y>mouthY-17&&y<mouthY+17);
    assert.ok(lowered<-1.2,`negative corner lowers its cheek subtly (${lowered})`);
    const jaw=makeHead(person,{jaw:55});
    assert.equal(jaw.jaw.pivotY,head.jaw.pivotY);
    assert.equal(jaw.jaw.pivotZ,head.jaw.pivotZ);
  }
});

test("expression controls clamp, recover to neutral and leave nasal-root and ear anchors stable",()=>{
  for(const cast of casts) {
    const person=cast[2],neutral=makeHead(person),repeat=makeHead(person,{});
    assert.deepEqual(neutral.point(.5,.53),repeat.point(.5,.53));
    const expressive=makeHead(person,{smile:75,cheek:120,cheekL:-20,cheekR:100,cornerL:100});
    assert.ok(expressive.eyes.every(eye=>eye.cheekLift>=0&&eye.cheekLift<=1));
    assert.deepEqual(expressive.eyes.map(({x,y})=>[x,y]),neutral.eyes.map(({x,y})=>[x,y]));
    assert.deepEqual(expressive.profile(310),neutral.profile(310));
    assert.deepEqual(expressive.jaw.transform([200,neutral.jaw.pivotY,neutral.jaw.pivotZ]),
      neutral.jaw.transform([200,neutral.jaw.pivotY,neutral.jaw.pivotZ]));
    assert.ok(Number.isFinite(expressive.depth(expressive.nose.x,expressive.nose.y)));
    const frown=makeHead(person,{smile:-70});
    const frownDelta=cheekMinimum(person,{smile:-70},(x,y)=>x>95&&x<172&&y>330&&y<395);
    assert.ok(frownDelta<-1.2,`negative smile lowers cheek subtly (${frownDelta})`);
    const neutralFeatures=meshBuffer(),activeFeatures=meshBuffer();
    addFeatures(neutralFeatures,neutral,person,{});
    addFeatures(activeFeatures,expressive,person,{cheekL:100});
    const neutralEars=earSkin(neutralFeatures),activeEars=earSkin(activeFeatures);
    assert.equal(activeEars.length,neutralEars.length);
    for(let i=0;i<activeEars.length;i++) assert.ok(Math.abs(activeEars[i]-neutralEars[i])<1e-5,
      "ear geometry remains fixed during cheek activation");
  }
});
