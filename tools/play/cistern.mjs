// 1.9.0: the cistern, walked with real keys.
//   node tools/probe.mjs --qa --query "qa=1&scene=qt" --out <dir> --steps tools/play/cistern.mjs            the side trip (phone, the bolt)
//   CHASE=1 ... --query "qa=1&scene=escape-qt"     the short way in the chase (PHONE=1: by the platform; WAIT=1: stands still until the water is over the walkway)
import { helpers } from './lib.mjs';
export async function crossTank(api, o = {}) {
  const { p, G, sleep, log, shot } = api, H = helpers(api), run = !!o.chase;
  const st = () => G(`({ m: mn.gh.mode, sw: mn.gh.swim ? [+mn.gh.swim.x.toFixed(1), +mn.gh.swim.z.toFixed(1), +mn.gh.swim.up.toFixed(1)] : null, me: [+g.camera.position.x.toFixed(2), +g.camera.position.y.toFixed(2), +g.camera.position.z.toFixed(2)], w: +mn.water.QT.position.y.toFixed(2), room: g.state.room, deaths: mn.deaths || 0, on: [...mn.posts.values()].filter((P) => P.on).map((P) => P.def.id + ' ' + P.burn.toFixed(2)) })`);
  const walk = (x, z, k = {}) => H.walkTo(x, z, { run, ...k });
  const valve = async (id, x, z, tag) => {
    await H.face(x, z, 1.3); await sleep(200); const pr = await H.prompt(); await p.key('KeyE');
    for (let i = 0; i < 24 && !(await G(`mn.gapDry(mn.posts.get('${id}'))`)); i++) await sleep(150);
    log('  valve', id, '|', pr, JSON.stringify(await st())); if (o.shots) await shot(tag);
  };
  const z0 = (await H.pos()).z, near = (z) => z0 < z;   // caught on the way: goes on from the checkpoint
  if (o.shots) { await H.face(4.6, -60, 0.7); await sleep(300); await shot('qt-in'); }
  if (near(-66)) { await walk(4.6, -70.2); await valve('K_QA', 4.6, -69.5, 'qa-dry'); await walk(4.6, -65.9); if (o.shots) { await H.face(6.5, -68.5, 0.6); await sleep(200); await shot('qa-back'); } }
  log('  over A', JSON.stringify(await st()));
  if (o.phone) {
    await walk(4.7, -63); await H.face(1.2, -63, 1.1); await sleep(300); await shot('branch'); await valve('K_QC', 3.9, -63, 'qc-dry'); await walk(1.75, -63.0, { near: 0.3 }); log('  use', await H.use(1.25, -63, 1.14), await G('g.state.inv.join(" ")'));
    await shot('platform'); await H.idle(); if (!(await G("mn.gapDry(mn.posts.get('K_QC'))"))) await valve('K_QC', 2.0, -63, 'qc-again'); await walk(4.6, -63); log('  back on the walkway', JSON.stringify(await st()));
  }
  if (near(-56)) { await walk(4.6, -60.0); await valve('K_QB', 4.6, -59.3, 'qb-dry'); await walk(4.6, -55.8); await walk(4.6, -50.5); } log('  off the walkway', JSON.stringify(await st()));
  if (run) { await walk(4.6, -49.2); await H.face(...(await G("(() => { const P = mn.posts.get('K_Q3').def; return [P.x, P.z]; })()")), 1.2); await sleep(150); log('  Q3 valve |', await H.prompt()); await p.key('KeyE'); await sleep(300); }
  await walk(4.7, -42.6); await walk(4.5, -41.8); await H.face(3.6, -41.8, 1.2); await sleep(250); const pr = await H.prompt(); if (o.shots) await shot('bolt');
  if (/閂|開ける/.test(pr)) { for (let i = 0; i < 6; i++) { if (!/閂|開ける/.test(await H.prompt())) break; await p.key('KeyE'); await sleep(1100); } } log('  door |', pr);
  await sleep(500); await walk(2.6, -41.8); log('  through', JSON.stringify(await st()));
}
/** back over the cistern from the opened back door (P2) to the passage (P4B), nobody behind you */
export async function crossBack(api) {
  const { p, G, sleep } = api, H = helpers(api);
  const valve = async (id, z) => { await H.face(4.6, z, 1.3); await sleep(200); await p.key('KeyE'); for (let i = 0; i < 24 && !(await G(`mn.gapDry(mn.posts.get('${id}'))`)); i++) await sleep(150); };
  await H.route([[4.5, -41.8], [4.6, -51], [4.6, -55.8]]); await valve('K_QB', -56.5); await H.route([[4.6, -60], [4.6, -65.9]]); await valve('K_QA', -66.6); await H.route([[4.6, -70.2], [4.6, -79.2], [4.6, -82]]);
}
export default async (api) => {
  const { p, G, sleep, log, shot } = api, H = helpers(api);
  await sleep(1200); await G(`(document.getElementById('start-btn').click(), 1)`); await sleep(2500); await H.idle();
  const chase = !!process.env.CHASE;
  if (process.env.WAIT) { await H.walkTo(4.6, -71.5, { run: true }); for (let i = 0; i < 20; i++) { await sleep(4000); log(JSON.stringify(await G(`({ w: +mn.water.QT.position.y.toFixed(3), d: mn.deaths || 0, sw: mn.gh.swim && [mn.gh.swim.x, mn.gh.swim.z, mn.gh.swim.up] })`))); if (i % 4 === 1) { await H.face(6.5, -71.5, 0.6); await shot('wait-' + i); } if (await G('mn.deaths')) break; } await shot('dead'); return; }
  if (!chase) { await H.walkTo(4.6, -77.5); await H.face(5.56, -78.6, 1.4); await sleep(300); await shot('notice'); }
  const t = Date.now(); await H.walkTo(4.6, -72.8, { run: chase });
  await crossTank(api, { chase, phone: !chase || !!process.env.PHONE, shots: true });
  if (chase) { await H.route([[2.6, -30], [2.6, -1.8], [2.6, 1.2]], { run: true }); await sleep(600); await H.idle(); }
  log('took', ((Date.now() - t) / 1000).toFixed(0), 's', JSON.stringify(await G(`({ room: g.state.room, tasks: g.state.tasks.slice(-3), flags: g.state.flags.slice(-9), deaths: mn.deaths || 0 })`)));
  void p;
};
