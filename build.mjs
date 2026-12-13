import { existsSync } from "node:fs";
import { build } from "esbuild";

const faces = "./vendor/facesjs/src/index.ts";
const pixels = "./vendor/pixel-rig/src/index.ts";
if (!existsSync(faces) || !existsSync(pixels)) {
  throw new Error("Missing renderer sources. Run git submodule update --init --recursive first.");
}

// Generate the upstream SVG catalog in the fork's ignored source files.
await import("./vendor/facesjs/tools/process-svgs.js");
const compile = (input, output, options = {}) => build({
  entryPoints: [input], outfile: output, bundle: true, legalComments: "inline",
  charset: "utf8", ...options,
});

// Resolve the fork sources for ESM imports, Node tests and the offline bundles.
await Promise.all([
  compile(faces, "studio/facesjs.generated.js", {format:"esm"}),
  compile(pixels, "studio/pixel-rig.generated.js", {format:"esm"}),
]);
await Promise.all(["portrait-player","npc-appearance","sculpt"].map(name =>
  compile("studio/"+name+".js", "studio/"+name+".bundle.js",
    name==="portrait-player" ? {globalName:"ProceduralCharacters"} : {})
));
