// 1.9.0: the ending card. After an ending you can go back to the two points where the story parts (before the jar, before you decide what to
// do with it) instead of walking the whole way again, and one line each points at what the endings not yet seen need.
import { showEndingScene } from '../kit/ending-scene.js';
import { showKamishibai } from '../kit/kamishibai.js';
import { Store } from '../kit/store.js';
import { W } from './words.js';

const HINT = { E3: '日誌は、三枚ある。', E4: '貯水槽に、誰かの忘れ物がある。', E2: '瓶を、水の中へ。', E1: '言われたとおりに。' };
const MARKS = [['think', '瓶をどうするか決める前から'], ['jar', '瓶を取る前から']];

export function installEnding(ext, G) {
  let ctx = null;
  const key = (id) => `${ctx.manifest.id}.mark.${id}.v1`;
  ext.on('game:ready', (c) => { ctx = c; });
  /** keep the game as it stands now; a later point of an earlier game goes */
  G.mark = (id) => {
    if (!ctx || ctx.testMode) return;
    const s = ctx.snapshot(); if (!s) return;
    Store.write(key(id), s); if (id === 'jar') Store.write(key('think'), null);
  };
  const back = (id) => { const s = Store.read(key(id)); if (!s) return; ctx.store.save(s); location.reload(); };
  ext.registerScreen('ending', { open(c, e) {
    const all = c.data.endings, found = c.foundEndings(), left = all.filter((x) => !found.includes(x.id) && x.id !== e.id).map((x) => HINT[x.id]).filter(Boolean);
    const buttons = MARKS.filter(([id]) => Store.read(key(id))).map(([id, label]) => ({ label, fn: () => back(id) }));
    const card = () => showEndingScene(c, { photo: e.photo, scenes: e.scenes, kicker: e.kicker, title: e.title, text: '', endings: { all, current: e.id },
      stats: left.length ? `まだ見ていない結末の手がかり：${left.join('　')}` : 'すべての結末を見た。', buttons: [...buttons, { label: '最初から', primary: !buttons.length, fn: () => location.reload() }] });
    // the name called at the drain: the fourth ending tells where she was found (the third does; reading the diary is not lost)
    let pages = e.pages;
    if (e.id === 'E4' && c.state.flags.includes('called') && W.e4_called) pages = pages.map((p, i) => (i === 4 ? { ...p, text: W.e4_called, voice: 'assets/voice/t-e4_called.mp3' } : p));
    showKamishibai(c, { pages, label: c.manifest.title }).then(card);
  } });
}
