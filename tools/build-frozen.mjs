#!/usr/bin/env node
// The last step of `npm run build` (after tools/build-site.js). The first-person dot version /dot-fps is a cleared game (Game-fleet
// portal/data/stable.json, 2026-11-27): it keeps every file it was served in 1.8.1, at the same address, byte for byte. So
//   public/normal/…   the normal version of now: js, css, data, assets, vendor, game.json (public/index.html has <base href="/normal/">)
//   public/…          the 1.8.1 files of frozen/manifest.json (path -> sha256, read off the live site), taken from the git commit named
//                     there, or from frozen/ for the ones a build made (dot-fps/index.html, dot-fps/game.json, dot/photos.json)
// Any file that is missing or differs from its hash stops the build. tools/check-frozen.mjs checks a site (local or live) the same way.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..'), PUB = path.join(ROOT, 'public'), NEW = path.join(PUB, 'normal');
const { commit, version, files } = JSON.parse(fs.readFileSync(path.join(ROOT, 'frozen/manifest.json'), 'utf8'));
const stop = (m) => { console.error(`build-frozen: ${m}`); process.exit(1); };
if (!fs.existsSync(path.join(PUB, 'index.html'))) stop('run tools/build-site.js first (public/ is missing)');

// 1. the normal version under /normal/
fs.rmSync(NEW, { recursive: true, force: true }); fs.mkdirSync(NEW);
for (const d of ['css', 'js', 'assets', 'vendor', 'data']) fs.renameSync(path.join(PUB, d), path.join(NEW, d));
const absolute = (v) => {   // the kit resolves some paths of game.json against the page (/), not its <base>
  if (typeof v === 'string') return /^(assets|data|js|css|vendor)\//.test(v) ? `/normal/${v}` : v;
  if (Array.isArray(v)) return v.map(absolute);
  return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, absolute(x)])) : v;
};
const game = JSON.parse(fs.readFileSync(path.join(PUB, 'game.json'), 'utf8')), text = JSON.stringify(absolute(game), null, 2) + '\n';
fs.writeFileSync(path.join(NEW, 'game.json'), text); fs.writeFileSync(path.join(PUB, 'game.json'), text);
let html = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
if (!html.includes('<meta charset="utf-8">')) stop('index.html: no <meta charset> to put <base> after');
html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/normal/">').replaceAll('"./vendor/', '"/normal/vendor/');
if (!html.includes('rel="icon"')) html = html.replace('</title>', '</title>\n<link rel="icon" href="/favicon.svg" type="image/svg+xml">');
fs.writeFileSync(path.join(PUB, 'index.html'), html);

// 2. the 1.8.1 files at their own addresses
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'minase-frozen-')), tar = path.join(tmp, 'f.tar');
try { execFileSync('git', ['-c', 'core.autocrlf=false', 'archive', '--format=tar', '-o', tar, commit, 'js', 'css', 'assets', 'vendor', 'data', 'dot'], { cwd: ROOT }); } catch (e) { stop(`commit ${commit} is not in this clone (a shallow clone? git fetch --unshallow): ${e.message}`); }
execFileSync('tar', ['-xf', 'f.tar'], { cwd: tmp });
const from = (f) => [path.join(ROOT, 'frozen', f), path.join(tmp, f === 'favicon.svg' ? 'assets/favicon.svg' : f === 'dot-fps/og-image.png' ? 'dot/og-fps.png' : f)].find((x) => fs.existsSync(x));
let bad = 0;
for (const [f, sha] of Object.entries(files)) {
  const src = from(f); if (!src) { console.error('  missing', f); bad++; continue; }
  const b = fs.readFileSync(src); if (crypto.createHash('sha256').update(b).digest('hex') !== sha) { console.error('  differs', f); bad++; continue; }
  const dst = path.join(PUB, f); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.writeFileSync(dst, b);
}
fs.rmSync(tmp, { recursive: true, force: true });
if (bad) stop(`${bad} of the frozen ${version} files are not what /dot-fps was cleared with`);
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8')), sm = path.join(PUB, 'sitemap.xml');
fs.writeFileSync(sm, fs.readFileSync(sm, 'utf8').replace('</urlset>', `  <url><loc>https://${site.domain}/dot-fps</loc><lastmod>2026-12-06</lastmod></url>\n</urlset>`));
console.log(`built public/normal/ (${game.version}) and the frozen ${version} files of /dot-fps (${Object.keys(files).length}, hashes checked)`);
