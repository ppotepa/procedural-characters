import { frontWalk, sideWalk } from "./core/animation/walk-cycle.js";
import { FACINGS, walkerAtlasPlan } from "./core/pixel/walker-atlas.js";
export { FACINGS };
import { DEFAULT_LOOK, POSES, STAND_POSE, renderPose, renderWalker } from "./pixel-rig.generated.js";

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
  const right = [POSES.stand, ...sideWalk(POSES.stand)].map(pose => renderPose(look, pose));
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
  const {width,height,rects}=walkerAtlasPlan(frames);
  const canvas=document.createElement("canvas");
  canvas.width=width;
  canvas.height=height;
  const context=canvas.getContext("2d");
  for (const facing of FACINGS) {
    for (const [column,rect] of rects[facing].entries()) {
      const pixels=frames[facing][column].pixels;
      context.putImageData(new ImageData(new Uint8ClampedArray(pixels),rect.width,rect.height),rect.x,rect.y);
    }
  }
  return {canvas,rects};
}
