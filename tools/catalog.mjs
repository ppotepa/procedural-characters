import { readFileSync } from "node:fs";

// Filesystem enumeration order varies between checkouts. Canonicalize
// the generated catalog in memory and permute the matching genders with
// their asset IDs. Leave both submodule working trees untouched.
const sorted = obj => Object.keys(obj).sort();
const keyed = (obj, make) => Object.fromEntries(sorted(obj).map(k => [k,make(obj[k],k)]));
export const catalog = {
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
