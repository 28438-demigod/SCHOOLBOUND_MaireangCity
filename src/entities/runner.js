// How somebody runs after somebody else without running into things (user): straight across as
// long as nothing is in the way; round a corner, a bench or a parked car by a small grid laid
// over the real walls and floors (A*); between buildings and storeys by the graph of the paths
// (world/nav.js), cutting the corners of it wherever the ground is open.
import { G } from '../core/game.js';
import { dampAngle, clamp } from '../core/util.js';

const CELL = 0.35, N = 150, HALF = N >> 1; // the grid: metres, cells across
const R = 0.27, KNEE = 0.45, TALL = 1.25; // of a body: what is lower than the knee is stepped over
const UP = 0.46, DOWN = 0.95; // a step up, a drop
const seen = new Uint32Array(N * N), lev = new Float32Array(N * N), cost = new Float32Array(N * N), from = new Int32Array(N * N), done = new Uint8Array(N * N);
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
let stamp = 0;

// a heap of cells, the most promising first
const H = [], F = [];
function push(c, f) {
  let i = H.length;
  H.push(c); F.push(f);
  while (i) { const p = (i - 1) >> 1; if (F[p] <= f) break; H[i] = H[p]; F[i] = F[p]; i = p; }
  H[i] = c; F[i] = f;
}
function pop() {
  const top = H[0], c = H.pop(), f = F.pop(), n = H.length;
  if (!n) return top;
  let i = 0;
  for (;;) {
    let k = 2 * i + 1;
    if (k >= n) break;
    if (k + 1 < n && F[k + 1] < F[k]) k++;
    if (F[k] >= f) break;
    H[i] = H[k]; F[i] = F[k]; i = k;
  }
  H[i] = c; F[i] = f;
  return top;
}

export class Runner {
  constructor(npcs) { this.npcs = npcs; this.cars = []; this.busyAt = -1; }

  // vehicles standing about near there; not the one the player sits in
  around(a, b) {
    const x0 = Math.min(a.x, b.x) - 8, x1 = Math.max(a.x, b.x) + 8, z0 = Math.min(a.z, b.z) - 8, z1 = Math.max(a.z, b.z) + 8, own = b.round ? null : G.player.vehicle;
    this.cars = G.vehicles ? G.vehicles.list.filter((v) => v !== own && Math.abs(v.speed) < 2 && v.pos.x > x0 && v.pos.x < x1 && v.pos.z > z0 && v.pos.z < z1).map((v) => ({ x: v.pos.x, y: v.pos.y, z: v.pos.z, c: Math.cos(v.heading), s: Math.sin(v.heading), hx: v.spec.half + (v.spec.nose > 1.2 ? 0.3 : 0.16), hz: v.spec.nose + (v.spec.nose > 1.2 ? 0.3 : 0.16) })) : [];
  }
  open(x, y, z) {
    for (const c of this.cars) { const dx = x - c.x, dz = z - c.z; if (Math.abs(dx * c.c - dz * c.s) < c.hx && Math.abs(dx * c.s + dz * c.c) < c.hz && Math.abs(y - c.y) < 1.8) return false; }
    return G.physics.free(x, y + KNEE - 0.03, z, R - 0.02, TALL); // (what resolveCircle lets through in `free`)
  }
  // how far one can run from `a` straight towards `b`: all the way (Infinity) or so many metres
  reach(a, b, up = 0.36) {
    const P = G.physics, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = Math.max(1, Math.ceil(d / 0.4));
    let y = a.y;
    for (let i = 1; i <= m; i++) {
      const x = a.x + dx * i / m, z = a.z + dz * i / m, g = P.groundAt(x, z, y + 0.5, 0.05);
      if (g - y > up || y - g > DOWN || !this.open(x, g, z)) return d * (i - 1) / m;
      y = g;
    }
    return b.y != null && Math.abs(y - b.y) > 1.1 ? d * 0.99 : Infinity;
  }
  clear(a, b) { return this.reach(a, b) === Infinity; }

