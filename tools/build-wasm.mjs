import { execFileSync } from "node:child_process";
import { copyFileSync, writeFileSync } from "node:fs";

import { patterns } from "../studio/core/pixel/post-patterns.js";

const ranks = Buffer.alloc(32*32*2);
for(let y=0;y<32;y++) for(let x=0;x<32;x++) {
  ranks.writeUInt16LE(patterns.blue(x,y)*1024-.5,2*(y*32+x));
}
writeFileSync("rust/blue-ranks.bin",ranks);

const target = "wasm32-unknown-unknown";
execFileSync("cargo", ["build", "--manifest-path", "rust/Cargo.toml", "--release", "--target", target], { stdio: "inherit" });
copyFileSync(`rust/target/${target}/release/procedural_characters.wasm`, "studio/render/lcd.wasm");
