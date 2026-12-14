import { build } from "esbuild";
import { buildVendors } from "./tools/build-vendors.mjs";
import { buildStudioHtml } from "./tools/studio-html.mjs";

const compile = (input, output, options = {}) => build({
  entryPoints:[input], outfile:output, bundle:true, legalComments:"inline",
  charset:"utf8", ...options,
});

await buildVendors(compile);
await Promise.all([
  buildStudioHtml(compile),
  compile("studio/portrait-player.js","studio/portrait-player.bundle.js",{globalName:"ProceduralCharacters"}),
]);
