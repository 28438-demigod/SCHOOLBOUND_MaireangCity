// The tattoos (src/entities/tattoos.js) and the prints on shirts (prints.js) as small rectangles of a few colours ->
// roblox/lib/pictures.luau; lib/body.luau lays them on the blocks of a body. In a browser, as they are painted on
// a canvas: node roblox/tools/pictures.mjs [folder for a picture of each]
import * as esbuild from 'esbuild';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../..', import.meta.url).pathname, show = process.argv[2];
const entry = `import { DESIGNS, SIZE, paintTattoo } from './src/entities/tattoos.js'; import { PRINT_SHIRT, paintPrint, paintInk } from './src/entities/prints.js';
window.__pics = async () => { await Promise.all(['900 40px Kanit', '800 40px Kanit', '700 40px Kanit'].map((f) => document.fonts.load(f, 'กa').catch(() => {}))); const out = {};
  const shot = (name, W, H, w, h, draw) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); draw(g);
    const s = document.createElement('canvas'); s.width = w; s.height = h; const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, h); out[name] = { w, h, px: Array.from(x.getImageData(0, 0, w, h).data) }; };
  for (const z in DESIGNS) for (const id in DESIGNS[z]) { const [W, H] = SIZE[z], k = z === 'neck' ? 8 : z === 'armL' ? 8.53 : 6; if (z === 'armR') continue; shot(z + '_' + id, W, H, Math.round(W / k), Math.round(H / k), (g) => paintTattoo(g, z, id)); }
  for (const k in PRINT_SHIRT) shot('print_' + k, 256, 256, 80, 80, (g) => paintPrint(g, k));
  shot('arm_all', 256, 256, 60, 80, paintInk); return out; };`;
