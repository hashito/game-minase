// A tiny headless Edge / Chrome driver over the DevTools protocol (no dependencies; Node 22+).
// Used by tools/shot.mjs (screenshots) and tools/playthrough.mjs (every ending through the real game).
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
// a long page sweep (check-select-range) runs inside one call: 未然調書 needs about 77 s, more on a busy machine
const CDP_LIMIT_MS = 300000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const EXES = [process.env.BROWSER, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium"].filter(Boolean);

// Throwaway profiles: every launch makes one (cdp-*) in the temp folder. They go on close, when node exits (also on a crash or
// Ctrl+C), and old ones left by a killed run are swept at the next launch (a running browser keeps its profile locked, so a sweep
// cannot take a profile in use). 2026-11-29: 386 left-over profiles (~58 MB each) had filled the disk and no browser could start.
const LIVE = new Map(); // dir -> browser process
const STALE_MS = 2 * 3600 * 1000;
function dropProfile(dir) { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); } catch {} LIVE.delete(dir); }
function dropAll() { for (const [dir, proc] of LIVE) { try { proc && proc.kill(); } catch {} dropProfile(dir); } }
let hooked = false;
function hookExit() {
  if (hooked) return; hooked = true;
  process.on("exit", dropAll);
  for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.once(sig, () => { dropAll(); process.exit(130); });
  process.on("uncaughtException", (e) => { dropAll(); console.error(e); process.exit(1); });
}
export function sweepProfiles(maxAgeMs = STALE_MS) {
  let n = 0;
  try {
    for (const name of fs.readdirSync(os.tmpdir())) {
      if (!PREFIXES.some((x) => name.startsWith(x))) continue;
      const dir = path.join(os.tmpdir(), name);
      if (LIVE.has(dir)) continue;
      try { if (Date.now() - fs.statSync(dir).mtimeMs < maxAgeMs) continue; fs.rmSync(dir, { recursive: true, force: true }); n++; } catch {} // locked: a browser still uses it
    }
  } catch {}
  return n;
}
let swept = false;
// every kit tool that starts its own browser takes its profile here, so the same clean-up covers it
const PREFIXES = ["cdp-", "budget-", "aligncheck-", "layoutcheck-", "layoutpng-", "lf-", "check-textures-", "perf-probe-"];
/** a throwaway browser profile: removed when node exits (crash and Ctrl+C too); old ones are swept the first time */
export function tempProfile(prefix = "cdp-") {
  if (!swept) { swept = true; sweepProfiles(); }
  hookExit();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  LIVE.set(dir, null);
  return dir;
}
/** the browser that uses a tempProfile: killed before its profile is removed at exit */
export function trackBrowser(dir, proc) { LIVE.set(dir, proc); return proc; }

