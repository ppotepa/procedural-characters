import { existsSync } from "node:fs";
import { catalog } from "./catalog.mjs";

export async function buildVendors(compile) {
  const faces="./vendor/facesjs/src/index.ts";
  const pixels="./vendor/pixel-rig/src/index.ts";
  if (!existsSync(faces) || !existsSync(pixels)) {
    throw new Error("Missing renderer sources. Run git submodule update --init --recursive first.");
  }
  await import("../vendor/facesjs/tools/process-svgs.js");
  await Promise.all([
    compile(faces,"studio/facesjs.generated.js",{format:"esm",plugins:[catalog]}),
    compile(pixels,"studio/pixel-rig.generated.js",{format:"esm"}),
  ]);
}
