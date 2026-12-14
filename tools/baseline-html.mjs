import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const baselineCommit = "2c3cafa";

export async function withBaselineHtml(run) {
  const html=execFileSync("git",["show",baselineCommit+":studio/index.html"],{maxBuffer:32*1024*1024});
  const directory=mkdtempSync(join(tmpdir(),"pc-baseline-"));
  const file=join(directory,"index.html");
  try {
    writeFileSync(file,html);
    return await run(pathToFileURL(file));
  } finally {
    if(existsSync(file)) unlinkSync(file);
    rmdirSync(directory);
  }
}
