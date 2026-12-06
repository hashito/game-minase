// Cold start probe (1.8.1): headless Chrome with the GPU (ANGLE D3D11), a fresh profile, the start button pressed the moment it opens.
// Prints when the button opened, programs linked before / after start, long tasks and fps per window after start.
//   node tools/perf/start-perf.mjs <url> [cpuThrottle=1] [seconds=25]
import { chromium } from 'file:///C:/Users/hasit/git/scripts/crosspost-publisher/node_modules/playwright/index.mjs';
const URL = process.argv[2] || 'http://127.0.0.1:8799/', THR = Number(process.argv[3] || 1), SEC = Number(process.argv[4] || 25);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const cdp = await p.context().newCDPSession(p);
if (THR > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: THR });
await p.addInitScript(() => {
  window.__lt = []; window.__fr = []; window.__links = []; let last = 0;
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
  window.__titleAt = 0; const tw = () => { const e = document.getElementById('title'); if (e && !e.classList.contains('hidden') && getComputedStyle(e).opacity > 0.5 && e.getBoundingClientRect().width > 0) window.__titleAt = performance.now(); else setTimeout(tw, 50); }; setTimeout(tw, 50);
  const f = (t) => { if (last) window.__fr.push([Math.round(t), Math.round(t - last)]); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
  const P = WebGL2RenderingContext.prototype, ol = P.linkProgram;
  P.linkProgram = function (pr) { window.__links.push([Math.round(performance.now()), (new Error().stack || '').split('\n').slice(2, 6).map((s) => s.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\//, '').slice(0, 70)).join(' < ')]); return ol.call(this, pr); };
});
await p.goto(URL, { waitUntil: 'load' });
await p.waitForFunction(() => { const b = document.getElementById('start-btn'); return b && !b.disabled; }, null, { timeout: 180000 });
const r0 = await p.evaluate(() => ({ t: performance.now(), links: window.__links.length, title: window.__titleAt }));
await p.evaluate(() => { window.__startAt = performance.now(); document.getElementById('start-btn').click(); });
await p.waitForTimeout(SEC * 1000);
const r = await p.evaluate(() => ({ s: window.__startAt, lt: window.__lt, fr: window.__fr, links: window.__links }));
console.log(`CPU x${THR}: title shown at ${Math.round(r0.title)} ms, button open at ${Math.round(r0.t)} ms, programs linked before start ${r0.links}, after start ${r.links.length - r0.links}`);
const la = r.links.filter(([t]) => t >= r.s); const by = new Map(); for (const [, s] of la) by.set(s, (by.get(s) || 0) + 1);
for (const [s, n] of [...by].sort((a, b) => b[1] - a[1]).slice(0, 6)) console.log(`  ${n}x ${s}`);
if (la.length) console.log('  link times after start (s):', la.map(([t]) => ((t - r.s) / 1000).toFixed(1)).join(' '));
const before = r.lt.filter(([t]) => t < r.s && t + 1 > r0.title);   // the title on screen until the start
console.log(`title on screen (shown -> start): long tasks ${before.length}, total ${before.reduce((a, [, d]) => a + d, 0)} ms, max ${Math.max(0, ...before.map(([, d]) => d))} ms; over 200 ms: ${before.filter(([, d]) => d > 200).length}`);
console.log('  title long tasks (start s:ms):', before.filter(([, d]) => d > 100).map(([t, d]) => `${(t / 1000).toFixed(1)}:${d}`).join(' '), '| links at (s):', r.links.filter(([t]) => t < r.s).map(([t]) => (t / 1000).toFixed(1)).join(' '));
if (process.env.LINKS) for (const [t, st] of r.links.filter(([t]) => t < r.s)) console.log('   link', (t / 1000).toFixed(1), st);
const fb = r.fr.filter(([t]) => t < r.s).map(([, d]) => d); if (process.env.FRAMES) console.log('  big title frames (end s:ms):', r.fr.filter(([t, d]) => t < r.s && t > r0.title && d > 300).map(([t, d]) => `${(t / 1000).toFixed(1)}:${d}`).join(' '));
console.log(`  title frames: worst ${Math.max(0, ...fb)} ms, frames over 200 ms ${fb.filter((d) => d > 200).length}, time in them ${fb.filter((d) => d > 200).reduce((a, d) => a + d, 0)} ms`);
const after = r.lt.filter(([t]) => t >= r.s);
console.log(`long tasks after start: ${after.length}, total ${after.reduce((a, [, d]) => a + d, 0)} ms, max ${Math.max(0, ...after.map(([, d]) => d))} ms; over 200 ms: ${after.filter(([, d]) => d > 200).length}`);
console.log('  biggest:', [...after].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([t, d]) => `+${((t - r.s) / 1000).toFixed(1)}s:${d}`).join(' '));
const fa = r.fr.filter(([t]) => t >= r.s);
for (let w = 0; w < SEC; w += (w < 10 ? 2 : 5)) {
  const e = w < 10 ? w + 2 : w + 5, fs = fa.filter(([t]) => t - r.s >= w * 1000 && t - r.s < e * 1000).map(([, d]) => d);
  if (fs.length) console.log(`  ${w}-${e}s fps ${(fs.length / (e - w)).toFixed(1)} worst ${Math.max(...fs)} ms`);
}
await b.close();
