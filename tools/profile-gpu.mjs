import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { inBrowser } from "../studio/browser-test.mjs";
import { withBaselineHtml } from "./baseline-html.mjs";

async function profileGpu() {
  const api = window.ProceduralCharacters;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const start = performance.now();
  const draw = api.webglTarget(canvas);
  const contextMs = performance.now() - start;
  const gl = canvas.getContext("webgl2");
  const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  const debug = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);

  const summarize = samples => {
    const sorted = [...samples].sort((a,b)=>a-b);
    const rank = q => sorted[Math.ceil(sorted.length*q)-1];
    return {count:samples.length, median:rank(.5), p95:rank(.95),
      total:samples.reduce((sum,value)=>sum+value,0)};
  };

  try {
    if (!timer || gl.getQuery(timer.TIME_ELAPSED_EXT,gl.QUERY_COUNTER_BITS_EXT) === 0) {
      return {renderer,contextMs,available:false};
    }

    // Exclude mesh preparation and upload by starting at the first clear.
    // End the guide query before readPixels so it excludes the synchronous read.
    async function batch(work, count, guide = false) {
      const queries = [];
      const submissionMs = [];
      const readbackMs = [];
      const clear = gl.clear;
      const readPixels = gl.readPixels;
      let active = false, started = false, current;
      gl.clear = function(...args) {
        if (!started) {
          gl.beginQuery(timer.TIME_ELAPSED_EXT,current);
          active=started=true;
        }
        return clear.apply(this,args);
      };
      function stop() {
        if (active) gl.endQuery(timer.TIME_ELAPSED_EXT);
        active = false;
      }
      if (guide) {
        gl.readPixels = function(...args) {
          stop();
          const before = performance.now();
          try { return readPixels.apply(this,args); }
          finally { readbackMs.push(performance.now()-before); }
        };
      }
      gl.getParameter(timer.GPU_DISJOINT_EXT);
      try {
        for (let i=0;i<count;i++) {
          current=gl.createQuery();
          if (!current) throw Error("GPU timer allocation failed");
          queries.push(current);
          const before = performance.now();
          started=false;
          work(i);
          if (!started) throw Error("Pass did not clear its target");
          if (guide && active) throw Error("Guide did not submit readPixels");
          stop();
          submissionMs.push(performance.now()-before);
        }
        gl.flush();
        const deadline = performance.now()+15000;
        // Yield to Chromium before checking query availability.
        do {
          await new Promise(resolve=>requestAnimationFrame(resolve));
          if (gl.getParameter(timer.GPU_DISJOINT_EXT)) return null;
          if (gl.isContextLost()) throw Error("Context lost during GPU timer batch");
          if (performance.now()>deadline) throw Error("GPU timer results did not arrive");
        } while (queries.some(query=>!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)));
        const gpuMs=queries.map(query=>gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6);
        if (gpuMs.some(value=>!Number.isFinite(value)||value<0) || !gpuMs.some(value=>value>0)) {
          throw Error("Invalid GPU timer results");
        }
        return {gpuMs:summarize(gpuMs),submissionMs:summarize(submissionMs),
          ...(guide?{readbackMs:summarize(readbackMs)}:{})};
      } finally {
        stop();
        gl.clear=clear;
        if (guide) gl.readPixels=readPixels;
        for (const query of queries) gl.deleteQuery(query);
      }
    }

    async function measure(work,count,guide,prepare) {
      for (let attempt=0;attempt<3;attempt++) {
        prepare?.();
        const result=await batch(work,count,guide);
        if (result) return {...result,discardedBatches:attempt};
      }
      throw Error("GPU clock changed in three consecutive timer batches");
    }
    const person=api.castFor("2s6ur5")[13];
    const scene=api.createScene({mode:"speech",text:"Dzień dobry, miło cię widzieć."});
    const frames=Array.from({length:30},(_,i)=>api.sampleFrame(person,scene,i*125,{stepMs:125}));
    const plain={yaw:15,shadows:false};
    const shadowed={yaw:15,shadows:true};
    const firstDraw=await measure(()=>draw(frames[0],plain),1);
    for (let i=0;i<5;i++) draw(frames[i],plain);
    const color=await measure(i=>draw(frames[i],plain),frames.length);
    for (let i=0;i<5;i++) draw(frames[i],shadowed);
    const colorAndShadow=await measure(i=>draw(frames[i],shadowed),frames.length);
    const fixed=frames[0];
    const cameraPass=(view,i)=>draw(fixed,{...view,yaw:15+i/4});
    for (let i=0;i<5;i++) cameraPass(plain,i);
    const cameraOnly=await measure(i=>cameraPass(plain,i),frames.length);
    for (let i=0;i<5;i++) cameraPass(shadowed,i);
    const cameraAndShadow=await measure(i=>cameraPass(shadowed,i),frames.length);
    const writeGuide=i=>draw(frames[i],{...shadowed,yaw:15+i/4});
    for (let i=0;i<5;i++) {
      writeGuide(i);
      draw.readGuide(192,3);
    }
    const guidePass=[];
    for (let i=0;i<frames.length;i++) {
      guidePass.push(await measure(()=>draw.readGuide(192,3),1,true,()=>writeGuide(i)));
    }
    const guide={
      gpuMs:summarize(guidePass.map(result=>result.gpuMs.total)),
      submissionMs:summarize(guidePass.map(result=>result.submissionMs.total)),
      readbackMs:summarize(guidePass.map(result=>result.readbackMs.total)),
      discardedBatches:guidePass.reduce((sum,result)=>sum+result.discardedBatches,0),
    };
    return {renderer,available:true,contextMs,firstDraw,color,colorAndShadow,cameraOnly,cameraAndShadow,guide};
  } finally { draw.dispose?.(); }
}

await inBrowser(async ({send,until,evaluate})=>{
  async function measure(path) {
    const url=new URL(path);
    url.hash="tab=conversation&seed=2s6ur5&actor=13";
    await send("Page.navigate",{url:url.href});
    await until(()=>evaluate("!!document.querySelector('#friend svg')"),"scene ready");
    await evaluate("document.getElementById('play').textContent === 'Pauza' && document.getElementById('play').click()");
    return evaluate("("+profileGpu+")()",180000);
  }
  const current=pathToFileURL(resolve("studio/index.html"));
  const result=await withBaselineHtml(async baseline=>{
    const before=[await measure(baseline)];
    const after=[await measure(current),await measure(current)];
    before.push(await measure(baseline));
    return {before,after};
  });
  console.log(JSON.stringify(result,null,2));
  if ([...result.before,...result.after].some(run=>!run.available)) process.exitCode=1;
});
