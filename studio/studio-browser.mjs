import assert from "node:assert/strict";
import {copyFileSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
import {setTimeout as sleep} from "node:timers/promises";
import {inBrowser} from "./browser-test.mjs";

await inBrowser(async ({send,evaluate,until,downloads}) => {
  // Prove the document also works renamed, away from the source directory.
  const path = join(downloads,"Moje studio.html");
  copyFileSync(new URL("index.html",import.meta.url),path);
  await send("Page.navigate",{url:pathToFileURL(path).href});
  await until(() => evaluate('!!document.querySelector("#vector svg")'),"first paired render");
  await evaluate(`window.sessionTest = {
    actor:document.querySelector("#actor"), portrait:document.querySelector("#portrait"),
    time:document.querySelector("#time"), idle:document.querySelector("#idlePreset")
  }`);
  const click = id => evaluate('document.getElementById('+JSON.stringify(id)+').click()');
  const clickSelector = selector => evaluate('document.querySelector('+JSON.stringify(selector)+').click()');
  const set = (id,value,event="change") => evaluate(`{
    const el = document.getElementById(${JSON.stringify(id)});
    el.value = ${JSON.stringify(value)};
    el.dispatchEvent(new Event("${event}", {bubbles:true}));
  }`);
  const tab = name => click("tab-"+name);
  const selected = name => evaluate(`document.querySelector('.studio-nav [aria-selected=true]').dataset.tab === "${name}"`);
  async function checkLayout(name) {
    assert(await selected(name));
    assert(await evaluate(`sessionTest.actor === document.querySelector("#actor") &&
      sessionTest.idle === document.querySelector("${name==="portrait"?".idle-bar":"#session"} #idlePreset") &&
      document.querySelectorAll("#fps").length === 1 &&
      document.querySelectorAll("#workspace > .editor").length === 1 &&
      !document.querySelector("iframe,script[src],link[rel=stylesheet]") &&
      !location.hash.includes("sekret")`));
    const duplicates = await evaluate(`[...document.querySelectorAll('[id]')].filter(n => !n.ownerSVGElement && document.getElementById(n.id)!==n).map(n=>n.id)`);
    assert.deepEqual(duplicates,[],name+" control IDs");
    for (const width of [1366,375,320]) {
      await send("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:width<500});
      const overflow = await evaluate("document.documentElement.scrollWidth-innerWidth");
      if (process.env.PC_SCREENSHOTS && width !== 320) {
        const screenshot = await send("Page.captureScreenshot",{format:"png"});
        writeFileSync(join(tmpdir(),"pc-"+name+"-"+width+".png"),Buffer.from(screenshot.data,"base64"));
      }
      assert(overflow<=0,name+" overflow at "+width+"px by "+overflow);
    }
    await send("Emulation.setDeviceMetricsOverride",{width:1366,height:900,deviceScaleFactor:1,mobile:false});
  }

  await checkLayout("portrait");
  await set("actor",13);
  await set("fps",12);
  await set("time",0,"input");
  await evaluate("sessionTest.time.focus()");
  for (const [key,expected] of [["ArrowRight",83],["ArrowRight",167],["ArrowLeft",83],["ArrowLeft",0]]) {
    const code = key==="ArrowRight" ? 39 : 37;
    for (const type of ["rawKeyDown","keyUp"]) {
      await send("Input.dispatchKeyEvent",{type,key,code:key,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});
    }
    assert.equal(await evaluate("new Promise(done=>requestAnimationFrame(()=>done(sessionTest.time.valueAsNumber)))"),
      expected,"one fractional frame per arrow key");
  }
  await set("fps",8);
  await click("fxTab");
  await evaluate("document.querySelector('[data-profile=lcd]').click()");
  await set("time",2750,"input");
  await until(() => evaluate("sessionTest.time.value==='2750' && !!document.querySelector('#fxVector canvas')"),"paused FX");

  assert.equal(await evaluate('document.querySelector("#idlePreset").value'),"full");
  await set("idlePreset","retro");
  const portraitSettings = () => evaluate(`[
    sessionTest.actor.value, sessionTest.time.value, document.querySelector("#fps").value,
    document.querySelector("#fxProfiles [aria-pressed=true]").dataset.profile
  ]`);
  assert.deepEqual(await portraitSettings(),["13","2750","8","lcd"]);
  const escapeIdle = () => evaluate(`document.activeElement.dispatchEvent(new KeyboardEvent(
    "keydown",{key:"Escape",bubbles:true,cancelable:true}))`);
  for (const width of [1366,375,320]) {
    const height = 760;
    await send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width<500});
    const origin = await evaluate("window.scrollTo(0,125); window.scrollY");
    await click("idleEdit");
    assert(await evaluate(`(() => {
      const panel = document.querySelector("#idlePanel").getBoundingClientRect();
      const figure = document.querySelector(".portrait figure").getBoundingClientRect();
      const controls = document.querySelector("#idleBasic").getBoundingClientRect();
      return (${width}>880 ? panel.left>=figure.right : panel.top>=figure.bottom) &&
        controls.top>=0 && controls.bottom<=innerHeight &&
        document.documentElement.scrollWidth<=${width} &&
        document.querySelector("#idleEdit").getAttribute("aria-expanded")==="true" &&
        document.activeElement.id==="idleClose" && document.querySelector("#portraitPanels").hidden;
    })()`),"Idle controls layout at "+width+"px");
    await escapeIdle();
    assert.deepEqual(await evaluate(`[
      document.querySelector("#idlePanel").hidden, document.activeElement.id, window.scrollY,
      document.querySelector("#fxTab").getAttribute("aria-selected"),document.querySelector("#effects").hidden
    ]`),[true,"idleEdit",origin,"true",false],"Close idle controls at "+width+"px");
  }
  await send("Emulation.setDeviceMetricsOverride",{width:1366,height:900,deviceScaleFactor:1,mobile:false});
  await click("idleEdit");
  assert(await evaluate(`document.querySelector("#idleSnap").checked &&
    document.querySelector("#idleSpacing").value==="2" && !document.querySelector("#idleMore").open`));
  await set("idle-blink",34,"input");
  const toggleBlink = () => clickSelector('[data-idle-toggle="blink"]');
  await toggleBlink();
  assert.deepEqual(await evaluate(`[
    document.querySelector("#idlePreset").value,
    document.querySelector('[data-idle-weight="blink"]').value,
    document.querySelector('[data-idle-weight="blink"]').disabled,
    document.querySelector("#idleSnap").disabled
  ]`),["custom","34",true,true]);
  await toggleBlink();
  assert(await evaluate(`document.querySelector("#idle-blink").value==="34" &&
    !document.querySelector("#idle-blink").disabled`),"Blink strength restored");
  await click("idleReset");
  assert(await evaluate(`document.querySelector("#idlePreset").value==="retro" &&
    document.querySelector("#idle-blink").value==="100"`),"Restore retro defaults");
  await set("idle-blink",34,"input");
  await click("idleJumpBlink");
  await until(() => evaluate("Number(sessionTest.time.value)>2750"),"jump to next blink");
  await set("time",2750,"input");
  await until(() => evaluate("sessionTest.time.value==='2750'"),"restore paused time");
  await click("idleCompare");
  assert(await evaluate('document.querySelector("#idleCompare").getAttribute("aria-pressed")==="true"'));
  assert.deepEqual(await portraitSettings(),["13","2750","8","lcd"],"Compare on the same frame");
  await click("idleClose");
  assert(await evaluate(`document.querySelector("#idleCompare").getAttribute("aria-pressed")==="false" &&
    document.querySelector("#idleActions").hidden && document.querySelector("#idlePreset").value==="custom" &&
    document.querySelector("#idle-blink").value==="34"`),"Close compare and retain settings");
  await click("idleEdit");
  await click("idleCompare");

  await tab("styles");
  await checkLayout("styles");
  assert.equal(await evaluate('document.querySelector("#gallery [data-selected] a").textContent'),"NPC 14");
  await click("pin");
  await click("focusCast");
  assert.equal(await evaluate('document.querySelectorAll("#gallery article:not([hidden])").length'),2);
  await set("mode","idle");
  await set("seek",125,"input");
  assert.equal(await evaluate('document.querySelector("#seek").value'),"125","pausing the style view retains the requested frame");
  await click("next");
  assert.equal(await evaluate('document.querySelector("#gallery article:not([hidden]) a").textContent'),"NPC 15");
  await click("prev");
  await click("focusCast");
  await evaluate('document.querySelector("#gallery [data-selected].ref a").click()');
  assert(await evaluate('location.hash.includes("side=A") && sessionTest.actor.value==="13"'));
  await checkLayout("expressions");
  await set("language","EN");
  await set("phrase","A sekret line","input");
  await set("energy",19,"input");
  await tab("conversation");
  await checkLayout("conversation");
  assert(await evaluate('document.querySelector("#language").value==="EN" && document.querySelector("#line").textContent.includes("sekret")'));
  await set("seek",750,"input");
  await set("fps",12);
  await tab("walkers");
  await checkLayout("walkers");
  assert.deepEqual(await evaluate(`[
    document.querySelector("#cast [data-selected] button").textContent,
    JSON.parse(decodeURIComponent(document.querySelector("#cast [data-selected] a[download$='.json']").href.split(",")[1])).fps
  ]`),["NPC 14",12]);
  await click("nextPage");
  assert.equal(await evaluate("sessionTest.actor.value"),"17");
  await click("prevPage");
  await evaluate("history.back()");
  await until(()=>selected("conversation"),"browser Back");
  assert.equal(await evaluate('document.querySelector("#seek").value'),"750");
  await evaluate("history.forward()");
  await until(()=>selected("walkers"),"browser Forward");
  await evaluate('document.querySelector("#tab-walkers").dispatchEvent(new KeyboardEvent("keydown",{key:"Home"}))');
  await until(()=>evaluate("!!document.querySelector('#fxMesh canvas')"),"cached portrait");
  assert(await evaluate(`sessionTest.portrait === document.querySelector("#portrait") &&
    sessionTest.time.value==="2750" && document.querySelector("#fxSize").value==="64" &&
    document.querySelector("#fps").value==="12" && document.querySelector("#phrase").value==="A sekret line" &&
    document.querySelector("#idlePreset").value==="custom" && document.querySelector("#idle-blink").value==="34"`));
  assert(await evaluate('document.querySelector("#idleCompare").getAttribute("aria-pressed")==="false"'),"Leaving Portrait clears preview comparison");
  await click("idleClose");
  await click("motion");
  await until(()=>evaluate('Number(sessionTest.time.value)>2750'),"portrait resumed");
  await tab("expressions");
  assert.equal(await evaluate('document.querySelector("#energy").value'),"19");
  const frozen = await evaluate("sessionTest.time.value");
  await sleep(350);
  assert.equal(await evaluate("sessionTest.time.value"),frozen,"inactive portrait stopped");
  await set("castMode","base");
  await set("actor","1");
  await tab("portrait");
  await until(()=>evaluate("document.querySelector('#badge').textContent.includes('Marta')"),"base portrait");
  await tab("conversation");
  assert(await evaluate('sessionTest.actor.selectedOptions[0].text==="Marta" && !document.querySelector("#snippet").textContent.includes("2s6ur5")'));
  await tab("styles");
  assert.equal(await evaluate("document.querySelectorAll('#gallery article').length"),8);
  await set("castMode","npc");
  assert.equal(await evaluate("sessionTest.actor.value"),"13","return to same NPC from base cast");
  await set("seed","Łódź 2006");
  await set("actor",10);
  await tab("walkers");
  await send("Page.reload");
  await until(()=>evaluate(`!window.sessionTest && document.querySelector("#cast [data-selected] button")?.textContent==="NPC 11" &&
    document.getElementById("seed").value==="Łódź 2006" && document.getElementById("fps").value==="12"`),"offline reload");
  assert.equal(await evaluate('document.querySelector("#session #idlePreset").value'),"full","fresh session on a non-portrait tab");
  await set("idlePreset","turns");
  // A browser without WebGL must still be able to open both portrait editors.
  await evaluate(`{
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type,...args) {
      return type === "webgl2" ? null : original.call(this,type,...args);
    };
  }`);
  await tab("portrait");
  await until(()=>evaluate("document.querySelector('#stage').dataset.view==='svg' && !!document.querySelector('#vector svg')"),"2D fallback");
  assert.equal(await evaluate('document.querySelector(".idle-bar #idlePreset").value'),"turns","choice follows the first visit to Portrait");
  await set("idlePreset","retro");
  await click("autoLook");
  await click("idleEdit");
  assert(await evaluate(`document.querySelector('[data-idle-toggle="turn"]').disabled &&
    !document.querySelector("#idle-turn-note").hidden &&
    document.querySelector('[data-idle-toggle="eyes"]').disabled &&
    !document.querySelector("#idle-eyes-note").hidden`),"Unavailable motion controls explain why");
  await escapeIdle();
  await tab("conversation");
  await set("renderer","webgl");
  assert(await evaluate("document.querySelectorAll('.face svg').length===2 && !document.querySelector('#rendererNote').hidden"));
  await evaluate("location.hash = new URLSearchParams({tab:'expressions',seed:'Łódź 2006',actor:13})");
  await until(()=>selected("expressions"),"pasted link with the same seed");
  await set("castMode","base");
  await set("castMode","npc");
  assert(await evaluate('document.querySelector("#actor").value==="13" && document.querySelector("#seed").value==="Łódź 2006"'));
  // Loading a live portrait or changing its profile must respect the OS setting.
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
  await send("Page.navigate",{url:"about:blank"});
  await until(()=>evaluate("location.href==='about:blank'"),"fresh reduced-motion page");
  await send("Page.navigate",{url:pathToFileURL(path).href+"#tab=portrait&view=svg&live=1&actor=13"});
  await until(()=>evaluate("!!document.querySelector('#vector svg')"),"reduced motion portrait");
  await set("idlePreset","retro");
  await sleep(350);
  assert(await evaluate('document.querySelector("#motion").dataset.playing!=="true" && document.querySelector("#time").value==="0"'));
  await tab("styles");
  assert.equal(await evaluate('document.querySelector("#play").getAttribute("aria-pressed")'),"false");
  await tab("expressions");
  assert.equal(await evaluate('document.querySelector("#idle").checked'),false);
  await tab("conversation");
  assert.equal(await evaluate('document.querySelector("#play").textContent'),"Odtwórz");
  await tab("walkers");
  assert(await evaluate('!document.querySelector("#walking").checked && document.querySelector("#idlePreset").value==="retro"'));
  console.log("Portable HTML, all tabs, keyboard, history, state, idle rendering, reduced motion and mobile layouts passed.");
});
