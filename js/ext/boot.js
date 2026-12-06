// Behind the title, before the start button opens: every shader program of the hospital and the passage is compiled and the house drawn
// once (the kit's prewarm, in parts), with a progress bar under the title; nothing is left for the first frames of play. Lights are never
// touched (their count must be the one of play).
import { prewarm, auditScene } from '../kit/frame-guard.js';

export function installBoot(ext, G) {
  ext.registerBoot('minase-shaders', async (ctx, report) => {
    // the title in two lines: 「七番の瓶」 under the hospital's name
    const h1 = document.querySelector('#title .gf-title-box h1');
    if (h1 && !h1.dataset.mnLines) { h1.dataset.mnLines = '1'; h1.innerHTML = '水無瀬病院<br><span class="mn-title-sub">― 七番の瓶</span>'; }
    const R = ctx.renderer, S = ctx.scene, C = ctx.camera;
    if (!R || !S || !C || !R.render) return;
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    // the bar under the title (removed when done)
    const status = document.getElementById('boot-status');
    let bar = null;
    if (status && status.parentNode) {
      bar = document.createElement('div'); bar.className = 'mn-bootbar'; bar.innerHTML = '<i></i>';
      status.parentNode.insertBefore(bar, status.nextSibling);
    }
    const set = (k) => { if (bar) bar.firstChild.style.width = `${Math.round(k * 100)}%`; report(k, `病院の中を準備中… ${Math.round(k * 100)}%`); };
    // 1.8.1 (2026-12-06 「最初にかなり重たくなって操作不能になる」): the kit's warm-up does it all (kit 1.46.1 prewarm): the house in parts
    // handed to the GPU and waited for together (KHR_parallel_shader_compile, no blocking link), textures up, then one warm-up frame part by
    // part - the hidden parts shown, culling off, the lights they hold muted - with the page given back between steps. Before, this step
    // linked each object's program at once by asking for its uniforms: getProgramInfoLog blocked 0.8-1.5 s a program, ~15 s of a frozen
    // title (D3D11), and drew one frame of everything (0.9 s).
    // Play draws the house into the screen effect's target (linear, no tone mapping) and the effect's quad onto the screen: the programs
    // are made for those targets (o.target), or they would be the screen variants play never uses (game.json noPrewarm: the kit's own pass)
    const fx = ctx.fx && ctx.fx.rt ? ctx.fx : null;
    const p0 = R.info.programs ? R.info.programs.length : 0;
    const extra = (ctx.warmObjects || []).filter((x) => x && !x.parent);
    if (fx && fx.qScene && R.compileAsync) { const rt0 = R.getRenderTarget(); R.setRenderTarget(null); const w = R.compileAsync(fx.qScene, fx.qCam); R.setRenderTarget(rt0); await w.catch(() => {}); }
    ctx.prewarmReport = await prewarm(R, S, C, { hidden: true, extra, target: fx ? fx.rt : null, progress: (k) => set(0.02 + 0.96 * k) });
    if (fx) { try { fx.render(S, C); } catch (e) { console.warn('minase warm frame', e); } }   // the effect's own pass once (its quad, its targets)
    if (ctx.frameGuard && ctx.frameGuard.armPrograms) ctx.frameGuard.armPrograms();
    ctx.sceneAudit = auditScene(S, R);
    set(1); await frame();
    G.bootR = R;
    G.bootShaders = { programs: (R.info.programs ? R.info.programs.length : 0) - p0, ms: ctx.prewarmReport && ctx.prewarmReport.ms };
    if (bar) bar.remove();
  });
}
