import test from "node:test";
import assert from "node:assert/strict";
import { variants } from "./core/character/portrait-cast.js";
import faces from "./core/character/npc-faces.json" with { type: "json" };

const cast = [
  { name: "Marek", gender: "male", hair: "crop", hairColor: "#735337", skin: "#eab98f", top: "#48667b", face: faces[0] },
  { name: "Marta", gender: "female", hair: "bob", hairColor: "#302320", skin: "#f6d2b4", top: "#873f43", face: faces[1] },
  { name: "Robert", gender: "male", hair: "buzz", hairColor: "#222020", skin: "#b8764a", top: "#646d43", face: faces[2] },
  { name: "Ania", gender: "female", hair: "ponytail", hairColor: "#8b432d", skin: "#d69a6b", top: "#77598c", face: faces[3] },
];

test("seed produces a reproducible balanced cast with 20 distinct natural iris colors", () => {
  const first = variants(cast, "painted-2006");
  const second = variants(cast, "painted-2006");
  assert.deepEqual(first, second);
  assert.equal(first.length, 20);
  assert.equal(new Set(first.map(({ name }) => name)).size, 20);
  assert.equal(first.filter(({ gender }) => gender === "male").length, 10);
  assert.equal(first.filter(({ gender }) => gender === "female").length, 10);
  assert.equal(new Set(first.map(({ irisColor }) => irisColor)).size, 20);
  assert.ok(first.every(({ irisColor }) => /^#[0-9a-f]{6}$/.test(irisColor)));
});

test("results have visible source variation and plausible pinned face scales", () => {
  const result = variants(cast, "variation-check");
  assert.ok(new Set(result.map(({ face }) => face.head.id)).size >= 3);
  assert.ok(new Set(result.map(person => person.cut ?? person.hair)).size === 10);
  assert.ok(new Set(result.map(p => [p.cut ?? p.hair,p.face.head.id,p.face.nose.id,p.skin].join("/"))).size >= 15);
  assert.notDeepEqual(result, variants(cast, "different"));
  assert.ok(result.every(({ face }) => face.eye.size >= 0.82 && face.eye.size <= 1.02));
  assert.ok(result.every(({ face }) => face.nose.size >= 0.72 && face.nose.size <= 1.08));
});

test("inputs remain unchanged and returned objects do not share mutable face data", () => {
  const before = structuredClone(cast);
  const result = variants(cast, "immutable");
  assert.deepEqual(cast, before);
  assert.throws(()=>{result[0].face.eye.size = 0.9;}, TypeError);
  assert.throws(()=>{result[0].face.eye.id = "changed";}, TypeError);
  assert.ok(cast.every(p=>p.face.eye!==result[0].face.eye));
  assert.deepEqual(cast, before);
  assert.notEqual(result[0].face, result[2].face);
});

test("rejects empty seed and missing gender pool", () => {
  assert.throws(() => variants(cast, " "), TypeError);
  assert.throws(() => variants(cast.filter(({ gender }) => gender === "male"), "seed"), TypeError);
});

test("every gallery covers the available silhouettes and clothing without a repeated uniform", () => {
  for (const seed of ["fqpwre", "Łódź 2006", "jesień", "1", "2", "3"]) {
    const people = variants(cast,seed);
    const count = key => new Set(people.map(person => person[key]).filter(Boolean)).size;
    assert.equal(count("hat"),6);
    assert.equal(people.filter(p=>p.hat).length,6);
    assert.equal(count("outfit"),8);
    assert.equal(count("beard"),3);
    assert.equal(count("glasses"),3);
    assert.equal(new Set(people.map(p => p.cut ?? p.hair)).size,10);
    assert.equal(new Set(people.map(p => p.outfit + p.top)).size,20);
  }
});
