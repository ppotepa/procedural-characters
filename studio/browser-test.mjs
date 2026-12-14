import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import {rm} from "node:fs/promises";

const chromePath = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find(candidate => candidate && existsSync(candidate));
assert(chromePath, "Chrome or Edge is required. Set CHROME_PATH to override discovery.");

export async function inBrowser(run, {chromeFlags = []} = {}) {
  const scratch = mkdtempSync(join(tmpdir(), "pc-studio-"));
  const profile = join(scratch, "profile");
  const downloads = join(scratch, "downloads");
  mkdirSync(profile);
  mkdirSync(downloads);
  const chrome = spawn(chromePath, [
    ...chromeFlags,
    "--headless=new", "--remote-debugging-port=0", "--no-first-run",
    "--no-default-browser-check", "--enable-unsafe-swiftshader",
    `--user-data-dir=${profile}`, "about:blank",
  ], { stdio: "ignore" });
  let ws;
  let launchError;
  chrome.on("error", error => { launchError = error; });

  async function until(check, label, attempts = 120) {
    for (let attempt = 0; attempt < attempts; attempt++) {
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
      } catch { return false; }
      return Boolean(endpoint);
    }, "the browser DevTools endpoint");

    ws = new WebSocket(endpoint);
    await new Promise((resolveOpen, reject) => {
      ws.addEventListener("open", resolveOpen, { once: true });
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
      if (message.method === "Log.entryAdded" && message.params.entry.level === "error") {
        errors.push(message.params.entry.text);
      }
    });

    async function send(method, params = {}, timeout = 30000) {
      const id = ++nextId;
      return new Promise((resolveResult, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`DevTools command timed out: ${method}`));
        }, timeout);
        pending.set(id, response => {
          clearTimeout(timer);
          pending.delete(id);
          if (response.error) reject(new Error(`${method}: ${response.error.message}`));
          else resolveResult(response.result);
        });
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    async function evaluate(expression, timeout = 30000) {
      const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, timeout);
      if (result.exceptionDetails) {
        throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
      }
      return result.result.value;
    }

    await send("Runtime.enable");
    await send("Page.enable");
    await send("Log.enable");
    await send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: downloads });
    await send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
    await run({send,evaluate,until,errors,downloads,browserProcessId:chrome.pid});
    assert.deepEqual(errors, [], "Studio browser errors");
    await send("Browser.close",{},3000).catch(()=>{});
  } finally {
    ws?.close();
    if (chrome.exitCode === null) {
      await Promise.race([new Promise(done => chrome.once("exit", done)), sleep(2000)]);
      if (chrome.exitCode === null) chrome.kill();
    }
    assert.equal(resolve(scratch,".."),resolve(tmpdir()),"only clean the temporary test directory");
    // On Windows a browser child process may still be closing its cache.
    await rm(scratch,{recursive:true,force:true,maxRetries:10,retryDelay:150});
  }
}
