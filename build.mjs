import { existsSync, readFileSync } from "node:fs";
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

// Filesystem enumeration order varies between checkouts. Canonicalize
// the generated catalog in memory and permute the matching genders with
// their asset IDs. Leave both submodule working trees untouched.
const sorted = obj => Object.keys(obj).sort();
const keyed = (obj, make) => Object.fromEntries(sorted(obj).map(k => [k,make(obj[k],k)]));
const catalog = {
  name: "stable-face-catalog",
  setup(builder) {
    builder.onLoad({filter: /[\\/]svgs(-index)?\.ts$/}, ({path}) => {
      const file = readFileSync(path,"utf8");
      const extract = prefix => {
        const row = file.split("\n").find(line => line.startsWith(prefix));
        if (!row) throw new Error("Unrecognized faces.js catalog in "+path);
        return JSON.parse(row.slice(prefix.length).replace(/( as const)?;\s*$/, ""));
      };
      if (path.endsWith("svgs.ts")) {
        const entries = extract("export default ");
        const parts = keyed(entries, group => keyed(group, svg => svg));
        return {contents: "export default "+JSON.stringify(parts)};
      }
      const ids = extract("export const svgsIndex = ");
      const genders = extract("export const svgsGenders = ");
      const ordered = keyed(ids, list => [...list].sort());
      const paired = keyed(ordered, (list,k) => list.map(id => genders[k][ids[k].indexOf(id)]));
      return {contents: "export const svgsIndex="+JSON.stringify(ordered)+
        "; export const svgsGenders="+JSON.stringify(paired)};
    });
  },
};

// Resolve the fork sources for ESM imports, Node tests and the offline bundles.
await Promise.all([
  compile(faces, "studio/facesjs.generated.js", {format:"esm",plugins:[catalog]}),
  compile(pixels, "studio/pixel-rig.generated.js", {format:"esm"}),
]);
await Promise.all(["portrait-player","npc-appearance","sculpt"].map(name =>
  compile("studio/"+name+".js", "studio/"+name+".bundle.js",
    name==="portrait-player" ? {globalName:"ProceduralCharacters"} : {})
));
