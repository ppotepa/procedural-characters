import assert from "node:assert/strict";
import { inBrowser } from "../studio/browser-test.mjs";
import { withBaselineHtml } from "./baseline-html.mjs";

function measure() {
  const gallery=document.querySelector("#gallery");
  const input=document.querySelector("#saturation");
  const play=document.querySelector("#play");
  if (play.textContent==="Pauza") play.click();
  const observer=new MutationObserver(()=>{});
  observer.observe(gallery,{attributes:true,childList:true,subtree:true});
  const times=[];
  let svgRootWrites=0, descendants=0, replaced=0, referenceWrites=0;
  try {
    for(let i=0;i<35;i++) {
      input.value=i%2 ? 1.15 : 0.85;
      const start=performance.now();
      input.dispatchEvent(new Event("input",{bubbles:true}));
      times.push(performance.now()-start);
      for(const entry of observer.takeRecords()){
        if(entry.target.closest?.("svg")?.closest("article.ref")) referenceWrites++;
        if(entry.type==="childList") replaced++;
        else if(entry.target.matches?.("svg") && entry.attributeName==="style") svgRootWrites++;
        else if(entry.target.closest?.("svg")) descendants++;
      }
    }
  } finally {observer.disconnect();}
  const sorted=times.slice(5).sort((a,b)=>a-b);
  return {svgRootWrites,descendants,replaced,referenceWrites,median:sorted[14],p95:sorted[28],
    portraits:gallery.querySelectorAll("article svg").length};
}

await withBaselineHtml(async baseline=>{
  await inBrowser(async({send,until,evaluate})=>{
    async function run(url) {
      url.hash="tab=styles&cast=base&compareOutlines=1";
      await send("Page.navigate",{url:url.href});
      await until(()=>evaluate("document.querySelectorAll('#gallery article svg').length===8"),"four style pairs");
      return evaluate("("+measure+")()");
    }
    const before=await run(baseline);
    const after=await run(new URL("../studio/index.html",import.meta.url));
    assert.equal(after.portraits,8);
    assert.equal(after.svgRootWrites,35*4);
    assert.equal(after.referenceWrites,0);
    assert.equal(after.replaced,0);
    assert.equal(after.descendants,0);
    assert.ok(before.descendants>0);
    console.log(JSON.stringify({before,after},null,2));
  });
});
