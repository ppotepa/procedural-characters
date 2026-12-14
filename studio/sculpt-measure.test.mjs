import test from "node:test";
import assert from "node:assert/strict";
import faces from "./core/character/npc-faces.json" with { type: "json" };
import { variants } from "./core/character/portrait-cast.js";
import { perform } from "./core/animation/portrait-identity.js";
import { makeHead } from "./render/webgl/sculpt-head.js";
import { addEyes } from "./render/webgl/sculpt-eyes.js";
import { skinSurface } from "./render/webgl/sculpt-mesh.js";
import { addFeatures } from "./render/webgl/sculpt-features.js";

// Same preset order as portrait-people.js. Node needs an explicit JSON attribute.
const presets = faces.map((face, i) => ({ face, gender: i % 2 ? "female" : "male" }));
const seeds = ["2s6ur5", "Wierzbin"];
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const midpoint = (a, b) => a.map((v, i) => (v + b[i]) / 2);

// Local X right, Y down, Z toward viewer. R/L refer to the subject.
// Sclera endpoints proxy for canthi. Lip seam uses the upper lip's inside edge.
function landmarks(person) {
  const pose = perform({}, person.identity);
  const head = makeHead(person, pose);
  const points = {};
  const sampler = {
    grid(name, columns, rows, at) {
      if (name === "sclera") {
        const inner = at(0, 0), outer = at(1, 0);
        const side = outer[0] < inner[0] ? "R" : "L";
        points["inner" + side] = inner;
        points["outer" + side] = outer;
      } else if (name === "upper") {
        points.lipR = at(0, 0);
        points.lipL = at(1, 0);
        points.seam = at(.5, 0);
      }
    },
  };
  addEyes(sampler, head, person, pose);
  addFeatures(sampler, head, person, pose);

  // Surface proxies, not projected silhouette or anatomical ground truth.
  const { x, y, length } = head.nose;
  const section = (start, end, score) => {
    let best, max = -Infinity;
    for (let i = 0; i <= 64; ++i) {
      const rowY = start + (end - start) * i / 64;
      const value = score(rowY);
      assert.ok(Number.isFinite(value), "nonfinite section at y=" + rowY);
      if (value > max) { best = rowY; max = value; }
    }
    return best;
  };
  const ridge = rowY => head.depth(x, rowY);
  const eyesY = (head.eyes[0].y + head.eyes[1].y) / 2;
  const root = section(eyesY - 15, eyesY + 18, h => -ridge(h));
  const tip = section(y - 15 * length, y + 12 * length, ridge);
  const base = y + 22 * length;
  points.root = [x, root, ridge(root)];
  points.tip = [x, tip, ridge(tip)];
  points.base = [x, base, ridge(base)];
  points.bottom = head.point(.5, 1);
  const midline = h => head.depth(head.profile(h).center, h);
  const chin = section(head.mouth.y + 24, points.bottom[1], midline);
  points.chin = [head.profile(chin).center, chin, midline(chin)];
  // Lateral extrema of the sampled skull bands, excluding ears and hair.
  for (const [region, start, end] of [["cheek", eyesY + 12, base], ["jaw", head.mouth.y, chin]]) {
    for (const [side, sign] of [["R", -1], ["L", 1]]) {
      const h = section(start, end, rowY => {
        const { center, width } = head.profile(rowY);
        return width + sign * center;
      });
      const row = head.profile(h);
      points[region + side] = [row.center + sign * row.width, h, row.side];
    }
  }
  return points;
}

function validate(p) {
  for (const name of ["outerR", "innerR", "innerL", "outerL", "lipR", "lipL", "seam",
    "root", "tip", "base", "chin", "bottom", "cheekR", "cheekL", "jawR", "jawL"]) {
    assert.ok(p[name]?.length === 3, "missing landmark " + name);
    assert.ok(p[name].every(Number.isFinite), "nonfinite landmark " + name);
  }
  for (const [axis, order] of [[0, ["outerR", "innerR", "innerL", "outerL"]],
    [0, ["lipR", "seam", "lipL"]], [1, ["root", "tip", "base", "seam", "chin", "bottom"]]]) {
    for (let i = 1; i < order.length; i++) {
      assert.ok(p[order[i - 1]][axis] < p[order[i]][axis],
        "landmark order " + order[i - 1] + " before " + order[i]);
    }
  }
}

// Euclidean chords normalized by outer eye span. Projections are signed
// distances in local units from the inner-canthus midpoint along face +Z.
function metrics(p, forward = [0, 0, 1]) {
  const span = distance(p.outerR, p.outerL);
  const origin = midpoint(p.innerR, p.innerL);
  const depth = point => forward.reduce((sum, v, i) => sum + v * (point[i] - origin[i]), 0);
  return {
    span, spacing: distance(p.innerR, p.innerL) / span,
    fissureR: distance(p.innerR, p.outerR) / span,
    fissureL: distance(p.innerL, p.outerL) / span,
    mouth: distance(p.lipR, p.lipL) / span,
    noseZ: depth(p.tip), lipZ: depth(p.seam), chinZ: depth(p.chin),
  };
}

export function measure(person) {
  const points = landmarks(person);
  validate(points);
  return { points, ...metrics(points) };
}

function sample(seed) {
  return variants(presets, seed).map((person, i) => {
    try { return measure(person); }
    catch (error) { throw new Error(seed + "/" + i + " " + error.message, { cause: error }); }
  });
}

