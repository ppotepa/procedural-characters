import test from "node:test";
import assert from "node:assert/strict";
import faces from "./core/character/npc-faces.json" with { type: "json" };
import { variants } from "./core/character/portrait-cast.js";
import { makeHead } from "./render/webgl/sculpt-head.js";
import { addEyes } from "./render/webgl/sculpt-eyes.js";
import { addBust } from "./render/webgl/sculpt-bust.js";
import { addFeatures } from "./render/webgl/sculpt-features.js";
import { addHair } from "./render/webgl/sculpt-hair.js";
import { addHat } from "./render/webgl/sculpt-hats.js";
import { addGlasses } from "./render/webgl/sculpt-glasses.js";
import { materials, meshBuffer } from "./render/webgl/sculpt-mesh.js";
import { portraitGeometry } from "./render/webgl/portrait-geometry.js";
import { hats } from "./core/character/headwear.js";
import { headwearFit } from "./render/webgl/headwear-fit.js";

const prototypes = [
  { name: "Marek", gender: "male", hair: "crop", hairColor: "#735337", skin: "#eab98f", top: "#48667b", build: "slim", stature: "tall", face: faces[0] },
  { name: "Marta", gender: "female", hair: "bob", hairColor: "#302320", skin: "#f6d2b4", top: "#873f43", build: "athletic", stature: "average", face: faces[1] },
  { name: "Robert", gender: "male", hair: "buzz", hairColor: "#222020", skin: "#b8764a", top: "#646d43", build: "stocky", stature: "average", face: faces[2] },
  { name: "Ania", gender: "female", hair: "ponytail", hairColor: "#8b432d", skin: "#d69a6b", top: "#77598c", build: "slim", stature: "short", face: faces[3] },
];

const actors = variants(prototypes, "2s6ur5");

test("toggling extras only uploads hair that changes under a hat", () => {
  const uploads=[];
  const prepare=portraitGeometry(index=>uploads.push(index));
  const pose={};
  const hat={...actors[0],appearance:{...actors[0].appearance,hat:"cap"}};
  prepare(hat,pose,{extras:true});
  uploads.length=0;
  prepare(hat,pose,{extras:false});
  assert.deepEqual(uploads,[3]);
  prepare(hat,pose,{extras:true});
  assert.deepEqual(uploads,[3,3]);
  const bare={...hat,appearance:{...hat.appearance,hat:null}};
  prepare(bare,pose,{extras:true});
  uploads.length=0;
  prepare(bare,pose,{extras:false});
  assert.deepEqual(uploads,[]);
});

test("mesh and frame preparation share facial geometry until the face changes", () => {
  const uploads=[];
  const prepare=portraitGeometry(index=>uploads.push(index));
  const person=actors[0];
  const first=prepare(person,{open:0},{extras:true});
  uploads.length=0;
  const turned=prepare(person,{open:0,followYaw:24,nod:3},{extras:true,yaw:30});
  assert.equal(turned.orbits,first.orbits);
  assert.equal(turned.contours,first.contours);
  assert.deepEqual(uploads,[]);
  const gaze=prepare(person,{open:0,target:[300,320,2900]},{extras:true});
  assert.notDeepEqual(gaze.orbits[0].offset,first.orbits[0].offset);
  assert.deepEqual(uploads,[2]);
  const speech=prepare(person,{open:45},{extras:true});
  assert.ok(speech.contours.bounds(.5).bottom>speech.contours.bounds(.5).top);
});

test("covered hair starts below the cuff for all authored hats", () => {
  const person=actors[13];
  const head=makeHead(person);
  const bare=meshBuffer();
  addHair(bare,head,person);
  const bareMinY=bounds(materialVertices(bare,"hair"))[1].min;
  for(const hat of Object.keys(hats)) {
    const mesh=meshBuffer();
    const fit=headwearFit(head,hat);
    addHair(mesh,head,{...person,hat},true);
    assertFiniteMesh(mesh);
    const minY=bounds(materialVertices(mesh,"hair"))[1].min;
    assert.ok(bareMinY<fit.shape.hairCuff,hat+" covers bare hair");
    assert.ok(minY>=fit.shape.hairCuff-.001,hat+" hides hair above its cuff");
  }
});

