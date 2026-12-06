// CPU profile of the title (load until the start button opens): self time by function, top frames of the heaviest stacks
//   node tools/perf/title-prof.mjs <url> [cpuThrottle=1]
import { chromium } from 'file:///C:/Users/hasit/git/scripts/crosspost-publisher/node_modules/playwright/index.mjs';
const URL = process.argv[2], THR = Number(process.argv[3] || 1);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const cdp = await p.context().newCDPSession(p);
if (THR > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: THR });
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
await p.goto(URL, { waitUntil: 'load' });
await p.waitForFunction(() => { const b = document.getElementById('start-btn'); return b && !b.disabled; }, null, { timeout: 180000 });
if (process.env.AFTER) { console.log('start pressed at', ((await p.evaluate(() => performance.now())) / 1000).toFixed(1), 's'); await p.evaluate(() => document.getElementById('start-btn').click()); await p.waitForTimeout(Number(process.env.AFTER) * 1000); }
const { profile } = await cdp.send('Profiler.stop');
const byId = new Map(profile.nodes.map((n) => [n.id, n])), parent = new Map();
for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
const dt = new Map(); profile.samples.forEach((s, i) => dt.set(s, (dt.get(s) || 0) + (profile.timeDeltas[i] || 0) / 1000));
const self = new Map(), chain = new Map();
const name = (n) => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').slice(-2).join('/')}:${n.callFrame.lineNumber + 1}`;
for (const [id, ms] of dt) {
  const n = byId.get(id); if (!n || /^\((idle|program|garbage)/.test(n.callFrame.functionName)) continue;
  self.set(name(n), (self.get(name(n)) || 0) + ms);
  const st = []; let q = id; while (q && st.length < 14) { const m = byId.get(q); if (m.callFrame.url || m.callFrame.functionName) st.push(name(m)); q = parent.get(q); }
  const k = st.join(' < '); chain.set(k, (chain.get(k) || 0) + ms);
}
// timeline: per 250 ms of the profile, the busiest leaf stack (only buckets busier than 150 ms)
{ let t = profile.startTime; const buckets = new Map();
  profile.samples.forEach((id, i) => { t += profile.timeDeltas[i]; const n = byId.get(id); if (!n || /^\((idle|garbage)/.test(n.callFrame.functionName)) return; const k = Math.floor((t - profile.startTime) / 250000);
    const st = []; let q = id; while (q && st.length < 6) { const m = byId.get(q); if (m.callFrame.url || m.callFrame.functionName) st.push(name(m)); q = parent.get(q); }
    const B = buckets.get(k) || { ms: 0, st: new Map() }; const d = (profile.timeDeltas[i + 1] || 0) / 1000; B.ms += d; B.st.set(st.join(' < '), (B.st.get(st.join(' < ')) || 0) + d); buckets.set(k, B); });
  console.log('timeline:'); for (const [k, B] of [...buckets].sort((a, b) => a[0] - b[0])) if (B.ms > 150) { const top = [...B.st].sort((a, b) => b[1] - a[1])[0]; console.log(`  ${(k / 4).toFixed(2)}s busy ${B.ms.toFixed(0)} ms: ${top[1].toFixed(0)} ${top[0]}`); } }
console.log('self time (ms):'); for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(`  ${v.toFixed(0).padStart(6)} ${k}`);
console.log('stacks:'); for (const [k, v] of [...chain].sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(`  ${v.toFixed(0).padStart(6)} ${k}`);
await b.close();