  // A* over the grid from `a` to within `near` metres of one of `ends`. { found, pts, end, big }: without a way, as near as one gets (`big`: it had looked at `cap` cells by then)
  grid(a, ends, near = 0.7, cap = 2400) {
    const P = G.physics, nr = near / CELL, E = [];
    for (const e of ends) { const x = (e.x - a.x) / CELL, z = (e.z - a.z) / CELL; if (Math.max(Math.abs(x), Math.abs(z)) <= HALF - 3) E.push([x, z, e]); }
    if (!E.length) return null;
    const far = (i, j) => { let h = Infinity; for (const e of E) h = Math.min(h, Math.hypot(i - e[0], j - e[1])); return h; };
    stamp++; H.length = F.length = 0;
    const s = HALF * N + HALF;
    seen[s] = stamp; done[s] = 0; lev[s] = a.y; cost[s] = 0; from[s] = -1; push(s, 0);
    let best = s, bestH = Infinity, found = null, n = 0;
    for (; H.length && n < cap; n++) {
      const c = pop();
      if (done[c]) continue;
      done[c] = 1;
      const i = c % N - HALF, j = ((c / N) | 0) - HALF, y = lev[c];
      for (const [x, z, e] of E) {
        const h = Math.hypot(i - x, j - z), off = Math.abs(y - e.y);
        if (h + off * 4 < bestH) { bestH = h + off * 4; best = c; }
        if (h < nr && off < 1.1) { found = e; best = c; break; }
      }
      if (found) break;
      for (let q = 0; q < 8; q++) {
        const ni = i + DIRS[q][0], nj = j + DIRS[q][1];
        if (ni <= -HALF || ni >= HALF || nj <= -HALF || nj >= HALF) continue;
        const k = (nj + HALF) * N + ni + HALF;
        let rise;
        if (seen[k] !== stamp) {
          const x = a.x + ni * CELL, z = a.z + nj * CELL, g = P.groundAt(x, z, y + 0.5, 0.05);
          rise = g - y;
          if (rise > UP || rise < -DOWN) continue; // (it may be reached from another side)
          seen[k] = stamp; lev[k] = g; cost[k] = Infinity;
          if (!this.open(x, g, z)) { done[k] = 1; continue; }
          done[k] = 0;
        } else {
          if (done[k]) continue;
          rise = lev[k] - y;
          if (rise > UP || rise < -DOWN) continue;
        }
        const w = cost[c] + (q < 4 ? 1 : 1.414) + Math.max(0, Math.abs(rise) - 0.14) * 9; // (rather by the stairs than up a bank)
        if (w < cost[k] - 1e-4) { cost[k] = w; from[k] = c; push(k, w + 1.12 * far(ni, nj)); }
      }
    }
    const pts = [];
    for (let c = best; c >= 0; c = from[c]) pts.push({ x: a.x + (c % N - HALF) * CELL, y: lev[c], z: a.z + (((c / N) | 0) - HALF) * CELL });
    return { found: !!found, end: found, pts: pts.reverse(), big: n >= cap };
  }
  // Hemmed in between a table and its bench (such a search from `s` has just gone nowhere): over them
  // to the open floor beside, from where there is a way to `b`, or one that leads nearer than `most` metres
  hop(s, b, near, most) {
    const P = G.physics, l = [];
    let o = s;
    const got = (x, z) => { const c = (Math.round((z - o.z) / CELL) + HALF) * N + Math.round((x - o.x) / CELL) + HALF; return seen[c] === stamp && cost[c] < Infinity; }; // (reached by the last search)
    for (const r of [0.9, 1.35, 1.8]) for (let k = 0; k < 12; k++) {
      const x = s.x + Math.sin(k * Math.PI / 6) * r, z = s.z + Math.cos(k * Math.PI / 6) * r, y = P.groundAt(x, z, s.y + 0.5, 0.05);
      if (Math.abs(y - s.y) < 0.5 && !got(x, z) && this.open(x, y, z) && P.lineOfSight(s.x, s.y + 1.4, s.z, x, s.y + 1.4, z)) l.push({ x, y, z, d: r + Math.hypot(b.x - x, b.z - z), path: true });
    }
    l.sort((p, q) => p.d - q.d);
    let left = 2, best = null;
    for (const q of l) {
      if (o !== s && got(q.x, q.z)) continue;
      const g = this.grid(o = q, [b], near, 1200);
      if (!g) break;
      const e = g.pts[g.pts.length - 1], r = Math.hypot(e.x - b.x, e.z - b.z);
      if (g.found || r < most) { best = [q, g.pts]; most = r; }
      if (g.found || !--left) break;
    }
    return best && [best[0], ...this.pull(best[1])];
  }
  // only the corners of such a way
  pull(pts) {
    const out = [];
    for (let i = 0; i < pts.length - 1;) {
      let j = Math.min(pts.length - 1, i + 64);
      while (j > i + 1 && !this.clear(pts[i], pts[j])) j = i + Math.max(1, (j - i) >> 1);
      out.push(pts[j]); i = j;
    }
    return out;
  }