function assertFiniteMesh(mesh) {
  const vertices = mesh.vertices;
  const indices = mesh.indices;
  assert.ok(vertices.length > 0, "mesh has vertices");
  assert.equal(vertices.length % 7, 0, "vertices use seven floats per vertex");
  assert.ok(indices.length > 0, "mesh has indexed triangles");
  for (const value of vertices) assert.ok(Number.isFinite(value), "vertex attributes are finite");
  const count = vertices.length / 7;
  for (const index of indices) assert.ok(index < count, "index references a vertex in the buffer");
  for (let i = 6; i < vertices.length; i += 7) {
    assert.ok(Number.isInteger(vertices[i]) && vertices[i] >= 0 && vertices[i] < materials.length,
      "vertex material slot is valid");
  }
}

function materialVertices(mesh, name) {
  const material = materials.indexOf(name), found = [];
  const vertices = mesh.vertices;
  for (let i = 0; i < vertices.length; i += 7) {
    if (vertices[i + 6] === material) found.push([vertices[i], vertices[i + 1], vertices[i + 2]]);
  }
  return found;
}

function yRange(points) {
  const ys = points.map(point => point[1]);
  return Math.max(...ys) - Math.min(...ys);
}

function bounds(points) {
  assert.ok(points.length > 0, "geometry has material vertices");
  return [0, 1, 2].map(axis => ({
    min: Math.min(...points.map(point => point[axis])),
    max: Math.max(...points.map(point => point[axis])),
  }));
}

test("head sampler has a closed seam and depth follows the frontal surface", () => {
  const person = actors[0], head = makeHead(person);
  for (let v = 0.04; v <= 1; v += 0.08) {
    const first = head.point(0, v), last = head.point(1, v);
    for (let axis = 0; axis < 3; axis++) assert.ok(Math.abs(first[axis] - last[axis]) < 1e-4);
  }
  let maxDepthError = 0;
  for (let u = .34; u <= .66; u += .04) {
    for (let v = .1; v <= .95; v += .1) {
      const [x, y, z] = head.point(u, v);
      maxDepthError = Math.max(maxDepthError, Math.abs(z - head.depth(x, y)));
    }
  }
  assert.ok(maxDepthError < .03, `front depth error was ${maxDepthError}`);

  const mesh = meshBuffer();
  mesh.grid("skin", 72, 36, (u, v) => head.point(u, v));
  assertFiniteMesh(mesh);
  const stride = 73 * 7;
  for (let row = 1; row < 36; row += 4) {
    const a = row * stride, b = a + 72 * 7;
    for (let axis = 0; axis < 3; axis++) assert.ok(Math.abs(mesh.vertices[a + axis] - mesh.vertices[b + axis]) < 1e-4);
    const normalDot = mesh.vertices[a + 3] * mesh.vertices[b + 3] +
      mesh.vertices[a + 4] * mesh.vertices[b + 4] + mesh.vertices[a + 5] * mesh.vertices[b + 5];
    assert.ok(normalDot > .98, "normals agree across the wrapped seam");
  }
});

test("head, eyes, nose and jaw stay within portrait proportions", () => {
  for (const person of actors) {
    const head = makeHead(person);
    const widthRatio = head.profile(310).width / 407;
    assert.ok(widthRatio > .28 && widthRatio < .37, `${person.name} head width ratio ${widthRatio}`);
    assert.equal(head.eyes.length, 2);
    assert.ok(head.eyes[0].x < head.eyes[1].x);
    assert.ok(head.eyes.every(eye => Math.abs(eye.y - 310) < 14));
    assert.ok(head.nose.width > .65 && head.nose.width < 1.5);
    assert.ok(head.nose.length > .65 && head.nose.length < 1.5);
    assert.ok(Math.abs(head.mouth.x - 200) < 1);
    assert.ok(head.depth(head.nose.x, head.nose.y) > 145, "nose tip projects beyond the face");
  }
  const resting = makeHead(actors[0]);
  const openJaw = makeHead(actors[0], { jaw: 100 });
  const chin=resting.point(.5,1), lowered=openJaw.point(.5,1);
  assert.deepEqual(lowered,openJaw.jaw.transform(chin));
  assert.ok(lowered[1]-chin[1]>18 && lowered[1]-chin[1]<27);
  assert.ok(lowered[2]<chin[2]-10,"rotation takes the chin back as it drops");
  assert.deepEqual(openJaw.point(.5,.4),resting.point(.5,.4),"upper face stays fixed");
});

