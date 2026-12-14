import assert from "node:assert/strict";
import test from "node:test";
import { identityFor } from "./core/animation/portrait-identity.js";
import {
  DEFAULT_RELATION, DEFAULT_SETTINGS, emotionalPose, moods, reactions,
} from "./core/animation/portrait-performance.js";

test("exports the lab's mood and reaction choices", () => {
  assert.deepEqual(Object.keys(moods), [
    "Spokój", "Radość", "Przygnębienie", "Napięcie", "Nieufność", "Ciepło", "Złość", "Zakłopotanie", "Zmęczenie",
  ]);
  assert.deepEqual(Object.keys(reactions), [
    "Powitanie", "Śmiech", "Ulga", "Zaciekawienie", "Niedowierzanie", "Zaskoczenie", "Troska", "Smutek",
    "Irytacja", "Niechęć", "Wstyd", "Wycofanie", "Uprzejmy uśmiech", "Gorzka radość",
  ]);
});

test("omitted inputs use the lab slider and relation defaults", () => {
  assert.equal(DEFAULT_SETTINGS.mood, "Spokój");
  assert.deepEqual(DEFAULT_RELATION, {trust:55, close:50, mask:10});
  assert.deepEqual(emotionalPose(), emotionalPose(DEFAULT_SETTINGS, DEFAULT_RELATION, "Powitanie", null));
  assert.equal(emotionalPose().tension, 12);
  assert.equal(emotionalPose().teeth, 75);
});

test("reaction tempo belongs to the identity and still reaches a shared rest and peak", () => {
  const sample = (name,time) => emotionalPose({}, {}, "Zaskoczenie", time, identityFor(name));
  assert.deepEqual(sample("Ania",130),sample("Ania",130));
  assert.notDeepEqual(sample("Ania",130),sample("Marta",130));
  assert.deepEqual(sample("Ania",500),sample("Marta",500));
  assert.deepEqual(sample("Ania",1570),sample("Marta",null));
});

test("null and the start time apply no reaction, while Infinity holds full strength", () => {
  const baseline = emotionalPose({}, {}, "Zaskoczenie", null);
  assert.deepEqual(emotionalPose({}, {}, "Zaskoczenie", 0), baseline);
  assert.ok(emotionalPose({}, {}, "Zaskoczenie", Infinity).open > baseline.open);
  assert.ok(emotionalPose({}, {}, "Zaskoczenie", Infinity).lids > baseline.lids);
});

test("eyes respond before the mouth and the pose returns to baseline after the envelope", () => {
  const baseline = emotionalPose({}, {}, "Zaskoczenie", null);
  const early = emotionalPose({}, {}, "Zaskoczenie", 60);
  const first = emotionalPose({}, {}, "Zaskoczenie", 15);
  assert.ok(first.lids > baseline.lids);
  assert.equal(first.open, baseline.open);
  assert.ok(early.lids > baseline.lids);
  assert.ok(early.open > baseline.open);
  assert.ok(early.lids - baseline.lids > early.open - baseline.open);
  const end = DEFAULT_SETTINGS.onset + DEFAULT_SETTINGS.holdMs + DEFAULT_SETTINGS.release;
  assert.deepEqual(emotionalPose({}, {}, "Zaskoczenie", end), baseline);
  assert.deepEqual(emotionalPose({}, {}, "Zaskoczenie", end + 100), baseline);
  const fast = {...DEFAULT_SETTINGS, release:100};
  const last = emotionalPose(fast, {}, "Zaskoczenie", fast.onset + fast.holdMs + fast.release - 1);
  assert.ok(Math.abs(last.open - baseline.open) < .05);
});

test("full reaction strength uses intensity, trust, masking and expression gain", () => {
  const held = emotionalPose({}, {}, "Zaskoczenie", Infinity);
  const openAccent = .85 * (.65 + 55 * .005) * 62;
  const gain = 70 / 70 * (1 - 10 / 115);
  assert.ok(Math.abs(held.open - openAccent * gain) < 1e-10);
});

test("mood and relationship context affect the pose without mutating inputs", () => {
  const settings = {mood:"Radość", express:70, energy:85, stress:20};
  const relation = {trust:80, close:90, mask:0};
  const settingsBefore = {...settings};
  const relationBefore = {...relation};
  const pose = emotionalPose(settings, relation, "Powitanie", null);
  assert.ok(pose.smile > 30);
  assert.ok(pose.lids > 0);
  assert.ok(pose.gaze < 0);
  assert.deepEqual(settings, settingsBefore);
  assert.deepEqual(relation, relationBefore);
});
