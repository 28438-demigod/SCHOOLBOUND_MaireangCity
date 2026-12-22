// Real ground heights. The campus sits on a gentle slope that falls from the
// plaza (y = 0) towards the road and the east, with the laterite hill (the
// quarry seen behind the sports field) rising ~30 m to the west.
//
// Heights come from a public 30 m elevation model (see dem_data.js), smoothed
// and then shaped for play: building pads are levelled, the road gets a level
// cross-section, and embankments feather between them.
import * as THREE from 'three';
import { DEM, BARE } from './dem_data.js';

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

export class Terrain {
  constructor() {
    const i16 = new Int16Array(unb64(DEM.data).buffer);
    this.g = new Float32Array(i16.length);
    for (let i = 0; i < i16.length; i++) this.g[i] = i16[i] / 10;
    this.bareData = unb64(BARE.data);
    this.pads = [];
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
    const e = Math.min(x - GROUND.x0, GROUND.x1 - x, z - GROUND.z0, GROUND.z1 - z);
    return this.natRaw(x, z) * sstep(0, 160, e);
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
  padDist(p, x, z) {
    const dx = x - p.x, dz = z - p.z;
    const lx = dx * p.c - dz * p.s, lz = dx * p.s + dz * p.c;
    const ox = Math.max(0, Math.abs(lx) - p.hx), oz = Math.max(0, Math.abs(lz) - p.hz);
    return ox === 0 && oz === 0 ? 0 : Math.hypot(ox, oz);
  }

  // Road: level across, follows the smoothed natural profile along its length.
  setRoad(pts, halfW = 5.5, feather = 9) {
    const segs = [];
    let acc = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az);
      segs.push({ ax, az, dx: bx - ax, dz: bz - az, L, s0: acc });
      acc += L;
    }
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
    // spatial buckets of segments
    const R = halfW + feather, B = 32, buckets = new Map();
    segs.forEach((sg, i) => {
      const x0 = Math.min(sg.ax, sg.ax + sg.dx) - R, x1 = Math.max(sg.ax, sg.ax + sg.dx) + R;
      const z0 = Math.min(sg.az, sg.az + sg.dz) - R, z1 = Math.max(sg.az, sg.az + sg.dz) + R;
      for (let bx = Math.floor(x0 / B); bx <= Math.floor(x1 / B); bx++) for (let bz = Math.floor(z0 / B); bz <= Math.floor(z1 / B); bz++) {
        const k = bx + ',' + bz;
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(i);
      }
    });
    this.road = { segs, prof, halfW, feather, B, buckets, len: acc };
  }
  roadQuery(x, z) {
    const r = this.road;
    if (!r) return null;
    const list = r.buckets.get(Math.floor(x / r.B) + ',' + Math.floor(z / r.B));
    if (!list) return null;
    let best = null, bd = Infinity;
    for (const i of list) {
      const sg = r.segs[i];
      let t = ((x - sg.ax) * sg.dx + (z - sg.az) * sg.dz) / (sg.L * sg.L);
      t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(x - sg.ax - sg.dx * t, z - sg.az - sg.dz * t);
      if (d < bd) { bd = d; best = sg.s0 + sg.L * t; }
    }
    return { d: bd, s: best };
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
      y += (p.h - y) * w;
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
    return this;
  }

  // Final ground height at (x, z).
  h(x, z) {
    const C = this.cache;
    if (!C) return this.compute(x, z);
    const fx = (x - C.x0) / C.step, fz = (z - C.z0) / C.step;
    if (fx < 0 || fz < 0 || fx >= C.nx - 1 || fz >= C.nz - 1) return this.nat(x, z);
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz, d = C.data, n = C.nx;
    const a = d[iz * n + ix], b = d[iz * n + ix + 1], cc = d[(iz + 1) * n + ix], e = d[(iz + 1) * n + ix + 1];
    return (a * (1 - tx) + b * tx) * (1 - tz) + (cc * (1 - tx) + e * tx) * tz;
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

  // Ground mesh: fine grid around the school, coarser towards the horizon.
  buildMesh(material, fine = 4) {
    const axis = (lo, hi, f0, f1) => {
      const v = [];
      let x = lo;
      while (x < f0) { v.push(x); x += Math.min(40, Math.max(fine, (f0 - x) * 0.25)); }
      for (x = f0; x < f1; x += fine) v.push(x);
      x = f1;
      while (x < hi) { v.push(x); x += Math.min(40, Math.max(fine, (x - f1) * 0.25 + fine)); }
      v.push(hi);
      return v;
    };
    const xs = axis(GROUND.x0, GROUND.x1, -300, 520);
    const zs = axis(GROUND.z0, GROUND.z1, -320, 420);
    const nx = xs.length, nz = zs.length, n = nx * nz;
    const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), sp = new Float32Array(n);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = xs[i], z = zs[j], y = this.h(x, z);
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
      uv[k * 2] = x / 6; uv[k * 2 + 1] = -z / 6;
      // laterite shows on the quarry and on steep cut banks
      const sl = this.slope(x, z);
      sp[k] = Math.min(1, Math.max(this.bare(x, z) * sstep(1.0, 3.5, this.nat(x, z)), sstep(0.42, 0.8, sl)));
    }
    const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
    let q = 0;
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      idx[q++] = a; idx[q++] = c; idx[q++] = b;
      idx[q++] = b; idx[q++] = c; idx[q++] = d;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('splat', new THREE.BufferAttribute(sp, 1));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material);
    m.receiveShadow = true;
    m.name = 'terrain';
    return m;
  }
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
  let guard = 0;
  while (tris.length && guard++ < 14) {
    const next = [];
    for (const [a, b, c] of tris) {
      const ab = len2(a, b), bc = len2(b, c), ca = len2(c, a), mx = Math.max(ab, bc, ca);
      if (mx <= m2) { out.push([a, b, c]); continue; }
      // split the longest edge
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
    pos[o * 3] = v[0]; pos[o * 3 + 1] = v[1] + terrain.h(v[0], v[2]) + lift; pos[o * 3 + 2] = v[2];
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
