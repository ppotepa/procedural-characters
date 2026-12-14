import { cheekAction } from "../../core/animation/human-expression.js";
import { mouthLandmarks } from "../mouth-landmarks.js";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const finite = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;

/** Write row-major head-space heights in SVG units. The optional output is fully overwritten. */
export function buildHeight({person, style, eyes, nose, mouth, size, output}, pose = {}) {
  if (!Number.isInteger(size) || size < 1) throw new RangeError("size must be a positive integer");
  const field = output ?? new Float32Array(size * size);
  if (!(field instanceof Float32Array) || field.length !== size * size) {
    throw new RangeError("height field output must be a Float32Array with size squared elements");
  }
  const pitch = 480 / size;
  const xs = new Float32Array(size);
  const ys = new Float32Array(size);
  const gx = new Float32Array(size);
  const gy = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    xs[i] = -40 + i * pitch;
    ys[i] = 60 + i * pitch;
  }

  const identity = person?.identity ?? {};
  const anatomy = person?.anatomy ?? {};
  const face = person?.face ?? {};
  const fatness = clamp(finite(face.fatness, .48), .2, .76);
  const jawWidth = clamp(finite(identity.jawWidth, 1), .93, 1.07) * finite(style?.jaw, 1);
  const noseSize = clamp(finite(face.nose?.size, .9), .72, 1.08);
  const noseWide = face.nose?.id === "nose3";
  const noseWidth = (anatomy.noseWidth ?? (noseWide ? 1.17 : .96) * (.42 + .65 * noseSize) *
    clamp(finite(identity.noseWidth, 1), .85, 1.16)) * finite(style?.nose, 1);
  const noseLength = (anatomy.noseLength ?? (noseWide ? .91 : 1.04) * (.46 + .6 * noseSize)) *
    (1 + (finite(style?.nose, 1) - 1) * .65);
  const mouthWidth = clamp(finite(identity.mouthWidth, 1), .65, 1.95) * finite(style?.mouth, 1);
  const jaw = clamp(finite(pose.jaw, finite(pose.open)), 0, 100);
  const smile = clamp(finite(pose.smile), -100, 100);
  const brow = clamp(finite(pose.brow), -100, 100);
  const blink = clamp(finite(pose.blink), 0, 1);
  const asym = clamp(finite(pose.asym), -100, 100) / 100;
  const mouthX = finite(mouth?.x, 200);
  const mouthY = finite(mouth?.y, 436) + jaw * .04;
  const offset = finite(mouth?.y,436) - 436;
  const {half,left,right,upperMid,lowerMid,gap} = mouthLandmarks(pose,style ?? {});

  // Separable Gaussian patches: precompute each axis once, then touch only its 3Ïƒ box.
  function gaussian(cx, cy, rx, ry, amplitude) {
    if (!amplitude || rx <= 0 || ry <= 0) return;
    const minX = Math.max(0, Math.ceil((cx - rx * 3 + 40) / pitch));
    const maxX = Math.min(size - 1, Math.floor((cx + rx * 3 + 40) / pitch));
    const minY = Math.max(0, Math.ceil((cy - ry * 3 - 60) / pitch));
    const maxY = Math.min(size - 1, Math.floor((cy + ry * 3 - 60) / pitch));
    if (minX > maxX || minY > maxY) return;
    for (let i = minX; i <= maxX; i++) {
      const d = (xs[i] - cx) / rx;
      gx[i] = Math.exp(-d * d);
    }
    for (let j = minY; j <= maxY; j++) {
      const d = (ys[j] - cy) / ry;
      gy[j] = Math.exp(-d * d) * amplitude;
    }
    for (let j = minY; j <= maxY; j++) {
      const row = j * size;
      const yv = gy[j];
      for (let i = minX; i <= maxX; i++) field[row + i] += yv * gx[i];
    }
  }

  // Keep the skull convex all the way to the temples. The sides turn away
  // from the key more steeply than the flatter central forehead.
  const skullRadius = 164 * finite(anatomy.skullWidth, .9 + fatness * .2);
  const lowerLength = finite(anatomy.faceLength) + jaw * .22;
  const chinX = mouthX + finite(anatomy.cant);
  const chinY = 480 + lowerLength + 4 * finite(anatomy.chinShape);
  const nx = finite(nose?.x, 200);
  const ny = finite(nose?.y, 370);
  for (let i = 0; i < size; i++) {
    const t = (xs[i] - 200) / skullRadius;
    gx[i] = 62 - t * t * (50 + 21 * t * t);
  }
  for (let j = 0; j < size; j++) {
    const t = (ys[j] - 296) / (248 + lowerLength);
    const falloff = t * t * (46 + 12 * t * t);
    for (let i = 0; i < size; i++) field[j * size + i] = gx[i] - falloff;
  }
  gaussian(200, mouthY, 78 * jawWidth, 62, 6 + finite(anatomy.midfaceProjection, 5));

  for (let index = 0; index < 2; index++) {
    const eye = eyes?.[index] ?? {x: 140 + index * 120, y: 310};
    const sign = index ? 1 : -1;
    const x = finite(eye.x, 200);
    const y = finite(eye.y, 310);
    const eyeScale = clamp(finite(face.eye?.size, .92) * finite(identity.eyeWidth, 1), .72, 1.18) * finite(style?.eyes, 1);
    const sideVariation = sign * asym;
    const browY = y - 40 - brow * .2 - sideVariation * 14;
    const depth = finite(anatomy.orbitalDepth, 10);
    // The orbital cavity persists through a blink. Only the lid fills in.
    gaussian(x, y - 6, 48 * eyeScale, 30, -depth);
    gaussian(x - sign * 11, y - 15, 33 * eyeScale, 17, -depth * .42);
    gaussian(x, y + 9 - blink * 10, 31 * eyeScale, 12, 4 + blink * 3);
    gaussian(x, y + 20, 38 * eyeScale, 12, 2.4);
    gaussian(x, browY, 54 * eyeScale, 22, 8 + finite(anatomy.brow, .5) * 5 + brow * .02);
    const cheekShape = finite(anatomy.cheekShape);
    const cheekX = x + sign * (18 + 5 * cheekShape);
    const action=cheekAction(pose,sign);
    const cheekY = y + 58 - smile * .12 - action.cheekLift*5 + jaw * .05 - sideVariation * 2;
    const cheekWidth = (49 + fatness * 16 + 4 * cheekShape) * (1 + Math.max(0, smile) * .0014);
    const cheekLift = clamp(smile * (.065 + sideVariation * .012), -5, 7);
    gaussian(cheekX, cheekY, cheekWidth, 44 + 12 * fatness, 12 + cheekLift + 4 * fatness + 4.8*action.drive - 2.2*action.frown);
    gaussian(cheekX + sign * 6, cheekY - 15, cheekWidth * .86, 24, finite(anatomy.cheekHeight, 7));
    // Blend the side of the nose into the cheek and the moving lip corner.
    const cornerY = (index ? right : left) + offset;
    gaussian(nx + sign * 35 * noseWidth, (ny + cornerY) * .5, 15, 28, -2 - Math.max(0, smile) * .02);
    gaussian(cheekX + sign * 19, cheekY + 53, 38, 33, -6 * (1 - fatness));
  }

  // The root meets the inner orbits. The tip and wings stay attached to
  // the SVG nostrils, even when bridge width and projection vary independently.
  const eyeY = (finite(eyes?.[0]?.y, 310) + finite(eyes?.[1]?.y, 310)) * .5;
  const span = finite(anatomy.bridgeSpan, 17) * noseWidth;
  const projection = finite(anatomy.noseProjection, .93);
  const bridgeY = (eyeY + ny) * .5;
  gaussian(nx, eyeY - 15, span * 1.65, 31, 7 + 4 * finite(anatomy.root, .5));
  gaussian(nx, bridgeY, span * 1.8, 48 * noseLength, 8 * projection);
  gaussian(nx, bridgeY + 4, span, Math.max(28, ny - bridgeY + 13), finite(anatomy.bridgeHeight, 26) * projection);
  gaussian(nx, ny + 2 * noseLength, 18 * noseWidth, 17 * noseLength, 25 * projection);
  for (const sign of [-1, 1]) {
    gaussian(nx + sign * 19 * noseWidth, ny + 10 * noseLength, 11 * noseWidth, 11 * noseLength, 9 * projection);
    gaussian(nx + sign * 28 * noseWidth, ny + 9 * noseLength, 8 * noseWidth, 15 * noseLength, -2.2);
  }
  gaussian(nx, ny + 18 * noseLength, 9 * noseWidth, 9 * noseLength, 5 * projection);

  const mouthScale = Math.max(.65, mouthWidth);
  const lipHalf = half * finite(identity.mouthWidth,1);
  const upperY = upperMid + offset;
  const lowerY = lowerMid + offset;
  gaussian(mouthX, mouthY, 49 * mouthScale, 26, 8);
  gaussian(mouthX, upperY - 6, 29 * mouthScale, 6, 2);
  gaussian(mouthX, lowerY + 4, 25 * mouthScale, 6, 2.5);
  // SVG mouth corners lift with a smile while the central lip landmark stays put.
  gaussian(mouthX - lipHalf * .72, left + offset, 12 * mouthScale, 10, 2.2);
  gaussian(mouthX + lipHalf * .72, right + offset, 12 * mouthScale, 10, 2.2);
  // A soft central groove separates the two lip ridges as the mouth opens.
  gaussian(mouthX, upperY + gap * .58, Math.max(8, lipHalf * .78), 4 + gap * .045, -4 - Math.min(5, gap * .07));
  // Keep the fold below the lower lip when the jaw and gape diverge.
  const foldY = lowerY + 16;
  const chinWidth = 47 * jawWidth * finite(anatomy.chinScale, .94);
  gaussian(mouthX, lowerY + 7, 37 * mouthScale, 12, 4);
  gaussian(mouthX, foldY, 30 * mouthScale, 9, -4.5);
  gaussian(chinX, Math.max(foldY + 13, chinY), chinWidth, 29, 11 + finite(anatomy.chinProjection, 5));
  return field;
}
