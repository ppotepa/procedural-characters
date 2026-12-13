import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const chromePath = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find(candidate => candidate && existsSync(candidate));
assert(chromePath, "Chrome or Edge is required. Set CHROME_PATH to override discovery.");
const output = process.argv[2] ?? join(tmpdir(), "painted-style-lab.png");
const profile = mkdtempSync(join(tmpdir(), "painted-style-chrome-"));
const chrome = spawn(chromePath, [
  "--headless=new", "--remote-debugging-port=0", "--no-first-run",
  "--no-default-browser-check", `--user-data-dir=${profile}`, "about:blank",
], { stdio: "ignore" });
let ws;
let launchError;
chrome.on("error", error => { launchError = error; });

async function until(check, label) {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (await check()) return;
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

try {
  const portFile = join(profile, "DevToolsActivePort");
  let endpoint;
  await until(async () => {
    if (launchError) throw launchError;
    if (chrome.exitCode !== null) throw new Error(`Browser exited with code ${chrome.exitCode}`);
    if (!existsSync(portFile)) return false;
    const port = readFileSync(portFile, "utf8").split(/\r?\n/, 1)[0];
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(1000) });
      endpoint = (await response.json()).find(target => target.type === "page")?.webSocketDebuggerUrl;
    } catch {
      return false;
    }
    return Boolean(endpoint);
  }, "the browser's DevTools endpoint");

  ws = new WebSocket(endpoint);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  const errors = [];
  const pending = new Map();
  let nextId = 0;
  ws.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    pending.get(message.id)?.(message);
    if (message.method === "Runtime.exceptionThrown") {
      const details = message.params.exceptionDetails;
      errors.push(details.exception?.description ?? details.text);
    }
  });
  async function send(method, params = {}) {
    const id = ++nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`DevTools command timed out: ${method}`));
      }, 5000);
      pending.set(id, response => {
        clearTimeout(timer);
        pending.delete(id);
        if (response.error) reject(new Error(`${method}: ${response.error.message}`));
        else resolve(response.result);
      });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    }
    return result.result.value;
  }
  async function open(file, selector) {
    const url = new URL(file, import.meta.url);
    const result = await send("Page.navigate", { url: url.href });
    assert.equal(result.errorText, undefined);
    await until(() => evaluate(`
      location.href === ${JSON.stringify(url.href)} &&
      document.readyState === "complete" &&
      Boolean(document.querySelector(${JSON.stringify(selector)}))
    `), file);
  }
  async function gallery(expected) {
    const result = await evaluate(`Array.from(document.querySelectorAll("#gallery article"), card =>
      Boolean(card.querySelector("svg")))`);
    assert.equal(result.length, expected, "gallery size");
    assert(result.every(Boolean), "each card displays an SVG");
  }

  async function checkAnatomy(expected) {
    const portraits = await evaluate(`Array.from(document.querySelectorAll("#gallery article svg"), svg => {
      const part = name => svg.querySelector('[data-layer="' + name + '"]');
      const box = name => part(name)?.getBoundingClientRect();
      const bounds = svg.getBoundingClientRect();
      const skin = box("skin"), neck = box("neck"), shirt = box("shirt");
      const overlaps = (a, b) => !!a && !!b && Math.min(a.bottom,b.bottom) > Math.max(a.top,b.top);
      const hasPath = node => !!(node?.matches("path[d]") || node?.querySelector("path[d]"));
      const hair = [box("hair-front"), box("hair-back")].filter(Boolean);
      return {
        shirtAndNeckPaths: hasPath(part("shirt")) && hasPath(part("neck")),
        noseParts: ["nostrils","bridge","tip"].every(name =>
          hasPath(part("nose")?.querySelector('[data-layer="' + name + '"]'))),
        shirtReachesBottom: !!shirt && shirt.height > 0 && shirt.bottom >= bounds.bottom - 0.25,
        neckJoinsFaceAndShirt: overlaps(neck,skin) && overlaps(neck,shirt),
        hairFitsAboveFace: hair.length > 0 && hair.every(rect => rect.height > 0 && rect.top >= bounds.top - 0.25),
      };
    })`);
    assert.equal(portraits.length, expected);
    for (const [index, checks] of portraits.entries()) {
      for (const [property, passed] of Object.entries(checks)) {
        assert(passed, `Portrait ${index + 1} of ${expected}: ${property}`);
      }
    }
  }

  await send("Runtime.enable");
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  await open("styles.html", "#gallery article svg");
  await gallery(4);
  await checkAnatomy(4);

  const first = "#gallery article svg";
  const getMarkup = () => evaluate(`document.querySelector(${JSON.stringify(first)}).outerHTML`);
  const eyeBefore = await getMarkup();
  await evaluate(`{
    window.testPortrait = document.querySelector(${JSON.stringify(first)});
    const eyes = document.querySelector("#eyes");
    eyes.value = eyes.value === eyes.max ? eyes.min : eyes.max;
    eyes.dispatchEvent(new Event("input", { bubbles: true }));
  }`);
  await until(async () => await getMarkup() !== eyeBefore, "the eyes slider to update the SVG");
  assert(await evaluate(`window.testPortrait === document.querySelector(${JSON.stringify(first)})`), "slider keeps the SVG node");

  async function selectPreset(preset) {
    await evaluate(`{
      const select = document.querySelector("#preset");
      select.value = ${JSON.stringify(preset)};
      if (!select.value) throw new Error("Missing preset option");
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }`);
  }
  const snapshots = new Set();
  for (const preset of ["classic", "editorial", "painted"]) {
    await selectPreset(preset);
    await gallery(4);
    // Compare visual attributes and geometry, ignoring instance-specific SVG IDs.
    snapshots.add(await evaluate(`Array.from(document.querySelectorAll("#gallery article:first-child svg *"),
      node => ["d","fill","stroke","stroke-width","opacity","transform","style"]
        .map(attr => node.getAttribute(attr)).join("|")).join(";")`));
  }
  assert.equal(snapshots.size, 3, "the three presets render differently");

  await evaluate('document.querySelector("#compare").click()');
  await gallery(8);
  const screenshot = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(output, Buffer.from(screenshot.data, "base64"));
  const pinned = await getMarkup();
  await selectPreset("editorial");
  assert.equal(await getMarkup(), pinned, "style A stays unchanged");
  await evaluate('document.querySelector("#pin").click()');
  assert.equal(await evaluate('document.querySelectorAll("#gallery svg")[0].style.filter === document.querySelectorAll("#gallery svg")[1].style.filter'), true);
  await selectPreset("painted");

  const readSide = side => evaluate(`Array.from(document.querySelectorAll(
    "#gallery article" + (${JSON.stringify(side)} === "A" ? ".ref" : ":not(.ref)") + " svg"
  ), svg => svg.outerHTML)`);
  const referenceBefore = await readSide("A");
  const styleBefore = await readSide("B");
  assert.equal(referenceBefore.length, 4);
  assert.equal(styleBefore.length, 4);
  const bOutlines = () => evaluate(`Array.from(document.querySelectorAll("#gallery article:not(.ref) svg"), svg => ({
    mode:svg.dataset.outlines,
    geometry:Array.from(svg.querySelectorAll("[d]"), node => node.getAttribute("d")),
    painted:Array.from(svg.querySelectorAll("[stroke]")).filter(node => {
      const css = getComputedStyle(node);
      return css.stroke !== "none" && parseFloat(css.strokeWidth) > 0 && Number(css.strokeOpacity) > 0 &&
        css.display !== "none" && css.visibility !== "hidden" && Number(css.opacity) > 0;
    }).length,
  }))`);
  async function setOutlines(value) {
    await evaluate(`{
      const input = document.querySelector("#outlines");
      input.checked = ${JSON.stringify(value)};
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }`);
  }
  const outlined = await bOutlines();
  assert(outlined.every(({mode,painted}) => mode === "on" && painted > 0));
  await setOutlines(false);
  for (const [i, portrait] of (await bOutlines()).entries()) {
    assert.equal(portrait.mode, "off");
    assert(portrait.painted < outlined[i].painted, "disabling outlines removes visible strokes");
    assert.deepEqual(portrait.geometry, outlined[i].geometry, "outline mode preserves SVG paths");
  }
  assert.deepEqual(await readSide("A"), referenceBefore, "outline mode leaves style A untouched");
  await setOutlines(true);
  assert.deepEqual(await bOutlines(), outlined, "outline mode restores visible strokes and geometry");
  assert.deepEqual(await readSide("B"), styleBefore, "outline toggle restores style B");

  for (const id of ["jaw", "nose", "eyelid", "lips", "hairDetail"]) {
    await evaluate(`{
      window.testStylePortraits = Array.from(document.querySelectorAll("#gallery svg"));
      const input = document.getElementById(${JSON.stringify(id)});
      input.value = input.value === input.max ? input.min : input.max;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }`);
    await until(async () => (await readSide("B")).some((svg, i) => svg !== styleBefore[i]),
      id + " to update portrait geometry");
    assert(await evaluate(`Array.from(document.querySelectorAll("#gallery svg")).every(
      (svg, index) => svg === window.testStylePortraits[index])`), id + " keeps the SVG nodes");
    assert.deepEqual(await readSide("A"), referenceBefore, id + " leaves style A unchanged");
    await evaluate('document.querySelector("#reset").click()');
    assert.deepEqual(await readSide("B"), styleBefore, id + " reset restores SVG paths and appearance");
  }

  async function checkAnimatedGallery(mode, edge) {
    await evaluate(`{
      const selector = document.querySelector("#mode");
      selector.value = ${JSON.stringify(mode)};
      selector.dispatchEvent(new Event("change", { bubbles: true }));
      for (const input of document.querySelectorAll('#fields input[type="range"]')) {
        input.value = input[${JSON.stringify(edge)}];
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }`);
    assert.deepEqual(await readSide("A"), referenceBefore, mode + " " + edge + " leaves style A unchanged");
    const still = await readSide("B");
    await evaluate('document.querySelector("#play").click()');
    await until(async () => (await readSide("B")).every((svg, i) => svg !== still[i]), mode + " " + edge + " moves every actor");
    const status = await evaluate(`{
      const gallery = document.querySelector("#gallery");
      const ids = Array.from(gallery.querySelectorAll("clipPath[id]"), node => node.id);
      ({
        malformed: Array.from(gallery.querySelectorAll("svg, svg *")).some(node =>
          Array.from(node.attributes).some(attr => /NaN|Infinity|undefined/.test(attr.value))),
        clipCount: ids.length,
        uniqueClips: new Set(ids).size,
      });
    }`);
    assert.equal(status.malformed, false, mode + " " + edge + " renders finite SVG values");
    assert(status.clipCount > 0, "gallery renders clip paths");
    assert.equal(status.clipCount, status.uniqueClips, "clip IDs are unique across all 8 portraits");
    await evaluate(`{
      document.querySelector("#play").click();
      document.querySelector("#mode").dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector("#reset").click();
    }`);
  }
  for (const mode of ["speech", "typing"]) {
    for (const edge of ["min", "max"]) await checkAnimatedGallery(mode, edge);
  }
  console.log("Geometry sliders, reset and animated extremes passed for four actors in A/B.");
  await send("Browser.setDownloadBehavior", {behavior:"allow",downloadPath:profile});
  const stylePath = join(profile,"styl-portretu.json");
  await evaluate('document.querySelector("#save").click()');
  await until(() => existsSync(stylePath),"JSON export");
  const saved = JSON.parse(readFileSync(stylePath, "utf8"));
  assert.equal(saved.eyeShape, "classic");
  assert.equal(typeof saved.light?.power, "number");
  assert.equal(typeof saved.light?.direction, "number");
  await selectPreset("editorial");
  const {root} = await send("DOM.getDocument");
  const {nodeId} = await send("DOM.querySelector",{nodeId:root.nodeId,selector:"#file"});
  await send("DOM.setFileInputFiles",{nodeId,files:[stylePath]});
  await until(() => evaluate('document.querySelector("#note").textContent.startsWith("Wczytano")'),"JSON import");
  const link = await evaluate('document.querySelector("#lab").href');
  assert.deepEqual(JSON.parse(new URLSearchParams(new URL(link).hash.slice(1)).get("style")),saved);
  const pngPath = join(profile,"Marek-B.png");
  await evaluate('document.querySelector("#gallery article:nth-child(2) button").click()');
  await until(() => existsSync(pngPath),"PNG export");
  const png = readFileSync(pngPath);
  assert.equal(png.toString("ascii",1,4),"PNG");
  assert.equal(png.readUInt32BE(16),512);
  assert.equal(png.readUInt32BE(20),512);
  assert(png.length > 8000,"portrait is not blank");
  for (const size of [32,64,128,256]) {
    const width = await evaluate(`{
      const selector = document.querySelector("#sizes");
      selector.value = "${size}px";
      selector.dispatchEvent(new Event("change"));
      document.querySelector("#gallery svg").getBoundingClientRect().width;
    }`);
    assert.equal(width,size);
  }
  console.log("Pinned style, JSON round trip, 512 px PNG and display sizes passed.");
  await evaluate('document.querySelector("#compare").click()');
  await gallery(4);
  console.log(`Style Lab edits and A/B comparison passed. Screenshot ${output}`);

  const paths = () => evaluate(`Array.from(document.querySelectorAll("#gallery article:first-child svg path"),
    path => path.getAttribute("d")).join("|")`);
  await evaluate('document.querySelector("#play").click()');
  const firstFrame = await paths();
  await until(async () => await paths() !== firstFrame, "animated SVG path movement");
  const setStudioMode = mode => evaluate(`{
    const select = document.querySelector("#mode");
    select.value = ${JSON.stringify(mode)};
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }`);
  async function idleTransforms(selector) {
    return evaluate(`Array.from(document.querySelectorAll(${JSON.stringify(selector)}), svg =>
      ["iris-left", "head", "shirt"].map(layer => {
        const node = svg.querySelector('[data-layer="' + layer + '"]');
        if (layer === "iris-left" && node.transform.baseVal.numberOfItems) {
          const {e, f} = node.transform.baseVal.getItem(0).matrix;
          return [e,f].join(" ");
        }
        return node.getAttribute("transform");
      })
    )`);
  }
  const galleryTransforms = () => idleTransforms("#gallery article svg");
  await evaluate('document.querySelector("#play").click(); document.querySelector("#compare").click()');
  await gallery(8);
  await setStudioMode("idle");
  const idleStart = await galleryTransforms();
  await evaluate('document.querySelector("#play").click()');
  await until(async () => (await galleryTransforms()).every((actor, i) =>
    actor.every((transform, j) => transform !== idleStart[i][j])), "idle gaze, head and shirt motion");
  await evaluate('document.querySelector("#play").click()');
  const idlePaused = await galleryTransforms();
  for (let i = 0; i < idlePaused.length; i += 2) {
    assert.deepEqual(idlePaused[i], idlePaused[i + 1], "the same actor moves in sync across A/B");
  }
  assert(new Set(idlePaused.filter((_, i) => i % 2 === 0).map(actor => JSON.stringify(actor))).size > 1,
    "idle motion differs across actors");
  const idleMarkup = await evaluate('Array.from(document.querySelectorAll("#gallery svg"), svg => svg.outerHTML)');
  await sleep(175);
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll("#gallery svg"), svg => svg.outerHTML)'),
    idleMarkup, "pausing idle freezes the entire portrait");
  await evaluate('document.querySelector("#compare").click()');
  await gallery(4);
  await setStudioMode("speech");
  console.log("Studio idle motion, per-actor A/B synchronization and pause passed.");

  await evaluate('document.querySelector("#crowd").click()');
  await gallery(20);
  await evaluate(`{
    const play = document.querySelector("#play");
    if (play.getAttribute("aria-pressed") === "true") play.click();
    const seed = document.querySelector("#seed");
    seed.value = "Łódź 2006";
    seed.dispatchEvent(new Event("change", { bubbles: true }));
  }`);
  const seedIn = href => new URLSearchParams(new URL(href).hash.slice(1)).get("seed");
  const url = () => evaluate("location.href");
  // Paint server IDs are local to each rig. Compare the gradient stops across reloads.
  function paint(node) {
    const fill = node.getAttribute("fill");
    const gradient = fill?.startsWith("url(#") && node.ownerSVGElement.getElementById(fill.slice(5,-1));
    return gradient ? gradient.innerHTML : fill;
  }
  async function signatures() {
    return evaluate(`Array.from(document.querySelectorAll("#gallery article svg"), svg => {
      const paths = (layer, attributes) => {
        const part = svg.querySelector('[data-layer="' + layer + '"]');
        if (!part) throw new Error("Missing portrait layer " + layer);
        return [part, ...part.querySelectorAll("[fill], path")].map(node =>
          attributes.map(attr => attr === "fill" ? (${paint})(node) : node.getAttribute(attr)));
      };
      return {
        skin: paths("skin", ["fill"]),
        hair: paths("hair-front", ["fill", "d"]),
        nose: paths("nose", ["d"]),
        eyeAnchor: svg.querySelector('[data-layer="eye-left"]').getAttribute("data-anchor"),
      };
    })`);
  }
  await until(async () => seedIn(await url()) === "Łódź 2006", "the edited seed in the URL");
  const sharedUrl = await url();
  const originalCrowd = await signatures();
  assert.equal(originalCrowd.length, 20);
  assert(originalCrowd.every(({eyeAnchor}) => /^-?[\d.]+ -?[\d.]+$/.test(eyeAnchor)), "each seeded actor has a numeric eye anchor");
  assert(new Set(originalCrowd.map(({eyeAnchor}) => eyeAnchor)).size > 1, "seeded eye anchors vary");
  await evaluate('document.querySelector("#again").click()');
  await until(async () => {
    const seed = seedIn(await url());
    return seed && seed !== "Łódź 2006";
  }, "a new seed in the URL");
  await gallery(20);
  assert.notDeepEqual(await signatures(), originalCrowd, "a new seed changes the rendered traits");

  const rerolledUrl = await url();
  const actorLink = await evaluate('document.querySelector("#gallery article:nth-child(7) footer a").href');
  const features = selector => evaluate(`Array.from(document.querySelector(${JSON.stringify(selector)}).querySelectorAll('[data-layer=skin] path,[data-layer=iris-left] circle,[data-layer=hair-front] path'), p => [p.getAttribute('d'), (${paint})(p)])`);
  const chosenFace = await features("#gallery article:nth-child(7) svg");
  await open(actorLink, "#face svg");
  assert.equal(await evaluate('document.querySelector("#actors select").value'), "NPC 07");
  assert.deepEqual(await features("#face svg"), chosenFace);
  assert.equal(await evaluate('document.querySelector("#studio").href'),rerolledUrl);
  await open("styles.html", "#gallery article svg");
  assert.equal(await evaluate('document.querySelector("#relief").value'), "paint", "Painted defaults to paint outside comparison");
  await open("index.html", "#cast svg");
  await open(sharedUrl, "#gallery article svg");
  await gallery(20);
  await checkAnatomy(20);
  assert.deepEqual(await signatures(), originalCrowd, "the copied URL regenerates all 20 portraits");
  await evaluate('document.querySelector("#crowd").click()');
  await gallery(4);
  assert.equal(seedIn(await url()), null, "returning to the fixed cast removes the seed");
  console.log("Style Lab animation, 20-portrait gallery and shareable seed passed.");

  await open(link, "#face svg");
  assert.equal(await evaluate('document.querySelector("#face svg").style.filter'), 'saturate(' + saved.saturation + ') contrast(' + saved.contrast + ')');
  assert.equal(await evaluate('document.querySelector("#studio").hash'),new URL(link).hash);
  await open("expressions.html", "#face svg");
  const expressionIdle = () => idleTransforms("#face svg");
  await evaluate(`{
    const idle = document.querySelector("#idle");
    if (idle.checked) idle.click();
  }`);
  await sleep(60);
  const stillExpression = await expressionIdle();
  await sleep(175);
  assert.deepEqual(await expressionIdle(), stillExpression, "expression idle off holds the pose");
  await evaluate('document.querySelector("#idle").click()');
  await until(async () => JSON.stringify(await expressionIdle()) !== JSON.stringify(stillExpression),
    "expression idle motion after enabling the checkbox");
  await evaluate('document.querySelector("#idle").click()');

  async function setSpeechControl(id, value, event) {
    await evaluate(`{
      const input = document.getElementById(${JSON.stringify(id)});
      input.value = ${JSON.stringify(value)};
      input.dispatchEvent(new Event(${JSON.stringify(event)}, { bubbles: true }));
    }`);
    await send("Runtime.evaluate", {expression:"new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))",awaitPromise:true});
  }
  const clickSpeech = id => evaluate(`document.getElementById(${JSON.stringify(id)}).click()`);
  const active = id => evaluate(`document.getElementById(${JSON.stringify(id)}).getAttribute("aria-pressed") === "true"`);
  const seek = () => evaluate('document.querySelector("#seek").valueAsNumber');
  const cueLabel = () => evaluate('document.querySelector("#cueLabel").textContent.trim()');
  async function frame(selector) {
    return evaluate(`{
      const root = document.querySelector(${JSON.stringify(selector)});
      const layer = name => root.querySelector('[data-layer="' + name + '"]');
      const path = name => {
        const node = layer(name);
        return (node?.matches("path") ? node : node?.querySelector("path"))?.getAttribute("d");
      };
      const visible = name => {
        const node = layer(name);
        if (!node) throw new Error("Missing speech layer " + name);
        const css = getComputedStyle(node);
        return css.display !== "none" && css.visibility !== "hidden" && Number(css.opacity) > 0;
      };
      ({
        skin: path("skin"), interior: path("mouth-interior"),
        teeth: visible("upper-teeth"), tongue: visible("tongue"),
        finite: Array.from(root.querySelectorAll("svg, svg *")).every(node =>
          Array.from(node.attributes).every(attr => !/NaN|Infinity|undefined/.test(attr.value))),
      });
    }`);
  }
  async function matchingSpeechFrames() {
    const large = await frame("#face");
    assert(large.skin && large.finite);
    assert.deepEqual(await frame("#mini"), large, "64 px and large speech portraits share geometry");
    assert.equal(await evaluate('document.querySelector("#mini svg").getBoundingClientRect().width'), 64);
    return large;
  }
  await setSpeechControl("viseme", "CLOSED", "change");
  const closed = await matchingSpeechFrames();
  assert.equal(closed.teeth, false, "teeth are hidden at lip closure");
  await setSpeechControl("viseme", "OPEN", "change");
  const opened = await matchingSpeechFrames();
  assert.notEqual(opened.skin, closed.skin, "jaw opening changes the skin shape");
  assert(opened.interior, "open vowel has an interior path");
  await setSpeechControl("viseme", "TONGUE", "change");
  assert.equal((await matchingSpeechFrames()).tongue, true, "tongue is visible in the tongue viseme");
  await setSpeechControl("viseme", "AUTO", "change");

  assert.equal(await evaluate('document.querySelector("#loop").checked'), false);
  await setSpeechControl("phrase", "Mam pomysł… może jutro?", "input");
  await clickSpeech("speech");
  await until(async () => await seek() > 100, "speech playback to advance");
  await clickSpeech("pause");
  const frozen = await seek();
  const frozenFrame = await matchingSpeechFrames();
  await sleep(175);
  assert.equal(await seek(), frozen, "pause freezes time");
  assert.deepEqual(await matchingSpeechFrames(), frozenFrame, "pause freezes mouth geometry");
  await setSpeechControl("seek", 0, "input");
  assert.equal(await seek(), 0, "the timeline can be scrubbed back to the start");
  const firstCue = await cueLabel();
  await clickSpeech("nextCue");
  assert(await seek() > 0, "next cue moves forward");
  assert.notEqual(await cueLabel(), firstCue, "cue readout follows cue stepping");
  await clickSpeech("prevCue");
  assert.equal(await seek(), 0, "previous cue goes back to the beginning");

  await clickSpeech("typing");
  assert(await active("typing"));
  assert.equal(await active("speech"), false, "typing interrupts speech");
  await sleep(150);
  assert.equal((await frame("#face")).skin, closed.skin, "typing leaves the jaw closed");
  await clickSpeech("rest");
  assert(await active("rest"));
  assert.equal(await seek(), 0, "rest clears playback");

  await setSpeechControl("phrase", "Ma.", "input");
  await clickSpeech("speech");
  await until(() => active("rest"), "one-shot speech to settle at rest");
  assert.equal(await active("speech"), false, "one-shot speech does not restart");

  await setSpeechControl("phrase", "Mam pomysł… może jutro?", "input");
  await clickSpeech("speech");
  await evaluate('document.querySelector("#actors button:first-child").click()');
  assert(await active("rest"), "switching actors stops speech");
  assert.equal(await seek(), 0);
  await until(() => evaluate('document.querySelector("#face [data-layer=mouth-interior]").hasAttribute("d")'),"selected face painted");
  assert.notEqual((await matchingSpeechFrames()).skin, closed.skin, "switching actor changes the SVG");
  await clickSpeech("speech");
  await clickSpeech("reset");
  assert(await active("rest"), "reset stops speech");
  assert.equal(await seek(), 0);
  assert.equal(await evaluate('document.querySelector("#progress").value'), 0);
  await setSpeechControl("language", "EN", "change");
  await setSpeechControl("phrase", "We can wait.", "input");
  await clickSpeech("speech");
  await until(async () => await seek() > 100, "English playback");
  await clickSpeech("pause");
  const heldTime = await seek();
  await evaluate('document.querySelector("#tabs button:last-child").click()');
  await setSpeechControl("speed", 100, "input");
  assert.equal(await seek(),heldTime);
  await clickSpeech("pause");
  await until(async () => await seek() > heldTime, "resume from selected position");
  await setSpeechControl("reaction", "Zaskoczenie", "change");
  assert(await active("speech"), "reaction can overlap speech");
  await clickSpeech("loop");
  await setSpeechControl("phrase", "A.", "input");
  await clickSpeech("speech");
  await sleep(950);
  assert(await active("speech"),"explicit loop keeps playing after the end");
  await clickSpeech("rest");
  await setSpeechControl("phrase", "   ", "input");
  assert(await evaluate('document.querySelector("#speech").disabled'));
  await clickSpeech("reset");
  assert.equal(await evaluate('document.querySelector("#loop").checked'),false);
  console.log("Speech transport, actor changes, and matching large and 64 px visemes passed.");
  await open("styles.html#seed=%C5%81%C3%B3d%C5%BA+2006","#gallery svg");
  const wardrobe = await evaluate(`Array.from(document.querySelectorAll("#gallery svg"),svg=>({
    hat:svg.querySelector("[data-hat]")?.dataset.hat, cut:svg.querySelector("[data-cut]").dataset.cut,
    glasses:!!svg.querySelector('[data-layer="glasses"]'), beard:!!svg.querySelector('[data-layer="beard"]'),
    outfit:svg.querySelector('[data-layer^="outfit-"]').dataset.layer
  }))`);
  assert.equal(new Set(wardrobe.map(p=>p.hat).filter(Boolean)).size,6);
  assert.equal(new Set(wardrobe.map(p=>p.cut)).size,10);
  assert.equal(new Set(wardrobe.map(p=>p.outfit)).size,8);
  assert.equal(wardrobe.filter(p=>p.glasses).length,5);
  assert.equal(wardrobe.filter(p=>p.beard).length,3);
  for (const choice of ["none","beanie","cap","beret","bucket","flatcap","fedora","auto"]) {
    await setSpeechControl("hat",choice,"change");
    const result = await evaluate(`Array.from(document.querySelectorAll("#gallery [data-hat]"),hat=>{
      const svg=hat.closest("svg");
      const bounds=hat.getBoundingClientRect();
      return hat.closest('[data-layer="head"]') && bounds.top>=svg.getBoundingClientRect().top &&
        bounds.bottom<svg.querySelector('[data-layer="eye-left"]').getBoundingClientRect().top ? hat.dataset.hat : "invalid";
    })`);
    assert.equal(result.length,choice==="none"?0:choice==="auto"?6:20);
    assert(!result.includes("invalid"),choice+" inside crop and clear of eyes");
    if (choice!=="auto") assert(result.every(value=>value===choice));
  }
  console.log("Seeded wardrobe and all headwear overrides passed.");

  await gallery(20);
  for (const preset of ["classic","editorial","painted"]) {
    await selectPreset(preset);
    for (const size of ["min","max"]) {
      const report = await evaluate(`(() => {
        const mouths = document.querySelector("#mouth");
        mouths.value = mouths[${JSON.stringify(size)}];
        mouths.dispatchEvent(new Event("input"));
        const cards = [...document.querySelectorAll("#gallery article svg")];
        const nose = svg => svg.querySelector('[data-layer="nose"]').getAttribute("transform");
        const stable = cards.map(nose);
        const select = document.querySelector("#viseme");
        for (const shape of ["OPEN","PUCKER","CLOSED"]) {
          select.value = shape;
          select.dispatchEvent(new Event("change"));
          for (const [i,svg] of cards.entries()) {
            const layer = name => svg.querySelector('[data-layer="'+name+'"]');
            const aperture = layer("mouth-interior").getAttribute("d");
            if (Boolean(aperture) !== (shape !== "CLOSED")) return [i,shape,"aperture"];
            if (nose(svg) !== stable[i]) return [i,shape,"nose"];
            if (/NaN|undefined|Infinity/.test(layer("mouth").outerHTML)) return [i,shape,"invalid"];
            const chin = layer("skin").getBoundingClientRect();
            const neck = layer("neck").getBoundingClientRect();
            if (chin.bottom <= neck.top || chin.bottom >= neck.bottom) return [i,shape,"neck"];
            const clip = layer("mouth").querySelector("clipPath path");
            if (clip.getAttribute("d") !== aperture) return [i,shape,"clip"];
          }
        }
        return true;
      })()`);
      assert.equal(report,true, preset + " " + size + " " + JSON.stringify(report));
    }
  }
  console.log("20 seeded actors × 3 styles × 2 mouth sizes × 3 shapes passed.");

  await selectPreset("painted");
  assert.equal(await evaluate('document.querySelector("#lighting").value'), "window");
  const lightingSeed = seedIn(await url());
  const faceGeometry = () => evaluate(`Array.from(document.querySelectorAll("#gallery svg"), svg =>
    Array.from(svg.querySelectorAll('[data-layer="skin"] path, [data-layer="nose"] path, [data-layer="mouth"] path'),
      path => path.getAttribute("d")))`);
  const originalGeometry = await faceGeometry();
  for (const lighting of ["flat","studio","autumn","monitor","lamp","fluorescent","evening","cinematic","window"]) {
    await setSpeechControl("lighting", lighting, "change");
    assert.equal(await evaluate('document.querySelector("#lighting").value'), lighting);
    assert.deepEqual(await faceGeometry(), originalGeometry, lighting + " preserves geometry");
    assert.equal(seedIn(await url()), lightingSeed);
  }
  await setSpeechControl("power", "1", "input");
  const keyDirection = () => evaluate(`{
    const gradient = document.querySelector('#gallery [data-layer="key-light"]');
    parseFloat(gradient.getAttribute("x2")) - parseFloat(gradient.getAttribute("x1"));
  }`);
  await setSpeechControl("direction", "-1", "input");
  const projection = () => evaluate(`(() => {
    const m = document.querySelector('#gallery [data-layer="nose-cast-0"]').transform.baseVal.getItem(1).matrix;
    const reach = document.querySelector('#gallery [data-layer="nose-cast-0"]').transform.baseVal.getItem(2).matrix.a;
    return {x:m.a*reach,y:m.b*reach};
  })()`);
  const left = await keyDirection();
  assert((await projection()).x > 0, "left key casts right");
  await setSpeechControl("direction", "1", "input");
  assert((await projection()).x < 0, "right key casts left");
  await setSpeechControl("elevation","-1","input");
  assert((await projection()).y < 0, "light from below casts upward");
  await setSpeechControl("elevation","0.2","input");
  const high = await projection();
  assert(high.y > 0 && high.x < 0, "elevated key casts downward");
  await setSpeechControl("direction","0.1","input");
  const frontal = await projection();
  assert(Math.hypot(high.x,high.y) > Math.hypot(frontal.x,frontal.y), "grazing light extends the shadow");
  await setSpeechControl("direction","1","input");
  assert(left * (await keyDirection()) < 0, "direction mirrors the key gradient");
  await setSpeechControl("direction","0","input");
  for (const height of ["-1","-.74","-.73","0",".7"]) {
    await setSpeechControl("elevation",height,"input");
    assert(await evaluate(`[...document.querySelectorAll('#gallery linearGradient[id$="-fabric"],#gallery linearGradient[id$="-white"]')].every(g=>{
      const span = Math.hypot(parseFloat(g.getAttribute("x1"))-parseFloat(g.getAttribute("x2")),
        parseFloat(g.getAttribute("y1"))-parseFloat(g.getAttribute("y2")));
      return span >= (g.id.endsWith("-white") ? 95 : 373);
    })`),"central underlight preserves material ramp length");
  }

  await evaluate('document.querySelector("#crowd").click()');
  await gallery(4);
  await selectPreset("painted");
  const lightingExports = mkdtempSync(join(profile, "lighting-"));
  await send("Browser.setDownloadBehavior", {behavior:"allow", downloadPath:lightingExports});
  await setSpeechControl("lighting", "flat", "change");
  await evaluate('document.querySelector("#gallery article button").click()');
  const flatExport = join(lightingExports, "Marek-B.png");
  await until(() => existsSync(flatExport), "flat lighting PNG");
  const flatPixels = readFileSync(flatExport).toString("base64");
  rmSync(flatExport);
  await setSpeechControl("lighting", "window", "change");
  await evaluate('document.querySelector("#compareLight").click()');
  await gallery(8);
  const pairedGeometry = await faceGeometry();
  for (let i = 0; i < pairedGeometry.length; i += 2) {
    assert.deepEqual(pairedGeometry[i], pairedGeometry[i + 1], "the lighting comparison uses identical face geometry");
  }
  const orphaned = await evaluate(String.raw`Array.from(document.querySelectorAll("#gallery svg"), svg => {
    const ids = new Set(Array.from(svg.querySelectorAll("[id]"), node => node.id));
    return Array.from(svg.querySelectorAll("*")).flatMap(node => Array.from(node.attributes)
      .flatMap(attr => [...attr.value.matchAll(/url\(#([^)]*)\)/g)].map(match => match[1])))
      .filter(id => !ids.has(id));
  }).flat()`);
  assert.deepEqual(orphaned, [], "all clip and gradient references resolve inside each portrait");
  await evaluate(`document.querySelectorAll("#gallery article button")[0].click();
    document.querySelectorAll("#gallery article button")[1].click()`);
  const comparisonA = join(lightingExports, "Marek-A.png");
  await until(() => existsSync(comparisonA) && existsSync(flatExport), "both lighting comparison PNGs");
  const pixelReport = await send("Runtime.evaluate", {awaitPromise:true, returnByValue:true, expression:`
    (async () => {
      async function rgba(base64) {
        const image = new Image();
        image.src = "data:image/png;base64," + base64;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 512;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(image, 0, 0);
        return ctx.getImageData(0,0,512,512).data;
      }
      const [flat, a, b] = await Promise.all(${JSON.stringify([
        flatPixels, readFileSync(comparisonA).toString("base64"), readFileSync(flatExport).toString("base64"),
      ])}.map(rgba));
      let flatChanges = 0, litChanges = 0;
      for (let i = 0; i < flat.length; i += 4) {
        if (flat[i + 3] < 250 || a[i + 3] < 250 || b[i + 3] < 250) continue;
        if ([0,1,2].some(channel => flat[i + channel] !== a[i + channel])) flatChanges++;
        if ([0,1,2].some(channel => a[i + channel] !== b[i + channel])) litChanges++;
      }
      return {corners:[flat[3],a[3],b[3]], flatChanges, litChanges};
    })()`});
  assert.equal(pixelReport.exceptionDetails, undefined, "PNG pixels remain readable offline");
  const report = pixelReport.result.value;
  assert.deepEqual(report.corners, [0,0,0], "all lighting PNGs retain transparent background");
  assert.equal(report.flatChanges, 0, "comparison A exports the same unlit material as Flat");
  assert(report.litChanges > 100, "window lighting changes opaque portrait pixels in comparison B");
  console.log("Lighting scenes, direction, stable seeded geometry and transparent PNG comparison passed.");

  await open("index.html", "#cast svg");
  assert.equal(await evaluate('document.querySelectorAll("#cast article svg").length'), 4);
  await send("Page.navigate", {url:new URL("styles.html#compareLight=1", import.meta.url).href});
  await until(() => evaluate('document.querySelectorAll("#gallery article svg").length === 8'), "lighting shortcut");
  await evaluate('document.querySelector("#crowd").click()');
  await gallery(40);
  await setSpeechControl("mode", "idle", "change");
  await evaluate('document.querySelector("#play").click()');
  const headAt = position => evaluate('document.querySelector("#gallery article:' + position + '-child [data-layer=head]").getAttribute("transform")');
  await sleep(350);
  const offscreen = await headAt("last");
  const onScreen = await headAt("first");
  await until(async () => await headAt("first") !== onScreen, "visible idle");
  assert.equal(await headAt("last"), offscreen, "offscreen animation is suspended");
  await evaluate('document.querySelector("#gallery article:last-child").scrollIntoView()');
  await until(async () => await headAt("last") !== offscreen, "idle resumes on scroll");
  await evaluate('document.querySelector("#play").click()');
  const paused = await headAt("first");
  await sleep(140);
  assert.equal(await headAt("first"),paused,"paused offscreen pose stays still");
  console.log("Lighting shortcut and offscreen playback passed.");

  await open("index.html", "#cast svg");
  const reliefUrl = new URL("styles.html#compareRelief=1", import.meta.url).href;
  await send("Page.navigate", {url:reliefUrl});
  await until(() => evaluate('document.readyState === "complete" && document.querySelectorAll("#gallery article svg").length === 8 && document.querySelector("#relief")?.value === "cast"'), "relief comparison shortcut");
  await gallery(8);
  const relief = () => evaluate(`Array.from(document.querySelectorAll("#gallery article svg"), svg => {
    const node = svg.querySelector('[data-layer="skin-relief"]');
    const computed = node ? getComputedStyle(node) : null;
    return {
      href: node?.getAttribute("href") ?? node?.getAttributeNS("http://www.w3.org/1999/xlink", "href") ?? null,
      hidden: !node || node.getAttribute("display") === "none" || node.getAttribute("visibility") === "hidden" ||
        Number(node.getAttribute("opacity") ?? 1) === 0 || computed.display === "none" || computed.visibility === "hidden" ||
        Number(computed.opacity) === 0,
      layer: !!node,
    };
  })`);
  const reliefGeometry = () => evaluate(`Array.from(document.querySelectorAll("#gallery article svg"), svg =>
    Array.from(svg.querySelectorAll('[data-layer="skin"] path, [data-layer="nose"] path, [data-layer="mouth"] path'),
      path => path.getAttribute("d")))`);
  async function evaluatePromise(expression) {
    const result = await send("Runtime.evaluate", {expression, awaitPromise:true, returnByValue:true});
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  }
  assert.equal(await evaluate('document.querySelector("#relief").value'), "cast", "comparison starts with relief on B");
  let reliefPair = await relief();
  assert.equal(reliefPair.length, 8);
  assert.equal(reliefPair[0].href, null, "reference A has no relief PNG");
  assert.equal(/^data:image\/png;base64,/.test(reliefPair[1].href ?? ""), true, "comparison B uses a generated PNG");
  const reliefReference = reliefPair[0];
  const reliefBaseHref = reliefPair[1].href;
  const reliefIdentity = await reliefGeometry();
  const reliefReferenceGeometry = reliefIdentity[0];
  for (let i = 0; i < reliefIdentity.length; i += 2) {
    assert.deepEqual(reliefIdentity[i], reliefIdentity[i + 1], "relief comparison preserves paired identity");
  }

  await setSpeechControl("relief", "surface", "change");
  reliefPair = await relief();
  assert.equal(reliefPair[0].href, reliefReference.href, "changing relief leaves A unchanged");
  assert.deepEqual((await reliefGeometry())[0], reliefReferenceGeometry, "changing B preserves A identity");
  const surfaceHref = reliefPair[1].href;
  assert.equal(/^data:image\/png;base64,/.test(surfaceHref ?? ""), true, "surface relief is a PNG");
  assert.equal(surfaceHref === reliefBaseHref, false, "surface and cast generate distinct PNGs");
  const reliefDirection = await evaluate('document.querySelector("#direction").value');
  await setSpeechControl("direction", "-1", "input");
  const leftReliefHref = (await relief())[1].href;
  assert.equal(leftReliefHref === surfaceHref, false, "moving the key regenerates relief");
  assert.deepEqual((await relief())[0], reliefReference, "moving B's key leaves A unchanged");
  await setSpeechControl("direction", reliefDirection, "input");
  assert.equal((await relief())[1].href === surfaceHref, true, "restoring the key reproduces the relief PNG");

  await setSpeechControl("relief", "paint", "change");
  reliefPair = await relief();
  assert.equal(reliefPair[0].href, reliefReference.href, "paint leaves A unchanged");
  assert(reliefPair[1].href === null || reliefPair[1].hidden, "paint hides or omits the relief image");
  await setSpeechControl("relief", "surface", "change");
  const reliefPng = (await relief())[1].href;
  const serializeB = () => evaluate(`(() => {
    const svg = document.querySelector("#gallery article:nth-child(2) svg").cloneNode(true);
    svg.setAttribute("width","512");
    svg.setAttribute("height","512");
    return new XMLSerializer().serializeToString(svg);
  })()`);
  const reliefSurfaceSvg = await serializeB();
  assert(/^data:image\/png;base64,/.test(reliefPng ?? ""), "relief layer contains the generated PNG");

  await setSpeechControl("relief", "cast", "change");
  const castHref = (await relief())[1].href;
  assert.equal(castHref === reliefBaseHref, true, "cast round trip is deterministic");
  const reliefCastSvg = await serializeB();
  const castSurfacePixels = await evaluatePromise(`(async () => {
    async function pixels(markup) {
      const image = new Image();
      image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(markup);
      await image.decode();
      const canvas = document.createElement("canvas"); canvas.width = canvas.height = 512;
      const context = canvas.getContext("2d", {willReadFrequently:true}); context.drawImage(image,0,0,512,512);
      return context.getImageData(0,0,512,512).data;
    }
    const [surface, cast] = await Promise.all([${JSON.stringify(reliefSurfaceSvg)},${JSON.stringify(reliefCastSvg)}].map(pixels));
    let opaque = 0, changed = 0;
    for (let i = 0; i < surface.length; i += 4) {
      if (surface[i+3] > 250 && cast[i+3] > 250) {
        opaque++;
        if ([0,1,2].some(channel => Math.abs(surface[i+channel]-cast[i+channel]) >= 4)) changed++;
      }
    }
    return {opaque,changed,corners:[surface[3],surface[(511*4)+3],surface[(511*512*4)+3],surface[(512*512-1)*4+3],
      cast[3],cast[(511*4)+3],cast[(511*512*4)+3],cast[(512*512-1)*4+3]]};
  })()`);
  assert.deepEqual(castSurfacePixels.corners, [0,0,0,0,0,0,0,0], "512 px relief exports keep transparent corners");
  assert(castSurfacePixels.opaque > 100, "both generated relief PNGs have opaque face pixels");
  assert(castSurfacePixels.changed > 20, "cast shadow changes visible facial pixels at 512 px");

  await setSpeechControl("lighting", "flat", "change");
  reliefPair = await relief();
  assert(reliefPair[1].hidden || !reliefPair[1].href, "flat light disables relief");
  await setSpeechControl("lighting", "window", "change");
  await setSpeechControl("mode", "speech", "change");
  await evaluate('document.querySelector("#play").click()');
  await until(() => evaluate('document.querySelector("#play").getAttribute("aria-pressed") === "true"'), "relief speech playback");
  await sleep(180);
  async function exportFace(moving) {
    const directory = mkdtempSync(join(profile,"relief-frame-"));
    await send("Browser.setDownloadBehavior", {behavior:"allow", downloadPath:directory});
    const live = await evaluate(`(() => {
      const card = document.querySelector("#gallery article:not(.ref)");
      const playing = !!card.querySelector('foreignObject[data-layer="skin-relief"] canvas');
      card.querySelector("footer button").click();
      if (playing) document.querySelector("#play").click();
      return playing;
    })()`);
    assert.equal(live,moving);
    const file = join(directory,"Marek-B.png");
    await until(() => existsSync(file), "relief frame download");
    const bytes = readFileSync(file);
    assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[512,512]);
    return bytes;
  }
  const movingPng = await exportFace(true);
  const stoppedPng = await exportFace(false);
  assert(movingPng.equals(stoppedPng), "playing and paused exports match for the same pose");
  const pausedRelief = (await relief())[1].href;
  assert(pausedRelief && pausedRelief !== reliefBaseHref,"speech deforms the surface");
  await sleep(150);
  assert.equal((await relief())[1].href === pausedRelief, true, "speech pause holds the relief image");
  console.log("Painted relief comparison, generated PNG pixels, key updates and speech pause passed.");
  await open("index.html", "#cast svg");
  await send("Page.navigate", {url:new URL("styles.html#compareMaterials=1&seed=2s6ur5",import.meta.url).href});
  await until(() => evaluate('document.querySelectorAll("#gallery svg").length===40 && document.querySelector("#preset")?.value==="natural"'), "material comparison");
  await gallery(40);
  const materialsUrl = await evaluate("location.href");
  const pair = new URLSearchParams(new URL(materialsUrl).hash.slice(1));
  const baseline = JSON.parse(pair.get("ref"));
  const detailed = JSON.parse(pair.get("style"));
  assert.deepEqual({...detailed,skinDetail:0,eyeDetail:0,strands:0},baseline,"only materials differ");
  const framePixels = () => evaluatePromise(`(async () => {
    const card = document.querySelector("#gallery article:nth-child(6) svg").cloneNode(true);
    card.setAttribute("width",512);
    card.setAttribute("height",512);
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(card));
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext("2d",{willReadFrequently:true});
    ctx.drawImage(img,0,0);
    const bytes = ctx.getImageData(0,0,512,512).data;
    let hash = 2166136261;
    for (const byte of bytes) hash = Math.imul(hash ^ byte, 16777619);
    return hash;
  })()`);
  const originalHash = await framePixels();
  const baseMarkup = await evaluate('document.querySelector("#gallery .ref svg").outerHTML');
  for (const key of ["skinDetail","eyeDetail","strands"]) {
    await setSpeechControl(key,"0","input");
    assert.notEqual(await framePixels(),originalHash,key + " changes exported pixels");
    assert(await evaluate('document.querySelector("#gallery .ref svg").outerHTML') === baseMarkup,"A stays pinned");
    await setSpeechControl(key,detailed[key],"input");
    assert.equal(await framePixels(),originalHash,key + " restores deterministically");
  }
  assert(await evaluate(`Array.from(document.querySelectorAll("#gallery svg")).every(svg => {
    const ids = [...svg.querySelectorAll("[id]")].map(node=>node.id);
    return new Set(ids).size === ids.length && [...svg.querySelectorAll("*")].every(node =>
      [...node.attributes].every(attr => attr.name === "href" ||
        (!/NaN|Infinity|undefined/.test(attr.value) && [...attr.value.matchAll(/url\\(#([^)]+)\\)/g)].every(m=>ids.includes(m[1])))));
  })`),"material references resolve inside each portrait");
  await open("index.html","#cast svg");
  await open(materialsUrl,"#gallery article svg");
  await gallery(40);
  assert.equal(await framePixels(),originalHash,"material seed and style link restore pixels");
  assert(await evaluate(`Array.from(document.querySelectorAll("#gallery article:not(.ref) svg")).every(svg=>{
    const irises = [...svg.querySelectorAll("[data-layer=iris-left],[data-layer=iris-right]")];
    return irises.length===2 && irises.every(iris => iris.firstElementChild.localName==="circle" &&
      iris.parentNode.hasAttribute("clip-path") && !iris.parentNode.hasAttribute("transform") &&
      iris.querySelector("[data-layer=iris-fibers]") && !iris.hasAttribute("clip-path")) &&
      svg.querySelector('[data-layer="hair-strands-front"]')?.getAttribute("mask");
  })`),"irises follow gaze within a fixed aperture and hair is masked");
  await evaluate('document.querySelector("#crowd").click()');
  await gallery(8);
  await setSpeechControl("sizes","64px","change");
  await setSpeechControl("mode","speech","change");
  await evaluate('document.querySelector("#play").click()');
  await until(() => evaluate('document.querySelectorAll("#gallery foreignObject canvas").length === 8'),"animated materials");
  assert((await exportFace(true)).equals(await exportFace(false)),"natural material PNG survives animated export");
  await setSpeechControl("lighting","flat","change");
  assert(await evaluate(`Array.from(document.querySelectorAll("#gallery article:not(.ref) svg")).every(svg =>
    !svg.querySelector("[data-layer=skin-relief]") &&
    [...svg.querySelectorAll("[data-layer=eye-anatomy],[data-layer=hair-strands-front],[data-layer=iris-fibers]")]
      .every(node=>node.getAttribute("opacity")==="0"))`),"flat light disables new materials");
  console.log("Natural materials, individual pixel changes, seeded replay and A/B parity passed.");
  await open("conversation.html#seed=2s6ur5&actor=0","#friend svg");
  await setSpeechControl("seek", "920", "input");
  const pairPaths = () => evaluate(`["friend","stranger"].map(id=>{
    const node = document.getElementById(id);
    return ["upper-lip","lower-lip","lip-seam"].map(key=>node.querySelector('[data-layer="'+key+'"]').getAttribute("d"));
  })`);
  const pausedPair = await pairPaths();
  assert.notDeepEqual(pausedPair[0],pausedPair[1],"relationship changes the same actor's reaction");
  await sleep(90);
  assert.deepEqual(await pairPaths(),pausedPair,"dialogue seek pauses both actors");
  await setSpeechControl("mode","typing","change");
  await setSpeechControl("seek","1350","input");
  assert(await evaluate(`[...document.querySelectorAll('[data-layer="mouth-interior"]')].every(p=>!p.getAttribute('d'))`),
    "typing keeps the mouth closed");
  await setSpeechControl("actor","3","change");
  await setSpeechControl("language","EN","change");
  await setSpeechControl("seek","800","input");
  assert(await evaluate(`document.querySelector("#line").textContent.includes("Nice to see you") &&
    document.querySelectorAll('[data-layer=freckles]').length === 2 &&
    document.querySelectorAll('[data-layer=detail-0]').length === 0`),"seeded freckles replace the mirrored template");
  const exercisePlayer = await evaluatePromise(`(async()=>{
    const host = document.createElement('div');
    document.body.append(host);
    const player = ProceduralCharacters.createPortrait(host,{seed:"2s6ur5",index:0});
    const duration = player.setScene({text:"Mamo, mam pomysl.",mode:"speech",reaction:"Powitanie"});
    const gap = ()=>host.querySelector('[data-layer=beard] mask path').getAttribute("d");
    player.render(0,true);
    const tip=()=>host.querySelector('[data-layer=beard] g[mask] [data-layer=moustache]').getAttribute("d");
    const initialTip=tip();
    const start = gap();
    player.render(176,true);
    const active = player.snapshot();
    const moved = start !== gap() && initialTip !== tip();
    player.render(duration+100,false);
    player.render(176,true);
    const replay = active === player.snapshot();
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(active);
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width=canvas.height=128;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img,0,0,128,128);
    const opaque = ctx.getImageData(64,64,1,1).data[3];
    const shadow = host.querySelector('[data-layer=glasses-shadow]');
    const before = shadow.getAttribute('transform');
    player.setLight('lamp');
    const changed = before !== shadow.getAttribute('transform');
    const links = [...host.querySelectorAll('use')];
    const valid = links.length > 0 && links.every(el=>host.querySelector(el.getAttribute("href"))?.getAttribute("d"));
    player.destroy();
    return {moved,replay,opaque,changed,valid,removed:!host.firstElementChild,
      portable:active.includes("data:image/png") && !active.includes("foreignObject")};
  })()`);
  assert.deepEqual(exercisePlayer,{moved:true,replay:true,opaque:255,changed:true,valid:true,removed:true,portable:true});
  await setSpeechControl("count","16","change");
  await setSpeechControl("pixels","64","change");
  await setSpeechControl("side","1","change");
  const beforeBake = await pairPaths();
  await evaluate('document.querySelector("#bake").click()');
  await until(()=>evaluate("document.querySelectorAll('#files a').length===2"),"dialogue sheet");
  const sheet = await evaluatePromise(`(async()=>{
    const [image,description] = document.querySelectorAll('#files a');
    const meta = await (await fetch(description.href)).json();
    const bitmap = await createImageBitmap(await (await fetch(image.href)).blob());
    const canvas = document.createElement('canvas');
    canvas.width=bitmap.width;
    canvas.height=bitmap.height;
    const ctx = canvas.getContext("2d",{willReadFrequently:true});
    ctx.drawImage(bitmap,0,0);
    const poses = new Set();
    const ok = meta.frames.every(({x,y,time},i)=>{
      const sample = ctx.getImageData(x+20,y+22,24,24).data;
      poses.add(sample.join(","));
      return x === i%4*64 && y === Math.floor(i/4)*64 && time === i/16*meta.duration &&
        ctx.getImageData(x,y,1,1).data[3]===0 && ctx.getImageData(x+32,y+32,1,1).data[3]===255;
    });
    bitmap.close();
    return [meta.frames.length,canvas.width,canvas.height,ok,poses.size>1,document.querySelectorAll("svg").length];
  })()`);
  assert.deepEqual(sheet,[16,256,256,true,true,2],"transparent animated atlas with frame coordinates and cleanup");
  assert.deepEqual(await pairPaths(),beforeBake,"baking leaves both previews alone");
  await setSpeechControl("light","lamp","change");
  assert.equal(await evaluate("document.querySelectorAll('#files a').length"),0,"invalidate stale downloads");
  console.log("Offline dialogue, contextual reactions, live SVG snapshot and replay passed.");
  assert.deepEqual(errors, [], "browser runtime exceptions");
  console.log("Offline expression lab and 2.5D preview passed.");
} finally {
  ws?.close();
  chrome.kill();
  await sleep(300);
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
