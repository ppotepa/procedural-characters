import { withBaselineHtml } from "./baseline-html.mjs";
import { measurePrivateMemory } from "./profile-memory.mjs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { inBrowser } from "../studio/browser-test.mjs";

const page = pathToFileURL(resolve(process.argv.slice(2).find(arg=>!arg.startsWith("--")) ?? "studio/index.html"));
page.hash = "tab=conversation&seed=2s6ur5&actor=13";

async function profile() {
  const api = window.ProceduralCharacters;
  const person = api.castFor("2s6ur5")[13];
  const metrics = { readback: [], upload: [], draw: [] };
  let uploadedBytes=0;
  function resetMetrics() {
    for (const samples of Object.values(metrics)) samples.length=0;
    uploadedBytes=0;
  }
  for (const [type, method, key] of [
    [WebGL2RenderingContext, "readPixels", "readback"],
    [WebGL2RenderingContext, "bufferData", "upload"],
    [WebGL2RenderingContext, "drawElements", "draw"],
  ]) {
    const original = type.prototype[method];
    type.prototype[method] = function (...args) {
      const start = performance.now();
      try { return original.apply(this, args); }
      finally {
        metrics[key].push(performance.now()-start);
        if (key==="upload") uploadedBytes+=args[1]?.byteLength ?? args[1] ?? 0;
      }
    };
  }
  const summary = samples => {
    const sorted = [...samples].sort((a,b)=>a-b);
    const quantile = p => sorted[Math.ceil(sorted.length*p)-1];
    return { count:sorted.length, median:quantile(.5), p95:quantile(.95),
      total:samples.reduce((sum,value)=>sum+value,0) };
  };
  const output = {};
  for (const renderer of ["svg", "webgl"]) {
    const host = document.createElement("div");
    document.body.append(host);
    const mountStart=performance.now();
    const player = api.createPortrait(host,{ person,renderer });
    const mountMs=performance.now()-mountStart;
    if(renderer==="webgl") {
      const gl=host.querySelector("canvas").getContext("webgl2");
      const debug=gl.getExtension("WEBGL_debug_renderer_info");
      output.gpuRenderer=gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
    }
    try {
      player.setScene({ mode:"speech", text:"Dzień dobry, miło cię widzieć." });
      for(let i=0;i<5;i++) player.render(i*125,false,{stepMs:125});
      resetMetrics();
      const frame = [];
      for(let i=0;i<30;i++) {
        const start = performance.now();
        player.render(i*125,false,{stepMs:125});
        frame.push(performance.now()-start);
      }
      const preview = { mountMs, frame:summary(frame), upload:summary(metrics.upload),
        uploadedBytes, draw:summary(metrics.draw) };
      let frames=0;
      const seconds=await new Promise(resolve=>{
        const start=performance.now();
        let pending;
        function animate(){
          player.render(performance.now()-start);
          frames++;
          pending=requestAnimationFrame(animate);
        }
        pending=requestAnimationFrame(animate);
        setTimeout(()=>{
          cancelAnimationFrame(pending);
          resolve((performance.now()-start)/1000);
        },1000);
      });
      preview.animation={frames,seconds,fps:frames/seconds};
      resetMetrics();
      const { usedJSHeapSize:before } = performance.memory;
      let peak = before;
      const start = performance.now();
      const { png, meta } = await player.bake({
        duration:8000, fps:24, size:128, fx:api.fxProfiles.vga.fx,
        progress:()=>{ peak = Math.max(peak,performance.memory.usedJSHeapSize); },
      });
      if (meta.frames.length !== 192 || !png.size) throw Error("Atlas export incomplete");
      output[renderer] = {preview, atlas:{ms:performance.now()-start, bytes:png.size, frames:meta.frames.length,
        sampledHeapGrowth:peak-before, readback:summary(metrics.readback), upload:summary(metrics.upload),
        uploadedBytes, draw:summary(metrics.draw)}};
    } finally { player.destroy();host.remove(); }
  }
  if (!api.geometryRecord) return output;
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=512;
  const times=[];
  const target=api.webglTarget(canvas,{onRebuild:ms=>times.push(ms)});
  try {
    const scene=api.createScene({mode:"speech",text:"Dzień dobry, miło cię widzieć."});
    const frame=api.sampleFrame(person,scene,500);
    target(frame,{yaw:0});
    const first=times[0];
    times.length=0;
    for(let i=0;i<30;i++) target(frame,{yaw:i});
    if (times.length) throw Error("Camera change rebuilt portrait geometry");
    for(let i=0;i<30;i++) target({...frame,pose:{...frame.pose,
      followYaw:i, followPitch:i/2, tilt:i/3, nod:i/4, breath:i/5, hairSwing:[i/60,i/60]
    }},{yaw:0});
    if (times.length) throw Error("Transform-only pose rebuilt portrait geometry");
    let lastFrame;
    for(let i=0;i<30;i++) {
      lastFrame=api.sampleFrame(person,scene,500+i*125);
      target(lastFrame,{yaw:0});
    }
    if (!times.length) throw Error("Animated geometry was not measured");
    output.geometry={first, cameraRebuilds:0, transformRebuilds:0, animated:summary(times)};
    const before = target.memoryUsage();
    const readbacksBefore=metrics.readback.length;
    const kinds=target.readGuide(192,3,{depth:false}).kinds;
    const depth=target.readGuide(576,1,{kinds:false}).depth;
    if(kinds.length!==depth.length || metrics.readback.length-readbacksBefore!==1) {
      throw Error("The same physical guide should use one readback");
    }
    const guided = target.memoryUsage();
    const beforeMove=metrics.readback.length;
    target(lastFrame,{yaw:14});
    target.readGuide(192,3);
    if(metrics.readback.length-beforeMove!==1) throw Error("Camera change must invalidate the guide");
    output.guideReadbacks={samePhysicalSize:1,afterCameraChange:1};
    if (guided.guideColor !== 576*576*4 || guided.meshBuffers !== before.meshBuffers) {
      throw Error("Unexpected size for guide resources");
    }
    output.webglResourceBytes={before,guided};
  } finally { target.dispose(); }
  const resources=api.webglTarget(document.createElement("canvas"));
  try {
    const frame=api.sampleFrame(person,api.createScene(),0);
    resources(frame,{shadows:false});
    resources.readGuide(128,1);
    const withoutShadows=resources.memoryUsage();
    resources(frame,{shadows:true});
    const withShadows=resources.memoryUsage();
    resources.dispose();
    const released=resources.memoryUsage();
    if(withoutShadows.shadowDepth!==0 || withShadows.shadowDepth!==1024*1024*3 ||
       Object.values(released).some(Boolean)) throw Error("Unexpected WebGL resource lifetime");
    output.resourceLifetime={withoutShadows,withShadows,released};
  } finally {resources.dispose();}
  return output;
}
await inBrowser(async ({send,evaluate,until,browserProcessId})=>{
  async function measure(url){
    await send("Page.navigate",{url:"about:blank"});
    await until(()=>evaluate("location.href === 'about:blank'"),"fresh document");
    url.hash="tab=conversation&seed=2s6ur5&actor=13";
    await send("Page.navigate",{url:url.href});
    await until(()=>evaluate("!!document.querySelector('#friend svg')"),"dialogue preview");
    await evaluate("document.getElementById('play').textContent === 'Pauza' && document.getElementById('play').click()");
    const run=()=>evaluate("("+profile+")()",180000);
    const gpu=process.argv.includes("--gpu-memory");
    return gpu || process.argv.includes("--private-memory") ? measurePrivateMemory(browserProcessId,run,gpu) : run();
  }
  const result=process.argv.includes("--baseline")
    ? await withBaselineHtml(async baseline=>{
      const before=[await measure(baseline)];
      const after=[await measure(page),await measure(page)];
      before.push(await measure(baseline));
      return {before,after};
    })
    : await measure(page);
  console.log(JSON.stringify(result,null,2));
},{chromeFlags:["--enable-precise-memory-info"]});