const js = (await esbuild.build({ stdin: { contents: entry, resolveDir: root }, bundle: true, format: 'iife', write: false, logLevel: 'error', loader: { '.png': 'dataurl' } })).outputFiles[0].text;
const { chromium } = createRequire(import.meta.url)('playwright'), browser = await chromium.launch();
let pics; try {
  const page = await browser.newPage(); page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  const css = readFileSync(root + 'style.css', 'utf8').match(/@font-face\s*\{[^}]*\}/g) || [];
  await page.route('http://x.test/**', (r) => { const p = new URL(r.request().url()).pathname; if (p === '/') return r.fulfill({ contentType: 'text/html', body: `<meta charset=utf-8><style>${css.join('')}</style><body>` }); try { r.fulfill({ body: readFileSync(root + p.slice(1)) }); } catch { r.fulfill({ status: 404, body: '' }); } });
  await page.goto('http://x.test/'); await page.addScriptTag({ content: js }); pics = await page.evaluate(() => window.__pics());
} finally { await browser.close(); }

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const INKS = ['#1c252b', '#5d666b', '#9a9fa3', '#a8262a', '#c98a1e', '#2f7350', '#2b5a86'], SHIRT = { farm: '#17181c', optic: '#18305f', che: '#b5161f' };
const PRINT = { farm: ['#17181c', '#f6b81c', '#e8641b', '#0d1f1c', '#1d6b52', '#a51418', '#f2c230', '#f4f4f0'], optic: ['#18305f', '#ffcf2a', '#ffffff', '#5f7096'], che: ['#b5161f', '#160a0b'] };
const code = (n) => String.fromCharCode(n + 35 + (n + 35 >= 92 ? 1 : 0)); // ('#' is 0; no backslash, no quotes)
const out = ['--!nocheck', '-- Made by roblox/tools/pictures.mjs from src/entities/tattoos.js and prints.js; do not edit. { wide, high, colours, { per colour: x, y, w, h … } }', 'return function(R, M, W)', 'local E = M["lib/pictures"]', 'E.PICS = {'];
let most = 0, all = 0;
for (const [name, p] of Object.entries(pics)) {
  const print = name.startsWith('print_'), pal = print ? PRINT[name.slice(6)] : INKS, rgb = pal.map(hex), { w, h, px } = p, at = new Int8Array(w * h).fill(-1);
  for (let i = 0; i < w * h; i++) {
    const c = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]; let best = -1, d = print ? 1e9 : c.reduce((a, v) => a + (255 - v) ** 2, 0) * 0.55; // (bare skin)
    const dull = Math.max(...c) - Math.min(...c) < 34; // (grey is never a colour)
    rgb.forEach((q, k) => { if (!print && k > 2 && dull) return; const e = q.reduce((a, v, j) => a + (v - c[j]) ** 2, 0) ; if (e < d) { d = e; best = k; } }); at[i] = print && best === 0 ? -1 : best;
  }
  // specks of one point go: they would cost a rectangle each
  const old = at.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, n = [x ? old[i - 1] : -2, x < w - 1 ? old[i + 1] : -2, y ? old[i - w] : -2, y < h - 1 ? old[i + w] : -2].filter((v) => v > -2); if (!n.includes(old[i])) at[i] = n.sort((a, b) => n.filter((v) => v === b).length - n.filter((v) => v === a).length)[0]; }
  const lists = pal.map(() => ''), left = at.slice(); let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = left[y * w + x]; if (c < 0) continue;
    // the larger of: as wide as it goes and then down, or as far down and then wide; what has been covered already may be covered again by its own colour
    const ok = (X, Y) => at[Y * w + X] === c, grow = (wideFirst) => { let a = 1, b = 1; const row = (Y) => { for (let X = x; X < x + a; X++) if (!ok(X, Y)) return false; return true; }, col = (X) => { for (let Y = y; Y < y + b; Y++) if (!ok(X, Y)) return false; return true; }; if (wideFirst) { while (x + a < w && col(x + a)) a++; while (y + b < h && row(y + b)) b++; } else { while (y + b < h && row(y + b)) b++; while (x + a < w && col(x + a)) a++; } return [a, b]; };
    const A = grow(true), B = grow(false), [a, b] = A[0] * A[1] >= B[0] * B[1] ? A : B;
    for (let Y = y; Y < y + b; Y++) for (let X = x; X < x + a; X++) left[Y * w + X] = -1;
    lists[c] += code(x) + code(y) + code(a) + code(b); n++;
  }
  most = Math.max(most, n); all += n; if (show) console.log(name, w, h, n);
  out.push(`  ${name} = { ${w}, ${h}, { ${pal.map((c) => `"${c}"`).join(', ')} }, { ${lists.map((l) => `[==[${l}]==]`).join(', ')} } },`);
  p.at = at; p.pal = rgb;
}
out.push('}', 'end', ''); writeFileSync(root + 'roblox/lib/pictures.luau', out.join('\n')); console.log('pictures', Object.keys(pics).length, 'rectangles', all, 'most', most);
if (show) { // all of them on one sheet, as a .ppm
  const k = 3, S = 180 * k, N = 8, names = Object.keys(pics), R = Math.ceil(names.length / N), buf = Buffer.alloc(S / 2 * N * S * R * 3, 200), WW = S / 2 * N;
  names.forEach((nm, q) => { const p = pics[nm], x0 = (q % N) * S / 2, y0 = Math.floor(q / N) * S; for (let y = 0; y < p.h * k; y++) for (let x = 0; x < p.w * k; x++) { const c = p.at[Math.floor(y / k) * p.w + Math.floor(x / k)], v = c < 0 ? (nm.startsWith('print') ? p.pal[0] : [201, 149, 114]) : p.pal[c]; if (x < S / 2 && y < S) buf.set(v, ((y0 + y) * WW + x0 + x) * 3); } });
  mkdirSync(show, { recursive: true }); writeFileSync(show + '/pictures.ppm', Buffer.concat([Buffer.from(`P6\n${WW} ${S * R}\n255\n`), buf]));
}
