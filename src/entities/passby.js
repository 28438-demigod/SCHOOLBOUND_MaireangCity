// People on foot and vehicles that stand about (user: they used to walk straight through them): whoever
// walks along goes round one that is in the way, by the runners' grid (runner.js); if it shuts the way
// altogether they take another path, or wait in front of it and say so. Nobody ever stands in one.
import { G } from '../core/game.js';
import { dampAngle } from '../core/util.js';

const WORDS = ['ใครมาจอดขวางทางนิ', 'เดินไม่ได้เลย ถอยรถหน่อยต้า', 'จอดพันนี้ใครอิผ่านได้'];
const PUSHED = new Set(['walk', 'idle', 'pause', 'wait', 'follow', 'chase', 'brawl', 'flee']);

export class PassBy {
  constructor(npcs) { this.npcs = npcs; this.list = []; this.busy = -1; this.saidT = 0; }

  // once a frame: what is solid (whatever comes faster knocks them over: npc.js hitAt)
  frame() {
    this.list.length = 0;
    for (const v of G.vehicles ? G.vehicles.list : []) if (!v.tum && Math.abs(v.speed) < 2.5) this.list.push({ v, x: v.pos.x, y: v.pos.y, z: v.pos.z, c: Math.cos(v.heading), s: Math.sin(v.heading), hx: v.spec.half, hz: v.spec.nose, big: v.spec.nose > 1.2 });
  }
  // The first one on the straight line from a to b (`most` metres of it at the most), { b: which, on, off:
  // where the line goes in and comes out, in metres }. m: room to be kept beside it
  cross(a, b, m = 0.24, most = 5) {
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1e-6, ux = dx / d, uz = dz / d, L = Math.min(d, most);
    let best = null;
    for (const q of this.list) {
      const ox = a.x - q.x, oz = a.z - q.z;
      if (Math.abs(ox) > L + 4.2 || Math.abs(oz) > L + 4.2 || Math.abs(a.y - q.y) > 1.6) continue;
      const e = q.big ? m : m * 0.7, px = ox * q.c - oz * q.s, pz = ox * q.s + oz * q.c, vx = ux * q.c - uz * q.s, vz = ux * q.s + uz * q.c;
      let on = -Infinity, off = Infinity;
      for (const [p, v, h] of [[px, vx, q.hx + e], [pz, vz, q.hz + e]]) {
        if (Math.abs(v) < 1e-6) { if (Math.abs(p) >= h) { on = Infinity; break; } continue; }
        const t0 = (-h - p) / v, t1 = (h - p) / v;
        on = Math.max(on, Math.min(t0, t1)); off = Math.min(off, Math.max(t0, t1));
      }
      if (on >= off || off <= 0 || on >= L || (on <= 0 && off < 0.45)) continue; // (just stepping away from it)
      if (!best || on < best.on) best = { q, on: Math.max(0, on), off, d, ux, uz };
    }
    return best;
  }
  covers(x, y, z, m = 0.2) { return this.list.find((q) => { const dx = x - q.x, dz = z - q.z, e = q.big ? m : m * 0.7; return Math.abs(dx * q.c - dz * q.s) < q.hx + e && Math.abs(dx * q.s + dz * q.c) < q.hz + e && Math.abs(y - q.y) < 1.6; }); }

