// Where a vehicle can go: squares of 1.5 m over the school and the road beside it. One map with
// room for a car (how the police and the army come: force.js), one for a motorbike (delivery.js).
// Each is made once, a few rows per frame, from the time somebody may need it.
import { G } from '../core/game.js';
import { clamp } from '../core/util.js';
import { roadNearest } from '../world/campus.js';

export const M = { x0: -125, z0: -98, s: 1.5, w: 286, h: 166 }; // (east as far as ป้าจิ๊บ's)
export const cell = (x, z) => clamp(Math.round((z - M.z0) / M.s), 0, M.h - 1) * M.w + clamp(Math.round((x - M.x0) / M.s), 0, M.w - 1);
export const centre = (k) => [M.x0 + (k % M.w) * M.s, M.z0 + Math.floor(k / M.w) * M.s];
function around(k) { const i = k % M.w, j = (k / M.w) | 0, o = []; if (i) o.push(k - 1); if (i < M.w - 1) o.push(k + 1); if (j) o.push(k - M.w); if (j < M.h - 1) o.push(k + M.w); return o; }

// a heap of [how far, square]
function push(H, e) { let c = H.length; H.push(e); while (c) { const p = (c - 1) >> 1; if (H[p][0] <= e[0]) break; H[c] = H[p]; c = p; } H[c] = e; }
function pop(H) {
  const top = H[0], last = H.pop();
  if (H.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= last[0]) break; H[i] = H[c]; i = c; } H[i] = last; }
  return top;
}

class Roads {
  // r: metres clear all round it. light: rather not under a roof, and not up onto a floor or a kerb
  constructor(r, light = false) { this.r = r; this.light = light; this.grid = null; this.making = null; }

  * build() {
    const P = G.physics, T = G.terrain, n = M.w * M.h, y = new Float32Array(n), ok = new Uint8Array(n), up = new Float32Array(n), cost = new Float32Array(n), c = { x: 0, z: 0 };
    for (let j = 0, k = 0; j < M.h; j++) for (let i = 0; i < M.w; i++, k++) {
      c.x = M.x0 + i * M.s; c.z = M.z0 + j * M.s;
      const t = T.h(c.x, c.z), g = P.groundAt(c.x, c.z, t + 0.5);
      y[k] = g; up[k] = g - t; ok[k] = P.resolveCircle(c, this.r, g + 0.42, g + 2.6, 1) === 0 ? 1 : 0;
      if (i === M.w - 1 && (this.light || j % 2)) yield;
    }
    // everything that can be reached from the road at the gate
    const start = cell(66.5, 84), seen = new Uint8Array(n), q = [start], step = (a, b) => Math.abs(y[a] - y[b]) < 0.42 && !(this.light && Math.abs(up[a] - up[b]) > 0.17);
    seen[start] = 1;
    for (let c = 1; q.length; c++) { const k = q.pop(); for (const m of around(k)) if (!seen[m] && ok[m] && step(m, k)) { seen[m] = 1; q.push(m); } if (c % 1500 === 0) yield; }
    const roof = new Uint8Array(n);
    for (let k = 0; k < n; k++) if (seen[k]) {
      const [x, z] = centre(k), road = roadNearest(x, z).dist < 4.5;
      cost[k] = (road ? 0.7 : 1) + around(k).reduce((a, m) => a + (seen[m] ? 0 : 0.8), 0); // rather not along a wall
      if (this.light && G.sky.covered(x, y[k] + 1.6, z)) { roof[k] = 1; cost[k] += 5; }
      if (k % 400 === 399) yield;
    }
    this.grid = { y, ok: seen, cost, roof, step };
  }
  // a few rows more of it; true when it is there
  prepare() { if (!this.grid) (this.making || (this.making = this.build())).next(); return !!this.grid; }
  map() { while (!this.prepare()); return this.grid; }

  // the squares next to `k` one can go on to: go(square, cost)
  each(g, k, go) {
    const i = k % M.w, j = (k / M.w) | 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if ((!a && !b) || i + a < 0 || i + a >= M.w || j + b < 0 || j + b >= M.h) continue;
      const m = k + b * M.w + a;
      if (g.ok[m] && g.step(m, k) && !(a && b && (!g.ok[k + a] || !g.ok[k + b * M.w]))) go(m, g.cost[m] * (a && b ? 1.414 : 1));
    }
  }
  // from every square, the next one on the way to `goal` (Dijkstra)
  flood(goal) {
    const g = this.map(), n = M.w * M.h, dist = new Float64Array(n).fill(Infinity), next = new Int32Array(n).fill(-1), H = [[0, goal]];
    dist[goal] = 0;
    while (H.length) {
      const [d, k] = pop(H);
      if (d > dist[k]) continue;
      this.each(g, k, (m, w) => { if (d + w < dist[m]) { dist[m] = d + w; next[m] = k; push(H, [d + w, m]); } });
    }
    return { dist, next };
  }
  // the squares from one to another (A*), or null
  path(from, to) {
    const g = this.map(), n = M.w * M.h, dist = new Float64Array(n).fill(Infinity), came = new Int32Array(n).fill(-1), tx = to % M.w, tz = (to / M.w) | 0;
    const h = (k) => { const a = Math.abs(k % M.w - tx), b = Math.abs(((k / M.w) | 0) - tz); return 0.7 * (Math.max(a, b) + 0.414 * Math.min(a, b)); }, H = [[h(from), from]], done = new Uint8Array(n);
    dist[from] = 0;
    while (H.length) {
      const k = pop(H)[1];
      if (k === to) { const o = [k]; for (let c = came[k]; c >= 0; c = came[c]) o.push(c); return o.reverse(); }
      if (done[k]) continue;
      done[k] = 1;
      this.each(g, k, (m, w) => { if (dist[k] + w < dist[m]) { dist[m] = dist[k] + w; came[m] = k; push(H, [dist[m] + h(m), m]); } });
    }
    return null;
  }
  // the square nearest to a place that belongs to the map
  near(x, z, most = 8) {
    const g = this.map(), c = cell(x, z);
    let best = -1, bd = Infinity;
    for (let j = -most; j <= most; j++) for (let i = -most; i <= most; i++) {
      const k = c + j * M.w + i;
      if (!g.ok[k] || Math.abs(k % M.w - c % M.w) > most) continue;
      const [a, b] = centre(k), d = Math.hypot(a - x, b - z);
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  }
}
export const CARS = new Roads(1.35), BIKES = new Roads(0.8, true);

// A way over squares or points, its corners rounded: { pts, at: metres to each of them, total }
export function lay(pts) {
  for (let r = 0; r < 4; r++) pts = pts.map((q, i) => (i && i < pts.length - 1 ? [(pts[i - 1][0] + q[0] * 2 + pts[i + 1][0]) / 4, (pts[i - 1][1] + q[1] * 2 + pts[i + 1][1]) / 4] : q));
  const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, at, total: at[at.length - 1] };
}