  // the points that hang together: the greatest part of the graph
  get net() {
    if (this._net) return this._net;
    const nav = G.world.nav, part = new Int32Array(nav.nodes.length).fill(-1), size = [];
    for (const n of nav.nodes) {
      if (part[n.id] >= 0) continue;
      const k = size.length, todo = [n.id];
      part[n.id] = k; size.push(0);
      while (todo.length) { const i = todo.pop(); size[k]++; for (const j of nav.adj[i]) if (part[j] < 0) { part[j] = k; todo.push(j); } }
    }
    const main = size.indexOf(Math.max(...size)), cars = this.cars;
    this._net = nav.nodes.filter((n) => part[n.id] === main);
    this.cars = [];
    for (const n of this._net) n.shut = !this.open(n.x, G.physics.groundAt(n.x, n.z, n.y + 0.5, 0.05), n.z); // (in among the desks: whoever walks to a seat goes through them, whoever runs does not get there)
    this.cars = cars;
    return this._net;
  }
  // of them those nearest to a place, and first the ones that can be walked to from there
  doors(a, k = 7) {
    const l = [];
    for (const n of this.net) {
      const dy = Math.abs(n.y - a.y);
      if (dy > 1.8 || n.shut) continue;
      const d = (n.x - a.x) ** 2 + (n.z - a.z) ** 2 + dy * dy * 4;
      if (l.length === k && d >= l[k - 1].d) continue;
      let i = l.length < k ? l.length : k - 1;
      while (i && l[i - 1].d > d) { l[i] = l[i - 1]; i--; }
      l[i] = { d, n };
    }
    const ok = l.find((q) => this.clear(a, q.n));
    return { node: (ok || l[0] || { n: null }).n, ok: !!ok, all: l.map((q) => q.n) };
  }
  // the nearest one in the same room, with nothing in between above the desks
  inSight(a) {
    let best = null, bd = 12;
    for (const n of this.net) { const d = Math.hypot(n.x - a.x, n.z - a.z); if (d < bd && Math.abs(n.y - a.y) < 1 && G.physics.lineOfSight(a.x, a.y + 1.6, a.z, n.x, n.y + 1.6, n.z)) { bd = d; best = n; } }
    return best;
  }

