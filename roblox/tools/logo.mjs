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
// how far each point of a grid lies inside what is set (0 outside), squares added up line by line, then column by column
function depth(on, w, h) {
  const big = 1e9, D = new Float32Array(w * h), pass = (n, get, set) => {
    const f = Float64Array.from({ length: n }, (_, i) => get(i)), v = new Int32Array(n), z = new Float64Array(n + 1); let k = 0; z[0] = -big; z[1] = big;
    for (let q = 1; q < n; q++) { let s; do { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = big; }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; set(q, (q - v[k]) ** 2 + f[v[k]]); }
  };
  for (let i = 0; i < w * h; i++) D[i] = on[i] ? 1e8 : 0;
  for (let x = 0; x < w; x++) pass(h, (y) => D[y * w + x], (y, v) => { D[y * w + x] = v; });
  for (let y = 0; y < h; y++) pass(w, (x) => D[y * w + x], (x, v) => { D[y * w + x] = v; });
  return D.map(Math.sqrt);
}
// the lines along which a grid has the value `v`, closed, and without the points that change nothing
function outlines(D, w, h, v, near) {
  const next = new Map(), key = (x, y) => Math.round(x * 64) + ' ' + Math.round(y * 64), at = new Map(), lines = [];
  const mix = (x0, y0, a, x1, y1, b) => { const t = (v - a) / (b - a); return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]; };
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const c = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]].map(([i, j]) => [i, j, D[j * w + i]]), cuts = [];
    for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; if ((a[2] > v) !== (b[2] > v)) cuts.push([mix(...a, ...b), a[2] > v]); } // (true: from inside to outside)
    for (let i = 0; i < cuts.length; i++) if (cuts[i][1]) { const a = cuts[i][0], b = cuts[(i + 1) % cuts.length][0], k = key(...a); at.set(k, a); at.set(key(...b), b); next.set(k, key(...b)); }
  }
  const slim = (P) => { if (P.length < 3) return P; const [a, b] = [P[0], P[P.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let m = 0, k = 0; P.forEach((p, i) => { const d = L < 1e-6 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / L; if (d > m) { m = d; k = i; } }); return m <= near ? [a, b] : [...slim(P.slice(0, k + 1)).slice(0, -1), ...slim(P.slice(k))]; };
  for (const start of [...next.keys()]) { if (!next.has(start)) continue; const P = []; for (let k = start; next.has(k);) { P.push(at.get(k)); const n = next.get(k); next.delete(k); k = n; } if (P.length < 6) continue; const half = P.length >> 1; const Q = [...slim(P.slice(0, half + 1)).slice(0, -1), ...slim([...P.slice(half), P[0]]).slice(0, -1)]; if (Q.length > 2) lines.push(Q); }
  return lines;
}
// Two layers, all of the logo (white) and the ink on it (black). Of each: rectangles that fill it but for a narrow rim, and
// the line in the middle of that rim, which is drawn over it as thick as the rim is: so its edges are as smooth as on the web.
const FINE = 3, RIM = 1.35; // (looked at three times as closely; half as wide as the rim, in points of the picture)
export function writeLogo() {
  const p = decode(root + 'assets/logo.png'), w = W, h = Math.round(p.h * W / p.w), bw = p.w * FINE, bh = p.h * FINE;
  const layer = (value) => {
    const F = new Float32Array(p.w * p.h), on = new Uint8Array(bw * bh); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) F[y * p.w + x] = value(...p.at(x, y));
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const u = Math.min(p.w - 1.001, Math.max(0, (x + 0.5) / FINE - 0.5)), v = Math.min(p.h - 1.001, Math.max(0, (y + 0.5) / FINE - 0.5)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * p.w + i; if ((F[k] * (1 - a) + F[k + 1] * a) * (1 - b) + (F[k + p.w] * (1 - a) + F[k + p.w + 1] * a) * b > 0.5 && x > 0 && y > 0 && x < bw - 1 && y < bh - 1) on[y * bw + x] = 1; }
    const D = depth(on, bw, bh), fill = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) fill[y * w + x] = D[Math.min(bh - 1, Math.floor((y + 0.5) * bh / h)) * bw + Math.min(bw - 1, Math.floor((x + 0.5) * bw / w))] > RIM * FINE ? 1 : 0;
    return [rects(fill, w, h), outlines(D, bw, bh, RIM * FINE, 0.28 * FINE).map((l) => l.flatMap(([x, y]) => [Math.round((x + 0.5) / bw * 6000), Math.round((y + 0.5) / bh * h * 10)]))];
  };
  const A = layer((g, a) => a / 255), B = layer((g, a) => a / 255 * (1 - g / 255));
  writeFileSync(root + 'roblox/game/logo.luau', `-- Made from assets/logo.png by roblox/tools/build.mjs. All of the logo (white) and the ink on it (black): rectangles, x y width height, and the lines round them, x y in tenths.\nreturn "${w} ${h} ${+(RIM * 2 * W / p.w).toFixed(2)}|${A[0].join(' ')}|${B[0].join(' ')}|${A[1].map((l) => l.join(' ')).join(';')}|${B[1].map((l) => l.join(' ')).join(';')}"\n`);
  return { rectangles: (A[0].length + B[0].length) / 4, lines: A[1].length + B[1].length, points: [...A[1], ...B[1]].reduce((n, l) => n + l.length / 2, 0), longest: Math.max(...[...A[1], ...B[1]].map((l) => l.length / 2)) };
}
if (process.argv[1].endsWith('logo.mjs')) console.log(writeLogo());
