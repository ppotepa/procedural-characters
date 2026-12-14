import test from "node:test";
import assert from "node:assert/strict";
import {normalizeIdle, profiles, channels} from "./core/animation/idle-profiles.js";

test("the six idle presets retain independent motion channels", () => {
  const values = {
    full:     [[1,1,1,1,1,1,1,1,1],1,false],
    noBreath: [[1,1,1,1,1,1,0,0,1],1,false],
    retro:    [[1,.55,1,0,0,0,0,0,0],2,true],
    turns:    [[1,0,1,0,0,0,0,0,0],2,true],
    eyes:     [[1,0,0,0,0,0,0,0,0],1,true],
    still:    [[0,0,0,0,0,0,0,0,0],1,false],
  };
  assert.deepEqual(Object.keys(channels), ["blink","eyes","turn","tilt","nod","brow","breath","echo","hair"]);
  assert.deepEqual(Object.keys(profiles), Object.keys(values));
  for (const [preset, [weights, spacing, snap]] of Object.entries(values)) {
    const profile = normalizeIdle(preset);
    assert.deepEqual(profile, {version:1, preset, weights:Object.fromEntries(Object.keys(channels)
      .map((key,i) => [key,weights[i]])), spacing, snap});
    assert.equal(normalizeIdle({preset}), profile);
    assert.equal(normalizeIdle(profile), profile);
    assert.equal(normalizeIdle(JSON.parse(JSON.stringify(profile))), profile);
  }
  assert.equal(normalizeIdle(), normalizeIdle("full"));
});

test("partial overrides survive serialization without sharing mutable state", () => {
  const input = {preset:"retro", weights:{breath:.15}, spacing:3, snap:false};
  const profile = normalizeIdle(input);
  input.weights.breath = 1;
  assert.equal(profile.weights.breath, .15);
  assert.equal(profile.weights.echo, 0);
  assert.equal(profile.weights.eyes, .55);
  assert.equal(profile.spacing, 3);
  assert.equal(profile.snap, false);
  assert.throws(() => {profile.weights.eyes = 1}, TypeError);
  assert.throws(() => {profile.preset = "still"}, TypeError);
  assert.equal(normalizeIdle("retro").weights.breath, 0);
  assert.equal(normalizeIdle(profile), profile);
  assert.deepEqual(normalizeIdle(JSON.parse(JSON.stringify(profile))), profile);
});

test("unknown keys, invalid types and non-finite gains never leak into a profile", () => {
  for (const preset of [null, 42, true, "unknown", "toString", "__proto__", ["eyes"]])
    assert.equal(normalizeIdle({preset}), normalizeIdle("full"));
  const value = normalizeIdle({preset:"retro", spacing:4, snap:0,
    weights:{breath:4, turn:-1, eyes:NaN, hair:Infinity, nod:"1", extra:1}});
  assert.deepEqual(value, {...normalizeIdle("retro"),
    weights:{...normalizeIdle("retro").weights, breath:1, turn:0}});
});