  // The way to `b`: { pts, i, straight, ... }. Points with `path` are on the graph: from one of
  // them to the next one walks without looking (the stairs, the doors). Null: a long search has come
  // to nothing, and the rest is worked out in the next frame (n.part: how far it got).
  plan(n, b, near) {
    const a = n.pos, d = Math.hypot(b.x - a.x, b.z - a.z), dy = Math.abs(b.y - a.y), P = G.physics;
    const way = { pts: [], i: 0, straight: false, t: 0.9 + Math.random() * 0.4, bx: b.x, by: b.y, bz: b.z, on: false };
    // (somebody at a desk stands inside its chair: from beside it)
    const s = { x: a.x, y: a.y, z: a.z };
    if (P.resolveCircle(s, R + 0.02, a.y + KNEE, a.y + KNEE + TALL, 5)) s.y = P.groundAt(s.x, s.z, a.y + 0.5, 0.05);
    let part = n.part && n.part.b === b && G.time - n.part.t < 0.5 ? n.part.g : null;
    n.part = null;
    const no = this.none, wedged = n.wedge > 1; // (`none`: where somebody has just looked far and wide for a way like that; the others there need not)
    if (!part && d < 24 && dy < 2.4 && !wedged && G.time > (n.wayGrid || 0) && !(no && G.time - no.t < 2.5 && Math.hypot(no.ax - s.x, no.az - s.z) < 5 && Math.hypot(no.bx - b.x, no.bz - b.z) < 2.5)) {
      const g = this.grid(s, [b], near);
      if (g && g.found) { way.pts = this.pull(g.pts); way.sure = true; return way; }
      const close = d < 3 && dy < 0.6 && this.beside(n, b); // right behind a table or a bench
      if (close) { way.pts = [{ ...close, path: true }]; way.over = true; return way; }
      const e = g && g.pts[g.pts.length - 1], left = e ? Math.hypot(e.x - b.x, e.z - b.z) : Infinity;
      if (g && !g.big) {
        const hop = this.hop(s, b, near, left - 0.5);
        if (hop) { way.pts = hop; way.over = true; return way; }
        if (d < 4 && dy < 0.6 && P.lineOfSight(a.x, a.y + 1.4, a.z, b.x, b.y + 1.4, b.z)) { way.pts = this.pull(g.pts); return way; }
      }
      if (left < 1.2 && Math.abs(e.y - b.y) < 0.6) { way.pts = this.pull(g.pts); way.sure = true; return way; } // (`b` is in among the furniture: right up to it)
      part = g; n.wayGrid = G.time + 2.5; // (do not try again at once)
      if (g && g.big) { this.none = { t: G.time, ax: s.x, az: s.z, bx: b.x, bz: b.z }; n.part = { g, b, t: G.time }; return null; }
    }
    const nav = G.world.nav, A = this.doors(s), B = this.doors({ x: b.x, y: P.groundAt(b.x, b.z, b.y + 0.5), z: b.z });
    let lead = null;
    if (!A.ok || wedged) {
      const g = wedged ? null : this.grid(s, A.all, 0.6, 1500); // round the desks to the nearest door
      if (g && g.found) { lead = this.pull(g.pts); A.node = g.end; }
      else { const q = this.inSight(s); if (q) { A.node = q; way.over = true; n.segFrom = a.clone(); } } // hemmed in: past the furniture, like those who walk to their seats
    }
    const ids = A.node && B.node && nav.path(A.node.id, B.node.id);
    if (!ids) { way.over = false; way.pts = part ? this.pull(part.pts) : []; return way; }
    const pts = ids.map((i) => { const q = nav.nodes[i]; return { x: q.x, y: q.y, z: q.z, path: true }; });
    if (lead) pts.unshift(...lead);
    else if (!way.over) { // straight to the farthest of the next few points that can be reached
      let k = Math.min(pts.length - 1, 8);
      while (k >= 0 && !this.clear(s, pts[k])) k--;
      if (k > 0) pts.splice(0, k);
    }
    if (B.ok) pts.push({ x: b.x, y: b.y, z: b.z });
    way.pts = pts;
    if (!B.ok && part && ids.length < 3) { way.pts = this.pull(part.pts); way.over = false; } // (nearer than that the paths do not go)
    return way;
  }

