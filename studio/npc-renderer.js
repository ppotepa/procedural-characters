import { DEFAULT_LOOK, POSES, STAND_POSE, renderPose, renderWalker } from "./pixel-rig.generated.js";

const walkPhases = Array.from({length: 8}, (_, step) => {
  const phase = step * Math.PI / 4;
  return {stride: Math.cos(phase), lift: Math.sin(phase)};
});
const frontWalk = walkPhases.map(({stride, lift}) => ({
  legL: Math.max(0, lift) * 0.26,
  legR: Math.max(0, -lift) * 0.26,
  armL: -stride * 0.30,
  armR: stride * 0.30,
  bob: Math.abs(lift) * 0.45,
}));
const sideWalk = walkPhases.map(({stride, lift}) => ({
  ...POSES.stand,
  lean: 2,
  arm: {a: -stride * 14, b: -stride * 14 + 9},
  off: {a: stride * 14, b: stride * 14 + 9},
  legN: {a: stride * 18, b: stride * 18 - Math.max(0, lift) * 22},
  legF: {a: -stride * 18, b: -stride * 18 - Math.max(0, -lift) * 22},
  footN: 0,
  footF: 0,
}));

export const FACINGS = ["front", "left", "back", "right"];

export function renderFrames(appearance) {
  const {gender, hair, hairColor, skin, top, build, stature} = appearance;
  const look = {
    ...DEFAULT_LOOK,
    gender, hair, hairColor, skin, build, stature,
    outfit: {
      ...DEFAULT_LOOK.outfit,
      top, trim: top, bottom: "#343c4d", shoes: "#262529",
      sleeves: "long", bottomStyle: "trousers",
    },
  };
  const civilian = {look, helmet: "none"};
  const upright = [STAND_POSE, ...frontWalk];
  const right = [POSES.stand, ...sideWalk].map(pose => renderPose(look, pose));
  return {
    front: upright.map(pose => renderWalker(civilian, pose, {facing: "front"})),
    left: right.map(mirrorFrame),
    back: upright.map(pose => renderWalker(civilian, pose, {facing: "back"})),
    right,
  };
}

function mirrorFrame(frame) {
  const {width, height, pixels, origin} = frame;
  const mirrored = new Uint8ClampedArray(pixels.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const source = (y * width + x) * 4;
      const target = (y * width + width - 1 - x) * 4;
      mirrored.set(pixels.subarray(source, source + 4), target);
    }
  }
  return {...frame, pixels: mirrored, origin: {x: width - origin.x, y: origin.y}};
}

export function bakeAtlas(frames) {
  const {width, height} = frames.front[0];
  const columns = frames.front.length;
  const canvas = document.createElement("canvas");
  canvas.width = width * columns;
  canvas.height = height * FACINGS.length;
  const context = canvas.getContext("2d");
  const rects = Object.fromEntries(FACINGS.map((facing, row) => [
    facing,
    frames[facing].map(({pixels, origin}, column) => {
      const x = width * column;
      const y = height * row;
      context.putImageData(new ImageData(new Uint8ClampedArray(pixels), width, height), x, y);
      return {x, y, width, height, origin};
    }),
  ]));
  return {canvas, rects};
}
