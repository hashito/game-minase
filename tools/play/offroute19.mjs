// 1.9.0 off-route: the cistern and 蓮's phone used wrongly; every try is answered, nothing is a dead end.
//   node tools/probe.mjs --query "qa=1&scene=p2" --qa --out D:/minase-stages/off19 --steps tools/play/offroute19.mjs
import { helpers } from './lib.mjs';
export default async (api) => {
  const { p, G, sleep, log, shot, base } = api, H = helpers(api), fails = [];
  const check = (ok, what) => { log(ok ? '  ok  ' : '  FAIL', what); if (!ok) fails.push(what); };
  const say = () => G(`(document.body.innerText.match(/[^\\n]*(閂|鍵|貯水槽|水|瓶|携帯)[^\\n]*/g) || []).slice(-3).join(' / ').slice(0, 200)`);
  const scene = async (id) => { await p.goto(`${base}?qa=1&scene=${id}`); await p.waitFor('window.__game && window.__game.state && window.__game.state.started', 90000); await sleep(2500); await H.idle(); };
  const E = async (x, z, y, tag) => { await H.face(x, z, y); await sleep(300); const pr = await H.prompt(); await p.key('KeyE'); await sleep(900); log(`  ${tag} | ${pr} | ${await say()}`); await shot(tag); return pr; };
  const st = () => G(`({ room: g.state.room, x: +g.camera.position.x.toFixed(2), y: +g.camera.position.y.toFixed(2), z: +g.camera.position.z.toFixed(2), mode: mn.gh.mode, kind: mn.routeKind, deaths: mn.deaths || 0, cp: mn.cp || null, inv: g.state.inv.join(' ') })`);
  // 1. the back door from the passage side, the bolt still on
  await scene('p2'); await H.walkTo(2.5, -41.4); await E(3.6, -41.8, 1.2, 'back-door-locked'); check((await st()).room !== 'Q3', 'the back door stays shut from the passage side');
  // 2. before the jar: in the drained part when another valve brings the water back: washed to the edge, not stuck, not dead
  await scene('qt'); await H.walkTo(4.6, -70.2); await E(4.6, -69.5, 1.3, 'a-drained'); await sleep(2500); await H.walkTo(4.6, -68.1); await G(`(mn.setPost('K_QA', false), 1)`); await sleep(2500); await H.idle();
  { const a = await st(); log('  washed', JSON.stringify(a)); await shot('washed'); check(a.deaths === 0 && a.y > 2, 'the water back under you: on the walkway again, alive'); await H.walkTo(4.6, a.z < -68 ? -72 : -65); const b = await st(); check(Math.abs(b.z - a.z) > 0.8, 'and you can walk on'); }
  // 3. without draining: the sunk part cannot be walked
  await scene('qt'); await H.walkTo(4.6, -70.2); await p.key('KeyW', 'down'); await H.face(4.6, -60); await sleep(2500); await p.key('KeyW', 'up'); check((await st()).z < -69.0, 'the sunk part of the walkway stops you until it is drained');
  // 4. the chase: into the cistern, over the first part, then back out and along the long way: she follows the way you take
  await scene('escape-qt'); await H.walkTo(4.6, -72.6, { run: true }); await sleep(1500); await shot('she-swims'); const q = await st(); check(q.kind === 'short', 'in the cistern she takes the short way');
  await H.walkTo(4.6, -79.2, { run: true }); await H.route([[4.6, -82], [-2.5, -81.8]], { run: true }); await sleep(800); { const a = await st(); log('  turned back', JSON.stringify(a)); check(a.kind === 'long' || a.deaths > 0, 'turned back: the long way again'); }
  // 5. the phone is missing: the chained door has an answer after the jar is given back
  await scene('ren'); await G(`(g.state.inv = g.state.inv.filter((i) => i !== 'REN_PHONE'), 1)`); await H.walkTo(3.0, 24.5); await E(3.0, 25.65, 1.1, 'door-no-phone'); check(!(await G('g.state.ended')), 'no phone: an answer, no ending');
  // 6. the phone kept: 搬出口 still gives its own ending
  await scene('ren'); await H.walkTo(3.0, 24.5); await G(`(window.__gfChoice = 'no', 1)`); await E(3.0, 25.65, 1.1, 'phone-kept'); check(!(await G('g.state.ended')) && (await st()).inv.includes('REN_PHONE'), 'まだ渡さない keeps the phone');
  const er = api.errors().filter((e) => !/favicon|\.webp/.test(String(e))); check(!er.length, `no page errors ${er.join(' | ').slice(0, 300)}`);
  log('RESULT', fails.length ? 'FAIL ' + fails.join(' / ') : 'PASS');
};
