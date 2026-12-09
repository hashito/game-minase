#!/usr/bin/env node
// Pictures listed in tools/media.json through the local media queue (http://127.0.0.1:8765, kind "image", model flux), one job at a time,
// saved as assets/photos/<key>.webp (Pillow: long side 1024, 640 for square ones, quality 82). Existing files are skipped.
//   node tools/gen-images.mjs [--only k1,k2] [--force k1,k2]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = 'http://127.0.0.1:8765';
const M = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/media.json'), 'utf8'));
const args = process.argv.slice(2), arg = (n) => (args.includes(n) ? args[args.indexOf(n) + 1].split(',') : null);
const only = arg('--only'), force = new Set(arg('--force') || []);
const out = path.join(ROOT, 'assets/photos'); fs.mkdirSync(out, { recursive: true });
const raw = path.join(ROOT, 'tools/_raw'); fs.mkdirSync(raw, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const seedOf = (k) => ([...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 100000) + ((M.seeds || {})[k] || 0);
const PY = "import sys\nfrom PIL import Image\nsrc,dst,L=sys.argv[1],sys.argv[2],int(sys.argv[3])\nim=Image.open(src).convert('RGB')\nw,h=im.size\nk=L/max(w,h)\nim=im.resize((round(w*k),round(h*k)),Image.LANCZOS)\nim.save(dst,'WEBP',quality=82)\n";
// 1.9.0: every job is put in the queue first, then collected (one at a time each new one went behind the jobs of every other game); a job for the
// same picture that is still there from an interrupted run is taken over instead of asked again
const there = ((await (await fetch(`${API}/v1/jobs?limit=500`)).json()).jobs || []).filter((j) => j.kind === 'image' && ['queued', 'running', 'done'].includes(j.status));
const jobs = [];
for (const im of M.images) {
  if (only && !only.includes(im.key)) continue;
  if (fs.existsSync(path.join(out, `${im.key}.webp`)) && !force.has(im.key)) continue;
  const params = { prompt: `${im.prompt}, ${im.tail || M.tail}`, negative: im.negative || M.negative, model: im.model || 'flux', size: im.size, seed: seedOf(im.key), n: 1 };
  const old = there.find((j) => j.params.prompt === params.prompt && j.params.seed === params.seed && j.params.size === params.size);
  const j = old || await (await fetch(`${API}/v1/jobs`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: 'image', params }) })).json();
  if (!j.id) { console.log('post failed', im.key, JSON.stringify(j)); continue; }
  console.log(old ? 'taken over' : 'queued', im.key, j.id); jobs.push({ im, id: j.id });
}
let failed = 0;
for (const { im, id } of jobs) for (;;) {
  const s = await (await fetch(`${API}/v1/jobs/${id}`)).json();
  if (s.status === 'done') {
    const keep = path.join(raw, `${im.key}.png`); fs.copyFileSync(s.files[0].path, keep);
    execFileSync('python', ['-c', PY, keep, path.join(out, `${im.key}.webp`), im.size.startsWith('768') ? '640' : '1024']);
    await fetch(`${API}/v1/jobs/${id}`, { method: 'DELETE' }).catch(() => {});
    console.log('ok', im.key); break;
  }
  if (s.status === 'failed' || s.status === 'deleted' || !s.status) { failed++; console.log('failed', im.key, JSON.stringify(s.error || s).slice(0, 200)); break; }
  await sleep(4000);
}
console.log(failed ? `done, ${failed} failed: run it again` : 'done'); process.exit(failed ? 1 : 0);
