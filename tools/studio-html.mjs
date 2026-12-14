import { readFileSync, writeFileSync } from "node:fs";

const read = file => readFileSync("studio/"+file,"utf8");

function insert(template,token,content) {
  if (template.split(token).length !== 2) throw Error("Expected one studio template token "+token);
  return template.replace(token,()=>content);
}

export async function buildStudioHtml(compile) {
  const inline=async (name,extension,options={})=>{
    const {outputFiles}=await compile("studio/"+name,"studio/inline."+extension,
      {write:false,minify:true,...options});
    return outputFiles[0].text;
  };
  const wasm=readFileSync("studio/render/lcd.wasm").toString("base64");
  const [script,css]=await Promise.all([
    inline("studio.js","js",{define:{__LCD_WASM__:JSON.stringify(wasm)}}),
    inline("studio.css","css"),
  ]);
  const notices=["facesjs","pixel-rig"].map(name=>read(name+".LICENSE").replaceAll("--","- -")).join("\n");
  let page=read("studio.template");
  page=insert(page,"<!-- LICENSES -->","<!--\n"+notices+"\n-->");
  page=insert(page,"/* STUDIO_CSS */",css);
  page=insert(page,"/* STUDIO_JS */",script);
  writeFileSync("studio/index.html",page);
}
