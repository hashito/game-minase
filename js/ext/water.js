// The valves (止水弁): the one rule of the game (docs/brief.md) - あれは、水のある所しか進めない。止水弁を回して水を抜けば、そこで止まる。
//   - a valve is two red wheels at the sides of the passage with a drain grate across the floor between them; [E] turns it: the water
//     around it drains into the grate (a dry band appears) and she cannot cross the dry band;
//   - while she presses at the edge of the dry band, rain water seeps back in (the band narrows); when it is full again she comes on;
//   - [E] on a drained valve opens it again (the water comes back at once).
//   - the clogged grates of the water passage (side quest) can be cleared: the water comes back more slowly afterwards.
// The water returning is shown in the HUD (「水が戻るまで ■■■□」, top right) while a valve holds. Everything is built once at game:ready.
import * as THREE from 'three';
import { W } from './words.js';

/** a drain grate seen from above: dark bars over black water (drawn on a canvas, no generated picture) */
function grateTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#4b4f4c'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(30,32,30,${Math.random() * 0.25})`; g.fillRect(Math.random() * 128, Math.random() * 128, 3, 3); }
  g.fillStyle = '#0b0d0d'; for (let y = 34; y < 96; y += 10) g.fillRect(22, y, 84, 5);
  g.strokeStyle = '#2b2d2b'; g.lineWidth = 3; g.strokeRect(20, 30, 88, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function installWater(ext, G) {
  let ctx = null;
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const posts = new Map();    // id -> { def, wheels, band, mat, hit, on, burn, press }
  const grates = new Map();   // id -> { def, mesh, hit, done }
  G.posts = posts; G.postsOn = G.postsOn || {}; G.grated = G.grated || [];

  // ---------------- HUD ----------------
  let chip = null;
  G.showValve = () => {
    if (!chip) return;
    let best = null;
    for (const P of posts.values()) if (P.on && (!best || P.burn > best.burn)) best = P;
    chip.hidden = !best;
    if (best) { const n = Math.max(0, Math.round((1 - best.burn) * 5)); chip.textContent = `${G.dryNow ? '乾いた床の上　' : ''}止水弁：水が戻るまで ${'■'.repeat(n)}${'□'.repeat(5 - n)}`; chip.classList.toggle('mn-none', n <= 1); }
  };

  const red = new THREE.MeshStandardMaterial({ color: 0x8a1d16, roughness: 0.55, metalness: 0.3 });
  const pipe = new THREE.MeshStandardMaterial({ color: 0x3c3f3d, roughness: 0.7, metalness: 0.5 });
  let grateM = null;
  // 1.9.0: a valve of the cistern: it empties the chamber the walkway lies sunk in (def.gap m along the way). A red wheel on a post at each
  // end, beside the way; the emptied chamber is a black pit with the grating of the walkway showing over it
  function buildGap(def) {
    const R = ctx.world.rooms.get(def.room), fy = (R && R.y) || 0, room = R.room, top = 0.62, z = def.along === 'z';
    const grp = new THREE.Group(); grp.name = `valve:${def.id}`; ctx.world.group.add(grp);
    const wheels = [], lamps = [], hits = [];
    for (const e of [-1, 1]) {
      const g = new THREE.Group(), off = e * (def.gap / 2 + 0.12), lat = def.across / 2 + 0.3;
      g.position.set(z ? def.x + lat * (e > 0 ? -1 : 1) : def.x + off, fy, z ? def.z + off : def.z + lat * (e > 0 ? -1 : 1)); g.rotation.y = z ? 0 : Math.PI / 2; grp.add(g);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.75, 10), pipe); p.position.y = 0.87; g.add(p);
      const w = new THREE.Group(); w.position.set(0, top + 0.95, e * 0.1 * (z ? 1 : 1)); w.add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.028, 6, 18), red));
      for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.028, 0.028), red); sp.rotation.z = (k * Math.PI) / 3; w.add(sp); }
      g.add(w); wheels.push(w);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: 0x202020 })); lamp.position.set(0, top + 1.3, e * 0.06); g.add(lamp); lamps.push(lamp);
      // [E] from the way: a thin box across it at the edge of the chamber (the whole width, so looking ahead finds it)
      const hit = new THREE.Mesh(new THREE.BoxGeometry(z ? def.across + 0.7 : 0.14, 1.3, z ? 0.14 : def.across + 0.7), hidden);
      hit.position.set(z ? def.x : def.x + off, fy + top + 0.75, z ? def.z + off : def.z); hit.name = `valvehit:${def.id}:${e > 0 ? 'b' : 'a'}`; hit.userData.interact = { kind: 'valve', id: def.id }; hit.userData.passThrough = true;
      ctx.world.group.add(hit); ctx.world.interactables.push(hit); hits.push(hit);
    }
    const mat = new THREE.MeshBasicMaterial({ color: 0x020303, transparent: true, opacity: 0, depthWrite: false }); mat.name = 'empty-chamber';
    const W2 = z ? room.w - 0.2 : def.gap - 0.1, D2 = z ? def.gap - 0.16 : 2.0;
    const band = new THREE.Mesh(new THREE.PlaneGeometry(W2, D2), mat); band.rotation.x = -Math.PI / 2; band.position.set(def.x, fy + 0.48, def.z); band.visible = false; band.renderOrder = 4; band.raycast = () => {}; grp.add(band);
    // the sunken piece of the walkway, over the pit once the water is gone
    const gm = new THREE.MeshStandardMaterial({ map: grateM.map, color: 0xb9b5a6, roughness: 0.5, metalness: 0.4, transparent: true, opacity: 0, depthWrite: false }); gm.map = grateM.map.clone(); gm.map.wrapS = gm.map.wrapT = THREE.RepeatWrapping; gm.map.repeat.set(z ? 2 : 4, z ? 5 : 2); gm.map.needsUpdate = true;
    const way = new THREE.Mesh(new THREE.PlaneGeometry(z ? def.across : def.gap, z ? def.gap : def.across), gm); way.position.z = 0.015; way.renderOrder = 5; way.raycast = () => {}; band.add(way);
    const swirl = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.8, 24, 1, 0, Math.PI * 1.6), new THREE.MeshStandardMaterial({ color: 0x0c1312, roughness: 0.05, metalness: 0.7, transparent: true, opacity: 0, depthWrite: false })); swirl.position.set(z ? def.x + 2.2 : def.x, fy + 0.49, z ? def.z : def.z + 0.8); swirl.rotation.x = -Math.PI / 2; swirl.renderOrder = 6; grp.add(swirl);
    const P = { def, wheels, lamps, band, mat, way: gm, hit: hits[0], hits, swirl, fill: 0, on: false, burn: 0, press: false, turn: 0, fy, along: def.along };
    posts.set(def.id, P); return P;
  }
  function buildPost(def) {
    if (def.gap) return buildGap(def);
    const R = ctx.world.rooms.get(def.room), fy = (R && R.y) || 0, room = R.room;
    const grp = new THREE.Group(); grp.name = `valve:${def.id}`; ctx.world.group.add(grp);
    const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); grp.add(o); return o; };
    const across = def.along === 'z' ? room.w : room.d, half = across / 2 - 0.08;
    const wheels = [], lamps = [];
    for (const s of [-1, 1]) {
      const px = def.along === 'z' ? def.x + s * half : def.x, pz = def.along === 'z' ? def.z : def.z + s * half;
      // a pipe down the wall and the red wheel on it, facing into the passage
      const p = add(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 10), pipe, px, fy + 1.2, pz);
      void p;
      const w = new THREE.Group(); w.position.set(def.along === 'z' ? px - s * 0.12 : px, fy + 1.15, def.along === 'z' ? pz : pz - s * 0.12);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 6, 18), red); w.add(ring);
      for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.025, 0.025), red); sp.rotation.z = (k * Math.PI) / 3; w.add(sp); }
      w.rotation.y = def.along === 'z' ? Math.PI / 2 : 0;
      grp.add(w); wheels.push(w);
      // 1.2.0 (#21): a lamp over each wheel says whether it works now (green: turn it / amber: holding / dark: not yet)
      const lamp = add(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: 0x202020 }), def.along === 'z' ? px - s * 0.1 : px, fy + 1.55, def.along === 'z' ? pz : pz - s * 0.1);
      lamps.push(lamp);
    }
    // the floor grate across the passage (always there) and the dry band over the water (shown while the valve holds)
    const g = add(new THREE.PlaneGeometry(def.along === 'z' ? across - 0.1 : 0.6, def.along === 'z' ? 0.6 : across - 0.1), grateM, def.x, fy + 0.012, def.z); g.rotation.x = -Math.PI / 2;
    // 1.3.0 (2nd play test #10): the dry band is wet concrete that shows as the water runs into the grate (soft ragged edges, a sheen), not a grey
    // rectangle that appears at once
    // 1.5.0 (3rd play test #12 「乾いた床が分かりにくい」): the dry band lies ON the water (it was under the knee water of P3), pale matt
    // concrete with no sheen, a dark wet rim where the water stands against it (the rim plane under it), and the steps on it sound dry
    const mat = new THREE.MeshStandardMaterial({ color: 0x9a9888, roughness: 0.97, metalness: 0, alphaMap: bandAlpha(), transparent: true, depthWrite: false });
    mat.name = 'dry-floor';
    if (def.along !== 'z' && mat.alphaMap) { mat.alphaMap = mat.alphaMap.clone(); mat.alphaMap.center.set(0.5, 0.5); mat.alphaMap.rotation = Math.PI / 2; mat.alphaMap.needsUpdate = true; }   // the soft edges at the ends of the band, along the passage
    const band = add(new THREE.PlaneGeometry(def.along === 'z' ? across - 0.04 : 3.2, def.along === 'z' ? 3.2 : across - 0.04), mat, def.x, fy + 0.13, def.z); band.rotation.x = -Math.PI / 2; band.visible = false; band.renderOrder = 4;
    const rimM = new THREE.MeshStandardMaterial({ color: 0x0d1210, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.85, depthWrite: false }); rimM.name = 'dry-rim';
    const rim = new THREE.Mesh(new THREE.PlaneGeometry(def.along === 'z' ? across - 0.04 : 3.6, def.along === 'z' ? 3.6 : across - 0.04), rimM); rim.rotation.x = -Math.PI / 2; rim.renderOrder = 3; rim.raycast = () => {}; band.add(rim); rim.rotation.x = 0; rim.position.z = -0.004;
    // 1.2.0 (#21): the [E] box spans the passage from wheel to wheel (either wheel, or the grate between, turns it)
    const hit = new THREE.Mesh(new THREE.BoxGeometry(def.along === 'z' ? across - 0.1 : 0.8, 1.2, def.along === 'z' ? 0.8 : across - 0.1), hidden);
    hit.position.set(def.x, fy + 1.15, def.z); hit.name = `valvehit:${def.id}`; hit.userData.interact = { kind: 'valve', id: def.id };
    ctx.world.group.add(hit); ctx.world.interactables.push(hit);
    // the swirl over the grate while the water goes down it
    const swirl = add(new THREE.RingGeometry(0.08, 0.34, 24, 1, 0, Math.PI * 1.6), new THREE.MeshStandardMaterial({ color: 0x0c1312, roughness: 0.05, metalness: 0.7, transparent: true, opacity: 0, depthWrite: false }), def.x, fy + 0.135, def.z); swirl.rotation.x = -Math.PI / 2; swirl.renderOrder = 3;
    const P = { def, wheels, lamps, band, mat, hit, swirl, fill: 0, on: false, burn: 0, press: false, turn: 0, fy, along: def.along };
    posts.set(def.id, P);
    return P;
  }
  function bandAlpha() {
    if (bandAlpha.t || typeof document === 'undefined') return bandAlpha.t || null;
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.14, '#fff'); gr.addColorStop(0.86, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 60; i++) { const y = Math.random() < 0.5 ? Math.random() * 46 : 210 + Math.random() * 46; g.fillStyle = `rgba(0,0,0,${0.3 + Math.random() * 0.6})`; g.beginPath(); g.arc(Math.random() * 64, y, 3 + Math.random() * 9, 0, Math.PI * 2); g.fill(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.4 + Math.random() * 0.5})`; g.beginPath(); g.arc(Math.random() * 64, 40 + Math.random() * 176, 2 + Math.random() * 6, 0, Math.PI * 2); g.fill(); }
    return (bandAlpha.t = new THREE.CanvasTexture(c));
  }
  G.setPost = (id, on, burn = 0) => {
    const P = posts.get(id); if (!P) return;
    P.on = on; P.burn = burn; P.warn = 0; P.told = burn > 0; P.band.visible = on; P.band.scale.set(1, 1, 1); P.fill = on && burn === 0 && !G.restoring ? 0 : 1;
    { const r = ctx.world.roomAt(P.def.x, P.def.z), lv = r != null ? G.waterAt && G.waterAt[r] : null; P.band.position.y = P.fy + Math.max(0.02, (lv || 0) + 0.012); }
    G.postsOn[id] = on; G.showValve();
  };
  function buildGrate(def) {
    const R = ctx.world.rooms.get(def.room), fy = (R && R.y) || 0;
    const m = new THREE.Group(); m.position.set(def.x, fy, def.z); ctx.world.group.add(m);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), grateM); g.rotation.x = -Math.PI / 2; g.position.y = 0.015; m.add(g);
    // the clog: rags and wet paper heaped on the grate
    const rag = new THREE.MeshStandardMaterial({ color: 0x6d6a5c, roughness: 1 });
    const clog = new THREE.Group(); m.add(clog);
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.11 + i * 0.02, 8, 6), rag); b.scale.y = 0.35; b.position.set((i % 2 ? 0.1 : -0.08), 0.13, (i > 1 ? 0.08 : -0.07)); clog.add(b); }
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.7), hidden);
    hit.position.set(def.x, fy + 0.3, def.z); hit.name = `gratehit:${def.id}`; hit.userData.interact = { kind: 'grate', id: def.id };
    ctx.world.group.add(hit); ctx.world.interactables.push(hit);
    grates.set(def.id, { def, clog, hit });
  }
  G.clearGrate = (id, quiet) => {
    const Gr = grates.get(id); if (!Gr) return;
    Gr.clog.visible = false; const i = ctx.world.interactables.indexOf(Gr.hit); if (i >= 0) ctx.world.interactables.splice(i, 1);
    if (!G.grated.includes(id)) G.grated.push(id);
    if (!quiet) { ctx.sound('noise', 'splash'); ext.emit('minase:grate', { id }); ctx.save(); }
  };

  // ---------------- turning a valve ----------------
  G.canTurn = () => true;   // story.js sets the real rule (from when on)
  function postRun(id) {
    const P = posts.get(id); if (!P) return;
    const ok = G.canTurn(id); if (ok !== true) { ctx.answer(ok); return; }
    if (P.on && P.def.gap) { ctx.answer(G.gapDry(P) ? W.gap_open : W.gap_wait, 2.5); return; }   // 1.9.0: a second [E] never floods the chamber you are about to cross
    if (P.on) {
      if (P.press) { ctx.answer('あれが、乾いた床の向こうで止まっている。今開けたら、すぐに来る。'); return; }
      G.setPost(id, false); P.turn = -1; ctx.sound('creak'); ext.emit('minase:unvalve', { id }); ctx.save(); return;
    }
    // 1.6.0 (4th play test #10 「防水弁は同時に１つしか利用できない制限をつけるべきです」): one valve holds at a time. Turning another lets the
    // water back at the one that held (its wheels turn back, the water rushes in): you choose where to stand her off
    const prev = [...posts.values()].filter((Q) => Q.on && Q !== P);
    for (const Q of prev) { G.setPost(Q.def.id, false); Q.turn = -1; Q.press = false; if (G.gurgle) G.gurgle({ x: Q.def.x, y: Q.fy + 0.1, z: Q.def.z }, 0.8); ext.emit('minase:unvalve', { id: Q.def.id, by: id }); }
    G.setPost(id, true); P.turn = 1; ctx.sound('noise', 'splash'); ctx.sound('creak'); if (G.gurgle) G.gurgle({ x: P.def.x, y: P.fy + 0.1, z: P.def.z }, 1.8);
    if (prev.length) ctx.answer('止水弁は一つずつしか効かない。……前の弁のところに、水が戻った。', 3);
    ext.emit('minase:valve', { id, released: prev.map((Q) => Q.def.id) }); ctx.save();
  }
  G.turnValve = postRun;

  ext.registerInteract('valve', {
    prompt: (o) => { const P = posts.get(o.id); if (!P) return ''; if (P.on && P.def.gap) return G.gapDry(P) ? '水を抜いてある。渡れる' : '水が抜けていく……'; if (P.on) return P.press ? '止水弁（水を抜いてある）' : '[E] 止水弁を開ける（水を戻す）'; if (G.canTurn(o.id) !== true) return '止水弁'; return [...posts.values()].some((Q) => Q.on) ? '[E] 止水弁を回す（前の弁の水は戻る）' : '[E] 止水弁を回す（水を抜く）'; },
    run: (o) => postRun(o.id),
  });
  ext.registerInteract('grate', {
    prompt: () => '[E] 詰まった排水口のごみをどける',
    run: (o) => G.clearGrate(o.id),
  });

  // ---------------- every frame: the wheels turning, the water seeping back ----------------
  function update(dt, active) {
    for (const P of posts.values()) if (P.turn) { const k = Math.sign(P.turn); for (const w of P.wheels) w.children.forEach((c) => { c.rotation.z += k * dt * 8; }); P.turn = Math.abs(P.turn) > 0.02 ? P.turn - k * dt * 1.5 : 0; if (Math.sign(P.turn) !== k) P.turn = 0; }
    for (const P of posts.values()) if (P.on && G.waterYAt) { const wy = G.waterYAt(P.def.x, P.def.z); if (wy != null) P.band.position.y = wy + 0.012; }   // 1.6.0: the dry band stays on the surface as it rises
    for (const P of posts.values()) { const c = P.on ? 0xff6a00 : G.canTurn && G.canTurn(P.def.id) === true ? 0x00ff3c : 0x241010; for (const l of P.lamps) l.material.color.setHex(c); }
    if (!active) return;
    let any = false;
    for (const P of posts.values()) {
      if (!P.on) continue;
      any = true;
      // the water always seeps back slowly; much faster while she presses at the edge
      const slow = G.grated.length >= 3 ? 1.5 : 1;
      const life = (P.def.id === 'K_LESSON' ? 8 : ctx.calm ? 18 : 12) * slow;
      P.burn = Math.min(1, P.burn + dt / (P.press ? life : life * 5));
      P.fill = Math.min(1, P.fill + dt / 1.6);   // the water runs off from the grate outward
      // 1.9.0: the ear reads the water too: dry (a thud in the pipe), coming back (one, two, three gulps), back
      { const A = ctx.audio, at = { x: P.def.x, y: P.fy + 0.1, z: P.def.z }, w = P.burn > 0.84 ? 3 : P.burn > 0.7 ? 2 : P.burn > 0.5 ? 1 : 0;
        if (!P.told && P.fill > (P.def.gap ? 0.5 : 0.98)) { P.told = true; A && A.noise && A.noise('thud', { pos: at, gain: 0.5 }); }
        if (w > (P.warn || 0)) { P.warn = w; if (A && A.ctx) for (let i = 0; i < w; i++) A.noiseBurst({ at: i * 0.22, dur: 0.35, freq: 220, q: 4, sweep: 3, gain: 0.3 + 0.1 * w, pos: at }); } }
      const k = Math.min(1 - P.burn, P.fill);
      if (P.def.gap) { P.mat.opacity = 0.97 * Math.min(1, k * 2.2); P.way.opacity = Math.min(1, k * 2.2); P.swirl.material.opacity = P.fill < 1 ? 0.7 * (1 - P.fill) : 0; P.swirl.rotation.z -= dt * 7; }
      else {
      if (P.along === 'z') P.band.scale.y = Math.max(0.05, k); else P.band.scale.x = Math.max(0.05, k);
      P.swirl.material.opacity = P.fill < 1 ? 0.7 * (1 - P.fill) : 0; P.swirl.rotation.z -= dt * 7;
      // pale and dry while it holds; it darkens back to wet as the water seeps in
      P.mat.color.setRGB(0.2 + 0.42 * k, 0.21 + 0.41 * k, 0.19 + 0.36 * k); P.mat.roughness = 0.35 + 0.62 * k;
      }
      if (P.burn >= (P.def.gap ? 0.94 : 1)) {
        G.setPost(P.def.id, false); P.press = false;
        ctx.audio && ctx.audio.noise && ctx.audio.noise('splash', { pos: { x: P.def.x, y: P.fy + 0.1, z: P.def.z }, n: 3, gain: 1.5 });
        ext.emit('minase:refill', { id: P.def.id }); ctx.save();
      }
    }
    if (any) G.showValve();
    // standing on a dry band: the HUD says so (once a line, then the chip)
    const c = ctx.camera.position, on = ctx.floor === 0 && G.onDry(c.x, c.z);
    if (on !== G.dryNow) { G.dryNow = on; if (chip) chip.classList.toggle('mn-dry', !!on); if (on && !G.drySaid) { G.drySaid = true; ext.emit('minase:dry-first', {}); } }
  }
  /** is (x, z) on a drained valve's dry band */
  G.onDry = (x, z) => {
    for (const P of posts.values()) {
      if (!P.on) continue;
      if (P.def.gap) { if (G.gapAt(x, z) === P) return true; continue; }
      const k = Math.min(1 - P.burn, P.fill), half = 1.6 * k;
      if (P.along === 'z' ? Math.abs(z - P.def.z) < half && Math.abs(x - P.def.x) < 1.2 : Math.abs(x - P.def.x) < half && Math.abs(z - P.def.z) < 1.2) return true;
    }
    return false;
  };

  ext.on('game:ready', (c) => {
    ctx = c;
    grateM = new THREE.MeshStandardMaterial({ map: grateTexture(), roughness: 0.8, metalness: 0.4 });
    G.grateM = grateM;
    const Wd = ctx.data.water;
    for (const p of Wd.posts) buildPost(p);
    for (const g of Wd.grates) buildGrate(g);
    chip = document.createElement('div'); chip.id = 'mn-valve'; chip.className = 'mn-valve'; chip.hidden = true;
    (document.getElementById('hud') || document.body).appendChild(chip);
    ctx.registerHudPart && ctx.registerHudPart('mn-valve', { slot: 'tr', order: 30 });
    ctx.systems.push({ id: 'minase-water', def: { update: (dt, c2, active) => update(dt, active) }, inst: null });
  });
  ext.registerPersist('water', {
    serialize: () => ({ grated: G.grated, posts: Object.fromEntries([...posts.values()].map((P) => [P.def.id, P.on ? Math.round(P.burn * 100) / 100 + 0.001 : 0])) }),
    restore: (s) => {
      if (!s) return;
      for (const id of s.grated || []) G.clearGrate(id, true);
      for (const [id, v] of Object.entries(s.posts || {})) G.setPost(id, v > 0, Math.max(0, v - 0.001));
    },
  });
}