test("blink closes the eye mesh and viseme opening changes the mouth geometry", () => {
  const person = actors[0], head = makeHead(person);
  const openEye = meshBuffer();
  addEyes(openEye, head, person, { blink: 0 });
  assert.ok(materialVertices(openEye, "sclera").length > 0);
  const blink = meshBuffer();
  addEyes(blink, head, person, { blink: 1 });
  assert.equal(materialVertices(blink, "sclera").length, 0);
  assertFiniteMesh(openEye);
  assertFiniteMesh(blink);

  const closedMouth = meshBuffer(), openMouth = meshBuffer();
  addFeatures(closedMouth, head, person, { open: 0 });
  addFeatures(openMouth, head, person, { open: 82, round: 68, tongue: 28 });
  assert.ok(yRange(materialVertices(openMouth, "mouth")) > yRange(materialVertices(closedMouth, "mouth")) + 4,
    "open viseme has a taller mouth aperture");
  assertFiniteMesh(closedMouth);
  assertFiniteMesh(openMouth);
});

test("all 20 seeded variants build finite head, bust, eye, feature and hair meshes", () => {
  assert.equal(actors.length, 20);
  assert.deepEqual(actors, variants(prototypes, "2s6ur5"));
  assert.notDeepEqual(actors, variants(prototypes, "another-seed"));
  assert.ok(new Set(actors.map(person => person.identity.phase)).size >= 19);
  assert.ok(new Set(actors.map(person => person.cut || person.hair)).size >= 8);

  const mesh = meshBuffer();
  for (const person of actors) {
    mesh.clear();
    const head = makeHead(person, {});
    addBust(mesh, person);
    addHair(mesh, head, person);
    addEyes(mesh, head, person, {});
    addFeatures(mesh, head, person, {});
    assertFiniteMesh(mesh);
  }
});

test("seeded hair silhouettes rise from and extend around the head", () => {
  const curly = actors.find(person => person.cut === "curls");
  const long = actors.find(person => person.cut === "long");
  for (const person of [curly, long]) {
    const mesh = meshBuffer(), head = makeHead(person);
    addHair(mesh, head, person);
    assertFiniteMesh(mesh);
    const [x, y, z] = bounds(materialVertices(mesh, "hair"));
    assert.ok(y.min < 100, `${person.name} hair rises above the scalp`);
    assert.ok(y.max > 200, `${person.name} hair follows the head sides`);
    assert.ok(x.max - x.min > 180, `${person.name} hair wraps around the head`);
    assert.ok(z.max > z.min, `${person.name} hair has depth`);
  }
});

test("each seeded hat silhouette has a crown, band and facial depth", () => {
  const hatted = actors.filter(person => person.hat);
  assert.ok(new Set(hatted.map(person => person.hat)).size >= 5, "seed covers several hat shapes");
  for (const person of hatted) {
    const mesh = meshBuffer(), head = makeHead(person);
    addHat(mesh, head, person);
    assertFiniteMesh(mesh);
    const [hatX, hatY, hatZ] = bounds(materialVertices(mesh, "hat"));
    const seams = [];
    addHat({grid(name,n,m,sample){ seams.push(sample); }},head,person);
    const [crownSurface,band] = seams;
    for (let i=0;i<=12;i++) assert.ok(Math.hypot(...band(i/12,0).map((x,k)=>x-crownSurface(i/12,1)[k]))<.001, "continuous band");
    const [trimX,trimY]=bounds(Array.from({length:24},(_,i)=>band(i/24,1)));
    const crown = head.profile(95);
    assert.ok(hatY.min < 120, `${person.hat} rises above the head crown`);
    assert.ok(hatY.max - hatY.min > 60, `${person.hat} has crown depth in height`);
    assert.ok(hatX.min < crown.center && hatX.max > crown.center, `${person.hat} spans the head center`);
    assert.ok(hatZ.max > hatZ.min, `${person.hat} has a 3D crown`);
    assert.ok(trimX.max - trimX.min > 200, `${person.hat} band wraps around the crown`);
    assert.ok(trimY.max > hatY.min, `${person.hat} trim meets the crown`);
  }
});

