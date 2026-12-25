// The game's logo (assets/logo.png, by the project's author) -> roblox/game/logo.luau: the picture as rectangles, which
// gui.luau puts up as frames. (A picture itself would have to be uploaded to Roblox first.)
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
const root = new URL('../..', import.meta.url).pathname, W = 600;

// grey and alpha of a PNG with 8 bits a channel, not interlaced
function decode(f) {
  const b = readFileSync(f), w = b.readUInt32BE(16), h = b.readUInt32BE(20), n = { 0: 1, 2: 3, 4: 2, 6: 4 }[b[25]], parts = [];
  if (b[24] !== 8 || !n || b[28]) throw new Error('a PNG of another kind');
  for (let i = 8; i < b.length;) { const l = b.readUInt32BE(i), t = b.toString('latin1', i + 4, i + 8); if (t === 'IDAT') parts.push(b.subarray(i + 8, i + 8 + l)); i += l + 12; }
  const d = inflateSync(Buffer.concat(parts)), s = w * n, o = new Uint8Array(s * h);
  for (let y = 0; y < h; y++) for (let x = 0, t = d[y * (s + 1)]; x < s; x++) {
    const a = x >= n ? o[y * s + x - n] : 0, u = y ? o[(y - 1) * s + x] : 0, c = y && x >= n ? o[(y - 1) * s + x - n] : 0, p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c);
    o[y * s + x] = d[y * (s + 1) + 1 + x] + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][t];
  }
  return { w, h, at: (x, y) => { const i = y * s + x * n; return [o[i], n % 2 ? 255 : o[i + n - 1]]; } };
}
// what is set, as rectangles that do not overlap: "x y w h x y w h …"
function rects(m, w, h) {
  const l = [], done = new Uint8Array(w * h), on = (x, y) => m[y * w + x] && !done[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) {
    let a = x, b = y + 1; while (a < w && on(a, y)) a++;
    for (; b < h; b++) { let k = x; while (k < a && on(k, b)) k++; if (k < a) break; }
    for (let j = y; j < b; j++) done.fill(1, j * w + x, j * w + a);
    l.push(x, y, a - x, b - y);
  }
  return l;
}
export function writeLogo() {
  const p = decode(root + 'assets/logo.png'), w = W, k = p.w / w, h = Math.round(p.h / k), whole = new Uint8Array(w * h), ink = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let g = 0, a = 0, n = 0;
    for (let j = Math.floor(y * k); j < Math.min(p.h, (y + 1) * k); j++) for (let i = Math.floor(x * k); i < Math.min(p.w, (x + 1) * k); i++) { const q = p.at(i, j); g += q[0] * q[1]; a += q[1]; n++; }
    if (a / n > 127) { whole[y * w + x] = 1; if (g / a < 128) ink[y * w + x] = 1; }
  }
  const A = rects(whole, w, h), B = rects(ink, w, h);
  writeFileSync(root + 'roblox/game/logo.luau', `-- Made from assets/logo.png by roblox/tools/build.mjs: its whole shape (white) and the ink on it (black), x y width height.\nreturn "${w} ${h}|${A.join(' ')}|${B.join(' ')}"\n`);
  return A.length / 4 + B.length / 4;
}
if (process.argv[1].endsWith('logo.mjs')) console.log('rectangles', writeLogo());
