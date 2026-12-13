import {execFileSync} from "node:child_process";
import {existsSync,mkdtempSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {buildSync} from "esbuild";

const chrome=[process.env.CHROME_PATH,"C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome","/usr/bin/google-chrome","/usr/bin/chromium"]
  .find(x=>x && existsSync(x));
if(!chrome) throw Error("Set CHROME_PATH to Chrome or Edge");
const dir=mkdtempSync(join(tmpdir(),"portrait-audit-"));
try {
  const page=join(dir,"audit.html");
  buildSync({entryPoints:[fileURLToPath(new URL("portrait-audit.js",import.meta.url))],
    bundle:true,outfile:join(dir,"audit.js")});
  writeFileSync(page,'<!doctype html><meta charset="utf-8"><body><script src="audit.js"></script>');
  const html=execFileSync(chrome,["--headless=new","--no-first-run","--no-default-browser-check",
    "--user-data-dir="+join(dir,"profile"),"--dump-dom",pathToFileURL(page).href],
    {windowsHide:true,encoding:"utf8",timeout:90000,maxBuffer:2**22,stdio:["ignore","pipe","pipe"]});
  const result=html.match(/<body>([\s\S]*?)<\/body>/)?.[1];
  if(!result?.startsWith("{")) throw Error(result?.slice(0,600)??"No audit results");
  console.log(JSON.stringify(JSON.parse(result),null,2));
} finally {
  rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:150});
}
