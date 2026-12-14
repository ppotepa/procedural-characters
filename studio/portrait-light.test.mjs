import test from "node:test";
import assert from "node:assert/strict";
import { LIGHTS } from "./render/light-presets.js";
import { lightAxis } from "./render/svg/light-projection.js";
import { palette } from "./render/portrait-light.js";

test("light ramps remain broad across frontal light and both former underlight singularities", () => {
  for (const [cx, cy, span] of [[200,619,187],[50,50,48],[.5,.46,.47]]) {
    for (const x of [-1,-.01,0,.01,1]) {
      for (const y of [-1,-32/43,-61/84,-.73,-.001,0,.001,1]) {
        const [x1,y1,x2,y2] = lightAxis(cx,cy,x,-y,span);
        const distance = Math.hypot(x1-x2,y1-y2);
        assert.ok(Number.isFinite(distance) && distance >= 2*span-1e-8);
        assert.ok(Math.abs((x1+x2)/2-cx)<1e-8 && Math.abs((y1+y2)/2-cy)<1e-8);
        if (x || y) assert.ok((x1-x2)*x - (y1-y2)*y > 0);
      }
    }
  }
});

const fields = ["power", "direction", "elevation", "softness", "fill", "warmth", "exposure", "rim", "contact", "sheen"];
const decode = (channel) => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
const y = (hex) => {
  const [r,g,b] = hex.slice(1).match(/../g).map((v) => decode(parseInt(v,16)/255));
  return .2126*r + .7152*g + .0722*b;
};

test("each lighting preset has the exact ten bounded controls", () => {
  assert.deepEqual(Object.keys(LIGHTS), ["flat", "studio", "window", "autumn", "monitor", "lamp", "fluorescent", "evening", "cinematic"]);
  for (const light of Object.values(LIGHTS)) {
    assert.deepEqual(Object.keys(light), fields);
    for (const [key, value] of Object.entries(light)) assert.ok(Number.isFinite(value) && value >= -1 && value <= 1, `${key}=${value}`);
  }
  assert.equal(LIGHTS.flat.power, 0);
  assert.equal(LIGHTS.flat.exposure, 0);
  assert.equal(LIGHTS.window.power, .85);
});

test("zero-power flat lighting preserves every sRGB swatch exactly", () => {
  for (const color of ["#F6D2B4", "#b8764a", "#5c3937", "#302320", "#eab98f"]) {
    assert.deepEqual(palette(color, LIGHTS.flat), { lit:color.toLowerCase(), mid:color.toLowerCase(), shade:color.toLowerCase(), bounce:color.toLowerCase() });
  }
});

test("window palette models skin tones at about 2:1 luminance without clipping", () => {
  const skins = ["#f6d2b4", "#eab98f", "#d69a6b", "#b8764a", "#8b5a3c", "#5c3937"];
  for (const skin of skins) {
    const shades = palette(skin, LIGHTS.window);
    const ratio = y(shades.lit) / y(shades.shade);
    assert.ok(ratio >= 1.8 && ratio <= 2.2, `${skin} ratio=${ratio} ${JSON.stringify(shades)}`);
    assert.ok(y(shades.mid) > y(shades.shade) && y(shades.mid) < y(shades.lit));
    assert.ok(Object.values(shades).every((color) => /^#[0-9a-f]{6}$/.test(color)));
    assert.ok(Object.values(shades).every((color) => !color.slice(1).match(/ff/gi)?.length), `${skin} clipped to pure white channel`);
  }
});

test("direction changes orientation metadata, not the shared palette swatches", () => {
  const source = LIGHTS.window;
  const reversed = { ...source, direction:-source.direction, elevation:-source.elevation };
  assert.deepEqual(palette("#d69a6b", source), palette("#d69a6b", reversed));
});

test("warm and cool presets tint opposite channels while retaining midtones", () => {
  const warm = palette("#b8764a", { ...LIGHTS.studio, warmth:.8 });
  const cool = palette("#b8764a", { ...LIGHTS.studio, warmth:-.8 });
  assert.ok(parseInt(warm.mid.slice(1,3),16) > parseInt(cool.mid.slice(1,3),16));
  assert.ok(parseInt(warm.mid.slice(5,7),16) < parseInt(cool.mid.slice(5,7),16));
  assert.ok(Math.abs(y(warm.mid) - y("#b8764a")) < .1);
});
