// The road from the school to the market of ทานพอ (user: after Google Street View), and past it to the player's own
// house, 700 m farther out (user; shut behind the market: only ลุงอูด goes there): on from the end of the road
// past the school, a kilometre of it (user: the real 2.4 km were too long, so the empty stretches are left out), over
// the real heights of the land. The ground there is a strip along the
// road: every 8 m a cross-section with heights at fixed distances from the middle. Feet, wheels and the picture
// all go by the same numbers. Beyond the strip there is land to look at only.
import * as THREE from 'three';
import { WAY } from './dem_way.js';

// (the first two are the end of the road by the school)
const RAW = [[405, -159], [416, -219], [429, -290], [418, -360], [412, -425], [448, -478], [515, -492], [585, -470], [655, -452], [725, -470], [775, -520], [805, -585], [815, -650], [822, -720], [832, -790], [842, -870], [850, -940],
  [858, -1005], [880, -1075], [922, -1140], [980, -1195], [1040, -1236], [1105, -1266], [1165, -1285], [1215, -1290], [1265, -1290], [1315, -1290], [1365, -1290]];
export const CROSS = [836, -822]; // the crossroads in the middle of the market
export const HOME = { x: 1265, z: -1307 }; // the player's house, on the left of the road, its front to it (home.js)
const BROOK = 152; // (a brook runs under the road, so far behind the market)
export const GOOD = 320; // (as far the newer asphalt with its lines)
const SHUT = 118; // (so far behind the crossroads the road is shut: to the house one goes with ลุงอูด and nobody drives there, user)
const STEP = 8, OFF = [-62, -46, -28, -16, -9, -5.5, 5.5, 9, 16, 28, 46, 62], HALF = 62, B = 64;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// the land there, from the coarse model
let G2 = null;
export function wideNat(x, z) {
  if (!G2) { const bin = atob(WAY.data), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); G2 = new Int16Array(u.buffer); }
  const fx = Math.min(WAY.nx - 1.001, Math.max(0, (x - WAY.x0) / WAY.step)), fz = Math.min(WAY.nz - 1.001, Math.max(0, (z - WAY.z0) / WAY.step)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, a = j * WAY.nx + i;
  return mix(mix(G2[a], G2[a + 1], u), mix(G2[a + WAY.nx], G2[a + WAY.nx + 1], u), v) / 10;
}

// the same way in points at equal distances
function line() {
  const line = [], P = [];
  for (let i = 1; i < RAW.length - 1; i++) {
    const p = [RAW[i - 1], RAW[i], RAW[i + 1], RAW[Math.min(RAW.length - 1, i + 2)]];
    for (let k = 0; k < 24; k++) { const t = k / 24, f = (c) => 0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * t + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * t * t + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * t * t * t); line.push([f(0), f(1)]); }
  }
  line.push(RAW[RAW.length - 1]);
  let need = 0, run = 0;
  for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); while (need <= run + L) { const t = (need - run) / L; P.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]); need += STEP; } run += L; }
  return P;
}

