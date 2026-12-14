import test from "node:test";
import assert from "node:assert/strict";
import { FIELDS, PRESETS, validateStyle } from "./render/portrait-styles.js";
import { styleFields } from "./editor/style-fields.js";

test("the four named presets are complete, distinct, and valid", () => {
  assert.deepEqual(Object.keys(PRESETS), ["classic", "editorial", "painted", "natural"]);
  const styles = Object.values(PRESETS).map(validateStyle);
  assert.equal(new Set(styles.map((style) => JSON.stringify(style))).size, 4);
  assert.deepEqual(FIELDS.map(([key]) => key), [
    "outline", "eyes", "mouth", "blush", "creases", "shadow", "saturation", "contrast", "grain",
    "jaw", "nose", "eyelid", "lips", "hairDetail",
  ]);
  assert.deepEqual(
    styleFields.slice(FIELDS.length-5,FIELDS.length).map(([, , min, max, step]) => [min, max, step]),
    [[0.85, 1.15, 0.01], [0.8, 1.2, 0.01], [0, 1, 0.01], [0, 1, 0.01], [0, 1, 0.01]],
  );
  assert.deepEqual(
    [PRESETS.painted.jaw, PRESETS.painted.nose, PRESETS.painted.eyelid, PRESETS.painted.lips, PRESETS.painted.hairDetail],
    [0.94, 1.08, 0.7, 0.75, 0.85],
  );
  assert.deepEqual(
    [PRESETS.editorial.jaw, PRESETS.editorial.nose, PRESETS.editorial.eyelid, PRESETS.editorial.lips, PRESETS.editorial.hairDetail],
    [1.12, 0.87, 0.45, 0.5, 0.5],
  );
});

test("natural materials validate independently and retain the Wierzbin proportions", () => {
  const {natural,painted} = PRESETS;
  for (const key of ["eyes","mouth","nose","jaw"]) assert.equal(natural[key], painted[key]);
  for (const key of ["skinDetail","eyeDetail","strands"]) {
    assert.equal(painted[key],0);
    assert(natural[key] > 0);
    for (const invalid of [-.01,1.01,NaN,"1"]) assert.throws(() => validateStyle({...natural,[key]:invalid}));
  }
});

test("validation returns a fresh normalized style", () => {
  const input = { ...PRESETS.classic, ink: "#ABCDEF" };
  const result = validateStyle(input);
  assert.notEqual(result, input);
  assert.equal(result.ink, "#abcdef");
  assert.deepEqual(result, { ...input, ink: "#abcdef" });
});

test("validation rejects missing, additional, non-finite, and out-of-range values", () => {
  for (const key of Object.keys(PRESETS.classic)) {
    const incomplete = { ...PRESETS.classic };
    delete incomplete[key];
    assert.throws(() => validateStyle(incomplete), TypeError);
  }
  assert.throws(() => validateStyle(null), TypeError);
  assert.throws(() => validateStyle({ ...PRESETS.classic, grain: undefined }), TypeError);
  assert.throws(() => validateStyle({ ...PRESETS.classic, extra: true }), TypeError);
  assert.throws(() => validateStyle({ ...PRESETS.classic, eyes: Infinity }), RangeError);
  assert.throws(() => validateStyle({ ...PRESETS.classic, creases: -0.1 }), RangeError);
  for (const relief of ["paint","surface","cast"]) {
    assert.equal(validateStyle({...PRESETS.painted, relief}).relief, relief);
  }
  assert.throws(() => validateStyle({...PRESETS.painted, relief:"unknown"}), TypeError);
  assert.equal(validateStyle({...PRESETS.painted, outlines:false}).outlines, false);
  assert.throws(() => validateStyle({...PRESETS.painted, outlines:"false"}), TypeError);
  assert.throws(() => validateStyle({ ...PRESETS.classic, ink: "red" }), TypeError);
  assert.throws(() => validateStyle({ ...PRESETS.classic, eyeShape: "round" }), TypeError);
});

test("lighting parameters must be complete, known and in range", () => {
  const {light,...base} = PRESETS.painted;
  for (const invalid of [null, {}, {...light,direction:1.2}, {...light,power:NaN},
      {...light,extra:1}, {...light,fill:-.01}, {...light,sheen:"0.5"}]) {
    assert.throws(() => validateStyle({...base,light:invalid}));
  }
  assert.notEqual(validateStyle(PRESETS.painted).light,light);
});
