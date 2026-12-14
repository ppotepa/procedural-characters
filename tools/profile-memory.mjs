import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

export async function measurePrivateMemory(browserProcessId, run, gpu=false) {
  const script=fileURLToPath(new URL("./profile-memory.ps1",import.meta.url));
  const child=spawn("powershell.exe",["-NoProfile","-File",script,"-BrowserProcessId",String(browserProcessId),...(gpu?["-GpuMemory"]:[])],
    {stdio:["ignore","pipe","pipe"],windowsHide:true});
  const lines=createInterface({input:child.stdout});
  const samples=[];
  let stderr="";
  child.stderr.setEncoding("utf8").on("data",chunk=>{stderr+=chunk;});
  let ready;
  const first=new Promise((resolve,reject)=>{
    ready=resolve;
    child.once("error",reject);
    child.once("exit",code=>reject(new Error("Memory sampler exited "+code+" "+stderr)));
  });
  const timer=setTimeout(()=>ready(false),10000);
  lines.on("line",line=>{
    try {
      samples.push(JSON.parse(line));
      ready(true);
    } catch { /* PowerShell diagnostics are reported on stderr. */ }
  });
  try {
    if (!await first) throw Error("No private-memory samples received");
    clearTimeout(timer);
    const result=await run();
    const privateBytes=Object.fromEntries(Object.keys(samples[0]).filter(key=>!key.startsWith("gpu") || key==="gpuProcess").map(key=>
      [key,{initial:samples[0][key],peak:Math.max(...samples.map(s=>s[key]))}]));
    const gpuBytes=gpu ? {
      counterInstances:Math.max(...samples.map(s=>s.gpuCounterInstances)),
      ...Object.fromEntries(["gpuDedicated","gpuShared","gpuCommitted"].map(key=>
        [key,{initial:samples[0][key],peak:Math.max(...samples.map(s=>s[key]))}]))
    } : undefined;
    return {...result,privateBytes,gpuBytes,samples:samples.length};
  } finally {
    clearTimeout(timer);
    lines.close();
    child.kill();
  }
}