export class Way {
  // height: of the ground as it was; nat: of the land, wherever. Or `d`: all of it as data() wrote it down (Roblox).
  constructor(height, nat, d = null) {
    const P = this.pts = d ? d.pts : line(); this.step = d ? d.step : STEP; this.off = d ? d.off : OFF;
    this.n = P.length; this.len = (P.length - 1) * this.step;
    this.dirs = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; });
    this.cells = new Map();
    for (let i = 0; i < P.length - 1; i++) { const x0 = Math.min(P[i][0], P[i + 1][0]) - HALF, x1 = Math.max(P[i][0], P[i + 1][0]) + HALF, z0 = Math.min(P[i][1], P[i + 1][1]) - HALF, z1 = Math.max(P[i][1], P[i + 1][1]) + HALF; for (let a = Math.floor(x0 / B); a <= Math.floor(x1 / B); a++) for (let b = Math.floor(z0 / B); b <= Math.floor(z1 / B); b++) { const k = a * 1000 + b; if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(i); } }
    this.cross = this.at(CROSS[0], CROSS[1]).s;
    this.gate = this.cross + SHUT; this.home = this.at(HOME.x, HOME.z).s; this.brook = Math.round((this.cross + BROOK) / 16) * 16;
    if (d) { this.mid = d.mid; this.hs = d.hs; return; }
    // the middle of the road: the land, smoothed, from the height at which the old road ends
    let y = P.map(([x, z]) => nat(x, z));
    for (let k = 0; k < 3; k++) y = y.map((_, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - 7); j <= Math.min(P.length - 1, i + 7); j++) { s += y[j]; c++; } return s / c; });
    const first = height(P[0][0], P[0][1]); y = y.map((v, i) => mix(first, v, sstep(0, 110, i * STEP)));
    const at = this.cross / STEP, l = y[Math.round(at)], e = y[Math.round(this.home / STEP)];
    this.mid = y.map((v, i) => mix(mix(v, l, sstep(-170, -75, (i - at) * STEP) * (1 - sstep(105, 210, (i - at) * STEP))), e, sstep(150, 62, Math.abs(i * STEP - this.home)))); // (level through the market, and before the house)
    const N = OFF.length, H = this.hs = new Float32Array(P.length * N);
    P.forEach(([x, z], i) => OFF.forEach((o, j) => {
      const q = this.dirs[i], X = x - q[1] * o, Z = z + q[0] * o, a = Math.abs(o), s = i * STEP;
      let v = mix(this.mid[i], mix(height(X, Z), nat(X, Z), sstep(0, 60, s)), sstep(4, 34, a) * (1 - this.level(s))); if (a === HALF) v -= 2.5 * sstep(10, 60, s); if (s === this.brook && a > 6) v = Math.min(v, this.mid[i] - 0.2) - 1.6; H[i * N + j] = v;
    }));
  }
  // 1 in the market, where it is level from side to side
  town(s) { return sstep(-120, -70, s - this.cross) * (1 - sstep(100, 150, s - this.cross)); }
  // ... and where it is level, there and round the house
  level(s) { return Math.max(this.town(s), sstep(110, 55, Math.abs(s - this.home))); }
  // nothing grows there by itself: streets, and the yard of the house
  trodden(x, z) { const q = this.at(x, z); return !!q && (Math.abs(q.o) < 5 || this.town(q.s) > 0.5 || (Math.abs(x - HOME.x) < 9 && z - HOME.z > -6 && z - HOME.z < 12)); }
  // how far along the road and how far to its side (to the right of somebody going to the market: +)
  at(x, z) {
    const l = this.cells.get(Math.floor(x / B) * 1000 + Math.floor(z / B)); if (!l) return null;
    let s = 0, o = 0, best = 1e9; const P = this.pts;
    for (const i of l) { const a = P[i], dx = P[i + 1][0] - a[0], dz = P[i + 1][1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (this.step * this.step))), ex = x - a[0] - dx * t, ez = z - a[1] - dz * t, d = ex * ex + ez * ez; if (d < best) { best = d; s = (i + t) * this.step; o = (dx * ez - dz * ex < 0 ? -1 : 1) * Math.sqrt(d); } }
    return best > HALF * HALF ? null : { s, o };
  }
  // the height of the strip there; null off it
  h(x, z) {
    if (x < 300 || z > -205) return null;
    const q = this.at(x, z); if (!q || q.s <= 0 || q.s >= this.len) return null;
    const f = Math.min(this.n - 1.001, q.s / this.step), i = Math.floor(f), t = f - i, o = q.o, O = this.off, N = O.length; let j = 0; while (j < N - 2 && O[j + 1] < o) j++;
    const u = (o - O[j]) / (O[j + 1] - O[j]), H = this.hs, a = i * N + j; return mix(mix(H[a], H[a + 1], u), mix(H[a + N], H[a + N + 1], u), t);
  }
  point(s, o = 0) { const f = Math.min(this.n - 1.001, Math.max(0, s / this.step)), i = Math.floor(f), t = f - i, a = this.pts[i], b = this.pts[i + 1], d = this.dirs[i], e = this.dirs[i + 1], tx = mix(d[0], e[0], t), tz = mix(d[1], e[1], t), L = Math.hypot(tx, tz); return { x: mix(a[0], b[0], t) - tz / L * o, z: mix(a[1], b[1], t) + tx / L * o, tx: tx / L, tz: tz / L }; }
  // how far from the road one gets
  side(s) { return mix(43, 57, this.level(s)); }
  // how much lower the land round it is drawn, so that it never comes through the strip
  sink(x, z) { const q = x < 300 || z > -205 ? null : this.at(x, z); return q ? 3.5 * sstep(5, 60, q.s) * (1 - sstep(50, 62, Math.abs(q.o))) : 0; }
  // the nearest place to (x, z) on it where one may be: null if that is where one is
  hold(x, z, m = 0) {
    const q = this.at(x, z); let s, o;
    if (q) { const k = this.side(q.s) - m; s = Math.min(this.len - 8 - m, q.s); o = Math.max(-k, Math.min(k, q.o)); if (s === q.s && o === q.o) return null; }
    else { let b = 1e12; s = 0; o = 0; for (let i = 0; i < this.n; i++) { const p = this.pts[i], d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < b) { b = d; s = i * this.step; } } }
    return this.point(s, o);
  }
  // Where somebody at (x, z) has to be instead, null if it is good there. `box`: the country round the school, as far
  // as one gets there; from it only the road itself leads on. `wheels`: never past the gate; on foot nobody gets
  // through it, from either side.
  keep(x, z, box, m = 0, wheels = false) {
    const q = this.at(x, z), ins = x > box.x0 && x < box.x1 && z > box.z0 && z < box.z1;
    if (q && (wheels ? q.s > this.gate - 1.6 - m : Math.abs(q.s - this.gate) < 1.6 + m)) { const k = this.side(q.s) - m; return this.point(this.gate + (wheels || q.s < this.gate ? -1 : 1) * (1.6 + m), Math.max(-k, Math.min(k, q.o))); }
    if (q && q.s > 40) { const k = this.side(q.s) - m, a = Math.abs(q.o); if (a <= k && q.s < this.len - 8 - m) return null; if (ins && a > (k + HALF) / 2) { const p = this.point(q.s, Math.sign(q.o) * (HALF + 0.3)); return { x: x + p.x - this.point(q.s, q.o).x, z: z + p.z - this.point(q.s, q.o).z }; } return this.hold(x, z, m); }
    if (ins || q) return null;
    const cx = Math.min(box.x1, Math.max(box.x0, x)), cz = Math.min(box.z1, Math.max(box.z0, z)), p = this.hold(x, z, m);
    return !p || Math.hypot(cx - x, cz - z) < Math.hypot(p.x - x, p.z - z) ? { x: cx, z: cz } : p;
  }
  // ---- what is drawn of it
  build(scene, ground, roads) {
    const P = this.pts, D = this.dirs, LEN = 40, N = OFF.length; // (sections in a piece)
    for (let a = 0; a < this.n - 1; a += LEN) {
      const b = Math.min(this.n - 1, a + LEN), pos = [], uv = [], idx = [], rp = [], ru = [], ri = [];
      for (let i = a; i <= b; i++) {
        for (let j = 0; j < N; j++) { const [x, z] = this.corner(i, OFF[j]); pos.push(x, this.hs[i * N + j], z); uv.push(x / 6, -z / 6); }
        for (const e of [-1, 1]) { rp.push(P[i][0] - D[i][1] * e * 4.1, this.mid[i] + 0.035, P[i][1] + D[i][0] * e * 4.1); ru.push(e < 0 ? 0 : 1, i * STEP / 12); }
        if (i === a) continue;
        const k = (i - a) * N, r = (i - a) * 2;
        for (let j = 0; j < N - 1; j++) idx.push(k - N + j, k - N + j + 1, k + j, k + j, k - N + j + 1, k + j + 1);
        ri.push(r - 2, r - 1, r, r, r - 1, r + 1);
      }
      const mesh = (p, u, x, m, splat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); if (splat) g.setAttribute('splat', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3), 1)); g.setIndex(x); g.computeVertexNormals(); const q = new THREE.Mesh(g, m); q.receiveShadow = true; scene.add(q); };
      mesh(pos, uv, idx, ground, true); mesh(rp, ru, ri, roads[a * STEP < GOOD ? 0 : 1]);
    }
  }
  // a corner of a cross-section, drawn in where the inside of a bend would fold over itself
  corner(i, o) { const p = this.pts[i], d = this.dirs[i]; for (let k = o; ; k *= 0.9) { const x = p[0] - d[1] * k, z = p[1] + d[0] * k; if (Math.abs(k) < 8) return [x, z]; const q = this.at(x, z); if (!q || Math.abs(q.o) > Math.abs(k) - 0.8) return [x, z]; } }
  // for Roblox: every second point, and fewer heights across
  data() {
    const r = (v) => Math.round(v * 1000) / 1000, off = [-62, -43, -20, -9, -5.5, 5.5, 9, 20, 43, 62], N = OFF.length, I = []; for (let i = 0; i < this.n; i += 2) I.push(i);
    const across = (i, o) => { let j = 0; while (j < N - 2 && OFF[j + 1] < o) j++; return mix(this.hs[i * N + j], this.hs[i * N + j + 1], (o - OFF[j]) / (OFF[j + 1] - OFF[j])); };
    return { step: STEP * 2, off, pts: I.map((i) => this.pts[i].map(r)), mid: I.map((i) => r(this.mid[i])), hs: I.flatMap((i) => off.map((o) => r(across(i, o)))) };
  }
}
