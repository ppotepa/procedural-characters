import { writeFileSync } from "node:fs";
import { palettes } from "../studio/core/pixel/palette-catalog.js";
import { colorTables, paletteColor } from "../studio/core/pixel/post-palettes.js";

const chunks = [];
for (const [name, table] of colorTables) {
  if (table.grayscale) continue;
  const swatches = palettes[name].flatMap(hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)));
  chunks.push(Buffer.from([swatches.length/3, Number(name !== "cga4"), ...swatches]));
  for (let i=0;i<256;i++) {
    const input=[i,(i*73+37)&255,(i*197+19)&255];
    const rank=i%16, amount=i%101, warm=Number(i%2 === 0);
    const color=paletteColor(table,{},...input,(rank+.5)/16,amount/100,warm);
    chunks.push(Buffer.from([...input,rank,amount,warm,...color]));
  }
}
writeFileSync(new URL("../fixtures/color-palettes.bin",import.meta.url),Buffer.concat(chunks));
