import { encode, linearSkin } from "../portrait-light.js";

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function smoothstep(edge0, edge1, value) {
  const t = clamp((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// Convert linear radiance exactly once, with one table shared by every complexion.
const encoded = Uint8Array.from({length:4096},(_,i) => Math.round(encode(i / 4095) * 255));
const materialFields = new Map();

function cachedMaterialField(size, pitch, eyes, nose, phase) {
  const anchors = Array.isArray(eyes) ? eyes.filter(eye => Number.isFinite(eye?.x) && Number.isFinite(eye?.y)) : [];
  const left = anchors[0] ?? { x: 158, y: 272 };
  const right = anchors[1] ?? { x: 242, y: 272 };
  const noseX = Number.isFinite(nose?.x) ? nose.x : 200;
  const noseY = Number.isFinite(nose?.y) ? nose.y : 300;
  const key = [size, left.x, left.y, right.x, right.y, noseX, noseY, phase].join(":");
  let field = materialFields.get(key);
  if (field) return field;

  const centers = [
    { x: left.x - 12, y: left.y + 54, wx: 48, wy: 34 },
    { x: right.x + 12, y: right.y + 54, wx: 48, wy: 34 },
    { x: left.x, y: left.y + 7, wx: 42, wy: 26 },
    { x: right.x, y: right.y + 7, wx: 42, wy: 26 },
    { x: noseX, y: noseY + 5, wx: 23, wy: 49 },
    { x: 200, y: 195, wx: 112, wy: 48 },
  ];
  const gx = centers.map(center => Float32Array.from({ length:size }, (_, x) => {
    const dx = (-40 + x * pitch - center.x) / center.wx;
    return Math.exp(-(dx * dx));
  }));
  const gy = centers.map(center => Float32Array.from({ length:size }, (_, y) => {
    const dy = (60 + y * pitch - center.y) / center.wy;
    return Math.exp(-(dy * dy));
  }));
  const pigmentX = Float32Array.from({ length:size }, (_, x) =>
    Math.sin((-40 + x * pitch + phase * 113) * .071));
  const pigmentY = Float32Array.from({ length:size }, (_, y) =>
    Math.sin((60 + y * pitch - phase * 71) * .067));
  if (size <= 128) {
    const dense = new Float32Array(size * size * 5);
    for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i += 5) {
      dense[i] = Math.max(gx[0][x] * gy[0][y], gx[1][x] * gy[1][y]);
      dense[i + 1] = Math.max(gx[2][x] * gy[2][y], gx[3][x] * gy[3][y]);
      dense[i + 2] = gx[4][x] * gy[4][y];
      dense[i + 3] = gx[5][x] * gy[5][y];
      dense[i + 4] = pigmentX[x] * pigmentY[y];
    }
    field = { dense };
  } else {
    field = { gx, gy, pigmentX, pigmentY };
  }
  if (materialFields.size >= 24) materialFields.delete(materialFields.keys().next().value);
  materialFields.set(key, field);
  return field;
}

/** Shade a head-space height field into an opaque RGBA skin tile. */
export function shadeHeight({ height, size, skin, light, nose, cast, tilt = 0, material = 0, eyes = [], phase = 0 }, pixels) {
  if (!Number.isInteger(size) || size < 2) throw new RangeError("size must be an integer of at least 2");
  if (!(height instanceof Float32Array) || height.length !== size * size) {
    throw new TypeError("height must be a size Ã— size Float32Array");
  }
  if (!(pixels instanceof Uint8ClampedArray) || pixels.length !== size * size * 4) {
    throw new TypeError("pixels must be a size Ã— size RGBA Uint8ClampedArray");
  }
  if (typeof skin !== "string" || !/^#[\da-f]{6}$/i.test(skin)) throw new TypeError("skin must be a six-digit hex color");

  const hex = skin.slice(1).match(/../g).map(part => parseInt(part, 16));
  if (light.power === 0) {
    for (let i = 0, p = 0; i < size * size; i++, p += 4) {
      pixels[p] = hex[0]; pixels[p + 1] = hex[1]; pixels[p + 2] = hex[2]; pixels[p + 3] = 255;
    }
    return pixels;
  }

  const pitch = 480 / size;
  const radians = tilt * Math.PI / 180;
  const cos = Math.cos(radians), sin = Math.sin(radians);
  const screenX = light.direction;
  const screenY = -light.elevation;
  const lx0 = cos * screenX + sin * screenY;
  const ly0 = -sin * screenX + cos * screenY;
  const rayDepth = light.rayDepth ?? .6;
  const lightLength = Math.sqrt(lx0 * lx0 + ly0 * ly0 + rayDepth * rayDepth);
  const lx = lx0 / lightLength, ly = ly0 / lightLength, lz = rayDepth / lightLength;
  const base = linearSkin(hex.map(c=>c/255),light);
  const ceiling = .985 / Math.max(...base,1e-8);
  const power = clamp(light.power);
  const shadowScale = 1 - .38 * clamp(light.softness);
  const fill = clamp(light.fill);
  const rim = clamp(light.rim);
  const contact = clamp(light.contact);
  const sheen = clamp(light.sheen);
  const softness = clamp(light.softness);
  const skinMaterial = clamp(material);
  const identityPhase = clamp(phase);
  const rowStride = size;
  // Half vector for a viewer looking down the front axis.
  const halfScale = 1 / Math.sqrt(2 + 2 * lz);
  const reach = 68 / pitch;
  const stride = reach / 12;
  const ambient = .24 + fill * .34;
  const direct = 1.12 * (1 - fill * .4) * (1 - softness * .12);
  const lutScale = 4095;

  // Pigment stays anchored to the actor even as the expression changes.
  let zones;
  if (skinMaterial > 0) {
    zones = cachedMaterialField(size, pitch, eyes, nose, identityPhase);
  }

  for (let y = 0, p = 0; y < size; y++) {
    const ym = Math.max(0, y - 1), yp = Math.min(size - 1, y + 1);
    const py = 60 + y * pitch;
    for (let x = 0; x < size; x++, p += 4) {
      const xm = Math.max(0, x - 1), xp = Math.min(size - 1, x + 1);
      const dzdx = (height[y * rowStride + xp] - height[y * rowStride + xm]) / ((xp - xm) * pitch || pitch);
      const dzdy = (height[yp * rowStride + x] - height[ym * rowStride + x]) / ((yp - ym) * pitch || pitch);
      let nx = -dzdx, ny = -dzdy, nz = 1;
      const normalLength = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= normalLength; ny *= normalLength; nz *= normalLength;
      const diffuse = Math.max(0, nx * lx + ny * ly + nz * lz);

      let visibility = 1;
      const px = -40 + x * pitch;
      if (cast && nose && Math.abs(px - nose.x) <= 72 && Math.abs(py - nose.y) <= 65) {
        const receiver = height[y * rowStride + x];
        let blocker = 0;
        for (let i = 1; i <= 12; i++) {
          const step = i * stride;
          const sx = Math.round(x + lx0 * step), sy = Math.round(y + ly0 * step);
          if (sx < 0 || sx >= size || sy < 0 || sy >= size) break;
          const rise = (height[sy * rowStride + sx] - receiver) / (step * pitch) - rayDepth;
          if (rise > blocker) blocker = rise;
        }
        const occlusion = smoothstep(.005, .045 + softness * .065, blocker);
        visibility = 1 - .65 * contact * shadowScale * occlusion;
      }

      // Keep the palette's exposure range while giving the relief a visible key/fill range.
      const grade = ambient + direct * diffuse * visibility;
      let factor = 1 + power * (grade - 1);

      let red = 1, green = 1, blue = 1;
      let scatter = 0;
      let localSheen = 0;
      if (zones) {
        let cheek, orbit, noseWarmth, forehead, pigment;
        if (zones.dense) {
          const fieldIndex = (y * size + x) * 5;
          cheek = zones.dense[fieldIndex]; orbit = zones.dense[fieldIndex + 1];
          noseWarmth = zones.dense[fieldIndex + 2]; forehead = zones.dense[fieldIndex + 3];
          pigment = zones.dense[fieldIndex + 4];
        } else {
          const { gx, gy, pigmentX, pigmentY } = zones;
          cheek = Math.max(gx[0][x] * gy[0][y], gx[1][x] * gy[1][y]);
          orbit = Math.max(gx[2][x] * gy[2][y], gx[3][x] * gy[3][y]);
          noseWarmth = gx[4][x] * gy[4][y];
          forehead = gx[5][x] * gy[5][y];
          pigment = pigmentX[x] * pigmentY[y];
        }
        // A broad orbital recess receives less skylight, even on the lit side.
        factor -= power * contact * skinMaterial * orbit * .18;
        const warmth = skinMaterial * (cheek * .035 + noseWarmth * .035 + forehead * .008 + pigment * .006);
        const cool = skinMaterial * orbit * .055;
        red += warmth - cool * .9;
        green += warmth * .12 + cool * .06 + skinMaterial * forehead * .003;
        blue += cool * .95 - warmth * .46;
        localSheen = skinMaterial * (noseWarmth * .13 + forehead * .065);

        // A small red-biased diffuse lift around the terminator approximates
        // shallow skin diffusion without blurring speculars or shadow visibility.
        const scatterT = clamp((diffuse - .015) / .765);
        const terminator = 4 * scatterT * (1 - scatterT);
        scatter = skinMaterial * terminator * .055 * (1 - diffuse) * direct * visibility;
      }

      // A restrained broad highlight follows the nose and forehead curvature.
      const specDot = Math.max(0,(nx * lx + ny * ly + nz * (1 + lz)) * halfScale);
      const spec2 = specDot * specDot, spec4 = spec2 * spec2, spec8 = spec4 * spec4;
      const spec16 = spec8 * spec8;
      const skinLobe = spec8 * spec4;
      const spec = (sheen * .14 * spec16 * spec8 + localSheen * skinLobe) * diffuse;
      const edge = rim * .24 * (1 - nz) * (1 - nz);
      factor = clamp(factor + power * (spec * visibility + edge), 0, ceiling);
      pixels[p] = encoded[Math.round(clamp(base[0] * (factor + scatter) * red, 0, .985) * lutScale)];
      pixels[p + 1] = encoded[Math.round(clamp(base[1] * (factor + scatter * .24) * green, 0, .985) * lutScale)];
      pixels[p + 2] = encoded[Math.round(clamp(base[2] * factor * blue, 0, .985) * lutScale)];
      pixels[p + 3] = 255;
    }
  }
  return pixels;
}