  // One step of the run towards `tgt` ({x, y, z}), stopping `hold` metres from it. Returns the pace.
  // lead: {x, z}, how fast the target moves (whoever is chasing cuts the corner)
  go(n, tgt, speed, dt, { hold = 0, near = 0.7, lead = null } = {}) {
    if (n.leap) return this.leap(n, dt);
    const a = n.pos, dx = tgt.x - a.x, dz = tgt.z - a.z, d = Math.hypot(dx, dz);
    let w = n.way;
    n.wayT = (n.wayT || 0) - dt;
    if (!w || w.owner !== tgt) { n.way = w = null; n.wayT = 0; }
    if (n.wayT <= 0) { // is it open all the way?
      n.wayT = 0.18 + Math.random() * 0.1;
      let aim = null;
      if (d < 45 && !(n.wayJam > G.time)) {
        this.around(a, tgt);
        // (whoever is chasing somebody who runs across their path cuts the corner)
        const k = lead && d > 2.5 && Math.hypot(lead.x, lead.z) > 1 ? clamp(d / (speed + 2), 0, 0.9) * 0.75 : 0;
        if (k && this.clear(a, { x: tgt.x + lead.x * k, y: null, z: tgt.z + lead.z * k })) aim = [lead.x * k, lead.z * k];
        else if (this.clear(a, tgt)) aim = [0, 0];
      }
      if (aim) n.way = w = { straight: true, ox: aim[0], oz: aim[1], owner: tgt };
      else if (w && w.straight) n.way = w = null;
    }
    if (w && w.straight) {
      if (d <= hold) { n.heading = dampAngle(n.heading, Math.atan2(dx, dz), 12, dt); n.wayStuck = 0; return 0; }
      const ux = dx + w.ox, uz = dz + w.oz, l = Math.hypot(ux, uz) || 1;
      return this.free(n, ux / l, uz / l, Math.min(speed * dt, hold ? d - hold : l), speed, dt);
    }
    if (w && !(w.over && !w.i)) {
      const m = Math.hypot(tgt.x - w.bx, tgt.z - w.bz);
      w.t -= dt;
      if ((w.t <= 0 && !(w.sure && m < 0.5 && w.t > -8 && w.pts[w.i])) || m > 1.6 + d * 0.12 || Math.abs(tgt.y - w.by) > 1.5) w.old = true; // (`sure`: it leads all the way there, and there is where it was)
    }
    // (one of all the runners works out a way in one frame: the others go on by the old one)
    if ((!w || w.old) && this.busyAt !== G.time) {
      this.busyAt = G.time;
      this.around(a, tgt);
      const q = this.plan(n, tgt, near);
      if (q) { n.way = w = q; w.owner = tgt; }
    }
    if (!w) return this.free(n, dx / (d || 1), dz / (d || 1), Math.min(speed * 0.5 * dt, d), speed * 0.5, dt, true);
    const q = w.pts[w.i];
    if (!q) { // as near as one gets: over the table or the bench in between, if they stand right behind it
      if (d < 3 && d > hold + 0.35 && Math.abs(tgt.y - a.y) < 0.6 && !(n.leapT > G.time)) { n.leapT = G.time + 0.6 + Math.random() * 0.5; const to = this.beside(n, tgt); if (to) return this.leap(n, dt, to); }
      n.heading = dampAngle(n.heading, Math.atan2(dx, dz), 8, dt); return 0;
    }
    const prev = w.pts[w.i - 1];
    if (w.over && !w.i && Math.hypot(q.x - a.x, q.z - a.z) < 2.2) { w.i++; w.on = !!(w.pts[1] && w.pts[1].path); return this.leap(n, dt, q); }
    if (q.path && ((prev && prev.path && w.on) || (w.over && !w.i))) { // along the graph
      n.standing = false;
      const left = this.npcs.by.walk(n, q, speed, dt); // (not through a vehicle that stands on it)
      if (n.standing) return 0;
      if (left < 0.3) { n.segFrom = a.clone(); w.i++; w.on = true; n.wedge = 0; this.skip(n, w); }
      return speed;
    }
    const ex = q.x - a.x, ez = q.z - a.z, l = Math.hypot(ex, ez);
    if (l < 0.32) { w.i++; w.on = !!q.path; n.segFrom = a.clone(); if (q.path) this.skip(n, w); return speed; }
    return this.free(n, ex / l, ez / l, Math.min(speed * dt, l), speed, dt);
  }
  // a free place right beside `b` that `n` gets to with one leap
  beside(n, b) {
    const a = n.pos, P = G.physics;
    let best = null, bd = 2.8;
    for (const r of [0.7, 0.95]) for (let k = 0; k < 12; k++) {
      const x = b.x + Math.sin(k * Math.PI / 6) * r, z = b.z + Math.cos(k * Math.PI / 6) * r, y = P.groundAt(x, z, b.y + 0.5, 0.05), d = Math.hypot(x - a.x, z - a.z) + r;
      if (d >= bd || Math.abs(y - b.y) > 0.5 || !this.open(x, y, z) || !P.lineOfSight(a.x, a.y + 1.4, a.z, x, a.y + 1.4, z)) continue;
      if (this.npcs.list.some((o) => o !== n && o.present && o.state !== 'fall' && Math.abs(o.pos.x - x) < 0.45 && Math.abs(o.pos.z - z) < 0.45 && Math.abs(o.pos.y - y) < 1)) continue;
      bd = d; best = { x, y, z };
    }
    return best;
  }
  // over a table, a bench: a leap to the point `to`, one step at a time
  leap(n, dt, to = null) {
    if (to) { const d = Math.hypot(to.x - n.pos.x, to.z - n.pos.z); n.leap = { x: n.pos.x, y: n.pos.y, z: n.pos.z, to, d, u: 0, sec: clamp(d / 3.4, 0.34, 0.62) }; n.model.set('air', true); }
    const l = n.leap, q = l.to;
    l.u = Math.min(1, l.u + dt / l.sec); l.at = G.time;
    n.pos.set(l.x + (q.x - l.x) * l.u, l.y + (q.y - l.y) * l.u + 2.4 * l.u * (1 - l.u), l.z + (q.z - l.z) * l.u);
    n.heading = dampAngle(n.heading, Math.atan2(q.x - l.x, q.z - l.z), 14, dt);
    n.model.airV = 1 - 2 * l.u;
    if (l.u >= 1) this.land(n);
    return l.d / l.sec;
  }
  land(n) { const l = n.leap; n.leap = null; n.model.set('air', false); if (l.u >= 1) { n.model.landDip = 1; n.model.landAmt = 0.6; } n.segFrom = n.pos.clone(); n.gx = null; n.wayT = 0; }
  // cut the corner to a point further on
  skip(n, w) {
    for (let k = Math.min(w.pts.length - 1, w.i + 4); k > w.i; k--) if (this.clear(n.pos, w.pts[k])) { w.i = k; w.on = false; return; }
  }
  // over open ground: slides along what it touches; stuck, the way is worked out anew
  free(n, ux, uz, st, speed, dt, wait = false) {
    const x0 = n.pos.x, z0 = n.pos.z;
    n.pos.x += ux * st; n.pos.z += uz * st;
    G.physics.resolveCircle(n.pos, 0.28, n.pos.y + KNEE, n.pos.y + KNEE + TALL);
    this.npcs.settle(n, n.pos.y, dt);
    n.heading = dampAngle(n.heading, Math.atan2(ux, uz), 12, dt);
    const got = Math.hypot(n.pos.x - x0, n.pos.z - z0);
    n.wayStuck = !wait && st > speed * dt * 0.6 && got < st * 0.4 ? (n.wayStuck || 0) + dt : 0;
    if (n.wayStuck > 0.25) {
      n.wayStuck = 0; n.wayJam = G.time + 1.2; n.way = null; n.wayGrid = 0; this.none = null;
      const j = n.jamAt; n.wedge = j && G.time - j.t < 2.5 && Math.hypot(j.x - n.pos.x, j.z - n.pos.z) < 0.4 ? (n.wedge || 0) + 1 : 0; // (again and again in the same place)
      n.jamAt = { t: G.time, x: n.pos.x, z: n.pos.z };
    }
    return st > 1e-4 ? st / dt : 0;
  }

  // Running away from `p`: the way that leads off and is open for a few metres, not into a wall
  away(n, p, dt) {
    n.awayT = (n.awayT || 0) - dt;
    if (n.awayT <= 0 || !n.awayTo) {
      n.awayT = 0.35 + Math.random() * 0.2;
      this.around(n.pos, n.pos);
      const base = Math.atan2(n.pos.x - p.x, n.pos.z - p.z), old = n.awayTo;
      let best = -Infinity;
      for (const k of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1]) {
        const ux = Math.sin(base + k), uz = Math.cos(base + k), r = Math.min(5, this.reach(n.pos, { x: n.pos.x + ux * 5, y: null, z: n.pos.z + uz * 5 }, 0.46));
        const s = r / 5 + Math.cos(k) * 0.55 + (old ? (ux * old[0] + uz * old[1]) * 0.2 : 0);
        if (s > best) { best = s; n.awayTo = [ux, uz]; }
      }
    }
    return n.awayTo;
  }
}