for (const seed of seeds) test("neutral 3D landmarks and rigid invariance " + seed, () => {
  const cast = sample(seed);
  assert.equal(cast.length, 20);
  assert.deepEqual(cast, sample(seed));
  const a = 38 * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const rotate = ([x, y, z]) => [x * c + z * s + 12, y - 9, z * c - x * s + 80];
  for (const [i, { points, ...values }] of cast.entries()) {
    const rotated = Object.fromEntries(Object.entries(points).map(([k, v]) => [k, rotate(v)]));
    const observed = metrics(rotated, [s, 0, c]);
    for (const key of Object.keys(values)) {
      assert.ok(Math.abs(values[key] - observed[key]) < 1e-8, seed + "/" + i + " drift " + key);
    }
  }
  if (process.env.SCULPT_STATS === "1") {
    const keys = Object.keys(metrics(cast[0].points));
    const ranges = keys.map(key => {
      const values = cast.map(m => m[key]);
      const label = v => v.toFixed(4) + "@" + values.indexOf(v);
      return key + "=" + label(Math.min(...values)) + ".." + label(Math.max(...values));
    });
    const sum=fn=>cast.reduce((s,m)=>s+fn(m),0);
    const totalSpan=sum(m=>m.span);
    const ratios=["mouth","spacing","fissureR","fissureL"].map(key=>
      key+"="+(sum(m=>m[key]*m.span)/totalSpan).toFixed(4));
    console.log(seed + " missing=0 min..max@index " + ranges.join(" "));
    console.log(seed + " ratios of means " + ratios.join(" "));
  }
});

test("landmark errors identify missing, nonfinite and displaced points", () => {
  const p = landmarks(variants(presets, seeds[0])[2]);
  assert.throws(() => validate({ ...p, tip: undefined }), /missing landmark tip/);
  assert.throws(() => validate({ ...p, seam: [200, NaN, 0] }), /nonfinite landmark seam/);
  assert.throws(() => validate({ ...p, lipR: [p.lipL[0] + 1, ...p.lipR.slice(1)] }),
    /lipR before seam/);
});

test("rest landmarks stay in anatomical order and independent of articulation",()=>{
  for(const seed of seeds) for(const person of variants(presets,seed)) {
    const rest=makeHead(person);
    const active=makeHead(person,{jaw:95,smile:65});
    assert.deepEqual(rest.restLandmarks,active.restLandmarks);
    const lm=rest.restLandmarks;
    assert.ok(lm.noseRoot[1]<lm.noseTip[1] && lm.noseTip[1]<lm.noseBase[1]);
    assert.ok(lm.chinFront[1]>rest.mouth.y && lm.chinFront[1]<lm.chinBottom[1]);
    assert.ok(lm.noseTip[2]>=rest.depth(rest.nose.x,rest.nose.y)-.02);
    for(const point of [lm.noseRoot,lm.noseTip,lm.noseBase,lm.chinFront])
      assert.equal(rest.depth(point[0],point[1]),point[2]);
    for(const pair of [rest.restLandmarks.jawExtrema,rest.restLandmarks.cheekExtrema])
      assert.ok(pair.left.point[0]>200 && pair.right.point[0]<200);
    const {x,y}=rest.nose;
    const eyeY=(rest.eyes[0].y+rest.eyes[1].y)*.5;
    const glabella=rest.depth(x,eyeY-32), root=rest.depth(x,eyeY);
    assert.ok(root<glabella && root<rest.depth(x,y),seed+" "+person.name+" nose root");
  }
});

test("inverting the hinged skin keeps attached features on the sampled surface",()=>{
  for(const seed of seeds) for(const person of variants(presets,seed)) {
    for(const jaw of [30,70,100]) {
      const head=makeHead(person,{jaw,smile:22});
      for(let i=-32;i<=32;i+=4) for(let j=94;j<=120;j+=2) {
        const [x,y,z]=head.point(.5+i/176,j/128);
        if(Math.abs(x-200)>66 || y>head.mouth.y+60) continue;
        const error=Math.abs(head.depth(x,y)-z);
        assert.ok(error<.05,seed+" "+person.name+" attachment gap "+error+" at "+[x,y,jaw]);
      }
    }
  }
});

test("skin lookup returns the GPU triangle plane, including the moving jaw edge",()=>{
  const surface=skinSurface();
  for(const seed of seeds) {
    const cast=variants(presets,seed);
    for(const i of [2,13,15]) for(const jaw of [0,45,95]) {
      surface.rebuild(makeHead(cast[i],{jaw,smile:-33,brow:54}));
      const {vertices:v,indices:t}=surface.mesh;
      let count=0;
      // Use triangle centroids rather than vertices, which hide interpolation errors.
      for(let j=0;j<t.length;j+=33) {
        const a=t[j]*7,b=t[j+1]*7,c=t[j+2]*7;
        if((v[b]-v[a])*(v[c+1]-v[a+1])<=(v[c]-v[a])*(v[b+1]-v[a+1])) continue;
        const x=(v[a]+v[b]+v[c])/3, y=(v[a+1]+v[b+1]+v[c+1])/3;
        const z=(v[a+2]+v[b+2]+v[c+2])/3;
        if(z<45||x<124||x>276||y<235||y>475) continue;
        assert.ok(Math.abs(surface.depth(x,y)-z)<.001,seed+" "+i+" mismatch at "+[x,y]);
        count++;
      }
      assert.ok(count>600);
    }
  }
});
