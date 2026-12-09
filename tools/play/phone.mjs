// Phone pictures of the moments that matter: title, opening, talk, HUD, document, map, valve, chase, choice, card.
//   node tools/probe.mjs --qa --mobile --size 390x844 --out D:/minase-stages/ph-p --steps tools/play/phone.mjs      (844x390: landscape)
import { helpers } from './lib.mjs';
export default async (api) => {
  const { p, G, sleep, log, shot, base } = api, H = helpers(api);
  const scene = async (id) => { await p.goto(`${base}?scene=${id}&touch=1`); await p.waitFor('window.__game && window.__game.state && window.__game.state.started', 150000); await sleep(2500); await up(); await H.idle(); await sleep(700); };
  // upright: the card that advises the landscape is answered with このまま遊ぶ, as most players do
  const up = () => G(`([...document.querySelectorAll('button')].filter((b) => /このまま遊ぶ/.test(b.textContent)).forEach((b) => b.click()), 1)`);
  const tryDo = async (n, f) => { try { await f(); } catch (e) { log('  FAIL', n, e.message); } };
  await shot('title-first'); await up(); await sleep(500); await shot('title');
  await G(`(document.getElementById('start-btn').click(), 1)`); await sleep(2200); await shot('opening'); await H.idle(); await sleep(600);
  await tryDo('hina', async () => { await scene('genkan'); await shot('hud-genkan'); await H.walkTo(1.9, 21.8); await H.use(1.0, 21.2, 1.0, { noIdle: true }); await sleep(600); await shot('talk'); });
  await tryDo('front', async () => { await scene('front'); await H.use(3.0, 25.65, 1.1, { noIdle: true }); await sleep(600); await shot('talk-kuroki'); });
  await tryDo('karte', async () => { await scene('karte'); await H.walkTo(4.6, 12.0); await H.use(5.55, 12.0, 0.8, { noIdle: true }); await sleep(800); await shot('document'); });
  await tryDo('map', async () => { await scene('broka'); await shot('hud-basement'); await p.key('KeyM'); await sleep(900); await shot('map'); });
  await tryDo('lesson', async () => { await scene('lesson'); await shot('lesson'); });
  for (const id of ['escape', 'escape-qt']) await tryDo(id, async () => { await scene(id); await shot(id); await H.walkTo(id === 'escape' ? 9 : 4.6, id === 'escape' ? -101 : -72, { run: true, max: 14 }); await shot(`${id}-run`); });
  await tryDo('jimu', async () => { await scene('think'); await H.face(7.2, 14.5, 0.75); await sleep(400); await shot('think'); await p.key('KeyE'); await sleep(1600); await shot('think-open'); });
  await tryDo('drain', async () => { await scene('drain'); await H.walkTo(9.0, 10.5, { max: 12 }); await H.face(9.0, 11.6, 0.15); await sleep(400); await shot('drain'); await p.key('KeyE'); await sleep(1000); await shot('drain-choice'); });
  await tryDo('ren', async () => { await scene('ren'); await H.walkTo(3.0, 24.5, { max: 12 }); await H.face(3.0, 25.65, 1.1); await sleep(300); await p.key('KeyE'); await sleep(1200); await shot('ren-choice'); });
};
