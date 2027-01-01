// The tattoos (tools/ink.mjs, deep black) and the prints on shirts (prints.js) as small rectangles of a few colours ->
// roblox/lib/pictures.luau; lib/body.luau lays them on the blocks of a body. In a browser, as they are painted on
// a canvas: node roblox/tools/pictures.mjs [folder for a picture of each]
import * as esbuild from 'esbuild';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../..', import.meta.url).pathname, show = process.argv[2];
const entry = `import { DESIGNS, SIZE, paintTattoo } from './roblox/tools/ink.mjs'; import { PRINT_SHIRT, paintPrint, paintInk } from './src/entities/prints.js';
window.__pics = async () => { await Promise.all(['900 40px Kanit', '800 40px Kanit', '700 40px Kanit'].map((f) => document.fonts.load(f, 'กa').catch(() => {}))); const out = {};
  const shot = (name, W, H, w, h, draw) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); draw(g);
    const s = document.createElement('canvas'); s.width = w; s.height = h; const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, h); out[name] = { w, h, px: Array.from(x.getImageData(0, 0, w, h).data) }; };
  for (const z in DESIGNS) for (const id in DESIGNS[z]) { const [W, H] = SIZE[z], k = z === 'neck' ? 3.2 : z === 'armL' ? ({ sun: 2.1, bands: 3 }[id] || 4.4) : 2.56; if (z === 'armR') continue; shot(z + '_' + id, W, H, Math.round(W / k), Math.round(H / k), (g) => paintTattoo(g, z, id)); }
  for (const k in PRINT_SHIRT) shot('print_' + k, 256, 256, 80, 80, (g) => paintPrint(g, k));
  shot('arm_all', 256, 256, 88, 112, paintInk); return out; };`;
