import test from "node:test";
import assert from "node:assert/strict";
import { identityFor, idleAt, perform } from "./core/animation/portrait-identity.js";

test("identity is stable per actor key and frozen", () => {
  const a = identityFor("painted:npc:marek");
  assert.deepEqual(identityFor("painted:npc:marek"), a);
  assert.notDeepEqual(identityFor("painted:npc:marta"), a);
  assert.ok(Object.isFrozen(a));
});

test("identity traits stay in their requested ranges across many actors", () => {
  const bounds = {
    spacing: [-9, 9], eyeY: [-8, 8], eyeSkew: [-3, 3], eyeWidth: [.86, 1.12],
    lidSkew: [-8, 8], noseY: [-6, 6], noseX: [-3, 3], noseWidth: [.85, 1.16],
    mouthY: [-7, 6], mouthWidth: [.82, 1.19], jawWidth: [.93, 1.07], smile: [-22, 22],
    lids: [-20, 15], brow: [-16, 16], asym: [-16, 16], corner: [-20, 20], phase: [0, 1],
  };
  const sample = Array.from({ length: 250 }, (_, i) => identityFor(`actor-${i}`));
  for (const identity of sample) {
    assert.deepEqual(Object.keys(identity), Object.keys(bounds));
    for (const [key, [min, max]] of Object.entries(bounds)) assert.ok(identity[key] >= min && identity[key] <= max, `${key}=${identity[key]}`);
  }
  for (const key of ["spacing", "eyeWidth", "noseWidth", "mouthWidth", "smile", "brow"]) {
    assert.ok(new Set(sample.map((item) => item[key])).size > 200, `${key} should vary continuously`);
  }
});

test("idle animation is repeatable, finite and bounded in rig units", () => {
  const identity = identityFor("npc-17");
  const bounds = { blink:[0,1], gaze:[-30,30], vertical:[-30,30], tilt:[-12,12], nod:[-3,3], brow:[-5,5], breath:[-3,3] };
  for (const elapsed of [0, 180, 1200, 2850, 4380, 11000, 89500]) {
    const pose = idleAt(identity, elapsed);
    assert.deepEqual(idleAt(identity, elapsed), pose);
    assert.deepEqual(Object.keys(pose), Object.keys(bounds));
    for (const [key, [min, max]] of Object.entries(bounds)) assert.ok(Number.isFinite(pose[key]) && pose[key] >= min && pose[key] <= max);
  }
});

test("idle timing varies with the actor while breathing and blinks remain natural", () => {
  const first = identityFor("actor-a");
  const second = identityFor("actor-b");
  const samples = Array.from({ length: 120 }, (_, i) => idleAt(first, i * 100));
  assert.ok(samples.some(({ blink }) => blink > 0));
  assert.ok(new Set(samples.map(({ breath }) => breath)).size > 100);
  assert.notDeepEqual(idleAt(first, 5100), idleAt(second, 5100));
  assert.ok(samples.filter(({ gaze }) => Math.abs(gaze) > 15).length < 20);
});

test("rejects missing actor keys and invalid idle timestamps", () => {
  assert.throws(() => identityFor(" "), TypeError);
  assert.throws(() => idleAt({}, NaN), TypeError);
});

test("resting features and idle motion never displace speech targets", () => {
  const identity = identityFor("Marta");
  const closed = {open:0, jaw:0, seal:100, smile:35, round:0};
  const rest = perform({...closed},identity);
  assert.equal(rest.smile,35 + identity.smile);
  assert.equal(rest.cornerL,-rest.cornerR);
  assert.equal(rest.blink,0);
  for (const time of [0,670,2125,3200,8800]) {
    const sample = perform({...closed},identity,time,{mode:"speech"});
    assert.deepEqual([sample.open,sample.jaw,sample.seal,sample.round],[0,0,100,0]);
    assert.equal(sample.smile,rest.smile);
    assert.deepEqual(sample,perform({...closed},identity,time,{mode:"speech"}));
  }
});

test("expression strength and motion are independently adjustable", () => {
  const id = identityFor("Robert");
  const frozen = perform({smile:10},id,1000,{expression:0,motion:0});
  assert.equal(frozen.smile,10);
  assert.equal(frozen.blink,0);
  assert.equal(frozen.breath,undefined);
  const moving = perform({smile:10},id,1000,{expression:0});
  assert.equal(moving.smile,10);
  assert.notEqual(moving.breath,0);
});
