// The pieces of the map put together: whatever stands in the same square, is made of the same stuff and comes into sight at
// the same distance becomes one shape (a .mesh file, in Roblox's own format, in studs; the colours are in its points).
//   node roblox/tools/models.mjs        roblox/world/scene* -> roblox/build/models/*.mesh, world/{models,blocks}*.luau
// upload.sh's sister `models_up.mjs` puts them on Roblox and keeps their numbers in roblox/models.json. Shapes that are not there
// (yet) are shown as the blocks they were made of: lib/scene.luau has both.
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { treeModels, hillModels } from './plants.mjs';

const dir = new URL('..', import.meta.url).pathname, OUT = dir + 'build/models/';
const CH = []; for (let c = 33; c < 127; c++) if (c !== 92 && c !== 93) CH.push(String.fromCharCode(c));
const AT = Object.fromEntries(CH.map((c, i) => [c, i])), N = 92, S = 1 / 0.28;
const rd = (s, i, k) => { let v = 0; for (let j = i; j < i + k; j++) v = v * N + AT[s[j]]; return v; };
export const whole = (name) => { let s = ''; for (let i = 0; ; i++) { const f = `${dir}world/${name}${i || ''}.luau`; if (!existsSync(f)) return s; const t = readFileSync(f, 'utf8'), a = t.match(/\[(=*)\[/); s += t.slice(a.index + a[0].length, t.lastIndexOf(']' + a[1] + ']')); } };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));

// ------------------------------------------------------------- a shape --
export class Shape {
  constructor() { this.v = []; this.at = new Map(); this.f = []; this.lo = [1e9, 1e9, 1e9]; this.hi = [-1e9, -1e9, -1e9]; }
  point(p, n, c) { // in metres; the same point of the same face is used again
    const k = `${Math.round(p[0] * 2000)},${Math.round(p[1] * 2000)},${Math.round(p[2] * 2000)},${Math.round(n[0] * 60)},${Math.round(n[1] * 60)},${Math.round(n[2] * 60)},${c}`; let i = this.at.get(k);
    if (i === undefined) { i = this.v.length; this.at.set(k, i); this.v.push([p, n, c]); for (let a = 0; a < 3; a++) { if (p[a] < this.lo[a]) this.lo[a] = p[a]; if (p[a] > this.hi[a]) this.hi[a] = p[a]; } } return i;
  }
  tri(a, b, c, na, nb = na, nc = na, ca, cb = ca, cc = ca) { const g = cross(sub(b, a), sub(c, a)); if (Math.hypot(...g) < 1e-9) return; if (dot(g, add(add(na, nb), nc)) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; [cb, cc] = [cc, cb]; } const q = [this.point(a, na, ca), this.point(b, nb, cb), this.point(c, nc, cc)]; if (q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) this.f.push(q); }
  quad(a, b, c, d, n, col) { this.tri(a, b, c, n, n, n, col); this.tri(a, c, d, n, n, n, col); }
  get base() { let r = 1, g = 1, b = 1; for (const [, , c] of this.v) { r = Math.max(r, c >> 16 & 255); g = Math.max(g, c >> 8 & 255); b = Math.max(b, c & 255); } return [r, g, b]; } // (the part has this colour, its points only how much darker they are: were they not shown, little would be wrong)
  get middle() { return [0, 1, 2].map((a) => (this.lo[a] + this.hi[a]) / 2); }
  get size() { return [0, 1, 2].map((a) => Math.max(0.02, this.hi[a] - this.lo[a])); }
  file(base = [255, 255, 255]) { // version 2.00: points of 40 bytes, faces of 12; the middle of the box is 0
    const m = this.middle, head = Buffer.from('version 2.00\n'), b = Buffer.alloc(12 + this.v.length * 40 + this.f.length * 12); b.writeUInt16LE(12, 0); b.writeUInt8(40, 2); b.writeUInt8(12, 3); b.writeUInt32LE(this.v.length, 4); b.writeUInt32LE(this.f.length, 8); let o = 12;
    for (const [p, n, c] of this.v) { const q = [0, 1, 2].map((a) => Math.round((p[a] - m[a]) * S * 512) / 512), A = n.map(Math.abs), w = A[1] >= A[0] && A[1] >= A[2] ? 1 : A[0] >= A[2] ? 0 : 2; const t = w === 0 ? [0, 0, 1] : [1, 0, 0], u = w === 0 ? p[2] : p[0], v = w === 1 ? p[2] : p[1];
      for (const x of [...q, ...n.map((v) => Math.round(v * 1024) / 1024), Math.round(u * S / 10 * 64) / 64, -Math.round(v * S / 10 * 64) / 64]) { b.writeFloatLE(x, o); o += 4; } for (const x of t) b.writeInt8(Math.round(x * 127), o++); b.writeInt8(127, o++); for (const [i, v] of [c >> 16 & 255, c >> 8 & 255, c & 255].entries()) b.writeUInt8(Math.round(v / base[i] * 255), o++); b.writeUInt8(255, o++); }
    for (const f of this.f) for (const i of f) { b.writeUInt32LE(i, o); o += 4; }
    return Buffer.concat([head, b]);
  }
}