const js = (await esbuild.build({ stdin: { contents: entry, resolveDir: root }, bundle: true, format: 'iife', write: false, logLevel: 'error', loader: { '.png': 'dataurl' } })).outputFiles[0].text;
const { chromium } = createRequire(import.meta.url)('playwright'), browser = await chromium.launch();
let pics; try {
  const page = await browser.newPage(); page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  const css = readFileSync(root + 'style.css', 'utf8').match(/@font-face\s*\{[^}]*\}/g) || [];
  await page.route('http://x.test/**', (r) => { const p = new URL(r.request().url()).pathname; if (p === '/') return r.fulfill({ contentType: 'text/html', body: `<meta charset=utf-8><style>${css.join('')}</style><body>` }); try { r.fulfill({ body: readFileSync(root + p.slice(1)) }); } catch { r.fulfill({ status: 404, body: '' }); } });
  await page.goto('http://x.test/'); await page.addScriptTag({ content: js }); pics = await page.evaluate(() => window.__pics());
} finally { await browser.close(); }

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
// black as it is, two washes of it that let the skin through, and the colours
const INKS = ['#050607', '#050607', '#050607', '#c8141c', '#1d5fb0', '#138070', '#f2a51a', '#1b7a3c'], CLEAR = [0, 0.42, 0.72, 0.04, 0.04, 0.04, 0.04, 0.04], levels = (a) => (a > 0.66 ? 0 : a > 0.4 ? 1 : a > 0.17 ? 2 : -1), SHIRT = { farm: '#17181c', optic: '#18305f', che: '#b5161f' };
const PRINT = { farm: ['#17181c', '#f6b81c', '#e8641b', '#0d1f1c', '#1d6b52', '#a51418', '#f2c230', '#f4f4f0'], optic: ['#18305f', '#ffcf2a', '#ffffff', '#5f7096'], che: ['#b5161f', '#160a0b'] };
const code = (n) => String.fromCharCode(n + 35 + (n + 35 >= 92 ? 1 : 0)); // ('#' is 0; no backslash, no quotes)
const out = ['--!nocheck', '-- Made by roblox/tools/pictures.mjs from ink.mjs and src/entities/prints.js; do not edit. { wide, high, colours, { per colour: x, y, w, h … ; and again for each next square of 86 } [, how clear each colour is] }', 'return function(R, M, W)', 'local E = M["lib/pictures"]', 'E.PICS = {'];
let most = 0, all = 0;
for (const [name, p] of Object.entries(pics)) {
  const print = name.startsWith('print_'), pal = print ? PRINT[name.slice(6)] : INKS, rgb = pal.map(hex), { w, h, px } = p, at = new Int8Array(w * h).fill(-1);
  for (let i = 0; i < w * h; i++) {
    const c = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]; if (!print) { const top = Math.max(...c), sat = top - Math.min(...c);
      if (sat > 62 && sat > top * 0.42) { let k = 3, d = 1e9; for (let q = 3; q < rgb.length; q++) { const m = Math.max(...rgb[q]), e = rgb[q].reduce((a, v, j) => a + (v / m - c[j] / top) ** 2, 0); if (e < d) { d = e; k = q; } } at[i] = k; continue; }
      at[i] = levels(1 - (c[0] + c[1] + c[2]) / 765); continue; }
    let best = -1, d = 1e9; rgb.forEach((q, k) => { const e = q.reduce((a, v, j) => a + (v - c[j]) ** 2, 0); if (e < d) { d = e; best = k; } }); at[i] = best === 0 ? -1 : best;
  }
  // small islands of wash go to what is round them: they would cost a rectangle each and look like dirt
  if (!print) for (let turn = 0; turn < 2; turn++) { const seen = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { if (seen[i]) continue; const c = at[i], isle = [i], edge = {}; seen[i] = 1; for (let q = 0; q < isle.length; q++) { const x = isle[q] % w, y = (isle[q] - x) / w; for (const [X, Y] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X; if (at[k] !== c) edge[at[k]] = (edge[at[k]] || 0) + 1; else if (!seen[k]) { seen[k] = 1; isle.push(k); } } } if (isle.length < (c === 0 ? 3 : c < 0 ? 4 : 12)) { const to = Object.entries(edge).sort((a, b) => b[1] - a[1])[0]; if (to) for (const k of isle) at[k] = +to[0]; } } }
  // specks of one point go: they would cost a rectangle each
  const old = at.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, n = [x ? old[i - 1] : -2, x < w - 1 ? old[i + 1] : -2, y ? old[i - w] : -2, y < h - 1 ? old[i + w] : -2].filter((v) => v > -2); if (!n.includes(old[i])) at[i] = n.sort((a, b) => n.filter((v) => v === b).length - n.filter((v) => v === a).length)[0]; }
  const across = Math.ceil(w / 86), lists = Array.from({ length: pal.length * across * Math.ceil(h / 86) }, () => ''), left = at.slice(); let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = left[y * w + x]; if (c < 0) continue;
    // the larger of: as wide as it goes and then down, or as far down and then wide; what has been covered already may be covered again by its own colour
    const tx = Math.floor(x / 86), ty = Math.floor(y / 86), side = Math.min(w, tx * 86 + 86), low = Math.min(h, ty * 86 + 86), ok = (X, Y) => (print || c === 0 ? at : left)[Y * w + X] === c, // (a wash laid twice would be darker)
      grow = (wideFirst) => { let a = 1, b = 1; const row = (Y) => { for (let X = x; X < x + a; X++) if (!ok(X, Y)) return false; return true; }, col = (X) => { for (let Y = y; Y < y + b; Y++) if (!ok(X, Y)) return false; return true; }; if (wideFirst) { while (x + a < side && col(x + a)) a++; while (y + b < low && row(y + b)) b++; } else { while (y + b < low && row(y + b)) b++; while (x + a < side && col(x + a)) a++; } return [a, b]; };
    const A = grow(true), B = grow(false), [a, b] = A[0] * A[1] >= B[0] * B[1] ? A : B;
    for (let Y = y; Y < y + b; Y++) for (let X = x; X < x + a; X++) left[Y * w + X] = -1;
    lists[c + (ty * across + tx) * pal.length] += code(x - tx * 86) + code(y - ty * 86) + code(a) + code(b); n++;
  }
  most = Math.max(most, n); all += n; if (show) console.log(name, w, h, n);
  out.push(`  ${name} = { ${w}, ${h}, { ${pal.map((c) => `"${c}"`).join(', ')} }, { ${lists.map((l) => `[==[${l}]==]`).join(', ')} }${print ? '' : `, { ${CLEAR.join(', ')} }`} },`);
  p.at = at; p.pal = rgb;
}
out.push('}', 'end', ''); writeFileSync(root + 'roblox/lib/pictures.luau', out.join('\n')); console.log('pictures', Object.keys(pics).length, 'rectangles', all, 'most', most);
if (show) { // all of them on one sheet, as a .ppm
  const k = 2, S = 360 * k, N = 8, names = Object.keys(pics), R = Math.ceil(names.length / N), buf = Buffer.alloc(S / 2 * N * S * R * 3, 200), WW = S / 2 * N;
  names.forEach((nm, q) => { const p = pics[nm], x0 = (q % N) * S / 2, y0 = Math.floor(q / N) * S; for (let y = 0; y < p.h * k; y++) for (let x = 0; x < p.w * k; x++) { const c = p.at[Math.floor(y / k) * p.w + Math.floor(x / k)], skin = [201, 149, 114], v = c < 0 ? (nm.startsWith('print') ? p.pal[0] : skin) : nm.startsWith('print') ? p.pal[c] : skin.map((q, j) => q * CLEAR[c] + p.pal[c][j] * (1 - CLEAR[c])); if (x < S / 2 && y < S) buf.set(v, ((y0 + y) * WW + x0 + x) * 3); } });
  mkdirSync(show, { recursive: true }); writeFileSync(show + '/pictures.ppm', Buffer.concat([Buffer.from(`P6\n${WW} ${S * R}\n255\n`), buf]));
}
