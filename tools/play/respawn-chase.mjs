// 1.8.1: caught in the chase, back at the gate checkpoint (CP_GATE): she rises 16 m behind you, you run on down P3, she comes up ahead
// beyond the valve K_P3B (z -60) with 2 s of splash first; a player who goes up to that valve and turns it is never caught (the full
// play died 10 times here: at a run it slipped past the valve and into her)
//   node tools/probe.mjs --qa --public --path dot-fps/ --query "qa=1&scene=escape" --out D:/minase-stages/181/respawn --steps tools/play/respawn-chase.mjs
import { helpers } from './lib.mjs';
export default async (api) => {
  const { p, G, sleep, log, shot } = api, H = helpers(api);
  const fails = [];
  const check = (ok, what) => { log(ok ? '  ok  ' : '  FAIL', what); if (!ok) fails.push(what); };
  const gh = () => G('({ mode: mn.gh.mode, s: +mn.gh.s.toFixed(1), me: +mn.project(g.camera.position.x, g.camera.position.z).s.toFixed(1), dir: mn.gh.dir, d: mn.deaths || 0, valve: +mn.aheadValveS.toFixed(1) })');
  await p.waitFor('window.__game && window.__game.state && window.__game.state.started', 60000);
  await sleep(2500); await H.idle();
  await G('(g.teleport({ x: -5.2, z: -81.8, floor: 0 }), 1)'); await sleep(500);
  await G('(mn.gh.onCatch && mn.gh.onCatch(), 1)'); await sleep(2500); await H.idle();
  const q0 = await gh(); log('respawned', JSON.stringify(q0)); await shot('respawned');
  check(q0.me - q0.s >= 15, `she rises behind you, far enough to run (her ${q0.s}, you ${q0.me})`);
  const d0 = q0.d, caught = async () => (await gh()).d > d0;
  let ahead = null;
  const onStep = async () => { const q = await gh(); if (q.dir === -1 && q.s > q.me) { ahead = q; return true; } return false; };
  await H.walkTo(-17.3, -81.4, { run: true, abort: caught });
  await H.walkTo(-17.6, -46, { run: true, abort: async () => (await caught()) || (await onStep()) });
  log('ahead', JSON.stringify(ahead)); await shot('ahead');
  check(!!ahead, 'she came up ahead in P3');
  if (ahead) {
    check(ahead.s > ahead.valve && ahead.me < ahead.valve, `the valve lies between (you ${ahead.me}, valve ${ahead.valve}, her ${ahead.s})`);
    await H.walkTo(-17.6, -62.4, { run: true, near: 0.4, abort: caught });
    log('at', JSON.stringify(await H.pos()), JSON.stringify(await gh()));
    await H.face(-17.6, -60, 1.15); await sleep(120); log('prompt', await G('(document.querySelector("#prompt, .gf-prompt, #interact") || {}).textContent || ""')); await p.key('KeyE'); await sleep(400); await shot('valve');
    for (let i = 0; i < 40 && (await gh()).dir === -1 && !(await caught()); i++) await sleep(250);
    log('after the valve', JSON.stringify(await gh()));
    await H.walkTo(-17.6, -46, { run: true, abort: caught });
  }
  const q1 = await gh(); log('end', JSON.stringify(q1)); await shot('end');
  check(q1.d === d0, `not caught again (deaths ${d0} -> ${q1.d})`);
  check(api.errors().filter((e) => !/favicon/.test(e)).length === 0, 'no page errors');
  log(fails.length ? `RESULT FAIL ${fails.length}: ${fails.join(' / ')}` : 'RESULT PASS');
};