// ----------------------------------------------------- the pieces of the map --
function pieces() {
  const L = JSON.parse(whole('looks')), signs = JSON.parse(whole('signs')), rain = JSON.parse(whole('wet')), text = whole('scene'), T = whole('turns'), turns = [];
  for (let i = 0; i < T.length; i += 12) { let [x, y, z, w] = [0, 3, 6, 9].map((o) => rd(T, i + o, 3) / 389000 - 1); const l = Math.hypot(x, y, z, w); x /= l; y /= l; z /= l; w /= l; turns.push([[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]]); }
  const list = []; for (let n = 0; n < L.n; n++) { const i = n * 30; list.push({ n, text: text.slice(i, i + 30), k: text[i], layer: text.charCodeAt(i + 1) - 48, li: rd(text, i + 2, 2), c: [rd(text, i + 4, 4) / 22000 - 900, rd(text, i + 8, 3) / 3500 - 50, rd(text, i + 11, 4) / 22000 - 2300], s: [15, 19, 23].map((o) => rd(text, i + o, 4) / 40000), m: turns[rd(text, i + 27, 3)] }); list[n].look = L.looks[list[n].li]; }
  return { L, signs, rain, list };
}
// From how far each layer is seen is told in lib/scene.luau; the squares are as there (`SIZE`).
// What is thin is a layer of its own, by how thin: it goes before it is narrower than a dot of the screen (it would flicker).
export const SIZE = { 0: 128, 1: 48, 2: 32, 3: 64, 7: 128, 8: 128, 9: 24, 10: 32, 11: 48, 12: 64 }, STAYS = { 9: 0, 10: 1, 2: 2, 11: 3, 1: 4, 12: 5, 3: 6, 7: 7, 8: 8, 0: 9, 5: 10, 6: 10 };
const thin = (l, s) => { if (l !== 1 && l !== 3 && l !== 7) return l; const w = s[0] + s[1] + s[2] - Math.max(...s) - Math.min(...s); return w < 0.034 ? 10 : w < 0.075 ? 11 : w < 0.15 && l !== 1 ? 12 : l; };

const corner = (q, i) => add(q.c, add(mul(q.m[0], (i & 1 ? 0.5 : -0.5) * q.s[0]), add(mul(q.m[1], (i & 2 ? 0.5 : -0.5) * q.s[1]), mul(q.m[2], (i & 4 ? 0.5 : -0.5) * q.s[2]))));
const BOX = [[0, 1, [1, 3, 7, 5]], [0, -1, [0, 4, 6, 2]], [1, 1, [2, 6, 7, 3]], [1, -1, [0, 1, 5, 4]], [2, 1, [4, 5, 7, 6]], [2, -1, [0, 2, 3, 1]]];
const rgb = (c) => c[0] << 16 | c[1] << 8 | c[2];

