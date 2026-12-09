// 1.9.0: the cistern (貯水槽, rooms Q1 / QT / Q3) - the second way between the second watertight door and the mouth of the low passage.
// A walkway of steel grating on legs (top 0.62 m) over black water; in two places it lies sunk in a chamber between weirs: the valve at its
// edge (water.js posts with `gap`) empties the chamber, then you can cross. A third chamber leads to a platform on its own, where 蓮 waited out
// a night and left his phone. One valve holds at a time, so turning the next lets the water back behind you.
// Here: the building of it, what stops the feet (rails, a full chamber), the height of the eye, the bolt of the back door.
// Her part (she swims beside the walkway, and gets onto it once the water stands over it) is in chimera.js swimStep; the story in story.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const TANK = { x0: 0.6, x1: 8.6, z0: -74, z1: -52, x: 4.6, half: 0.7, top: 0.62, islandX: 1.95, islandZ: -63, islandHalf: 1.1, over: 0.66 };

/** bars of a steel grating, seen from above (canvas) */
function gratingTex() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#0a0c0c'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#5c5a52' : '#6b675c'; g.fillRect(i * 16, 0, 5, 128); }
  for (const y of [0, 64]) { g.fillStyle = '#4c4a43'; g.fillRect(0, y, 128, 7); }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${95 + Math.random() * 50},${48 + Math.random() * 20},24,${Math.random() * 0.35})`; g.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 7, 2 + Math.random() * 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

/** four planks and two battens, wet at the foot */
function crateTex() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 4; i++) { g.fillStyle = ['#57452f', '#4e3d2a', '#5d4a33', '#4a3a28'][i]; g.fillRect(0, i * 32, 128, 31); g.fillStyle = 'rgba(20,14,8,0.35)'; for (let k = 0; k < 5; k++) g.fillRect((k * 37 + i * 19) % 110, i * 32 + 5 + k * 5, 34, 1); g.fillStyle = '#15100a'; g.fillRect(0, i * 32 + 30, 128, 2); }
  g.fillStyle = '#433422'; g.fillRect(4, 0, 15, 128); g.fillRect(109, 0, 15, 128); g.fillStyle = '#1a1510'; for (let i = 0; i < 4; i++) for (const x of [10, 115]) g.fillRect(x, i * 32 + 14, 3, 3);
  const w = g.createLinearGradient(0, 70, 0, 128); w.addColorStop(0, 'rgba(0,0,0,0)'); w.addColorStop(1, 'rgba(8,10,8,0.55)'); g.fillStyle = w; g.fillRect(0, 70, 128, 58);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function installCistern(ext, G) {
  const T = TANK;
  /** the chamber (a post with a gap) under (x, z), or null */
  G.gapAt = (x, z) => {
    for (const P of G.posts.values()) {
      const d = P.def; if (!d.gap) continue;
      const a = d.along === 'z' ? Math.abs(z - d.z) : Math.abs(x - d.x), b = d.along === 'z' ? Math.abs(x - d.x) : Math.abs(z - d.z);
      if (a < d.gap / 2 && b < d.across / 2 + 0.1) return P;
    }
    return null;
  };
  G.gapDry = (P) => P.on && P.fill > 0.5 && P.burn < 0.94;
  G.inTank = (x, z) => x > T.x0 && x < T.x1 && z > T.z0 && z < T.z1;
  ext.on('game:ready', (ctx) => {
    const W = ctx.world, grp = new THREE.Group(); grp.name = 'mn-cistern'; W.group.add(grp);
    const y0 = W.yOf('QT'), tex = gratingTex();
    const steel = new THREE.MeshStandardMaterial({ color: 0x4d504b, roughness: 0.6, metalness: 0.5 }), rail = new THREE.MeshStandardMaterial({ color: 0x6a4a30, roughness: 0.85, metalness: 0.3 });
    const concrete = new THREE.MeshStandardMaterial({ color: 0x4b4c45, roughness: 0.95 });
    const deckM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0.35 });
    const decks = [], frames = [], rails = [], stone = [];
    const bx = (list, x, y, z, w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y0 + y, z); list.push(g); return g; };
    const solid = (x, z, w, d, h = 1.9) => { const c = { box: new THREE.Box3(new THREE.Vector3(x - w / 2, y0, z - d / 2), new THREE.Vector3(x + w / 2, y0 + h, z + d / 2)), off: false, name: 'cistern' }; W.colliders.push(c); return c; };
    const deck = (xa, xb, za, zb) => {
      const g = new THREE.PlaneGeometry(xb - xa, zb - za); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (xb - xa) / 0.7, uv.getY(i) * (zb - za) / 0.7);
      g.rotateX(-Math.PI / 2); g.translate((xa + xb) / 2, y0 + T.top, (za + zb) / 2); decks.push(g);
      bx(frames, (xa + xb) / 2, T.top - 0.05, za + 0.03, xb - xa, 0.08, 0.06); bx(frames, (xa + xb) / 2, T.top - 0.05, zb - 0.03, xb - xa, 0.08, 0.06);
      bx(frames, xa + 0.03, T.top - 0.05, (za + zb) / 2, 0.06, 0.08, zb - za); bx(frames, xb - 0.03, T.top - 0.05, (za + zb) / 2, 0.06, 0.08, zb - za);
    };
    // the rails: posts every 1.5 m, two bars; along x or z
    const fence = (xa, za, xb, zb) => {
      const L = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.round(L / 1.5)), alongX = Math.abs(xb - xa) > Math.abs(zb - za);
      for (let i = 0; i <= n; i++) bx(rails, xa + ((xb - xa) * i) / n, T.top + 0.5, za + ((zb - za) * i) / n, 0.05, 1.0, 0.05);
      for (const y of [0.5, 0.98]) bx(rails, (xa + xb) / 2, T.top + y, (za + zb) / 2, alongX ? L : 0.04, 0.04, alongX ? 0.04 : L);
    };
    const side = (xa, za, xb, zb) => solid((xa + xb) / 2, (za + zb) / 2, Math.max(0.08, Math.abs(xb - xa)), Math.max(0.08, Math.abs(zb - za)));
    const xl = T.x - T.half, xr = T.x + T.half, A = G.posts.get('K_QA').def, B = G.posts.get('K_QB').def, C = G.posts.get('K_QC').def;
    const a0 = A.z - A.gap / 2, a1 = A.z + A.gap / 2, b0 = B.z - B.gap / 2, b1 = B.z + B.gap / 2, iz = T.islandZ, hb = C.across / 2;
    // the walkway in its three dry parts, the platform
    deck(xl, xr, T.z0 + 0.1, a0); deck(xl, xr, a1, b0); deck(xl, xr, b1, T.z1 - 0.1); deck(T.x0 + 0.1, T.islandX, iz - T.islandHalf, iz + T.islandHalf);
    for (const z of [-72.6, -70.2, -66, -60.2, -55.8, -53.4]) for (const x of [xl + 0.05, xr - 0.05]) bx(frames, x, T.top / 2 - 0.04, z, 0.07, T.top, 0.07);
    // rails: all along the right side, the left side open at the branch. The feet are stopped along the chambers too (the rails there are broken off)
    fence(xr, T.z0 + 0.15, xr, a0 - 0.05); fence(xr, a1 + 0.05, xr, b0 - 0.05); fence(xr, b1 + 0.05, xr, T.z1 - 0.15);
    fence(xl, T.z0 + 0.15, xl, a0 - 0.05); fence(xl, a1 + 0.05, xl, iz - hb - 0.06); fence(xl, iz + hb + 0.06, xl, b0 - 0.05); fence(xl, b1 + 0.05, xl, T.z1 - 0.15);
    side(xr + 0.04, T.z0, xr + 0.04, T.z1); side(xl - 0.04, T.z0, xl - 0.04, iz - hb - 0.02); side(xl - 0.04, iz + hb + 0.02, xl - 0.04, T.z1);
    fence(T.x0 + 0.2, iz - T.islandHalf, T.islandX, iz - T.islandHalf); fence(T.x0 + 0.2, iz + T.islandHalf, T.islandX, iz + T.islandHalf);
    side(T.x0, iz - T.islandHalf - 0.04, T.islandX, iz - T.islandHalf - 0.04); side(T.x0, iz + T.islandHalf + 0.04, T.islandX, iz + T.islandHalf + 0.04);
    side(T.islandX, iz - T.islandHalf, T.islandX, iz - hb - 0.02); side(T.islandX, iz + hb + 0.02, T.islandX, iz + T.islandHalf);
    side(T.islandX, iz - hb - 0.06, xl, iz - hb - 0.06); side(T.islandX, iz + hb + 0.06, xl, iz + hb + 0.06);
    // the chambers: low weirs across the tank, a stop for the feet while the water stands in them
    for (const P of G.posts.values()) {
      const d = P.def; if (!d.gap) continue;
      if (d.along === 'z') for (const z of [d.z - d.gap / 2, d.z + d.gap / 2]) { bx(stone, (T.x0 + xl) / 2, 0.36, z, xl - T.x0 - 0.1, 0.72, 0.16); bx(stone, (xr + T.x1) / 2, 0.36, z, T.x1 - xr - 0.1, 0.72, 0.16); }
      else for (const z of [iz - T.islandHalf, iz + T.islandHalf]) bx(stone, (T.islandX + xl) / 2, 0.36, z, xl - T.islandX - 0.04, 0.72, 0.16);
      P.stop = d.along === 'z' ? solid(d.x, d.z, d.across, d.gap - 0.1) : solid(d.x, d.z, d.gap - 0.1, d.across);
    }
    // pillars at the sides of the tank, pipes along its walls
    for (const z of [-71.5, -63, -54.6]) for (const x of [T.x1 - 0.5]) bx(stone, x, 1.5, z, 0.36, 3.0, 0.36);
    for (const z of [-71.5, -54.6]) bx(stone, T.x0 + 0.5, 1.5, z, 0.36, 3.0, 0.36);
    const pipes = []; for (const [x, y, r] of [[T.x0 + 0.2, 2.5, 0.12], [T.x0 + 0.2, 2.15, 0.07], [T.x1 - 0.2, 2.45, 0.14]]) { const g = new THREE.CylinderGeometry(r, r, T.z1 - T.z0 - 0.3, 10); g.rotateX(Math.PI / 2); g.translate(x, y0 + y, (T.z0 + T.z1) / 2); pipes.push(g); }
    // the crate on the platform, where the phone lies
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.55), new THREE.MeshStandardMaterial({ color: 0xffffff, map: crateTex(), roughness: 0.95 })); crate.position.set(1.15, y0 + T.top + 0.24, iz - 0.1); crate.rotation.y = 0.15; crate.name = 'cistern-crate'; grp.add(crate);
    solid(1.15, iz - 0.1, 0.6, 0.6).name = 'cistern-crate';
    for (const [geos, m, name] of [[decks, deckM, 'cistern-deck'], [frames, steel, 'cistern-frames'], [rails, rail, 'cistern-rails'], [stone, concrete, 'cistern-stone'], [pipes, steel, 'cistern-pipes']]) { const o = new THREE.Mesh(mergeGeometries(geos), m); o.name = name; o.receiveShadow = true; grp.add(o); }
    // what the player can read on the walls is really there: the 7s scratched into the concrete beside the platform, the two water lines of the back passage
    const decal = (w, h, pw, ph, x, y, z, draw, name) => {
      if (typeof document === 'undefined') return;
      const c = document.createElement('canvas'); c.width = w; c.height = h; let r = 7; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280); draw(c.getContext('2d'), w, h, rnd);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.95 })); m.position.set(x, y0 + y, z); m.rotation.y = Math.PI / 2; m.renderOrder = 2; m.raycast = () => {}; m.name = name; grp.add(m);
    };
    decal(512, 512, 1.7, 1.15, T.x0 + 0.088, 1.5, -62.45, (g, w, h, rnd) => {
      let y = 22, size = 20; g.lineCap = 'round';
      while (y + size < h - 8) {
        for (let x = 14 + rnd() * 20; x + size * 0.7 < w - 8; x += size * (0.95 + rnd() * 0.5)) {
          const k = size / 120, j = () => (rnd() - 0.5) * size * k * 0.9;   // neat at the top, crooked at the bottom
          for (const [c, o, lw] of [['rgba(14,14,12,0.85)', 1.6, 3.2 + k * 3], ['rgba(206,204,190,0.9)', 0, 1.6 + k * 2]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x + o, y + o); g.lineTo(x + size * 0.62 + o, y + o + j() * 0.4); g.lineTo(x + size * 0.22 + o + j(), y + size + o); g.stroke(); }
        }
        y += size * 1.28; size *= 1.3;
      }
    }, 'cistern-seven');
    decal(512, 384, 2.6, 1.95, 3.688, 1.62, -47.0, (g, w, h, rnd) => {
      for (const [yy, a, th] of [[h * 0.66, 0.6, 16], [h * 0.12, 0.75, 22]]) { const gr = g.createLinearGradient(0, yy - 5, 0, yy + th * 3); gr.addColorStop(0, `rgba(62,34,12,${Math.min(1, a * 1.35)})`); gr.addColorStop(0.25, `rgba(62,34,12,${a * 0.7})`); gr.addColorStop(1, 'rgba(74,46,22,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, yy); for (let x = 0; x <= w; x += 16) g.lineTo(x, yy + Math.sin(x * 0.05) * 2 + rnd() * 4); g.lineTo(w, yy + th * 3); g.lineTo(0, yy + th * 3); g.fill(); }
      for (const x0 of [96, 214, 372]) for (let f = 0; f < 4; f++) { const x = x0 + f * 9; g.strokeStyle = 'rgba(16,14,12,0.85)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, h * 0.02 + f * 3); g.quadraticCurveTo(x + 4, h * 0.1, x - 3 + rnd() * 8, h * (0.24 + rnd() * 0.08)); g.stroke(); }
    }, 'cistern-line');
    // a small green lamp over each end (lit with the generator): the way out can be seen from the other side
    G.qtLamps = [];
    for (const z of [T.z0 + 0.35, T.z1 - 0.35]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.16), G.M.emergOff); box.position.set(T.x, y0 + 2.5, z); grp.add(box);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.1), G.M.emerg); glow.position.set(T.x, y0 + 2.43, z); glow.visible = false; grp.add(glow);
      const e = { room: 'QT', floor: 0, x: T.x, y: y0 + 2.2, z, i: 0, d: 12 }; (W.lamps || []).push(e); G.qtLamps.push({ e, glow });
    }
    G.qtLight = (on) => { for (const L of G.qtLamps) { L.e.i = on ? 8 : 0; L.glow.visible = on; } };
    // the eye: up on the walkway; in an emptied chamber on the grating just above its water line
    const sill = G.sillLiftAt;
    G.sillLiftAt = (x, z) => {
      const s = sill(x, z); if (!G.inTank(x, z)) return s;
      const on = Math.abs(x - T.x) < T.half + 0.1 || (x < T.x && Math.abs(z - iz) < (x < T.islandX + 0.1 ? T.islandHalf : hb + 0.1));
      if (!on) return s;
      return Math.max(s, G.gapAt(x, z) ? T.top - 0.14 : T.top);
    };
    ctx.seatPickups && ctx.seatPickups();
    // the back door: bolted on this side (Q3). Until then [E] is ours (no key, a bolt); from the low passage it does not move
    const qs = W.doors.get('D_QS'), it = qs.mesh.userData.interact, bolt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.8), G.M.steel);
    bolt.position.set(3.6 + 0.16, W.yOf('Q3') + 1.15, -41.8); bolt.name = 'cistern-bolt'; grp.add(bolt);
    G.boltSync = () => { const open = ctx.state.flags.includes('qs_open'); it.kind = open ? 'door' : 'boltdoor'; bolt.visible = !open; };
    G.boltSync();
    ctx.lockDoor('D_QS', () => !ctx.state.flags.includes('qs_open'));
    ctx.systems.push({ id: 'mn-cistern', def: { update: () => { for (const P of G.posts.values()) if (P.stop) P.stop.off = G.gapDry(P); } }, inst: null });
  });
}
