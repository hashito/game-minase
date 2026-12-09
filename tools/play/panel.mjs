// 1.9.0: the moments the directors' round changed, one picture after the other.
//   node tools/probe.mjs --qa --out <dir> --steps tools/play/panel.mjs        ONLY=gate,seal: some of them
import { helpers } from './lib.mjs';
export default async (api) => {
  const { p, G, sleep, log, shot, base } = api, H = helpers(api), only = (process.env.ONLY || '').split(',').filter(Boolean);
  const scene = async (id, q = '&qa=1') => { await p.goto(`${base}?scene=${id}${q}`); await p.waitFor('window.__game && window.__game.state && window.__game.state.started', 150000); await sleep(2500); await H.idle(); await sleep(400); };
  const said = () => G(`(document.getElementById('say') || {}).textContent || ''`);
  const run = async (id, f) => { if (only.length && !only.includes(id)) return; try { await f(); log('OK', id); } catch (e) { log('FAIL', id, e.message); } };
  const burst = async (tag, n, ms) => { for (let i = 0; i < n; i++) { await shot(`${tag}-${i}`); await sleep(ms); } };
  await run('valve', async () => { await scene('p3'); await H.face(-17.6, -45.2, 1.2); await sleep(300); log(await H.prompt()); await p.key('KeyE'); await sleep(2600); log('say', await said()); await H.face(-17.6, -47, 0); await sleep(400); log('flash', await G('g.flashScale')); await shot('valve-try'); });
  await run('gate', async () => { await scene('gate', ''); await H.walkTo(-5.9, -81.8, { near: 0.3 }); await burst('gate', 12, 350); await H.idle(); await burst('gate-after', 4, 500); });
  await run('jar', async () => { await scene('hyohon', ''); await H.walkTo(9, -106.4, { near: 0.3, max: 40 }); await H.face(9, -107.5, 1.2); await sleep(300); await p.key('KeyE'); await sleep(1200); await shot('jar-ask'); });
  await run('rise', async () => { await scene('escape', ''); await burst('rise', 7, 700); });
  await run('swim', async () => { await scene('escape-qt'); await H.walkTo(4.6, -71.6, { run: true }); await H.face(4.6, -60, 1.0); await burst('swim', 5, 500); log(JSON.stringify(await G('[mn.gh.swim, g.camera.position.z]'))); await sleep(1500); await burst('swim-still', 3, 700); });
  await run('gap', async () => { await scene('escape-qt', ''); await H.walkTo(4.6, -70.2, { run: true }); await H.face(4.6, -69.5, 1.3); await sleep(200); await p.key('KeyE'); await sleep(1500); await H.walkTo(4.6, -68.1); await G("(mn.posts.get('K_QA').burn = 0.8, 1)"); await sleep(6000); await shot('gap-death'); });
  await run('seal', async () => { await scene('seal', ''); const c = await H.pos(); log('at', c); await H.face(2.6, 0, 1.2); await sleep(300); log(await H.prompt()); await p.key('KeyE'); await burst('seal', 12, 700); });
  await run('drain', async () => { await scene('drain', ''); await H.walkTo(9.0, 10.6, { max: 14 }); await H.face(9.0, 11.6, 0.1); await sleep(500); await shot('drain'); await p.key('KeyE'); await sleep(1000); await shot('drain-choice'); });
  await run('end', async () => { await scene('end'); await G(`(localStorage.setItem('minase.mark.jar.v1', '{"tasks":[]}'), localStorage.setItem('minase.mark.think.v1', '{"tasks":[]}'), g.setFlag('end_return'), 1)`); await sleep(1500); for (let i = 0; i < 14 && !(await G("!!document.getElementById('gf-ending')")); i++) { await H.closeWindows(); await G("([...document.querySelectorAll('button')].filter((b) => b.offsetParent && /次へ|めくる|閉じる|おわり/.test(b.textContent)).forEach((b) => b.click()), 1)"); await sleep(600); } await sleep(800); await shot('end-card'); });
};