export function make() {
  const { L, signs, rain, list } = pieces(), pic = new Set(signs.at.map((s) => s[1])), wet = new Set(rain.filter((_, i) => i % 2 === 0));
  // blocks that hide what is behind them: opaque, and there from as far away
  const grid = new Map(), G = 4; const cells = (lo, hi, f) => { for (let i = Math.floor(lo[0] / G); i <= Math.floor(hi[0] / G); i++) for (let j = Math.floor(lo[2] / G); j <= Math.floor(hi[2] / G); j++) f(i + ',' + j); };
  for (const q of list) {
    q.cast = false; let l = q.layer; const m = Math.max(...q.s), low = Math.min(...q.s);
    if (l === 0 && !q.look.flat) { if (m > 1.6) q.cast = true; if (m < 3.5) l = 3; else if (q.s[0] + q.s[1] + q.s[2] - m - low < 0.25) l = 7; } if (l === 0 && m < 45) l = 8; l = thin(l, q.s); q.l = l;
    if (q.k === 'b' && !q.look.t && (l < 5 || l > 6) && low > 0.02) { const r = [0, 1, 2].map((a) => q.m.reduce((s, x, i) => s + Math.abs(x[a]) * q.s[i], 0) / 2); if (r[0] * r[1] + r[1] * r[2] + r[0] * r[2] > 0.02) cells(sub(q.c, r), add(q.c, r), (k) => { let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(q); }); }
  }
  let hidden = 0, faces = 0;
  // (a face is looked at 2 mm in from its edges and 3 mm out: so what stands flat against something is left out as well)
  const covered = (q, pts, n) => { const mid = mul(pts.reduce(add), 1 / pts.length), test = pts.map((p) => { const d = sub(p, mid), l = Math.hypot(...d) || 1; return add(add(mid, mul(d, Math.max(0, 1 - 0.003 / l))), mul(n, 0.003)); }); faces++; for (const o of grid.get(Math.floor(mid[0] / G) + ',' + Math.floor(mid[2] / G)) || []) { if (o === q || STAYS[o.l] < STAYS[q.l]) continue; if (test.every((p) => { const d = sub(p, o.c); return Math.abs(dot(d, o.m[0])) < o.s[0] / 2 && Math.abs(dot(d, o.m[1])) < o.s[1] / 2 && Math.abs(dot(d, o.m[2])) < o.s[2] / 2; })) { hidden++; return true; } } return false; };
  // the ground is its upper side; the edge of a plate is only made where no other plate goes on from it at the same height
  const edges = new Map(), plate = (q) => { const k = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => corner(q, i)); let a = q.k === 'w' ? 0 : 1, s = q.m[a][1] > 0 ? 1 : -1; const top = q.k === 'w' ? (s > 0 ? [1, 5, 7] : [0, 4, 6]) : (s > 0 ? [2, 6, 7, 3] : [0, 1, 5, 4]); return { n: mul(q.m[a], s), top: top.map((i) => k[i]), down: mul(q.m[a], -s * q.s[a]) }; };
  const key = (l, a, b) => l + ',' + [0, 1, 2].map((i) => Math.round((a[i] + b[i]) * (i === 1 ? 25 : 10))).join();
  for (const q of list) if (q.l === 5 || q.l === 6) { q.plate = plate(q); q.plate.top.forEach((p, i, l) => { const k = key(q.l, p, l[(i + 1) % l.length]); edges.set(k, (edges.get(k) || 0) + 1); }); }
  const lay = (sh, q) => { const { n, top, down } = q.plate, col = rgb(q.look.c); if (top.length === 3) sh.tri(...top, n, n, n, col); else sh.quad(...top, n, col); top.forEach((p, i) => { const r = top[(i + 1) % top.length]; if (edges.get(key(q.l, p, r)) > 1) return; let o = unit(cross(sub(r, p), down)); if (dot(o, sub(p, mul(top.reduce(add), 1 / top.length))) < 0) o = mul(o, -1); sh.quad(p, r, add(r, down), add(p, down), o, col); }); };
  const groups = new Map(), stay = [];
  for (const q of list) {
    if (pic.has(q.n) || wet.has(q.n) || q.look.lamp) { stay.push(q); continue; }
    let i, j, l = q.l; if (l === 5 || l === 6) { let [x, , z] = q.c; if (q.k === 'w') { x -= (q.m[1][0] * q.s[1] - q.m[2][0] * q.s[2]) / 6; z -= (q.m[1][2] * q.s[1] - q.m[2][2] * q.s[2]) / 6; } i = Math.floor((x - L.soil[0]) / L.land); j = Math.floor((z - L.soil[1]) / L.land); } else { i = Math.floor(q.c[0] / SIZE[l]); j = Math.floor(q.c[2] / SIZE[l]); }
    const k = [l, i, j, q.look.m, q.look.t || 0, q.look.r || 0, q.cast ? 1 : 0].join('|'); let g = groups.get(k); if (!g) groups.set(k, g = { l, i, j, m: q.look.m, t: q.look.t || 0, r: q.look.r || 0, cast: q.cast ? 1 : 0, list: [] }); g.list.push(q);
  }
  const shapes = [];
  for (const g of groups.values()) {
    if (g.list.length < 3 && g.l !== 5 && g.l !== 6) { stay.push(...g.list); continue; }
    let sh = new Shape(), from = 0; const ground = g.l === 5 || g.l === 6, end = (n) => { if (sh.f.length) shapes.push({ ...g, list: g.list.slice(from, n), shape: sh }); else if (n > from) shapes.push({ ...g, list: g.list.slice(from, n), shape: null }); sh = new Shape(); from = n; };
    g.list.forEach((q, n) => { if (ground) lay(sh, q); else draw(sh, q, covered); if (sh.f.length > 9500) end(n + 1); }); end(g.list.length);
  }
  console.log('faces', faces, 'behind others', hidden);
  return { L, signs, rain, list, stay, shapes };
}
function draw(sh, q, covered) {
  const col = rgb(q.look.c), [X, Y, Z] = q.m;
  if (q.k === 'b') for (const [a, s, c] of BOX) { const n = mul(q.m[a], s); const p = c.map((i) => corner(q, i)); if (q.look.t || !covered(q, p, n)) sh.quad(...p, n, col); }
  else if (q.k === 'w') { // low at -z, high at +z (in the game's axes: the back stands up)
    const p = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => corner(q, i)), slope = unit(add(mul(Y, q.s[2]), mul(Z, -q.s[1]))); // 4 5 6 7: +z; 2 3 6 7: +y
    for (const [n, c] of [[mul(Y, -1), [0, 1, 5, 4]], [Z, [4, 5, 7, 6]], [slope, [0, 1, 7, 6]], [X, [1, 5, 7]], [mul(X, -1), [0, 4, 6]]]) { const l = c.map((i) => p[i]); if (!q.look.t && covered(q, l, n)) continue; if (l.length === 3) sh.tri(...l, n, n, n, col); else sh.quad(...l, n, col); }
  } else if (q.k === 'c') { const d = Math.max(q.s[1], q.s[2]), k = q.round && d > 0.1 ? q.round : d < 0.035 ? 5 : d < 0.09 ? 6 : d < 0.25 ? 9 : d < 0.9 ? 14 : 24, at = (i, e, r = 1) => add(q.c, add(mul(X, e * q.s[0] / 2), add(mul(Y, Math.cos(i / k * 6.283185) * q.s[1] / 2 * r), mul(Z, Math.sin(i / k * 6.283185) * q.s[2] / 2 * r)))), nn = (i) => unit(add(mul(Y, Math.cos(i / k * 6.283185) / q.s[1]), mul(Z, Math.sin(i / k * 6.283185) / q.s[2])));
    const ends = [1, -1].filter((e) => d > 0.05 && !covered(q, [0, 1, 2, 3].map((i) => at(i * k / 4, e)), mul(X, e)));
    for (let i = 0; i < k; i++) { const a = nn(i), b = nn(i + 1); sh.tri(at(i, -1), at(i + 1, -1), at(i + 1, 1), a, b, b, col); sh.tri(at(i, -1), at(i + 1, 1), at(i, 1), a, b, a, col); if (i > 0 && i < k - 1) for (const e of ends) sh.tri(at(0, e), at(i, e), at(i + 1, e), mul(X, e), mul(X, e), mul(X, e), col); }
  } else { const d = Math.max(...q.s), k = d < 0.12 ? 6 : d < 0.5 ? 9 : 14, r = Math.ceil(k / 2), at = (i, j) => { const t = j / r * Math.PI, o = i / k * 2 * Math.PI; return [Math.sin(t) * Math.cos(o), Math.cos(t), Math.sin(t) * Math.sin(o)]; }, P = (v) => add(q.c, add(mul(X, v[0] * q.s[0] / 2), add(mul(Y, v[1] * q.s[1] / 2), mul(Z, v[2] * q.s[2] / 2)))), nn = (v) => unit(add(mul(X, v[0] / q.s[0]), add(mul(Y, v[1] / q.s[1]), mul(Z, v[2] / q.s[2]))));
    for (let j = 0; j < r; j++) for (let i = 0; i < k; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), e = at(i, j + 1); sh.tri(P(a), P(b), P(c), nn(a), nn(b), nn(c), col); sh.tri(P(a), P(c), P(e), nn(a), nn(c), nn(e), col); } }
}

