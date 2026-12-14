import assert from "node:assert/strict";
import {copyFileSync, mkdtempSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join, resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {inBrowser} from "./browser-test.mjs";

const actors = [1, 10, 13];
const size = 96;
const fps = 8;
const samples = 64;
const seed = "2s6ur5";

function installPortraitTest({size, fps}) {
  const get = id => document.getElementById(id);
  const set = (id, value, event = "input") => {
    const element = get(id);
    if (!element) throw Error("Missing control #" + id);
    element.value = value;
    element.dispatchEvent(new Event(event, {bubbles:true}));
  };
  const tiles = () => ["fxVector", "fxMesh"].map(id => get(id)?.firstElementChild);
  const paint = () => new Promise(done => requestAnimationFrame(done));
  async function seek(time, paired = true) {
    const previous = tiles();
    set("time", Math.round(time));
    const deadline = performance.now() + 15000;
    while (performance.now() < deadline) {
      const current = tiles().slice(0, paired ? 2 : 1);
      if (Number(get("time").value) === Math.round(time) && current.every((tile, i) =>
        tile instanceof HTMLCanvasElement && tile !== previous[i] &&
        tile.width === size && tile.height === size)) return current;
      if (paired && !get("error").hidden) throw Error(get("error").textContent);
      await paint();
    }
    throw Error("No fresh portrait at " + time + " ms. " + get("error").textContent);
  }
  const pixels = (tile, x = 0, y = 0) => new Uint32Array(
    tile.getContext("2d").getImageData(x, y, size, size).data.buffer);
  const same = (a, b) => a.length === b.length && a.every((value, i) => value === b[i]);
  async function waitFor(check, label) {
    const deadline = performance.now() + 45000;
    while (performance.now() < deadline) {
      if (check()) return;
      await new Promise(done => setTimeout(done, 25));
    }
    throw Error("Timed out waiting for " + label);
  }
  async function loadSheet(pngURL, metaURL) {
    const [image, meta] = await Promise.all([
      fetch(pngURL).then(response => response.blob()).then(blob => createImageBitmap(blob)),
      fetch(metaURL).then(response => response.json())
    ]);
    const sheet = document.createElement("canvas");
    sheet.width = image.width;
    sheet.height = image.height;
    sheet.getContext("2d").drawImage(image, 0, 0);
    image.close();
    return {sheet, meta};
  }
  async function measure(actor, count, profile, paired = true) {
    const renderers = paired ? ["svg", "webgl"] : ["svg"];
    const rows = renderers.map(renderer => ({
      actor, name:get("actor").options[actor].text, renderer, visibleColor:0,
      coverage:0, shirtColor:0, shirtCoverage:0, eyeColor:0, eyeCoverage:0, identical:0
    }));
    if (profile) {
      set("idlePreset", profile, "change");
      for (const row of rows) row.profile = profile;
    }
    set("actor", actor, "change");
    let before;
    for (let frame = 0; frame < count; frame++) {
      const current = (await seek(frame * 1000 / fps, paired)).map(tile => pixels(tile));
      if (before) for (const [i, rgba] of current.entries()) {
        const row = rows[i], previous = before[i];
        let changed = false;
        for (let p = 0; p < rgba.length; p++) {
          if (rgba[p] === previous[p]) continue;
          changed = true;
          const x = p % size, y = Math.floor(p / size);
          const shirt = y >= 79;
          const eye = x > .33 * size && x < .67 * size && y >= .30 * size && y < .47 * size;
          const alpha = rgba[p] >>> 24, previousAlpha = previous[p] >>> 24;
          if (alpha !== previousAlpha) {
            row.coverage++;
            if (shirt) row.shirtCoverage++;
            if (eye) row.eyeCoverage++;
          }
          if (alpha && previousAlpha && (rgba[p] & 0xFFFFFF) !== (previous[p] & 0xFFFFFF)) {
            row.visibleColor++;
            if (shirt) row.shirtColor++;
            if (eye) row.eyeColor++;
          }
        }
        if (!changed) row.identical++;
      }
      before = current;
    }
    return rows;
  }
  async function portraitMatchesSheet(moments, renderers, seconds) {
    set("fxDuration", seconds);
    const interval = 1000 / Number(get("fps").value);
    const allFrames = !moments;
    moments ??= Array.from({length:Math.ceil(seconds * 1000 / interval)}, (_,i)=>({time:i*interval}));
    const read = async time => (await seek(time, renderers.includes("webgl"))).map(tile => pixels(tile));
    const preview = [], replay = [];
    for (const {time} of moments) preview.push(await read(time));
    if (!allFrames) for (const {time} of moments) {
      await read(time + interval);
      replay.push(await read(time));
    }
    // Export back to back. Closing the first dialog must not abort the second.
    const comparisons = [];
    for (const [tile, renderer] of renderers.entries()) {
      const previews = preview.map(pair => pair[tile]);
      const repeats = replay.map((pair,index) => same(previews[index], pair[tile]));
      set("fxSource", renderer);
      get("fxBake").click();
      await waitFor(() => !get("sheetResult").hidden || get("sheetProgress").hidden, renderer + " sheet");
      if (get("sheetResult").hidden) throw Error(get("sheetStatus").textContent);
      const {sheet, meta} = await loadSheet(get("sheetPNG").href, get("sheetJSON").href);
      const matches = moments.map(({time}, index) => {
        const cell = meta.frames.find(frame => frame.time === time);
        return Boolean(cell && same(previews[index], pixels(sheet, cell.x, cell.y)));
      });
      comparisons.push({renderer, meta, repeats, matches, changed:!allFrames && {
        blink:!same(previews[0], previews[1]), turn:!same(previews[0], previews[2])
      }});
      get("sheetClose").click();
      if (get("sheet").open) throw Error("Sheet dialog did not close");
    }
    return comparisons;
  }
  window.idleBrowserTest = {get, set, tiles, seek, pixels, same, waitFor, loadSheet, measure, portraitMatchesSheet};
}

function sampleProductionProfiles({seed, actor, fps}) {
  const {castFor, createScene, sampleFrame, normalizeIdle} = ProceduralCharacters;
  const person = castFor(seed)[actor], stepMs = 1000 / fps;
  const times = Array.from({length:128}, (_, i) => i * stepMs);
  const read = settings => {
    const scene = createScene(settings);
    return times.map(time => ({time, pose:sampleFrame(person, scene, time, {stepMs}).pose}));
  };
  const poses = Object.fromEntries(Object.keys(ProceduralCharacters.idleProfiles)
    .map(preset => [preset, read({idleProfile:preset})]));
  const off = read({idle:false, idleProfile:"retro"});
  const summary = Object.fromEntries(Object.entries(poses).map(([preset, frames]) => {
    const magnitude = key => Math.max(...frames.map(({pose}) => Math.abs(pose[key] ?? 0)));
    const neutral = poses.still[0].pose;
    return [preset, {
      breath:magnitude("breath"),
      blink:magnitude("blink"),
      turn:magnitude("followYaw"),
      gaze:Math.max(...frames.map(({pose}) => Math.abs(pose.gaze - neutral.gaze))),
      stationary:frames.every(({pose}) => JSON.stringify(pose) === JSON.stringify(frames[0].pose))
    }];
  }));
  const quiet = poses.retro.find(({pose}) => !pose.blink && !pose.followYaw && !pose.followPitch);
  const blink = poses.retro.reduce((a, b) => a.pose.blink >= b.pose.blink ? a : b);
  const turn = poses.retro.filter(({pose}) => !pose.blink)
    .reduce((a, b) => Math.abs(a.pose.followYaw) >= Math.abs(b.pose.followYaw) ? a : b);
  const matchesDisabled = poses.still.every(({pose}, i) => {
    const keys = ["blink", "breath", "followYaw", "followPitch", "tilt", "nod", "brow", "gaze", "vertical"];
    return keys.every(key => (pose[key] ?? 0) === (off[i].pose[key] ?? 0));
  });
  const customized = normalizeIdle({preset:"retro", weights:{breath:.15}, spacing:3});
  const customBreath = Math.max(...read({idleProfile:customized}).map(({pose}) => Math.abs(pose.breath ?? 0)));
  return {
    summary, matchesDisabled, customBreath, moments:[quiet.time, blink.time, turn.time].map(time => ({time})),
    normalized:Object.isFrozen(customized) && Object.isFrozen(customized.weights)
  };
}

async function verifyPortrait(evaluate, settings) {
  const actor = actors[2];
  const {summary, matchesDisabled, customBreath, moments, normalized} = await evaluate(
    `(${sampleProductionProfiles})(${JSON.stringify({seed, actor, fps})})`);
  assert(matchesDisabled && normalized);
  assert(summary.full.breath > 0 && summary.full.blink > 0 && summary.full.turn > 0);
  assert.equal(summary.noBreath.breath, 0);
  assert(summary.noBreath.turn > 0 && summary.noBreath.blink > 0);
  assert(summary.retro.gaze > 0 && summary.retro.turn > 0 && summary.retro.blink > 0);
  assert(summary.turns.turn > 0 && summary.turns.blink > 0);
  assert(summary.eyes.blink > 0);
  assert(summary.still.stationary);
  for (const profile of ["retro", "turns", "eyes", "still"]) assert.equal(summary[profile].breath, 0);
  for (const profile of ["eyes", "still"]) assert.equal(summary[profile].turn, 0);
  assert(customBreath > 0 && customBreath <= summary.full.breath * .151);
  assert.equal(new Set(moments.map(({time}) => time)).size, 3, "distinct rest, blink and turn frames");

  const options = [moments, settings.view === "both" ? ["svg", "webgl"] : ["svg"],
    Math.ceil((Math.max(...moments.map(({time}) => time)) + 125) / 1000)];
  const results = await evaluate(`(async () => {
    const {set, seek, portraitMatchesSheet} = idleBrowserTest;
    set("actor", ${actor}, "change");
    set("idlePreset", "retro", "change");
    await seek(0, ${settings.view === "both"});
    return portraitMatchesSheet(...${JSON.stringify(options)});
  })()`, 120000);
  for (const {renderer, meta, repeats, matches, changed} of results) {
    assert.equal(meta.interval, 125);
    assert.equal(meta.renderer, renderer);
    assert.equal(meta.idleProfile.preset, "retro");
    assert.deepEqual(repeats, [true, true, true], renderer + " repeat seek at rest, blink and turn");
    assert.deepEqual(matches, [true, true, true], renderer + " preview vs PNG at rest, blink and turn");
    assert(changed.blink, renderer + " visible blink");
    assert(changed.turn, renderer + " visible turn or gaze");
  }
  return moments;
}

async function exercisePlayer({seed, actor, time, fps}) {
  const {createPortrait, createScene, sampleFrame} = ProceduralCharacters;
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-600px;width:128px;height:128px";
  document.body.append(host);
  const portrait = createPortrait(host, {seed, index:actor});
  try {
    const scene = createScene({idleProfile:"retro"});
    portrait.setScene({idleProfile:"retro"});
    const stepMs = 1000 / fps;
    const blink = portrait.render(time, false, {stepMs}).pose.blink;
    const expected = sampleFrame(portrait.person, scene, time, {stepMs}).pose.blink;
    const continuous = portrait.render(time, false).pose.blink;
    const unset = {duration:1250, size:32};
    const fixed = await portrait.bake({...unset, frames:3, fps});
    const manual = await portrait.bake({...unset, frames:10, progress(index) {
      if (index === 1) portrait.setScene({mood:"Złość", idleProfile:"still"});
    }});
    const imageBytes = async png => new Uint8Array(await png.arrayBuffer());
    const fixedBytes = await imageBytes(fixed.png);
    const sameSheet = idleBrowserTest.same(fixedBytes, await imageBytes(manual.png));
    portrait.setScene({idleProfile:{preset:"retro", snap:false}});
    const unsnapped = await portrait.bake({...unset, fps});
    const snappedSheet = !idleBrowserTest.same(fixedBytes, await imageBytes(unsnapped.png));
    portrait.setScene({idle:false, idleProfile:"retro"});
    const disabled = await portrait.bake({duration:125, size:32, frames:1});
    return {blink, expected, continuous, sameSheet, snappedSheet,
      fixed:fixed.meta, manual:manual.meta, disabled:disabled.meta};
  } finally {
    portrait.destroy();
    host.remove();
  }
}

async function verifyPlayer(evaluate, moments) {
  const {blink, expected, continuous, sameSheet, snappedSheet, fixed, manual, disabled} = await evaluate(
    `(${exercisePlayer})(${JSON.stringify({seed, actor:actors[2], time:moments[1].time, fps})})`, 60000);
  assert(blink > 0);
  assert.equal(blink, expected, "embedded renderer receives the fixed sampling interval");
  assert.notEqual(blink, continuous, "two-argument player calls still sample continuously");
  assert.equal(fixed.interval, 125);
  assert.equal(fixed.frames.length, 10, "fixed FPS overrides the requested frame count");
  assert.deepEqual(manual, fixed, "manual count uses the same sampling interval and captured metadata");
  assert(sameSheet, "an edited scene never changes an in-progress sheet");
  assert(snappedSheet, "baking uses the interval to snap the accent");
  assert.equal(disabled.idleProfile.preset, "still", "idle:false takes precedence in the exported profile");
}

async function exerciseDialog(phrase) {
  const {get, set, waitFor, loadSheet, same} = idleBrowserTest;
  get("tab-conversation").click();
  set("renderer", "svg", "change");
  set("phrase", phrase);
  get("apply").click();
  set("seek", 875);
  set("pixels", 64, "change");
  const state = () => ({
    time:get("seek").value, duration:get("seek").max, play:get("play").textContent,
    text:get("phrase").value, line:get("line").textContent
  });
  async function exportSide(side) {
    set("side", side, "change");
    get("bake").click();
    await waitFor(() => get("files").querySelectorAll("a").length === 2, "Dialog PNG and JSON");
    const [png, json] = get("files").querySelectorAll("a");
    return {...await loadSheet(png.href, json.href), url:png.href};
  }
  const before = state();
  const fixed = await exportSide(0);
  const revoke = URL.revokeObjectURL;
  let revoked = false;
  URL.revokeObjectURL = url => {
    if (fixed.url === url) revoked = true;
    revoke.call(URL, url);
  };
  try {
    set("idlePreset", "still", "change");
  }
  finally { URL.revokeObjectURL = revoke; }
  const after = state();
  const invalidated = get("files").querySelectorAll("a").length === 0;
  const snippetScene = JSON.parse(get("snippet").textContent.match(/face\.setScene\(([\s\S]+?)\);/)[1]);
  set("fps", 0, "change");
  set("count", 16, "change");
  const left = await exportSide(0), right = await exportSide(1);
  const pixels = ({sheet}) => sheet.getContext("2d").getImageData(0, 0, sheet.width, sheet.height).data;
  return {
    before, after, invalidated, revoked, snippetScene,
    distinct:!same(pixels(left), pixels(right)), fixed:fixed.meta, left:left.meta, right:right.meta
  };
}

async function verifyDialog(evaluate) {
  const phrase = "A short private scene.";
  const {before, after, invalidated, revoked, snippetScene, distinct, fixed, left, right} =
    await evaluate(`(${exerciseDialog})(${JSON.stringify(phrase)})`, 120000);
  assert.deepEqual(after, before, "profile changes preserve the paused scene and text");
  assert.equal(after.time, "875");
  assert.equal(after.play, "Odtwórz");
  assert(after.line.includes(phrase));
  assert(invalidated && revoked, "changing a profile invalidates prior export links");
  assert.equal(fixed.interval, 125);
  assert.equal(fixed.frames.length, Math.ceil(fixed.duration / fixed.interval));
  assert.equal(fixed.idleProfile.preset, "retro");
  assert.equal(left.frames.length, 16);
  assert.equal(left.interval, left.duration / left.frames.length);
  assert.deepEqual(left, right, "both conversations export the same idle settings and time plan");
  assert.deepEqual(left.idleProfile, snippetScene.idleProfile);
  assert.equal(left.idleProfile.preset, "still");
  assert.equal(snippetScene.trust, 92);
  assert.equal(snippetScene.close, 90);
  assert.equal(snippetScene.mask, 4);
  assert(distinct, "the relationship settings remain different");
  for (const meta of [fixed, left, right]) assert(!JSON.stringify(meta).includes(phrase), "exports omit dialogue");
}

// A playing hold advances the performance clock without drawing identical
// images. The exported frame must still carry the current timestamp.
async function checkHold(paired) {
  const {get, set, tiles, seek, waitFor} = idleBrowserTest;
  set("idlePreset", "still", "change");
  await seek(0, paired);
  const start = tiles();
  get("motion").click();
  await waitFor(() => tiles()[0] !== start[0], "entering live playback");
  const held = tiles();
  await waitFor(() => Number(get("time").value) >= 500, "playhead on a static pose");
  const time = Number(get("time").value);
  const reused = tiles().every((tile, i) => tile === held[i]);
  const click = HTMLAnchorElement.prototype.click;
  let download;
  try {
    HTMLAnchorElement.prototype.click = function() { download = fetch(this.href).then(r => r.json()); };
    get("data").click();
  } finally { HTMLAnchorElement.prototype.click = click; }
  const {timeMs, stepMs, idleProfile} = await download;
  set("idlePreset", "full", "change");
  await waitFor(() => tiles()[0] !== held[0], "leaving the static pose");
  get("motion").click();
  return {time, timeMs, stepMs, reused, preset:idleProfile.preset};
}

async function reportProductionCounts(evaluate, paired, allActors) {
  const rows = [];
  const cast = allActors ? Array.from({length:20},(_,i)=>i) : actors;
  const profiles = allActors ? ["full","retro","eyes"] : ["full","retro"];
  for (const actor of cast) for (const profile of profiles) {
    const values = await evaluate(`idleBrowserTest.measure(${actor}, ${samples}, "${profile}", ${paired})`, 180000);
    rows.push(...values);
  }
  const still = await evaluate(`idleBrowserTest.measure(${actors[2]}, ${samples}, "still", ${paired})`, 180000);
  if (allActors) {
    const totals = {};
    for (const row of rows) {
      const key = row.profile+" "+row.renderer;
      const sum = totals[key] ??= {people:0,shirtColor:0,shirtCoverage:0,eyeColor:0,identical:0};
      sum.people++;
      for (const field of ["shirtColor","shirtCoverage","eyeColor","identical"]) sum[field]+=row[field];
    }
    console.table(totals);
  } else console.table([...rows,...still]);
  for (const row of still) assert.equal(row.identical, samples - 1, row.renderer + " static preview");
  for (const row of rows.filter(row => row.profile !== "full")) {
    const full = rows.find(candidate => candidate.actor === row.actor && candidate.renderer === row.renderer && candidate.profile === "full");
    const label = row.name + " " + row.renderer + " " + row.profile;
    assert(full.shirtColor + full.shirtCoverage > 0, label + " full motion reaches the shirt");
    assert.equal(row.shirtColor, 0, label + " static shirt colors");
    assert.equal(row.shirtCoverage, 0, label + " static shirt silhouette");
    assert(row.identical > full.identical, label + " has quiet intervals between gestures");
    assert(row.eyeColor > 0, row.name + " " + row.renderer + " retained eye motion");
  }
}

// Exercise the real SVG rigs on a common deterministic browser clock. Twelve
// seconds is long enough to include a retro glance even from a cold start.
function installTestClock() {
  let time=1000, sequence=0;
  const pending=new Map();
  performance.now=()=>time;
  window.requestAnimationFrame=callback=>{pending.set(++sequence,callback);return sequence;};
  window.cancelAnimationFrame=id=>pending.delete(id);
  window.advanceFrame=()=>{
    time+=125;
    const callbacks=[...pending.values()];
    pending.clear();
    for (const callback of callbacks) callback(time);
  };
}

function measureOtherViews() {
  const get=id=>document.getElementById(id);
  const set=(id,value,event="change")=>{
    get(id).value=value;
    get(id).dispatchEvent(new Event(event,{bubbles:true}));
  };
  const targets={
    styles:"#gallery article[data-selected] svg",
    expressions:"#face svg",
    walkers:"#cast article[data-selected] svg",
  };
  set("fps",8);
  const result={};
  for (const [view,selector] of Object.entries(targets)) {
    const rows=result[view]={};
    for (const profile of ["still","eyes","retro","full"]) {
      get("tab-"+view).click();
      set("idlePreset",profile);
      if (view==="styles") {
        if (!get("focusCast").checked) get("focusCast").click();
        set("mode","idle");
      }
      const svg=document.querySelector(selector);
      const transform=layer=>svg.querySelector("[data-layer="+layer+"]").getAttribute("transform");
      const mask=svg.querySelector("[data-layer=eye-left] clipPath path,clipPath[id*=eye] path");
      const walking=document.querySelector("#cast article[data-selected] > canvas");
      const samples={gaze:new Set(),head:new Set(),shirt:new Set(),lid:new Set(),walk:new Set()};
      for (let i=1;i<=96;i++) {
        if (view==="styles") {
          set("seek",125*i,"input");
          if (get("seek").valueAsNumber!==125*i) throw Error("Style seek lost frame "+i);
        }
        window.advanceFrame();
        samples.gaze.add(transform("iris-left"));
        samples.head.add(transform("head"));
        samples.shirt.add(transform("shirt"));
        samples.lid.add(mask.getAttribute("d"));
        if (walking && i<=16) samples.walk.add(walking.toDataURL());
      }
      rows[profile]=Object.fromEntries(Object.entries(samples).map(([key,set])=>[key,set.size]));
    }
  }
  return result;
}

async function verifyOtherViews({send,until,evaluate},url) {
  await send("Page.addScriptToEvaluateOnNewDocument",{source:`(${installTestClock})()`});
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
  await send("Page.navigate",{url:"about:blank"});
  await until(()=>evaluate("!!window.advanceFrame"),"isolated test clock");
  url.hash=new URLSearchParams({tab:"portrait",seed,actor:13,view:"svg"});
  await send("Page.navigate",{url:url.href});
  await until(()=>evaluate('!!document.querySelector("#idlePreset")'),"portrait controls");
  const result=await evaluate(`(${measureOtherViews})()`,60000);
  for (const [view,{still,eyes,retro,full}] of Object.entries(result)) {
    const walk=view==="walkers"?8:0;
    assert.deepEqual(still,{gaze:1,head:1,shirt:1,lid:1,walk},view+" static");
    assert.deepEqual(eyes,{...still,lid:2},view+" blink only");
    assert(retro.shirt===1 && retro.head===1 && retro.gaze>1 && retro.walk===walk,view+" retro");
    assert(full.shirt>1 && full.head>1 && full.gaze>1 && full.walk===walk,view+" full");
  }
}

async function verifyFrameRates(evaluate, paired) {
  const renderers = paired ? ["svg","webgl"] : ["svg"];
  const cases = [[4,"retro"],[6,"eyes"],[8,"turns"],[10,"noBreath"],[12,"retro"],
    [15,"full"],[20,"retro"],[24,"noBreath"],[30,"retro"]];
  let count=0;
  for (const [rate,preset] of cases) {
    const results=await evaluate(`(async () => {
      const {get,set,portraitMatchesSheet}=idleBrowserTest;
      set("fps",${rate},"change");
      set("idlePreset","${preset}","change");
      if ("${preset}"==="noBreath") {
        get("idleEdit").click();
        set("idle-eyes",31);
        set("idle-turn",45);
        get("idleSnap").click();
        get("idleClose").click();
      }
      return portraitMatchesSheet(null,${JSON.stringify(renderers)},2.1);
    })()`,120000);
    for (const {renderer,meta,matches} of results) {
      const label=renderer+" "+rate+" FPS";
      assert.equal(meta.interval,1000/rate,label);
      assert.equal(meta.frames.length,Math.ceil(2.1*rate),label);
      assert.equal(meta.idleProfile.preset,preset,label);
      if (preset==="noBreath") assert.equal(meta.idleProfile.weights.eyes,.31,label);
      assert.equal(matches.length,meta.frames.length,label);
      assert.equal(matches.indexOf(false),-1,label+" mismatched PNG cell");
      count+=matches.length;
    }
  }
  console.log(count+" PNG cells identical to the preview at all nine fixed frame rates.");
}

const args = process.argv.slice(2);
const baseline = args[0] === "--baseline";
const legacyPath = baseline ? args[1] : undefined;
assert(baseline ? args.length<=2 : args.every(arg=>["--all-fps","--all-actors"].includes(arg)),
  "Usage: node studio/idle-browser.mjs [--baseline [legacy HTML] | --all-fps --all-actors]");

await inBrowser(async ({send, evaluate, until, downloads}) => {
  const html = legacyPath ? resolve(legacyPath) : join(downloads, "Studio.html");
  if (!legacyPath) copyFileSync(new URL("index.html", import.meta.url), html);
  const url = pathToFileURL(html);
  url.hash = new URLSearchParams({tab:"portrait", seed, actor:actors[0], view:"both",
    color:1, hair:1, extras:1, yaw:-2, pitch:0, body:0, emotion:"Spokój", fx:"lcd"});
  await send("Page.navigate", {url:url.href});
  await until(() => evaluate('!!document.querySelector("#vector svg")'), "first portrait");
  await evaluate(`(${installPortraitTest})(${JSON.stringify({size, fps})})`);
  const settings = await evaluate(`(() => {
    const {get, set} = idleBrowserTest;
    set("fps", ${fps}, "change");
    set("fxSize", ${size});
    return {
      seed:get("seed").value, view:get("stage").dataset.view,
      palette:get("fxPalette").value, size:Number(get("fxSize").value), fps:Number(get("fps").value),
      stability:Number(get("fx-stability").value), features:Number(get("fx-features").value),
      color:get("color").getAttribute("aria-pressed") === "true",
      hair:get("hair").checked, extras:get("extras").checked, shadows:get("shadows").checked,
      idle:get("action").value, emotion:get("emotion").value,
      yaw:Number(get("yaw").value), pitch:Number(get("pitch").value), body:Number(get("body").value),
      azimuth:Number(get("azimuth").value), elevation:Number(get("elevation").value), fill:Number(get("fill").value)
    };
  })()`);
  assert.deepEqual(settings, {
    seed, view:baseline ? "both" : settings.view, palette:"handheld", size, fps, stability:92, features:95,
    color:true, hair:true, extras:true, shadows:true, idle:"idle", emotion:"Spokój",
    yaw:-2, pitch:0, body:0, azimuth:-49, elevation:34, fill:38
  });
  if (baseline) {
    const counts = [];
    for (const actor of actors) {
      const rows = await evaluate(`idleBrowserTest.measure(${actor}, ${samples})`, 180000);
      assert.equal(rows[0].name, "NPC " + String(actor + 1).padStart(2, "0"));
      for (const row of rows) {
        assert(row.visibleColor > 0 && row.eyeColor > 0 && row.identical < samples - 1,
          row.name + " " + row.renderer + " should animate");
      }
      counts.push(...rows);
      console.table(rows);
    }
    const path = join(mkdtempSync(join(tmpdir(), "pc-idle-baseline-")), "baseline.json");
    writeFileSync(path, JSON.stringify({settings, samples, stepMs:1000 / fps, counts}, null, 2) + "\n");
    console.log("Idle baseline:", path);
  } else {
    assert(["both", "svg"].includes(settings.view), "portrait view with SVG fallback");
    await reportProductionCounts(evaluate, settings.view === "both",args.includes("--all-actors"));
    const hold = await evaluate(`(${checkHold})(${settings.view === "both"})`);
    assert.deepEqual(hold, {time:hold.time, timeMs:hold.time, stepMs:125, reused:true, preset:"still"});
    const moments = await verifyPortrait(evaluate, settings);
    await verifyPlayer(evaluate, moments);
    if (args.includes("--all-fps")) {
      await verifyFrameRates(evaluate,settings.view==="both");
      await evaluate('idleBrowserTest.set("fps",8,"change"); idleBrowserTest.set("idlePreset","retro","change")');
    }
    await verifyDialog(evaluate);
    await evaluate(`{
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        return type === "webgl2" ? null : getContext.call(this, type, ...args);
      };
      idleBrowserTest.set("renderer", "webgl", "change");
    }`);
    await until(() => evaluate('document.querySelectorAll(".face svg").length === 2 && !document.getElementById("rendererNote").hidden'),
      "Dialog SVG fallback");
    await verifyOtherViews({send,until,evaluate},url);
    console.log("Idle across five views, walk cycle, preview and PNG parity, repeat seeking, Dialog exports and SVG fallback passed.");
  }
});
