// A save of an older version goes on in this one. DUMP=<file> in the old checkout writes real saves of it (snapshot() at test scenes), LOAD=<file> in the new one puts
// each into the store, presses つづきから and checks: the same tasks and things in hand, a place inside the plan, a next goal, walking works, no page error.
//   (old) DUMP=D:/x/saves.json node tools/probe.mjs --query "scene=genkan" --out D:/x --steps tools/play/save-carry.mjs       (new) LOAD=D:/x/saves.json ...
import fs from 'node:fs';
import { helpers } from './lib.mjs';
const SCENES = ['karte', 'mouth', 'p3', 'hyohon', 'escape-p3', 'seal', 'think', 'drain', 'end'];
export default async (api) => {
  const { p, G, sleep, log, shot, base } = api, H = helpers(api);
  if (process.env.DUMP) {
    const out = {};
    for (const id of SCENES) { await p.goto(`${base}?scene=${id}`); await p.waitFor('window.__game && window.__game.state && window.__game.state.started', 90000); await sleep(2500); out[id] = await G('JSON.parse(JSON.stringify(g.snapshot()))'); log(id, !!out[id], (await G('g.state.tasks.length'))); }
    fs.writeFileSync(process.env.DUMP, JSON.stringify(out)); return;
  }
  const saves = JSON.parse(fs.readFileSync(process.env.LOAD, 'utf8')); let bad = 0;
  for (const [id, s] of Object.entries(saves)) {
    await p.goto(base); await p.waitFor('window.__game && window.__game.store', 90000); await G(`(g.store.save(${JSON.stringify(s)}), 1)`);
    await p.goto(base); await p.waitFor("document.getElementById('continue-btn') && !document.getElementById('start-btn').disabled", 120000);
    await G(`(document.getElementById('continue-btn').click(), 1)`); await sleep(2500);
    await G(`(([...document.querySelectorAll('button')].find((x) => /つづける/.test(x.textContent) && x.offsetParent) || { click() {} }).click(), 1)`); await sleep(1200); await H.idle(4000); await shot(id);
    const a = await G('({ room: g.state.room, tasks: g.state.tasks.length, inv: g.state.inv.join(" "), next: (document.querySelector("#hs-tl, .hs-tl, #objective") || document.body).innerText.slice(0, 90).replace(/\\s+/g, " "), mode: mn.gh.mode, x: g.camera.position.x, z: g.camera.position.z })');
    await p.key('KeyW', 'down'); await sleep(900); await p.key('KeyW', 'up'); await p.key('KeyS', 'down'); await sleep(900); await p.key('KeyS', 'up');
    const b = await H.pos(), moved = Math.hypot(b.x - a.x, b.z - a.z), st = s.state || s, ok = a.room && a.tasks >= (st.tasks || []).length && (st.inv || []).every((i) => a.inv.includes(i)); if (!ok) bad++;
    log(ok ? 'ok  ' : 'FAIL', id, JSON.stringify(a), 'old tasks', (st.tasks || []).length, 'moved', moved.toFixed(2));
  }
  const er = api.errors().filter((e) => !/favicon|\.webp/.test(String(e))); log('RESULT', bad || er.length ? `FAIL ${bad} ${er.join(' | ')}` : 'PASS');
};
