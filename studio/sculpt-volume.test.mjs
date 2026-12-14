import test from "node:test";
import assert from "node:assert/strict";
import faces from "./core/character/npc-faces.json" with { type: "json" };
import { variants } from "./core/character/portrait-cast.js";
import { makeHead } from "./render/webgl/sculpt-head.js";

const presets=faces.map((face,i)=>({face,gender:i%2?"female":"male"}));
for(const seed of ["2s6ur5","Wierzbin"]) {
  const cast=variants(presets,seed);
  test(seed+" chin closes on a rounded contour",()=>{
    for(const person of cast) {
      const head=makeHead(person);
      const bottom=head.point(.5,1)[1];
      // A round end has radius proportional to the square root of the
      // distance from the pole. A pointed end would give a ratio of .25.
      const ratio=head.profile(bottom-.25).width/head.profile(bottom-1).width;
      assert.ok(Math.abs(ratio-.5)<.05,person.name+" chin radius ratio "+ratio);
    }
  });

  test(seed+" cheek attachments follow the opening jaw",()=>{
    for(const person of cast) for(const jaw of [50,100]) {
      const head=makeHead(person,{jaw,smile:70,cheek:88});
      for(const x of [136,154,246,264]) for(let offset=-37;offset<=23;offset+=3) {
        const y=head.mouth.y+offset;
        const [,v,z]=head.jaw.skin([x,y,head.restDepth(x,y)]);
        const gap=Math.abs(z-head.depth(x,v));
        assert.ok(gap<.05,person.name+" gap "+gap+" at "+[x,y,jaw]);
      }
    }
  });
}
