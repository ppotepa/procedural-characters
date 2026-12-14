import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { inBrowser } from "./browser-test.mjs";

const {outputFiles}=await build({
  entryPoints:[fileURLToPath(new URL("portrait-audit-page.js",import.meta.url))],
  bundle:true,write:false,globalName:"PortraitAudit",
});
await inBrowser(async({evaluate})=>{
  const result=await evaluate(outputFiles[0].text+"\n;PortraitAudit.run()",180000);
  console.log(JSON.stringify(result,null,2));
});
