// The web game's school -> roblox/build/world.json, by way of a browser without a window.
import * as esbuild from 'esbuild';
import http from 'node:http';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../..', import.meta.url).pathname;
// the outline of a flat shape stays with it, for the ground
const patch = { name: 'outline', setup(b) {
  b.onLoad({ filter: /world\/(builder|terrain)\.js$/ }, (a) => {
    let s = readFileSync(a.path, 'utf8');
    const rep = (x, y) => { if (s.split(x).length !== 2) throw new Error('export: ' + x); s = s.replace(x, y); };
    if (a.path.endsWith('builder.js')) { rep('  const g = new THREE.ShapeGeometry(shape);\n', "  const g = new THREE.ShapeGeometry(shape); g.userData.poly = { kind: 'poly', pts: points };\n"); rep('export function ribbonGeo(points, width, vTile = 12, y = 0) {\n', 'export function ribbonGeo(points, width, vTile = 12, y = 0) {\n  const over = { kind: \'line\', pts: points, width, y };\n'); rep('  // ensure normals point up\n', '  g.userData.poly = over;\n'); rep('  const inner = stadiumPoints(L, r0, seg), outer = stadiumPoints(L, r1, seg);\n  const pos = [], uv = [], idx = [];\n', '  const inner = stadiumPoints(L, r0, seg), outer = stadiumPoints(L, r1, seg);\n  const pos = [], uv = [], idx = [], ringOf = { kind: \'ring\', inner, outer };\n'); rep("  for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, 0, 1, 0);\n", "  for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, 0, 1, 0);\n  g.userData.poly = ringOf;\n"); }
    else rep('  const g = new THREE.BufferGeometry();\n  g.setAttribute(\'position\', new THREE.BufferAttribute(pos, 3));\n  g.setAttribute(\'uv\'', '  const g = new THREE.BufferGeometry(); g.userData = { poly: geo.userData.poly, lift };\n  g.setAttribute(\'position\', new THREE.BufferAttribute(pos, 3));\n  g.setAttribute(\'uv\'');
    return { contents: s, loader: 'js', resolveDir: a.path.replace(/\/[^/]*$/, '') };
  });
} };
export async function exportWorld() {
  const built = await esbuild.build({ entryPoints: [root + 'roblox/tools/export-entry.js'], bundle: true, format: 'iife', write: false, target: ['es2022'], logLevel: 'error', plugins: [patch] });
  const js = built.outputFiles[0].text, css = readFileSync(root + 'style.css', 'utf8'), types = { '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; try { if (u === '/') { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/style.css"><body><script src="/x.js"></script>'); } else if (u === '/x.js') { r.setHeader('content-type', 'text/javascript; charset=utf-8'); r.end(js); } else if (u === '/style.css') { r.setHeader('content-type', 'text/css'); r.end(css); } else { r.setHeader('content-type', types[u.slice(u.lastIndexOf('.'))] || 'application/octet-stream'); r.end(readFileSync(root + u.slice(1))); } } catch (_) { r.statusCode = 404; r.end(); } }).listen(0, '127.0.0.1');
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 200 } });
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log('page:', m.text()); });
    await page.goto(`http://127.0.0.1:${srv.address().port}/`);
    const json = await page.evaluate(() => window.__export());
    mkdirSync(root + 'roblox/build', { recursive: true }); writeFileSync(root + 'roblox/build/world.json', json);
    return JSON.parse(json);
  } finally { await browser.close(); srv.close(); }
}
if (process.argv[1].endsWith('export.mjs')) {
  const t0 = Date.now(), d = await exportWorld(); const by = {}; for (const p of d.parts) by[p[0]] = (by[p[0]] || 0) + 1;
  console.log('ms', Date.now() - t0, 'parts', d.parts.length, JSON.stringify(by), 'decals', d.decals.length, 'materials', d.mats.length, 'colliders', d.cols.length, 'trees', d.veg.length, 'objects', d.world.list.length, 'odd', JSON.stringify(d.odd));
  console.log('functions', d.funcs.join(', ').slice(0, 3000));
}