  // One step towards `t` like Npcs.stepToward, but not through a vehicle. Returns what is left (0 as well
  // when `t` itself is under one and they have come up to it: n.shut then). n.held: seconds they have been waiting.
  walk(n, t, speed, dt) {
    const S = this.npcs, a = n.pos;
    n.shut = false;
    let r = n.round;
    if (r && (r.t -= dt, r.to !== t || r.t < 0 || r.cars.some((q) => Math.abs(q.v.pos.x - q.x) > 0.3 || Math.abs(q.v.pos.z - q.z) > 0.3))) { r = n.round = null; n.segFrom = a.clone(); }
    if (r) {
      const q = r.pts[r.i];
      if (S.stepToward(n, q.x, q.y, q.z, speed, dt) < 0.12) { n.segFrom = a.clone(); if (++r.i >= r.pts.length) n.round = null; }
      return Infinity;
    }
    const x = n.ghost > G.time ? null : this.cross(a, t);
    if (!x) { n.held = 0; return S.stepToward(n, t.x, t.y, t.z, speed, dt); }
    if (x.off >= x.d) { // it stands right on the spot
      if (x.on < 0.12) { n.shut = true; return 0; }
      S.stepToward(n, a.x + x.ux * x.on, a.y, a.z + x.uz * x.on, speed, dt);
      return Infinity;
    }
    n.held = n.held || 0;
    if (!(n.askT > G.time) && this.busy !== G.time) {
      this.busy = G.time;
      const R = S.runner, was = R.cars, cars = this.list.filter((q) => Math.abs(q.x - a.x) < 14 && Math.abs(q.z - a.z) < 14), ends = [];
      R.cars = cars.map((q) => ({ x: q.x, y: q.y, z: q.z, c: q.c, s: q.s, hx: q.hx + (q.big ? 0.32 : 0.24), hz: q.hz + (q.big ? 0.32 : 0.24) }));
      for (const k of [0.7, 1.5, 2.6, 4]) { const l = x.off + k; if (l > x.d) break; const ex = a.x + x.ux * l, ez = a.z + x.uz * l, y = G.physics.groundAt(ex, ez, a.y + 0.6); if (R.open(ex, y, ez)) ends.push({ x: ex, y, z: ez }); }
      if (x.d < 20) ends.push(t);
      const g = ends.length ? R.grid({ x: a.x, y: a.y, z: a.z }, ends, 0.5, 1800) : null;
      if (g && g.found) { n.round = { to: t, pts: R.pull(g.pts), i: 0, t: 12, cars }; if (!n.round.pts.length) n.round = null; n.held = 0; n.segFrom = a.clone(); }
      else { n.askT = G.time + 1.4 + Math.random() * 0.6; n.tries = n.held ? (n.tries || 0) + 1 : 1; }
      R.cars = was;
      if (n.round) return Infinity;
      if (n.tries > 1 && n.state === 'walk' && n.path) this.other(n, cars);
      if (n.tries > 1 && a.distanceTo(G.player.pos) > 60) { n.ghost = G.time + 6; n.tries = 0; } // (far off, where nobody sees it: on they go)
    }
    // up to it, and wait
    n.held += dt;
    if (x.on > 0.5) { S.stepToward(n, a.x + x.ux * (x.on - 0.4), a.y, a.z + x.uz * (x.on - 0.4), speed, dt); return Infinity; }
    n.heading = dampAngle(n.heading, Math.atan2(x.ux, x.uz), 6, dt); n.standing = true;
    if (n.held > 1.5 && G.time > this.saidT && n.def.type !== 'dog' && a.distanceTo(G.player.pos) < 16) { this.saidT = G.time + 9; n.say(WORDS[Math.floor(Math.random() * WORDS.length)], 2.6); }
    return Infinity;
  }
  // another way there, not past these
  other(n, cars) {
    const nav = G.world.nav, all = this.list, from = n.pathI > 0 ? n.path[n.pathI - 1] : this.npcs.nodeAt(n), to = n.target && n.target.node;
    if (from == null || to == null) return;
    this.list = cars;
    const p = nav.path(from, to, (a, b) => !!this.cross(a, b, 0.1, 99));
    this.list = all;
    const long = (l) => l.reduce((m, k, i) => m + (i ? Math.hypot(nav.nodes[k].x - nav.nodes[l[i - 1]].x, nav.nodes[k].z - nav.nodes[l[i - 1]].z) : 0), 0);
    // (not all round the hill: rather wait)
    if (p && p.length > 1 && long(p) < long(n.path.slice(Math.max(0, n.pathI - 1))) + 60) {
      n.path = p; n.pathI = 0; n.segFrom = n.pos.clone(); n.tries = 0; n.held = 0; }
  }

  // out of any that they are in: it was driven up to them, or they were pushed against it
  push(n, dt) {
    if (!PUSHED.has(n.state) || n.grip || n.leap || n.scripted || n.ghost > G.time) return;
    const own = G.player.vehicle, after = n.state === 'chase' || n.state === 'brawl';
    for (const q of this.list) {
      const dx = n.pos.x - q.x, dz = n.pos.z - q.z;
      if (Math.abs(dx) > 4 || Math.abs(dz) > 4 || Math.abs(n.pos.y - q.y) > 1.5 || (after && q.v === own)) continue;
      const e = q.big ? 0.2 : 0.1, lx = dx * q.c - dz * q.s, lz = dx * q.s + dz * q.c, ix = q.hx + e - Math.abs(lx), iz = q.hz + e - Math.abs(lz);
      if (ix <= 0 || iz <= 0) continue;
      const sx = ix < iz ? (lx < 0 ? -ix : ix) : 0, sz = ix < iz ? 0 : lz < 0 ? -iz : iz;
      if (n.state === 'idle' && !n.shoved) n.shoved = { x: n.pos.x, y: n.pos.y, z: n.pos.z, key: n.goalKey };
      n.pos.x += sx * q.c + sz * q.s; n.pos.z += -sx * q.s + sz * q.c;
      G.physics.resolveCircle(n.pos, 0.25, n.pos.y + 0.45, n.pos.y + 1.7);
      if (n.state === 'walk') this.npcs.settle(n, n.pos.y, dt);
      if (q.v === own && Math.abs(q.v.speed) > 0.5 && G.time - (n.nudgeT ?? -99) > 5) { n.nudgeT = G.time; n.sayRandom('scared'); }
    }
  }
  // back to where they stood before that, once the place is free
  back(n, dt) {
    const q = n.shoved;
    if (q.key !== n.goalKey) { n.shoved = null; return 0; }
    if (this.covers(q.x, q.y, q.z)) return 0;
    if (!n.pose && Math.hypot(q.x - n.pos.x, q.z - n.pos.z) > 0.06 && this.walk(n, q, 1.3, dt) > 0.05) return n.standing ? 0 : 1.3;
    n.pos.set(q.x, q.y, q.z); n.shoved = null; n.gx = q.x; n.gz = q.z;
    return 0;
  }
}