export async function launch(o = {}) {
  const exe = EXES.find((b) => fs.existsSync(b));
  if (!exe) throw new Error("no Edge / Chrome");
  const W = o.width || 1280, H = o.height || 720;
  const dir = tempProfile("cdp-");
  const flags = [`--user-data-dir=${dir}`, "--remote-debugging-port=0", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--autoplay-policy=no-user-gesture-required", "--ignore-gpu-blocklist", `--window-size=${W},${H}`, "--headless=new"];
  // Explicit opt-in for the trusted local pages on GPU-less CI runners.
  if (process.env.GF_SOFTWARE_GL === '1') flags.push('--use-gl=angle', '--use-angle=swiftshader');
  else if (process.platform === "win32") flags.push("--use-angle=d3d11");
  const proc = spawn(exe, [...flags, "about:blank"], { stdio: "ignore", windowsHide: true });
  LIVE.set(dir, proc);
  let port = null;
  for (let i = 0; i < 150 && !port; i++) {
    const f = path.join(dir, "DevToolsActivePort");
    try {
      if (fs.existsSync(f)) port = fs.readFileSync(f, "utf8").split("\n")[0].trim();
    } catch {} // still being written by the browser (EBUSY on Windows): try again
    if (!port) await sleep(100);
  }
  let wsUrl = null;
  for (let i = 0; i < 50 && !wsUrl; i++) {
    const list = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json()).catch(() => []);
    wsUrl = list.find((t) => t.type === "page")?.webSocketDebuggerUrl;
    if (!wsUrl) await sleep(100);
  }
  if (!wsUrl) { try { proc.kill(); } catch {} await sleep(300); dropProfile(dir); throw new Error(`the browser did not start (${exe}; no DevTools ${port ? "page" : "port"}) - is the disk full?`); }
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => ((ws.onopen = res), (ws.onerror = rej)));
  let seq = 0;
  const waits = new Map();
  const errors = [];
  const logs = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && waits.has(msg.id)) {
      const [res, rej, timer] = waits.get(msg.id);
      clearTimeout(timer);
      waits.delete(msg.id);
      msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
    } else if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails?.exception?.description?.split("\n").slice(0, 3).join(" ") || "exception");
    else if (msg.method === "Runtime.consoleAPICalled") {
      const t = msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300);
      if (msg.params.type === "error") errors.push(t);
      else logs.push(`${msg.params.type}: ${t}`);
    } else if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") errors.push(`${msg.params.entry.text} ${msg.params.entry.url || ""}`.slice(0, 300));
  };
  ws.onclose = () => {
    for (const [, reject, timer] of waits.values()) { clearTimeout(timer); reject(new Error('browser disconnected')); }
    waits.clear();
  };
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const id = ++seq;
      const timer = setTimeout(() => { waits.delete(id); rej(new Error(`CDP timeout: ${method}`)); }, CDP_LIMIT_MS);
      waits.set(id, [res, rej, timer]);
      try { ws.send(JSON.stringify({ id, method, params })); }
      catch (e) { clearTimeout(timer); waits.delete(id); rej(e); }
    });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Log.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: o.dpr || 1, mobile: !!o.mobile });
  if (o.mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const page = {
    errors,
    logs,
    send,
    sleep,
    async goto(url) {
      await send("Page.navigate", { url });
      await sleep(500);
    },
    async eval(expr) {
      const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async waitFor(expr, ms = 60000) {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) {
        if (await page.eval(`!!(${expr})`).catch(() => false)) return true;
        await sleep(200);
      }
      throw new Error(`timeout: ${expr}`);
    },
    async shot(file) {
      const r = await send("Page.captureScreenshot", { format: file.endsWith(".png") ? "png" : "jpeg", quality: 80 });
      fs.writeFileSync(file, Buffer.from(r.data, "base64"));
    },
    async key(code, type = "both") {
      const k = { KeyE: "e", KeyG: "g", Tab: "Tab", Escape: "Escape", KeyW: "w" }[code] || code;
      if (type !== "up") await send("Input.dispatchKeyEvent", { type: "keyDown", code, key: k });
      if (type !== "down") await send("Input.dispatchKeyEvent", { type: "keyUp", code, key: k });
    },
    async tap(x, y) {   // a real touch (touchstart / touchend, then the browser's own click), as a finger on a phone (1.21.1, P32)
      await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: 4, radiusY: 4, force: 1, id: 1 }] });
      await new Promise((r) => setTimeout(r, 60));
      await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    },
    async touch(type, x, y) {   // one step of a finger drag: type "start" | "move" | "end" (1.21.1, mini-game drags on a phone)
      const t = { start: "touchStart", move: "touchMove", end: "touchEnd" }[type];
      await send("Input.dispatchTouchEvent", { type: t, touchPoints: type === "end" ? [] : [{ x, y, radiusX: 4, radiusY: 4, force: 1, id: 1 }] });
    },
    async click(x, y) {
      await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
      await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
    },
    async close() {
      // Ask Chromium to close its whole process tree, including the DevTools socket.
      // Killing only the launcher can leave a socket alive and hang node --test.
      await Promise.race([send('Browser.close').catch(() => {}), sleep(1000)]);
      try {
        ws.close();
      } catch {}
      proc.kill();
      await sleep(400);
      dropProfile(dir);
    },
  };
  return page;
}
