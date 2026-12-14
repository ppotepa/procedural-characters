import test from "node:test";
import assert from "node:assert/strict";
import faces from "./core/character/npc-faces.json" with { type: "json" };
import { variants } from "./core/character/portrait-cast.js";
import { makeHead } from "./render/webgl/sculpt-head.js";
import { addHair } from "./render/webgl/sculpt-hair.js";
import { addHat } from "./render/webgl/sculpt-hats.js";

const presets=faces.map((face,i)=>({face,gender:i%2?"female":"male"}));
const casts=["2s6ur5","Wierzbin"].flatMap(seed=>
  variants(presets,seed).map(person=>({person,label:seed+" "+person.name})));

// Probe the actual band rings, including the beret tilt. The underside is
// intended to overlap the scalp. A hair vertex outside the band above its
// lower edge would instead be visible through the hat.
function bandProbe(head,person) {
  const surfaces=[];
  addHat({grid(name,n,m,point){surfaces.push(point);}},head,person);
  const [crown,band]=surfaces;
  const cx=band(0,0)[0], cz=band(.25,0)[2];
  const rx=band(.25,0)[0]-cx, rz=band(0,0)[2]-cz;
  return ([x,y,z,weight])=>{
    const dx=(x-cx)/rx, dz=(z-cz)/rz;
    const angle=Math.atan2(dx,dz)/(2*Math.PI);
    let [hx,hy,hz]=band(angle,1);
    if(y>=hy) return false;
    if(y<band(angle,0)[1]) {
      let a=0,b=1;
      for(let j=0;j<10;j++) {
        const mid=(a+b)/2;
        if(crown(angle,mid)[1]<y) a=mid; else b=mid;
      }
      [hx,,hz]=crown(angle,b);
    }
    const limit=Math.hypot((hx-cx)/rx,(hz-cz)/rz);
    return weight>0 || Math.hypot(dx,dz)>limit+.001;
  };
}

function probe({person,label},hat=false) {
  const head=makeHead(person);
  const piercesHat=hat?bandProbe(head,person):null;
  const width=head.profile(268).width;
  // Orthographic X/Y envelope in 16-unit height bands. Quantization
  // suppresses tiny geometric differences and normalizes cranial width.
  const envelope=Array(72).fill(0);
  let count=0, grids=0, intersections=0, maxWeight=0, top=Infinity;
  addHair({grid(name,n,m,point) {
    assert.equal(name,"hair");
    const cap=grids++===0;
    count+=(n+1)*(m+1);
    for(let j=0;j<=m;j++) for(let i=0;i<=n;i++) {
      const p=point(i/n,j/m);
      const [x,y,z,w]=p;
      if(!Number.isFinite(x+y+z+w)||w<0||w>1) assert.fail(label+" invalid hair point");
      if((cap||j===0)&&w!==0) assert.fail(label+" moving root");
      if(!cap && j===0 && i===0) {
        const row=head.profile(y);
        const s=(x-row.center)/row.width;
        const expected=z>row.side?head.depth(x,y):
          row.side-(row.side-row.back)*Math.sqrt(Math.max(0,1-s*s));
        assert.ok(Math.abs(z-expected)<.01,label+" detached guide "+grids);
      }
      if(piercesHat?.(p)) intersections++;
      if(y>278 && y<333 && Math.abs(x-200)<98 && z>32 && z>head.depth(x,y))
        assert.fail(label+" crosses the eye region");
      const index=2*Math.floor(y/16)+(x>=200?1:0);
      envelope[index]=Math.max(envelope[index],Math.round(25*Math.abs(x-200)/width));
      maxWeight=Math.max(maxWeight,w);
      top=Math.min(y,top);
    }
  }},head,person,hat);
  assert.ok(count>0 && count<45000,label+" vertex count "+count);
  assert.equal(intersections,0,label+" vertices penetrating band");
  return {envelope,top,count,maxWeight};
}

test("seeded hair has attached roots and distinct coarse frontal silhouettes",()=>{
  const groups=new Map();
  for(const entry of casts) {
    const {person,label}=entry, cut=person.cut||person.hair;
    const {envelope,top,maxWeight}=probe(entry);
    const family=groups.get(cut)??new Set();
    const signature=envelope.join(",");
    assert.ok(!family.has(signature),label+" duplicated "+cut);
    family.add(signature);
    groups.set(cut,family);
    if(cut==="bun") assert.ok(top<75,label+" hidden bun");
    if(cut==="buzz") assert.equal(maxWeight,0);
    if(["long","bob","waves","ponytail"].includes(cut)) assert.ok(maxWeight>.5,label+" rigid tips");
  }
  assert.ok([...groups.values()].every(group=>group.size>=2));
  assert.deepEqual(probe(casts[2]),probe(casts[2]));
});

test("all seeded hat bands occlude fixed roots without protruding locks",()=>{
  const shapes=new Set();
  for(const entry of casts) if(entry.person.hat) {
    shapes.add(entry.person.hat);
    probe(entry,true);
  }
  assert.equal(shapes.size,6);
});
