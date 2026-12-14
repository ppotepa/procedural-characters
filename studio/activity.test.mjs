import test from "node:test";
import assert from "node:assert/strict";
import { applyActivity, applyViseme, phraseTimeline, VISEMES } from "./core/animation/activity.js";

const labels = (text, language = "PL") => phraseTimeline(text, false, language).cues.map(({ label, text: span }) => [label, span.toLowerCase()]);

test("exports the complete named viseme set", () => {
  assert.deepEqual(Object.keys(VISEMES), [
    "REST", "CLOSED", "BITE", "OPEN", "WIDE", "NARROW", "ROUND", "PUCKER", "HUSH", "TEETH", "TONGUE", "BREATH",
  ]);
});

test("groups Polish and English spelling with language-aware articulation", () => {
  assert.ok(labels("sz cz rz dż ch").some(([label, span]) => label === "HUSH" && span === "sz"));
  assert.ok(labels("Maybe", "EN").some(([label, span]) => label === "ROUND" && span === "w") === false);
  assert.ok(labels("We", "EN").some(([label, span]) => label === "ROUND" && span === "w"));
  assert.ok(labels("Woda", "PL").some(([label, span]) => label === "BITE" && span === "w"));
  assert.ok(labels("Five", "EN").some(([label, span]) => label === "BITE" && span === "f"));
  assert.ok(labels("Maybe", "EN").some(([label, span]) => label === "CLOSED" && span === "b"));
  assert.ok(labels("lato", "PL").some(([label, span]) => label === "TONGUE" && span === "l"));
  assert.ok(labels("n", "PL").some(([label, span]) => label === "TONGUE" && span === "n"));
});

test("coalesces repeated punctuation and matches ellipsis timing", () => {
  const dots = phraseTimeline("Może...", false, "PL");
  const glyph = phraseTimeline("Może…", false, "PL");
  assert.equal(dots.duration, glyph.duration);
  assert.equal(dots.cues.filter(({ sentenceEnd }) => sentenceEnd).length, 1);
  assert.equal(dots.cues.filter(({ sentenceEnd }) => sentenceEnd)[0].text, "...");
});

test("empty text settles at rest and one pass does not loop", () => {
  const empty = phraseTimeline("  ", false);
  assert.ok(empty.duration > 0);
  assert.equal(empty.cues.at(-1).label, "REST");
  const timeline = phraseTimeline("Może.", false);
  const pose = {};
  const end = applyActivity(pose, "speech", timeline, timeline.duration * 3);
  assert.equal(end, 1);
  assert.ok(pose.open < 1);
});

test("closed M/B/P lips seal fully at any nonzero articulation gain", () => {
  const timeline = phraseTimeline("Mamo", false);
  const cue = timeline.cues.find(({ text }) => text === "M");
  for (const articulation of [1, 15, 60, 100]) {
    const pose = { smile: 72 };
    applyActivity(pose, "speech", timeline, cue.start + 1, articulation);
    assert.equal(pose.open, 0);
    assert.equal(pose.jaw, 0);
    assert.equal(pose.seal, 100);
    assert.equal(pose.smile, 72);
  }
});

test("static visemes preserve smile and clamp every facial channel", () => {
  const pose = { smile: -42 };
  applyViseme(pose, "OPEN", 60);
  assert.equal(pose.smile, -42);
  assert.equal(pose.open, 52.8);
  applyViseme(pose, "CLOSED", 0);
  assert.equal(pose.open, 0);
  assert.equal(pose.seal, 100);
  assert.ok(pose.round >= -25 && pose.round <= 100);
});

test("sampling is repeatable when seeking at 30 and 60 fps", () => {
  const timeline = phraseTimeline("Mamo, mam pomysł… może jutro?", false, "PL");
  const sample = (ms) => {
    const pose = { smile: 35, gaze: 0, nod: 0, cheek: 0, brow: 0 };
    const progress = applyActivity(pose, "speech", timeline, ms, 75, 80, 2);
    return { pose, progress };
  };
  const atThirty = Array.from({ length: 60 }, (_, i) => sample(i * 1000 / 30));
  const atSixty = Array.from({ length: 120 }, (_, i) => sample(i * 1000 / 60));
  assert.deepEqual(atThirty[30], atSixty[60]);
  assert.ok(atThirty.every(({ progress }) => progress >= 0 && progress <= 1));
});

test("phrase gestures vary by actor and remain occasional", () => {
  const timeline = phraseTimeline("Ala ma kota i psa, ale jest cicho.");
  const frame = (ms, actorIndex) => {
    const pose = { gaze: 0, nod: 0, cheek: 0, brow: 0 };
    applyActivity(pose, "speech", timeline, ms, 100, 100, actorIndex);
    return pose;
  };
  const boundary = timeline.cues.find(({ boundary, sentenceEnd }) => boundary && sentenceEnd);
  const actorA = frame(boundary.start + boundary.ms / 2, 0);
  const actorB = frame(boundary.start + boundary.ms / 2, 1);
  assert.notDeepEqual(actorA, actorB);
  assert.ok(Math.abs(actorA.nod) <= 5 && Math.abs(actorA.cheek) <= 11);
  assert.equal(frame(100, 0).nod, 0);
});

test("typing remains mouth-silent and applies transient gaze motion", () => {
  const timeline = phraseTimeline("Mamo pomysł", true);
  const pose = { gaze: 0, open: 75, seal: 0, smile: 22 };
  applyActivity(pose, "typing", timeline, 160, 100);
  assert.equal(pose.open, 0);
  assert.equal(pose.seal, 0);
  assert.equal(pose.smile, 22);
  assert.notEqual(pose.gaze, 0);
});

test("cue boundaries stay continuous and keep the text clock in sync for every actor", () => {
  const timeline = phraseTimeline("Ala, szafa… Może BOB?");
  assert.equal(timeline.cues.map(c => c.text).join(""),"Ala, szafa… Może BOB?");
  for (const actor of [0,1,2,3]) {
    const sample = time => {
      const pose = {smile:55,open:12};
      const progress = applyActivity(pose,"speech",timeline,time,80,65,actor);
      assert.equal(progress,time / timeline.duration);
      return pose;
    };
    for (const cue of timeline.cues.slice(1)) {
      const a = sample(cue.start - .01), b = sample(cue.start + .01);
      for (const key of ["open","jaw","round","seal","bite","spread","tongue"]) {
        assert.ok(Math.abs(a[key]-b[key]) < .2, cue.text + " " + key);
      }
    }
    const last = sample(timeline.duration);
    assert.equal(last.open,12);
    assert.equal(last.smile,55);
  }
});

test("M, B and P seal between vowels, including at low gain", () => {
  const timeline = phraseTimeline("ama aba apa");
  for (const c of timeline.cues.filter(c => c.label === "CLOSED")) {
    for (const gain of [5,60,100]) {
      const pose = {open:60,smile:-40};
      applyActivity(pose,"speech",timeline,c.start + c.ms / 2,gain);
      assert.deepEqual([pose.open,pose.jaw,pose.seal,pose.smile],[0,0,100,-40]);
    }
  }
});
