// Real ground heights. The campus sits on a gentle slope that falls from the
// plaza (y = 0) towards the road and the east, with the laterite hill (the
// quarry seen behind the sports field) rising ~30 m to the west.
//
// Heights come from a public 30 m elevation model (see dem_data.js), smoothed
// and then shaped for play: building pads are levelled, the road gets a level
// cross-section, and embankments feather between them.
import * as THREE from 'three';
import { DEM, BARE } from './dem_data.js';
import { WAY } from './dem_way.js';
import { Way, wideNat } from './way.js';

function unb64(s) {
  const bin = atob(s);
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const cr = (p0, p1, p2, p3, t) => p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));

// Extent of the rendered ground (matches the old flat ground plane).
export const GROUND = { x0: -710, x1: 890, z0: -810, z1: 810 };
const CACHE = { x0: -420, x1: 620, z0: -420, z1: 470, step: 2 };

// Nearest-point queries against a polyline (bucketed segments).
function lineIndex(pts, R, B = 32) {
  const segs = [];
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const L = Math.hypot(bx - ax, bz - az);
    segs.push({ ax, az, dx: bx - ax, dz: bz - az, L, s0: acc });
    acc += L;
  }
  const buckets = new Map();
  segs.forEach((sg, i) => {
    const x0 = Math.min(sg.ax, sg.ax + sg.dx) - R, x1 = Math.max(sg.ax, sg.ax + sg.dx) + R;
    const z0 = Math.min(sg.az, sg.az + sg.dz) - R, z1 = Math.max(sg.az, sg.az + sg.dz) + R;
    for (let bx = Math.floor(x0 / B); bx <= Math.floor(x1 / B); bx++) for (let bz = Math.floor(z0 / B); bz <= Math.floor(z1 / B); bz++) {
      const k = bx + ',' + bz;
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(i);
    }
  });
  return {
    segs, len: acc,
    query(x, z) {
      const list = buckets.get(Math.floor(x / B) + ',' + Math.floor(z / B));
      if (!list) return null;
      let best = null, bd = Infinity;
      for (const i of list) {
        const sg = segs[i];
        let t = ((x - sg.ax) * sg.dx + (z - sg.az) * sg.dz) / (sg.L * sg.L);
        t = Math.max(0, Math.min(1, t));
        const d = Math.hypot(x - sg.ax - sg.dx * t, z - sg.az - sg.dz * t);
        if (d < bd) { bd = d; best = sg.s0 + sg.L * t; }
      }
      return { d: bd, s: best };
    }
  };
}

export class Terrain {
  constructor() {
    const i16 = new Int16Array(unb64(DEM.data).buffer);
    this.g = new Float32Array(i16.length);
    for (let i = 0; i < i16.length; i++) this.g[i] = i16[i] / 10;
    this.bareData = unb64(BARE.data);
    this.pads = []; this.lanes = [];
    this.road = null;
    this.cache = null;
  }