// Writes it all down: the shapes as files for Roblox, roblox/world/models (what each is, and which blocks it stands for), and the
// blocks in a new order: first those that stay blocks, then one shape after the other.
export function writeModels() {
  const { L, signs, rain, stay, shapes } = make(), texts = [], now = new Map(), rows = []; rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
  const put = (name, text) => { const all = JSON.parse(readFileSync(dir + 'world/files.json', 'utf8')), rest = all.filter((f) => f.replace(/\d+$/, '') !== name); for (const f of all) if (!rest.includes(f)) rmSync(`${dir}world/${f}.luau`, { force: true }); for (let i = 0, k = 0; i < text.length || k === 0; i += 180000, k++) { const f = name + (k || ''); writeFileSync(`${dir}world/${f}.luau`, `return [=[${text.slice(i, i + 180000)}]=]\n`); rest.push(f); } writeFileSync(dir + 'world/files.json', JSON.stringify(rest)); };
  stay.sort((a, b) => a.n - b.n); for (const q of stay) { now.set(q.n, texts.length); texts.push(q.text); }
  const r3 = (v) => v.map((x) => Math.round(x * 1000) / 1000), save = (shape, base) => { const f = shape.file(base), id = createHash('sha1').update(f).digest('hex').slice(0, 14); writeFileSync(`${OUT}${id}.mesh`, f); return id; };
  for (const s of shapes) { const from = texts.length; for (const q of s.list) { now.set(q.n, texts.length); texts.push(q.text); } const base = s.shape && s.shape.base; rows.push([s.shape ? save(s.shape, base) : 0, s.l, s.i, s.j, s.m, s.t, s.r, s.cast, from, s.list.length, ...(s.shape ? [base, r3(s.shape.middle), r3(s.shape.size)] : [[0, 0, 0], [0, 0, 0], [0, 0, 0]])]); }
  const trees = treeModels(Shape).map((t) => [save(t.shape), t.name, r3(t.shape.middle), r3(t.shape.size), [t.q.th, t.q.tr, t.q.cr, t.q.ch]]), hills = hillModels(Shape).map((t) => { const base = t.shape.base; return [save(t.shape, base), t.name, r3(t.shape.middle), r3(t.shape.size), base]; });
  // the vehicles (vehicles.json: what lib/render.luau makes of each shape of theirs, block by block), one shape for each stuff
  const rides = [], vehicles = (existsSync(dir + 'vehicles.json') ? JSON.parse(readFileSync(dir + 'vehicles.json', 'utf8')) : []).map(([n, h, sum, parts], i) => {
    const by = new Map(); for (const [k, s, a, c, mat, refl, clear, paint, cast] of parts) { const key = [mat, refl, clear, paint].join('|'); let g = by.get(key); if (!g) by.set(key, g = { sh: new Shape(), mat, refl, clear, paint, cast: 0 }); g.cast |= cast; draw(g.sh, { k, s, c: a.slice(0, 3), m: [[a[3], a[6], a[9]], [a[4], a[7], a[10]], [a[5], a[8], a[11]]], look: { c, t: 1 } }, () => false); }
    return [n, h, sum, [...by.values()].filter((g) => g.sh.f.length).map((g, j) => { const base = g.sh.base, q = [save(g.sh, base), `v${i}_${j}`, r3(g.sh.middle), r3(g.sh.size), base, g.mat, g.refl, g.clear, g.paint, g.cast]; rides.push(q.slice(0, 4)); return q; })]; });
  // the wires between two poles (wires.json: as they hang when nobody has run into a pole): one shape, where there were 32 bars
  const wires = (existsSync(dir + 'wires.json') ? JSON.parse(readFileSync(dir + 'wires.json', 'utf8')) : []).map((l, i) => {
    const sh = new Shape(); for (let k = 0; k < l.length; k += 6) { const a = l.slice(k, k + 3), b = l.slice(k + 3, k + 6), x = unit(sub(b, a)), z = unit(cross(x, [0, 1, 0])), y = cross(z, x); draw(sh, { k: 'c', s: [Math.hypot(...sub(b, a)) + 0.01, 0.034, 0.034], c: mul(add(a, b), 0.5), m: [x, y, z], look: { c: [78, 82, 88], t: 1 } }, () => false); }
    const base = sh.base, q = [save(sh, base), `w${i}`, r3(sh.middle), r3(sh.size), base, [...l.slice(0, 3), ...l.slice(-3)]]; rides.push(q.slice(0, 4)); return q; });
  // people (people.json: what lib/merge.luau found can be one shape, each written down as the blocks lib/render.luau would make)
  const people = (existsSync(dir + 'people.json') ? JSON.parse(readFileSync(dir + 'people.json', 'utf8')) : []).map(([kinds, v, mid, size, bits], i) => {
    const sh = new Shape(); for (const [k, s, a, c] of bits) draw(sh, { k, s, c: a.slice(0, 3), m: [[a[3], a[6], a[9]], [a[4], a[7], a[10]], [a[5], a[8], a[11]]], look: { c, t: 1 }, round: 24 }, () => false);
    const q = [save(sh, [255, 255, 255]), `p${i}`, r3(sh.middle), r3(sh.size)]; rides.push(q); return [kinds, v, `p${i}`, [0, 1, 2].map((a) => Math.round((sh.middle[a] - mid[a]) * 1e4) / 1e4), q[3], null, size]; });
  put('scene', texts.join('')); put('signs', JSON.stringify({ ...signs, at: signs.at.map((a) => [a[0], now.get(a[1]), ...a.slice(2)]).sort((a, b) => a[1] - b[1]) }));
  const wet = []; for (let i = 0; i < rain.length; i += 2) wet.push([now.get(rain[i]), rain[i + 1]]); put('wet', JSON.stringify(wet.sort((a, b) => a[0] - b[0]).flat()));
  put('models', JSON.stringify({ stay: stay.length, map: rows, trees, hills, rides, vehicles, wires, people })); return { stay: stay.length, shapes: rows.length, trees: trees.length, hills: hills.length, rides: rides.length, files: readdirSync(OUT).length };
}

if (process.argv[1].endsWith('models.mjs')) { const t0 = Date.now(), r = make(), trees = treeModels(Shape), hills = hillModels(Shape), q = {}; for (const s of r.shapes) { const a = q[s.l] = q[s.l] || { shapes: 0, pieces: 0, tris: 0, points: 0, nothing: 0 }; a.shapes++; a.pieces += s.list.length; if (s.shape) { a.tris += s.shape.f.length; a.points += s.shape.v.length; } else a.nothing++; } console.table(q); { const z = r.shapes.filter((x) => x.shape), b = z.map((x) => x.shape.file()), { gzipSync } = await import('node:zlib'); console.log('MB', b.reduce((a, x) => a + x.length, 0) / 1e6, 'packed', b.reduce((a, x) => a + gzipSync(x).length, 0) / 1e6, 'largest', Math.max(...b.map((x) => x.length)), 'widest m', Math.max(...z.map((x) => Math.max(...x.shape.size)))); } console.log('stay', r.stay.length, 'trees', trees.length, trees.map((t) => t.name + ':' + t.shape.f.length).join(' '), 'hills', hills.length, 'ms', Date.now() - t0); }
