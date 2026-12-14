import test from "node:test";
import assert from "node:assert/strict";
import { buildHeight } from "./render/svg/portrait-height.js";

const person = {
  gender: "male",
  identity: {spacing: 0, eyeY: 0, eyeSkew: 0, eyeWidth: 1, noseX: 0, noseY: 0,
    noseWidth: 1, mouthY: 0, mouthWidth: 1, jawWidth: 1},
  face: {fatness: .48, eye: {size: .92}, nose: {id: "nose1", size: .9}},
};
const style = {eyes: 1, mouth: 1, jaw: 1, nose: 1};
const eyes = [{x: 140, y: 310}, {x: 260, y: 310}];
const nose = {x: 200, y: 370};
const mouth = {x: 200, y: 436};
const at = (data, size, x, y) => data[Math.round((y - 60) * size / 480) * size + Math.round((x + 40) * size / 480)];

test("height map is deterministic, finite, and sized as requested", () => {
  const first = buildHeight({person, style, eyes, nose, mouth, size: 96});
  const second = buildHeight({person, style, eyes, nose, mouth, size: 96});
  assert.ok(first instanceof Float32Array);
  assert.equal(first.length, 96 * 96);
  assert.deepEqual(first, second);
  assert.ok(first.every(Number.isFinite));
  const output = new Float32Array(96 * 96).fill(NaN);
  assert.equal(buildHeight({person, style, eyes, nose, mouth, size: 96, output}), output);
  assert.deepEqual(output, first);
  const pose = {jaw: 70, blink: .8};
  buildHeight({person, style, eyes, nose, mouth, size: 96, output}, pose);
  assert.deepEqual(output, buildHeight({person, style, eyes, nose, mouth, size: 96}, pose));
  assert.throws(() => buildHeight({person, style, eyes, nose, mouth, size: 0}), RangeError);
});

test("facial landmarks form distinct relief over the skull volume", () => {
  const field = buildHeight({person, style, eyes, nose, mouth, size: 480});
  assert.ok(at(field, 480, 200, 373) > at(field, 480, 200, 390));
  assert.ok(at(field, 480, 140, 278) > at(field, 480, 140, 310));
  assert.ok(at(field, 480, 140, 310) < at(field, 480, 140, 350));
  assert.ok(at(field, 480, 200, 481) > at(field, 480, 200, 500));
});

test("identity and pose alter the relief around their moving features", () => {
  const base = buildHeight({person, style, eyes, nose, mouth, size: 128});
  const distinct = {...person, identity: {...person.identity, noseWidth: 1.15, eyeY: 7}, face: {...person.face, fatness: .72}};
  const identityField = buildHeight({person: distinct, style, eyes: eyes.map(e => ({...e, y:e.y+7})), nose, mouth, size: 128});
  assert.notDeepEqual(base, identityField);
  const posed = buildHeight({person, style, eyes, nose, mouth, size: 128}, {jaw: 70, open: 80, smile: 28, brow: 35, round: 85, blink: .8});
  assert.notDeepEqual(base, posed);
  const mouthIndex = Math.round((440 - 60) * 128 / 480) * 128 + Math.round((200 + 40) * 128 / 480);
  assert.notEqual(base[mouthIndex], posed[mouthIndex]);
});

test("same head-space samples agree across resolutions", () => {
  const small = buildHeight({person, style, eyes, nose, mouth, size: 64});
  const large = buildHeight({person, style, eyes, nose, mouth, size: 128});
  for (const [x, y] of [[200, 300], [200, 375], [140, 307.5], [260, 360]]) {
    assert.ok(Math.abs(at(small, 64, x, y) - at(large, 128, x, y)) < .0001);
  }
});
