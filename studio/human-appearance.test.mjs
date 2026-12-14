import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { actors } from "./core/character/portrait-people.js";
import { variants, personById } from "./core/character/portrait-cast.js";
import { resolvePerson } from "./core/character/human-appearance.js";

test("reference casts retain all face, identity and wardrobe draws", () => {
  // Captured before extracting the shared input. Exclude new descriptor fields.
  for (const [seed, digest] of [
    ["2s6ur5","cd4d089538e932a9e19b4a88bec4271f973f9f2ce25f0f1ca7b0a56acd457068"],
    ["Wierzbin","4d8495147915116dc05ea65a483308da9a334b46a118be3091240f853f7f8228"],
  ]) {
    const traits = variants(actors, seed).map(p => [
      p.gender,p.identity,p.face,p.skin,p.build,p.hair,p.cut,p.hairColor,p.hat,
      p.hatColor,p.glasses,p.beard,p.irisColor,p.outfit,p.top,p.accent,
    ]);
    assert.equal(createHash("sha256").update(JSON.stringify(traits)).digest("hex"), digest);
  }
});

test("actor keys survive localization, prototype reordering and sorted JSON replay", () => {
  const localized = actors.map(p => ({...p, name:"Renamed"})).reverse();
  const cast = variants(actors, "Łódź");
  assert.deepEqual(variants(localized, "Łódź"), cast);
  const replay = JSON.parse(JSON.stringify(cast)).reverse();
  assert.equal(new Set(cast.map(p => p.id)).size, cast.length);
  for (const person of cast) {
    assert.deepEqual(personById(replay, person.id), person);
    assert.deepEqual(resolvePerson(personById(replay, person.id)), person);
  }
  assert.equal(personById(replay, "unknown"), undefined);
});

test("resolved people own deeply frozen JSON snapshots and named appearance traits", () => {
  function checkFrozen(obj) {
    if (!obj || typeof obj !== "object") return;
    assert.ok(Object.isFrozen(obj));
    Object.values(obj).forEach(checkFrozen);
  }
  const sources = structuredClone(actors);
  const cast = variants(sources, "winter");
  for (const p of [...actors, ...cast]) {
    checkFrozen(p);
    assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
    const a = p.appearance;
    assert.equal(a.cut, p.cut ?? p.hair);
    assert.equal(a.freckles, p.face.miscLine.id === "freckles1");
    assert.ok([-1,1].includes(a.partSide));
    assert.ok(a.hairPhase >= 0 && a.hairPhase < 2*Math.PI);
    for (const key of ["hat","beard","glasses"]) assert.equal(a[key], p[key] ?? null);
  }
  for (const source of sources) source.face.eye.id = "changed";
  assert.ok(cast.every(p => p.face.eye.id !== "changed"));
});

test("editing appearance leaves anatomy, identity and hair direction intact", () => {
  const original = variants(actors, "autumn")[4];
  const changed = resolvePerson({...original, hat:"cap", outfit:"zip", cut:"bob", name:"Other"});
  assert.equal(changed.appearance.cut, "bob");
  assert.equal(changed.appearance.hat, "cap");
  assert.equal(changed.appearance.outfit, "zip");
  for (const key of ["identity","anatomy","id","actorIndex"]) assert.deepEqual(changed[key], original[key]);
  for (const key of ["partSide","hairPhase"]) assert.equal(changed.appearance[key], original.appearance[key]);
});