  // ------------------------------------------------- natural ground ------
  natRaw(x, z) {
    const { x0, z0, step, nx, nz } = DEM;
    const fx = (x - x0) / step, fz = (z - z0) / step;
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    const g = this.g;
    const at = (i, j) => g[Math.min(nz - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))];
    const row = (j) => cr(at(ix - 1, j), at(ix, j), at(ix + 1, j), at(ix + 2, j), tx);
    return cr(row(iz - 1), row(iz), row(iz + 1), row(iz + 2), tz);
  }
  // natural height, eased to 0 at the edge of the ground mesh so it meets the horizon hills
  nat(x, z) {
    const e = Math.min(x - GROUND.x0, GROUND.x1 - x, z - GROUND.z0, GROUND.z1 - z), a = sstep(200, 360, x), b = 1 - sstep(-160, 0, z); // (a, b: to the north and to the east the land goes on, round the road to ทานพอ: way.js)
    if (a > 0 && (x > GROUND.x1 - 120 || z < GROUND.z0 + 120)) {
      const k = Math.min(1, Math.max(0, (Math.min(GROUND.x1 - x, z - GROUND.z0)) / 120)), w = wideNat(x, z), out = Math.min(WAY.x0 + (WAY.nx - 1) * WAY.step - x, z - WAY.z0);
      return (k > 0 ? w + (this.natRaw(x, z) - w) * k : w) * Math.min(x > GROUND.x1 - 160 ? Math.max(b, sstep(0, 160, GROUND.x1 - x)) : 1, z < GROUND.z0 + 160 ? Math.max(a, sstep(0, 160, z - GROUND.z0)) : 1) * sstep(0, 160, out);
    }
    return this.natRaw(x, z) * sstep(0, 160, e) + this.bias(x, z);
  }
  // The 30 m model smooths the school's hill away: players who know the place
  // say the gate and main road sit well below the campus, which stands on a
  // hill. A valley along the road (deepest at the road, fading out ~60 m away,
  // only along the school frontage) puts that climb back.
  setValley(pts, drop, r0, r1, xw) {
    this.valley = { idx: lineIndex(pts, r1), drop, r0, r1, xw };
  }
  bias(x, z) {
    const v = this.valley;
    if (!v) return 0;
    const [a, b, c, d] = v.xw;
    const wx = sstep(a, b, x) * (1 - sstep(c, d, x));
    if (wx <= 0) return 0;
    const q = v.idx.query(x, z);
    if (!q) return 0;
    return -v.drop * wx * (1 - sstep(v.r0, v.r1, q.d));
  }
  // 0..1 bare laterite (from the satellite image of the quarry)
  bare(x, z) {
    const { x0, z0, step, nx, nz } = BARE;
    const fx = (x - x0) / step - 0.5, fz = (z - z0) / step - 0.5;
    if (fx < 0 || fz < 0 || fx >= nx - 1 || fz >= nz - 1) return 0;
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz, d = this.bareData;
    const a = d[iz * nx + ix], b = d[iz * nx + ix + 1], c = d[(iz + 1) * nx + ix], e = d[(iz + 1) * nx + ix + 1];
    return ((a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + e * tx) * tz) / 255;
  }

  // ---------------------------------------------------------- shaping ----
  // A level pad (rectangle in a rotated frame). h = null → mean natural height.
  addPad(p) {
    const pad = { rot: 0, f: 10, ...p };
    pad.c = Math.cos(pad.rot); pad.s = Math.sin(pad.rot);
    if (pad.h == null) {
      let sum = 0, n = 0;
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        const lx = pad.hx * i / 2, lz = pad.hz * j / 2;
        sum += this.withRoad(pad.x + lx * pad.c + lz * pad.s, pad.z - lx * pad.s + lz * pad.c); n++;
      }
      pad.h = Math.round(sum / n * 20) / 20;
    }
    this.pads.push(pad);
    return pad;
  }
  // A pad with h1 is a ramp: h at its local -z end, h1 at its +z end.
  padTarget(p, x, z) {
    if (p.h1 == null) return p.h;
    const lz = (x - p.x) * p.s + (z - p.z) * p.c;
    const t = Math.max(0, Math.min(1, (lz + p.hz) / (2 * p.hz)));
    return p.h + (p.h1 - p.h) * t;
  }
  padDist(p, x, z) {
    const dx = x - p.x, dz = z - p.z;
    const lx = dx * p.c - dz * p.s, lz = dx * p.s + dz * p.c;
    if (p.capsule) {
      // stadium shape: a segment of half-length hx - hz, rounded with radius hz
      const ox = Math.max(0, Math.abs(lx) - (p.hx - p.hz));
      return Math.max(0, Math.hypot(ox, lz) - p.hz);
    }
    const ox = Math.max(0, Math.abs(lx) - p.hx), oz = Math.max(0, Math.abs(lz) - p.hz);
    return ox === 0 && oz === 0 ? 0 : Math.hypot(ox, oz);
  }

  // Road: level across, follows the smoothed natural profile along its length.
  setRoad(pts, halfW = 5.5, feather = 9) {
    const idx = lineIndex(pts, halfW + feather);
    const { segs, len: acc } = idx;
    const n = Math.ceil(acc / 4) + 1, prof = new Float32Array(n);
    let si = 0;
    for (let k = 0; k < n; k++) {
      const s = Math.min(acc, k * 4);
      while (si < segs.length - 1 && segs[si].s0 + segs[si].L < s) si++;
      const sg = segs[si], t = (s - sg.s0) / sg.L;
      prof[k] = this.nat(sg.ax + sg.dx * t, sg.az + sg.dz * t);
    }
    // smooth the profile (two box passes of ±24 m)
    for (let pass = 0; pass < 2; pass++) {
      const src = prof.slice();
      for (let k = 0; k < n; k++) {
        let s = 0, c = 0;
        for (let j = -6; j <= 6; j++) { const q = k + j; if (q >= 0 && q < n) { s += src[q]; c++; } }
        prof[k] = s / c;
      }
    }
    this.road = { idx, prof, halfW, feather, len: acc };
  }
  // A small road or a track: like the road, but laid over whatever the ground has been shaped
  // into so far (call it after the pads).
  addLane(pts, halfW = 2, feather = 3) {
    const idx = lineIndex(pts, halfW + feather), n = Math.ceil(idx.len / 2) + 1;
    let prof = new Float32Array(n), si = 0;
    for (let k = 0; k < n; k++) {
      const s = Math.min(idx.len, k * 2);
      while (si < idx.segs.length - 1 && idx.segs[si].s0 + idx.segs[si].L < s) si++;
      const sg = idx.segs[si], t = (s - sg.s0) / sg.L;
      prof[k] = this.compute(sg.ax + sg.dx * t, sg.az + sg.dz * t);
    }
    for (let pass = 0; pass < 2; pass++) prof = prof.map((_, k, a) => { const r = Math.min(4, k, n - 1 - k); let s = 0; for (let j = -r; j <= r; j++) s += a[k + j]; return s / (2 * r + 1); }); // (both ends stay as they are)
    this.lanes.push({ idx, prof, halfW, feather });
  }
  roadQuery(x, z) {
    return this.road ? this.road.idx.query(x, z) : null;
  }
  roadH(s) {
    const r = this.road, f = Math.max(0, Math.min(r.prof.length - 1.001, s / 4)), i = Math.floor(f), t = f - i;
    return r.prof[i] * (1 - t) + r.prof[i + 1] * t;
  }
  withRoad(x, z) {
    let y = this.nat(x, z);
    const q = this.roadQuery(x, z);
    if (q) {
      const r = this.road;
      const w = 1 - sstep(r.halfW, r.halfW + r.feather, q.d);
      if (w > 0) y += (this.roadH(q.s) - y) * w;
    }
    return y;
  }
  compute(x, z) {
    let y = this.withRoad(x, z);
    for (const p of this.pads) {
      const d = this.padDist(p, x, z);
      if (d >= p.f) continue;
      const w = 1 - sstep(0, p.f, d);
      y += (this.padTarget(p, x, z) - y) * w;
    }
    for (const l of this.lanes) {
      const q = l.idx.query(x, z), w = q ? 1 - sstep(l.halfW, l.halfW + l.feather, q.d) : 0;
      if (w > 0) { const f = Math.min(l.prof.length - 1.001, q.s / 2), i = Math.floor(f); y += (l.prof[i] * (1 - f + i) + l.prof[i + 1] * (f - i) - y) * w; }
    }
    // the carriageway itself always stays level across, even where a pad
    // (the raised campus, the sunken track) comes right up to it: the ground
    // then breaks into a short cut bank at the road edge
    const q = this.roadQuery(x, z);
    if (q) {
      const r = this.road, w = 1 - sstep(r.halfW + 0.3, r.halfW + 2.5, q.d);
      if (w > 0) y += (this.roadH(q.s) - y) * w;
    }
    return y;
  }

  // Bake the shaped ground into a 2 m grid (fast lookups + a GPU texture).
  finalize() {
    const { x0, x1, z0, z1, step } = CACHE;
    const nx = Math.round((x1 - x0) / step) + 1, nz = Math.round((z1 - z0) / step) + 1;
    const c = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) c[j * nx + i] = this.compute(x0 + i * step, z0 + j * step);
    this.cache = { x0, z0, step, nx, nz, data: c };
    this.way = new Way((x, z) => this.h(x, z), (x, z) => this.nat(x, z));
    return this;
  }

  // Final ground height at (x, z).
  h(x, z) {
    if (this.way) { const y = this.way.h(x, z); if (y !== null) return y; }
    return this.base(x, z);
  }
  // the same without the road to ทานพอ
  base(x, z) {
    const C = this.cache;
    if (!C) return this.compute(x, z);
    const fx = (x - C.x0) / C.step, fz = (z - C.z0) / C.step;
    if (fx < 0 || fz < 0 || fx >= C.nx - 1 || fz >= C.nz - 1) return this.nat(x, z);
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz, d = C.data, n = C.nx;
    // the same two triangles per cell that the ground mesh draws, so feet and
    // wheels stand exactly on the surface you see
    const b = d[iz * n + ix + 1], cc = d[(iz + 1) * n + ix];
    if (tx + tz <= 1) { const a = d[iz * n + ix]; return a + tx * (b - a) + tz * (cc - a); }
    const e = d[(iz + 1) * n + ix + 1];
    return e + (1 - tx) * (cc - e) + (1 - tz) * (b - e);
  }
  slope(x, z) {
    const e = 1.5;
    return Math.hypot(this.h(x + e, z) - this.h(x - e, z), this.h(x, z + e) - this.h(x, z - e)) / (2 * e);
  }

  // Height texture for shaders (height above ground for fake AO etc.).
  texture() {
    if (this._tex) return this._tex;
    const C = this.cache;
    const half = new Uint16Array(C.data.length);
    for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(C.data[i]);
    const t = new THREE.DataTexture(half, C.nx, C.nz, THREE.RedFormat, THREE.HalfFloatType);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.needsUpdate = true;
    this._tex = t;
    this.texRect = new THREE.Vector4(C.x0 - C.step / 2, C.z0 - C.step / 2, 1 / (C.nx * C.step), 1 / (C.nz * C.step));
    return t;
  }

  // Height of the rendered ground mesh (its triangles interpolate between grid
  // points, so on concave slopes it sits above h()). Decals use the higher of
  // the two so the grass never pokes through them.
  surf(x, z) {
    const g = this.meshGrid, y0 = this.h(x, z);
    if (!g) return y0;
    const cell = (v, q) => { // index of the grid line at or before q
      let lo = 0, hi = v.length - 1;
      if (q < v[0] || q >= v[hi]) return -1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (v[m] <= q) lo = m; else hi = m; }
      return lo;
    };
    const i = cell(g.xs, x), j = cell(g.zs, z);
    if (i < 0 || j < 0) return y0;
    const X0 = g.xs[i], X1 = g.xs[i + 1], Z0 = g.zs[j], Z1 = g.zs[j + 1];
    if (X1 - X0 <= CACHE.step && Z1 - Z0 <= CACHE.step) return y0; // drawn exactly as h()
    const fx = (x - X0) / (X1 - X0), fz = (z - Z0) / (Z1 - Z0);
    const yb = this.h(X1, Z0), yc = this.h(X0, Z1);
    let y;
    if (fx + fz <= 1) { const ya = this.h(X0, Z0); y = ya + fx * (yb - ya) + fz * (yc - ya); }
    else { const yd = this.h(X1, Z1); y = yd + (1 - fx) * (yc - yd) + (1 - fz) * (yb - yd); }
    return Math.max(y0, y);
  }

  // Ground mesh. Around the school and the road in front it uses the very same
  // grid as h(), so nobody walks above or below the ground that is drawn;
  // `far` metre cells further out, coarser still towards the horizon.
  buildMesh(material, far = 4, holes = []) {
    const step = CACHE.step;
    const axis = (lo, hi, f0, f1, n0, n1) => {
      const v = [];
      for (let x = n0; x < n1; x += step) v.push(x);
      const out = (from, dir, fineEnd, end) => {
        const w = [];
        let x = from;
        while ((fineEnd - x) * dir > 0) { w.push(x); x += far * dir; }
        while ((end - x) * dir > 0) { w.push(x); x += dir * Math.min(40, Math.max(far, Math.abs(x - fineEnd) * 0.25 + far)); }
        w.push(end);
        return w;
      };
      return [...out(n0, -1, f0, lo).slice(1).reverse(), ...v, ...out(n1, 1, f1, hi)];
    };
    const xs = axis(GROUND.x0, GROUND.x1, -300, 520, -112, 324);
    const zs = axis(GROUND.z0, GROUND.z1, -320, 420, -146, 168);
    this.meshGrid = { xs, zs };
    const nx = xs.length, nz = zs.length, n = nx * nz;
    const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), sp = new Float32Array(n);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = xs[i], z = zs[j], y = this.base(x, z) - (this.way ? this.way.sink(x, z) : 0);
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
      uv[k * 2] = x / 6; uv[k * 2 + 1] = -z / 6;
      // laterite shows on the quarry and on steep cut banks
      const sl = this.slope(x, z);
      sp[k] = this.green && this.green(x, z) ? 0 : Math.min(1, Math.max(this.bare(x, z) * sstep(1.0, 3.5, this.nat(x, z)), sstep(0.42, 0.8, sl)));
    }
    const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
    let q = 0;
    const more = []; // ground round an opening in it (`holes`: a drain with its cover gone), on level ground
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      const o = holes.find((h) => h.x0 < xs[i + 1] && h.x1 > xs[i] && h.z0 < zs[j + 1] && h.z1 > zs[j]);
      if (o) {
        const l = Math.max(xs[i], o.x0), r = Math.min(xs[i + 1], o.x1), y = pos[a * 3 + 1], mixAt = (x, z) => { const u = (x - xs[i]) / (xs[i + 1] - xs[i]), v = (z - zs[j]) / (zs[j + 1] - zs[j]); return (sp[a] * (1 - u) + sp[b] * u) * (1 - v) + (sp[c] * (1 - u) + sp[d] * u) * v; };
        for (const [u0, u1, v0, v1] of [[xs[i], l, zs[j], zs[j + 1]], [r, xs[i + 1], zs[j], zs[j + 1]], [l, r, zs[j], o.z0], [l, r, o.z1, zs[j + 1]]]) if (u1 - u0 > 1e-3 && v1 - v0 > 1e-3) more.push([u0, u1, v0, v1, y, mixAt]);
        for (let k = 0; k < 6; k++) idx[q++] = a;
        continue;
      }
      idx[q++] = a; idx[q++] = c; idx[q++] = b;
      idx[q++] = b; idx[q++] = c; idx[q++] = d;
    }
    const g = new THREE.BufferGeometry(), P = [], U = [], S = [], I = [];
    for (const [u0, u1, v0, v1, y, mixAt] of more) { const k = n + P.length / 3; for (const [x, z] of [[u0, v0], [u1, v0], [u0, v1], [u1, v1]]) { P.push(x, y, z); U.push(x / 6, -z / 6); S.push(mixAt(x, z)); } I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    const join = (a, b) => { if (!b.length) return a; const o = new a.constructor(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
    g.setAttribute('position', new THREE.BufferAttribute(join(pos, P), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(join(uv, U), 2));
    g.setAttribute('splat', new THREE.BufferAttribute(join(sp, S), 1));
    g.setIndex(new THREE.BufferAttribute(join(idx, I), 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material);
    m.receiveShadow = true;
    m.name = 'terrain';
    return m;
  }
}

// The land beyond that, to the north and the east: large squares to look at from the road to ทานพอ
export function wideLand(TR, material, CELL = 40) {
  const X0 = 210, X1 = 2130, Z0 = -1770, Z1 = 30, out = []; // (GROUND's corner lies on a line of them)
  const P = [], U = [], I = [], at = new Map(), v = (x, z) => { const k = x + ',' + z; if (!at.has(k)) { at.set(k, P.length / 3); P.push(x, TR.nat(x, z) - TR.way.sink(x, z), z); U.push(x / 6, -z / 6); } return at.get(k); };
  for (let z = Z0; z < Z1; z += CELL) for (let x = X0; x < X1; x += CELL) { if (x < GROUND.x1 && z >= GROUND.z0) continue; const a = v(x, z), b = v(x + CELL, z), c = v(x, z + CELL), d = v(x + CELL, z + CELL); I.push(a, c, b, b, c, d); out.push([x, z]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('splat', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3), 1)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.name = 'land'; return m;
}

// Subdivide a flat (y-up) geometry until no edge exceeds maxEdge, then lay it
// on the ground at height h(x, z) + lift. Used for decals, paths and roads.
export function drapeGeo(geo, terrain, lift = 0.03, maxEdge = 3) {
  const src = geo.index ? geo.toNonIndexed() : geo;
  const P = src.attributes.position, U = src.attributes.uv;
  let tris = [];
  for (let i = 0; i < P.count; i += 3) {
    const t = [];
    for (let k = 0; k < 3; k++) t.push([P.getX(i + k), P.getY(i + k), P.getZ(i + k), U ? U.getX(i + k) : 0, U ? U.getY(i + k) : 0]);
    tris.push(t);
  }
  const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  const len2 = (a, b) => (a[0] - b[0]) ** 2 + (a[2] - b[2]) ** 2;
  const out = [];
  const m2 = maxEdge * maxEdge;
  // an edge is also split where the ground bends under it, so paving follows
  // the slope instead of cutting through it
  const H = (v) => terrain.h(v[0], v[2]);
  const need = (a, b, l2) => l2 > m2 || (l2 > 0.5 && Math.abs(terrain.h((a[0] + b[0]) / 2, (a[2] + b[2]) / 2) - (H(a) + H(b)) / 2) > 0.015);
  let guard = 0;
  while (tris.length && guard++ < 24) {
    const next = [];
    for (const [a, b, c] of tris) {
      let ab = len2(a, b), bc = len2(b, c), ca = len2(c, a);
      if (!need(a, b, ab)) ab = 0;
      if (!need(b, c, bc)) bc = 0;
      if (!need(c, a, ca)) ca = 0;
      const mx = Math.max(ab, bc, ca);
      if (!mx) { out.push([a, b, c]); continue; }
      // split the longest edge that needs it
      if (mx === ab) { const m = mid(a, b); next.push([a, m, c], [m, b, c]); }
      else if (mx === bc) { const m = mid(b, c); next.push([a, b, m], [a, m, c]); }
      else { const m = mid(c, a); next.push([a, b, m], [m, b, c]); }
    }
    tris = next;
  }
  out.push(...tris);
  const pos = new Float32Array(out.length * 9), uv = new Float32Array(out.length * 6);
  out.forEach((t, i) => t.forEach((v, k) => {
    const o = (i * 3 + k);
    pos[o * 3] = v[0]; pos[o * 3 + 1] = v[1] + (terrain.surf ? terrain.surf(v[0], v[2]) : terrain.h(v[0], v[2])) + lift; pos[o * 3 + 2] = v[2];
    uv[o * 2] = v[3]; uv[o * 2 + 1] = v[4];
  }));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}

// Laterite blend on top of a grass material (both tiers).
export function terrainSplat(mat, rockMap) {
  const prev = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uRock = { value: rockMap };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float splat; varying float vSplat;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSplat = splat;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uRock; varying float vSplat;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 rk = texture2D(uRock, vMapUv * 0.6).rgb;
          float edge = smoothstep(0.25, 0.75, vSplat + (rk.r - 0.5) * 0.5);
          diffuseColor.rgb = mix(diffuseColor.rgb, rk * vec3(1.02, 0.95, 0.9), edge); }`);
  };
  mat.customProgramCacheKey = () => prevKey() + '|splat';
  mat.needsUpdate = true;
  return mat;
}
