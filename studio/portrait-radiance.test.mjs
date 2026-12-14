import test from "node:test";
import assert from "node:assert/strict";
import { shadeHeight } from "./render/svg/portrait-radiance.js";

const baseLight = {
  power: .8, direction: .55, elevation: .25, softness: .25,
  fill: .3, warmth: 0, exposure: 0, rim: .15, contact: .8, sheen: .15,
};

function render(height, size, overrides = {}, skin = "#b67b61") {
  const pixels = new Uint8ClampedArray(size * size * 4);
  return shadeHeight({
    height, size, skin, light: { ...baseLight, ...overrides.light },
    nose: overrides.nose ?? { x: 200, y: 300 }, cast: overrides.cast ?? false,
    tilt: overrides.tilt ?? 0, material: overrides.material ?? 0,
    eyes: overrides.eyes ?? [{ x: 158, y: 272 }, { x: 242, y: 272 }], phase: overrides.phase ?? 0,
  }, pixels);
}

function dome(size, fn = (x, y) => 38 * Math.exp(-((x * x) / 16000 + (y * y) / 26000))) {
  const field = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const px = (x - (size - 1) / 2) * 480 / size;
    const py = (y - (size - 1) / 2) * 480 / size;
    field[y * size + x] = fn(px, py);
  }
  return field;
}

test("mirrored keys mirror relief shading", () => {
  const size = 49;
  const height = dome(size);
  const left = render(height, size, { light: { direction: -.55 } });
  const right = render(height, size, { light: { direction: .55 } });
  let total = 0, count = 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const a = (y * size + x) * 4, b = (y * size + size - 1 - x) * 4;
    for (let channel = 0; channel < 3; channel++) {
      total += Math.abs(left[a + channel] - right[b + channel]); count++;
    }
  }
  assert.ok(total / count < 1.5, `mean mirrored channel delta was ${total / count}`);
});

test("localized nose visibility adds cast shading", () => {
  const size = 128;
  const height = dome(size, (x, y) => 16 * Math.exp(-((x * x) / 12000 + (y * y) / 24000)) +
    48 * Math.exp(-((x * x) / 80 + ((y + 3) ** 2) / 120)));
  const plain = render(height, size, { light: { direction: -.8, elevation: .2 }, cast: false });
  const blocked = render(height, size, { light: { direction: -.8, elevation: .2 }, cast: true });
  let difference = 0;
  for (let i = 0; i < plain.length; i += 4) difference += Math.abs(plain[i] - blocked[i]);
  assert.ok(difference > 10, "nose visibility should change nearby skin pixels");
  assert.ok(difference < size * size * 5, "visibility should stay localized");
});

test("output is deterministic, opaque, and bounded for dark and light skin", () => {
  const size = 32, height = dome(size);
  for (const skin of ["#301c18", "#f3d9bd"]) {
    const a = render(height, size, { light: { warmth: .8, exposure: .3, sheen: .6 } }, skin);
    const b = render(height, size, { light: { warmth: .8, exposure: .3, sheen: .6 } }, skin);
    assert.deepEqual(a, b);
    for (let i = 0; i < a.length; i += 4) {
      assert.equal(a[i + 3], 255);
      assert.ok(a[i] <= 255 && a[i + 1] <= 255 && a[i + 2] <= 255);
    }
  }
});

test("zero power preserves the exact skin swatch", () => {
  const size = 16, pixels = new Uint8ClampedArray(size * size * 4);
  const result = shadeHeight({ height: dome(size), size, skin: "#73513a", light: { ...baseLight, power: 0,
    warmth: 1, exposure: 1 }, nose: { x: 200, y: 300 }, cast: true,
    material:1, eyes:[{ x:158, y:272 }, { x:242, y:272 }], phase:.7 }, pixels);
  for (let i = 0; i < result.length; i += 4) assert.deepEqual([...result.slice(i, i + 4)], [115, 81, 58, 255]);
});

test("zero material preserves the original shaded pixels exactly", () => {
  const size = 48, height = dome(size), pixels = new Uint8ClampedArray(size * size * 4);
  const args = { height, size, skin:"#b67b61", light:baseLight, nose:{ x:200, y:300 }, cast:false };
  const original = shadeHeight(args, new Uint8ClampedArray(pixels.length));
  const explicitZero = shadeHeight({ ...args, material:0, eyes:[{ x:154, y:275 }, { x:246, y:275 }], phase:.71 }, pixels);
  assert.deepEqual(explicitZero, original);
});

test("skin material is smooth, deterministic, and identity dependent", () => {
  const size = 64, height = dome(size);
  const eyes = [{ x:158, y:272 }, { x:242, y:272 }];
  const a = render(height, size, { material:.75, eyes, phase:.23 });
  const again = render(height, size, { material:.75, eyes, phase:.23 });
  const otherIdentity = render(height, size, { material:.75, eyes, phase:.82 });
  const base = render(height, size, { material:0 });
  assert.deepEqual(a, again);
  assert.ok(a.some((value, i) => value !== otherIdentity[i]), "phase should shift the subtle pigment field");
  let changed = 0;
  for (let i = 0; i < a.length; i += 4) {
    assert.equal(a[i + 3], 255);
    if (a[i] !== base[i]) changed++;
  }
  assert.ok(changed > 20, "material zones should visibly shift skin color");
});

test("material extremes stay finite, opaque, and bounded across complexions", () => {
  const size = 32, height = dome(size);
  for (const skin of ["#24130f", "#f6dfc9"]) {
    for (const material of [-3, 0, .5, 1, 4]) {
      const pixels = render(height, size, { material, phase:1.4 }, skin);
      for (let i = 0; i < pixels.length; i += 4) {
        assert.ok(Number.isFinite(pixels[i]) && Number.isFinite(pixels[i + 1]) && Number.isFinite(pixels[i + 2]));
        assert.equal(pixels[i + 3], 255);
        assert.ok(pixels[i] + pixels[i + 1] + pixels[i + 2] > 0, "skin tiles must not contain black holes");
      }
    }
  }
});

test("cached skin shading is stable after cycling through a larger cast", () => {
  const size = 128, height = dome(size), pixels = new Uint8ClampedArray(size * size * 4);
  const args = {
    height, size, skin:"#b67b61", light:{ ...baseLight, power:.75 }, nose:{ x:200, y:300 },
    cast:false, material:.8, eyes:[{ x:158, y:272 }, { x:242, y:272 }], phase:.37,
  };
  const expected = shadeHeight(args,pixels).slice();
  for (let i = 0; i < 26; i++) shadeHeight({...args,phase:i/26},pixels);
  assert.notDeepEqual(pixels,expected);
  assert.deepEqual(shadeHeight(args,pixels),expected);
});

test("tilt rotates the light direction in head coordinates", () => {
  const size = 64;
  const height = dome(size, (x, y) => 48 * Math.exp(-(((x - 55) ** 2) / 2200 + ((y + 10) ** 2) / 12000)));
  const still = render(height, size, { light: { direction: -.6, elevation: .2 } });
  const tilted = render(height, size, { light: { direction: -.6, elevation: .2 }, tilt: 35 });
  let delta = 0;
  for (let i = 0; i < still.length; i += 4) delta += Math.abs(still[i] - tilted[i]);
  assert.ok(delta > 20, "tilt should change asymmetric relief shading");
});