test("seeded eyewear frames both eyes and bridges the nose", () => {
  const eyewear = actors.filter(person => person.glasses);
  assert.ok(new Set(eyewear.map(person => typeof person.glasses === "string" ? person.glasses : person.glasses.id)).size >= 3,
    "seed covers several frame shapes");
  for (const person of eyewear) {
    const mesh = meshBuffer(), head = makeHead(person);
    addGlasses(mesh, head, person);
    assertFiniteMesh(mesh);
    const points = materialVertices(mesh, "frame"), [x, y, z] = bounds(points);
    const [left, right] = head.eyes;
    const bridgeY = (left.y + right.y) * 0.5 + 1;
    assert.ok(x.min < left.x && x.max > right.x, `${person.glasses} frame surrounds both eyes`);
    assert.ok(x.max - x.min > right.x - left.x + 35, `${person.glasses} arms extend beyond the lenses`);
    assert.ok(points.some(point => Math.abs(point[0] - 200) < 14 && Math.abs(point[1] - bridgeY) < 6),
      `${person.glasses} has a bridge between the lenses`);
    assert.ok(z.max > head.depth(200, bridgeY) + 4, `${person.glasses} bridge clears the nose plane`);
    assert.ok(y.min < left.y && y.max > right.y, `${person.glasses} follows the eye line`);
  }
});

test("seeded bust builds a neck, closed neckline trim and broad clothing shell", () => {
  const builds = new Set();
  const representatives = actors.filter(person => {
    if (builds.has(person.build)) return false;
    builds.add(person.build);
    return true;
  });
  assert.ok(representatives.length >= 3, "seed covers multiple body builds");
  for (const person of representatives) {
    const mesh = meshBuffer();
    addBust(mesh, {...person,outfit:"plain"});
    assertFiniteMesh(mesh);
    const [, neckY] = bounds(materialVertices(mesh, "skin"));
    const [clothX, clothY] = bounds(materialVertices(mesh, "fabric"));
    const [trimX, trimY] = bounds(materialVertices(mesh, "trim"));
    assert.ok(neckY.min < 420 && neckY.max > 520, `${person.build} neck reaches the head and neckline`);
    assert.ok(clothY.min > 500 && clothY.max > 720, `${person.build} clothing runs from collar to shoulders`);
    assert.ok(clothX.max - clothX.min > 500, `${person.build} clothing forms a broad shoulder shell`);
    assert.ok(trimY.min > 500 && trimY.max < 650, `${person.build} neckline trim stays at the collar`);
    assert.ok(trimX.max - trimX.min > 150, `${person.build} collar trim wraps the neck`);
  }
});

test("mouth seal removes visible teeth and tongue across a seeded cast", () => {
  const mesh=meshBuffer();
  for(const person of actors) {
    for(const seal of [0,100]) {
      const pose={open:84,jaw:63,smile:40,tongue:55,teeth:88,seal};
      const head=makeHead(person,pose);
      mesh.clear();
      addFeatures(mesh,head,person,pose);
      for(const name of ["teeth","tongue"]) {
        const points=materialVertices(mesh,name);
        assert.equal(points.length>0,seal===0);
        if(!seal) assert.ok(points.some(([x,y,z])=>z<head.depth(x,y)), name+" stays inset");
      }
    }
  }
});
