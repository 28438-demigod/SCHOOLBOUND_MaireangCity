// Runs in a browser (export.mjs): builds the school with the web game's own code and writes down what
// stands where, for Roblox: simple shapes, signs, ground, trees and everything the game knows of the place.
import * as THREE from 'three';
import { G } from '../../src/core/game.js';
import { Physics } from '../../src/core/physics.js';
import { Batcher, setMaterialTier } from '../../src/world/builder.js';
import { buildCampus, roadAt, roadLength } from '../../src/world/campus.js';
import { Sky } from '../../src/world/sky.js';
import { setAniso } from '../../src/world/textures.js';

// What is drawn on a canvas is kept as a list, to be drawn again with frames and labels.
const C2 = CanvasRenderingContext2D.prototype;
const at = (x, X, Y) => { const m = x.getTransform(); return [m.a * X + m.c * Y + m.e, m.b * X + m.d * Y + m.f, Math.hypot(m.a, m.b), Math.hypot(m.c, m.d), Math.atan2(m.b, m.a)]; };
// (a gradient becomes a word: "@l x0 y0 x1 y1|how far:colour|…", a round one "@c x y r|…", measured on the canvas)
const li = C2.createLinearGradient, ra = C2.createRadialGradient, ac = CanvasGradient.prototype.addColorStop;
C2.createLinearGradient = function (...a) { const g = li.apply(this, a); g.__g = ['l', a, []]; return g; };
C2.createRadialGradient = function (...a) { const g = ra.apply(this, a); g.__g = ['c', a, []]; return g; };
CanvasGradient.prototype.addColorStop = function (t, c) { if (this.__g) this.__g[2].push([t, c]); return ac.call(this, t, c); };
const style = (s, x) => { if (typeof s === 'string') return s; const g = s && s.__g; if (!g || !x) return null; const r = (v) => Math.round(v * 10) / 10, q = g[1], p = at(x, q[0], q[1]); return `@${g[0]} ${(g[0] === 'l' ? [...p.slice(0, 2), ...at(x, q[2], q[3]).slice(0, 2)] : [...at(x, q[3], q[4]).slice(0, 2), q[5] * p[2]]).map(r).join(' ')}|${g[2].map(([t, c]) => `${Math.round(t * 1000) / 1000}:${c}`).join('|')}`; };
// (what is cut off at a torn or round edge: here at a straight one)
const cl = C2.clip, sv = C2.save, rs = C2.restore;
C2.clip = function () { const p = (this.__p || []).filter((q) => q[0] === 'm' || q[0] === 'l'); if (p.length > 2) { const xs = p.map((q) => q[1]), ys = p.map((q) => q[2]); this.__clip = [Math.min(...xs) + 8, Math.min(...ys) + 8, Math.max(...xs) - 8, Math.max(...ys) - 8]; } return cl.apply(this, arguments); };
C2.save = function () { (this.__clips ||= []).push(this.__clip); return sv.apply(this, arguments); };
C2.restore = function () { if (this.__clips && this.__clips.length) this.__clip = this.__clips.pop(); return rs.apply(this, arguments); };
const cut = (x, p, w, h) => { const c = x.__clip; if (!c || Math.abs(p[4]) > 0.001) return [p[0], p[1], w * p[2], h * p[3]]; const x0 = Math.max(p[0], c[0]), y0 = Math.max(p[1], c[1]); return [x0, y0, Math.max(0, Math.min(p[0] + w * p[2], c[2]) - x0), Math.max(0, Math.min(p[1] + h * p[3], c[3]) - y0)]; };
const note = (x, o) => { const l = (x.canvas.__ops ||= []); if (l.length < 4000) l.push(o); };
const fr = C2.fillRect, ft = C2.fillText, st = C2.strokeText, sr = C2.strokeRect, fi = C2.fill, arc = C2.arc, bp = C2.beginPath, mt = C2.moveTo, lt = C2.lineTo, sk = C2.stroke, rr = C2.roundRect, qc = C2.quadraticCurveTo, el = C2.ellipse;
C2.fillRect = function (x, y, w, h) { const p = at(this, x, y); const q = cut(this, p, w, h); if (q[2] && q[3]) note(this, ['r', ...q, style(this.fillStyle, this), this.globalAlpha, p[4]]); return fr.apply(this, arguments); };
C2.strokeRect = function (x, y, w, h) { const p = at(this, x, y); note(this, ['o', p[0], p[1], w * p[2], h * p[3], style(this.strokeStyle), this.lineWidth * p[2], this.globalAlpha]); return sr.apply(this, arguments); };
C2.fillText = function (t, x, y, mw) { const p = at(this, x, y), m = this.measureText(t); let w = m.width; if (mw && w > mw) w = mw; note(this, ['t', p[0], p[1], String(t), this.font, this.textAlign, this.textBaseline, style(this.fillStyle), w * p[2], p[3], p[4], this.globalAlpha]); return ft.apply(this, arguments); };
C2.beginPath = function () { this.__p = []; return bp.apply(this, arguments); };
C2.moveTo = function (x, y) { (this.__p ||= []).push(['m', ...at(this, x, y).slice(0, 2)]); return mt.apply(this, arguments); };
C2.lineTo = function (x, y) { (this.__p ||= []).push(['l', ...at(this, x, y).slice(0, 2)]); return lt.apply(this, arguments); };
// (curves: eight straight pieces each, from where the path was)
const from = (x) => { const p = x.__p || [], q = p[p.length - 1]; return q && (q[0] === 'm' || q[0] === 'l') ? [q[1], q[2]] : null; };
const bend = (x, pts) => { const a = from(x), P = pts.map(([X, Y]) => at(x, X, Y).slice(0, 2)), n = a ? 8 : 1, l = (x.__p ||= []); for (let i = 1; i <= n; i++) { let Q = [a || P[0], ...P]; const t = i / n; while (Q.length > 1) Q = Q.slice(1).map((q, j) => [Q[j][0] + (q[0] - Q[j][0]) * t, Q[j][1] + (q[1] - Q[j][1]) * t]); l.push(['l', ...Q[0]]); } };
const bz = C2.bezierCurveTo;
C2.quadraticCurveTo = function (a, b, x, y) { bend(this, [[a, b], [x, y]]); return qc.apply(this, arguments); };
C2.bezierCurveTo = function (a, b, c, d, x, y) { bend(this, [[a, b], [c, d], [x, y]]); return bz.apply(this, arguments); };
C2.arc = function (x, y, r, a, b) { const p = at(this, x, y); (this.__p ||= []).push(['c', p[0], p[1], r * p[2], r * p[2], Math.abs(b - a), a + p[4], b + p[4]]); return arc.apply(this, arguments); };
C2.ellipse = function (x, y, rx, ry, q, a, b) { const p = at(this, x, y); (this.__p ||= []).push(['c', p[0], p[1], rx * p[2], ry * p[3], Math.abs(b - a), a, b, q + p[4]]); return el.apply(this, arguments); };
C2.roundRect = function (x, y, w, h, r) { const p = at(this, x, y); (this.__p ||= []).push(['q', p[0], p[1], w * p[2], h * p[3], (typeof r === 'number' ? r : (r && r[0]) || 0) * p[2]]); return rr.apply(this, arguments); };
const path = (x, kind, col, lw) => { const p = x.__p || []; if (p.length) note(x, [kind, p.map((q) => q.slice()), style(col, x), x.globalAlpha, lw]); };
C2.fill = function () { path(this, 'f', this.fillStyle, 0); return fi.apply(this, arguments); };
C2.stroke = function () { path(this, 's', this.strokeStyle, this.lineWidth * at(this, 0, 0)[2]); return sk.apply(this, arguments); };

const parts = [], decals = [], mats = new Map(), odd = {};
const V = THREE.Vector3;
function matOf(m) {
  const key = (m.userData && m.userData.key) || m.uuid;
  if (mats.has(key)) return mats.get(key).i;
  const o = { i: mats.size, key, color: m.color ? '#' + m.color.getHexString() : '#ffffff', opacity: m.transparent ? m.opacity : 1, basic: !!m.isMeshBasicMaterial, rough: m.roughness ?? 1, metal: m.metalness ?? 0, emissive: m.emissive && m.emissive.getHex() ? '#' + m.emissive.getHexString() : null, em: m.emissiveIntensity, side: m.side, alphaTest: m.alphaTest || 0, tile: m.userData && m.userData.tile };
  if (m.map && m.map.image) o.tex = m.map;
  mats.set(key, o); return o.i;
}
// the parts of a geometry, from its points in the world
function shapes(geometry, g, mi) {
  const P = g.attributes.position, idx = geometry.index, n0 = geometry.attributes.position.count, W = new Array(n0), pr = geometry.parameters || {};
  const v = (i) => new V(P.getX(i), P.getY(i), P.getZ(i));
  if (idx) for (let i = 0; i < idx.count; i++) W[idx.getX(i)] ||= v(i); else for (let i = 0; i < n0; i++) W[i] = v(i);
  if (/Cylinder|Cone/.test(geometry.type)) { const N = pr.radialSegments, H = pr.heightSegments || 1, tip = [0, H * (N + 1)]; for (const a of tip) { const some = W.slice(a, a + N + 1).find(Boolean); for (let i = a; i <= a + N; i++) W[i] ||= some; } }
  const mean = (a, b) => { const c = new V(); let n = 0; for (let i = a; i < b; i++) if (W[i]) { c.add(W[i]); n++; } return c.divideScalar(n); };
  const put = (k, c, x, y, z, sx, sy, sz, extra) => { parts.push([k, mi, c, x, y, z, [sx, sy, sz], extra || 0]); return true; };
  if (geometry.type === 'BoxGeometry' && n0 === 24 && W.every(Boolean)) {
    const f = [0, 4, 8, 12, 16, 20].map((a) => mean(a, a + 4)), c = f[0].clone().add(f[1]).multiplyScalar(0.5), x = f[0].clone().sub(f[1]), y = f[2].clone().sub(f[3]), z = f[4].clone().sub(f[5]), sx = x.length(), sy = y.length(), sz = z.length();
    if (Math.abs(x.dot(y)) < 1e-3 * sx * sy + 1e-6 && Math.abs(x.dot(z)) < 1e-3 * sx * sz + 1e-6 && Math.abs(y.dot(z)) < 1e-3 * sy * sz + 1e-6) return put('b', c, x, y, z, sx, sy, sz, { uv: Object.fromEntries([0, 1, 2, 3, 4, 5].map((q) => [q, 1])) });
  }
  if ((geometry.type === 'CylinderGeometry' || geometry.type === 'ConeGeometry') && !(pr.thetaLength < 6.2)) {
    const N = pr.radialSegments, H = pr.heightSegments || 1, a = mean(0, N), b = mean(H * (N + 1), H * (N + 1) + N), ax = a.clone().sub(b), h = ax.length();
    const rad = (o, c) => { const u = W[o].clone().sub(c), w = W[o + Math.round(N / 4)].clone().sub(c); return [u, w, u.length(), w.length()]; };
    const top = rad(0, a), bot = rad(H * (N + 1), b), use = bot[2] > top[2] ? bot : top;
    if (h > 1e-6) return put('c', a.clone().add(b).multiplyScalar(0.5), ax, use[0], use[1], h, Math.max(top[2], bot[2]) * 2, Math.max(top[3], bot[3]) * 2, { r1: top[2], r0: bot[2], n: N });
  }
  if ((geometry.type === 'SphereGeometry' || geometry.type === 'IcosahedronGeometry')) {
    const bb = new THREE.Box3(); for (const q of W) if (q) bb.expandByPoint(q);
    const s = bb.getSize(new V()), c = bb.getCenter(new V());
    if (pr.thetaLength && pr.thetaLength < 2) { c.y = bb.min.y; s.y *= 2; }
    return put('s', c, new V(1, 0, 0), new V(0, 1, 0), new V(0, 0, 1), s.x, s.y, s.z);
  }
  if (geometry.type === 'PlaneGeometry' && n0 === 4) {
    const x = W[1].clone().sub(W[0]), y = W[0].clone().sub(W[2]), c = mean(0, 4), uv = geometry.attributes.uv;
    if (Math.abs(x.dot(y)) < 1e-3 * x.length() * y.length() + 1e-6) return put('p', c, x, y, x.clone().cross(y), x.length(), y.length(), 0, { uv: uv ? [uv.getX(0), uv.getY(0), uv.getX(3), uv.getY(3)] : null });
  }
  if (geometry.type === 'CircleGeometry' && pr.segments > 5 && !(pr.thetaLength < 6.2)) { const c = W[0], u = W[1].clone().sub(c), w = W[1 + Math.round(pr.segments / 4)].clone().sub(c); return put('d', c, u.clone().cross(w), u, w, 0, u.length() * 2, w.length() * 2); }
  if (geometry.type === 'TorusGeometry' && !(pr.arc < 6.2)) {
    const R = pr.radialSegments, T = pr.tubularSegments, ring = (i) => { const c = new V(); for (let j = 0; j < R; j++) c.add(W[j * (T + 1) + i]); return c.divideScalar(R); }, m = 12, pts = []; for (let i = 0; i < m; i++) pts.push(ring(Math.round(i / m * T) % T));
    const c = pts.reduce((a, b) => a.add(b), new V()).divideScalar(m), nrm = pts[0].clone().sub(c).cross(pts[3].clone().sub(c)).normalize(), tube = W[0].distanceTo(ring(0));
    for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % m], x = b.clone().sub(a), q = a.clone().add(b).multiplyScalar(0.5); put('b', q, x, nrm, x.clone().cross(nrm), x.length() + tube * 0.6, tube * 1.9, tube * 1.9); }
    return true;
  }
  // rows of points across a strip or round a pipe: bars from one to the next
  const bar = (a, b, w, h, up) => { const x = b.clone().sub(a), l = x.length(); if (l < 1e-6) return; x.divideScalar(l); const z = x.clone().cross(up).normalize(), y = z.clone().cross(x); put('b', a.clone().add(b).multiplyScalar(0.5), x, y, z, l, h, w); };
  if (geometry.type === 'TubeGeometry') {
    const T = pr.tubularSegments, R = pr.radialSegments, ring = (i) => { const c = new V(); for (let j = 0; j < R; j++) c.add(W[i * (R + 1) + j]); return c.divideScalar(R); }, step = Math.max(1, Math.round(T / 8)), r = W[0].distanceTo(ring(0));
    for (let i = 0; i < T; i += step) { const a = ring(i), b = ring(Math.min(T, i + step)), up = Math.abs(b.y - a.y) > a.distanceTo(b) * 0.9 ? new V(1, 0, 0) : new V(0, 1, 0); bar(a, b, r * 1.8, r * 1.8, up); } return true;
  }
  if (geometry.type === 'CircleGeometry' && pr.segments > 5) { const c = W[0], u = W[1].clone().sub(c), w = W[1 + Math.round(pr.segments / 4)].clone().sub(c), nn = u.clone().cross(w), q = nn.clone().normalize().cross(u); return put('d', c, nn, u, q, 0, u.length() * 2, u.length() * 2); }
  if (geometry.type === 'RingGeometry') { const T = pr.thetaSegments, m = Math.max(8, Math.round(T * 0.75)), mid = (i) => W[i].clone().add(W[i + T + 1]).multiplyScalar(0.5), up = W[0].clone().sub(W[Math.round(T / 4)]).cross(W[T + 1].clone().sub(W[0])).normalize(), wd = W[0].distanceTo(W[T + 1]); for (let i = 0; i < m; i++) bar(mid(Math.round(i / m * T)), mid(Math.round((i + 1) / m * T)), wd, 0.004, up); return true; }
  if (geometry.type === 'PlaneGeometry') {
    const nx = pr.widthSegments, ny = pr.heightSegments, q = (i, j) => W[j * (nx + 1) + i];
    if (nx < 8 && [q(0, 0), q(nx, 0), q(0, ny), q(nx, ny)].every(Boolean)) { const x = q(nx, 0).clone().sub(q(0, 0)), y = q(0, 0).clone().sub(q(0, ny)), c = q(0, 0).clone().add(q(nx, 0)).add(q(0, ny)).add(q(nx, ny)).multiplyScalar(0.25); y.addScaledVector(x, -x.dot(y) / x.lengthSq()); return put('p', c, x, y, x.clone().cross(y), x.length(), y.length(), 0); }
    const cut = W.includes(undefined), T = [], k = cut ? 4 : 5, X = [], Y = []; let out = q;
    if (cut) { // a sheet with its outer part cut away: what is missing lies as low as its lowest point, so its rim comes down to the ground
      const y = Math.min(...W.filter(Boolean).map((p) => p.y)); let i0 = 0, j0 = 0; while (!(q(i0, j0) && q(i0 + 1, j0) && q(i0, j0 + 1))) if (++i0 >= nx) { i0 = 0; j0++; }
      const o = q(i0, j0), e = q(i0 + 1, j0), f = q(i0, j0 + 1); out = (i, j) => q(i, j) || new V(o.x + (i - i0) * (e.x - o.x) + (j - j0) * (f.x - o.x), y, o.z + (i - i0) * (e.z - o.z) + (j - j0) * (f.z - o.z));
    } for (let i = 0; i <= nx; i += k) X.push(i); if (X[X.length - 1] !== nx) X.push(nx); for (let j = 0; j <= ny; j += k) Y.push(j); if (Y[Y.length - 1] !== ny) Y.push(ny);
    for (let j = 1; j < Y.length; j++) for (let i = 1; i < X.length; i++) { const a = out(X[i - 1], Y[j - 1]), b = out(X[i], Y[j - 1]), c = out(X[i - 1], Y[j]), d = out(X[i], Y[j]); T.push([a, c, b], [b, c, d]); }
    const low = cut ? Math.min(...T.flat().map((q) => q.y)) + 0.09 : 0; for (const [a, b, c] of T) if (cut ? Math.max(a.y, b.y, c.y) > low : a && b && c) parts.push(['t', mi, a, b, c, b.clone().sub(a).cross(c.clone().sub(a)).normalize(), [0, 0, 0], 0]); return true;
  }
  const n1 = parts.length; tris(P, mi); const k = `${geometry.type} ${[...mats.values()][mi].key.slice(0, 20)} ${JSON.stringify(pr).slice(0, 160)}`; (odd[k] ||= [0, 0])[0]++; odd[k][1] += parts.length - n1; return true;
}
// loose triangles: two that make a parallelogram with a right angle are a plate, the others stay triangles
function tris(P, mi) {
  const T = []; for (let i = 0; i < P.count; i += 3) { const t = [0, 1, 2].map((k) => new V(P.getX(i + k), P.getY(i + k), P.getZ(i + k))), n = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])); if (n.length() > 1e-6) T.push({ t, n: n.normalize(), used: false }); }
  const same = (a, b) => a.distanceToSquared(b) < 1e-6;
  for (let i = 0; i < T.length; i++) {
    if (T[i].used) continue;
    for (let j = i + 1; j < Math.min(T.length, i + 40); j++) {
      if (T[j].used || Math.abs(T[i].n.dot(T[j].n)) < 0.9995) continue;
      const own = T[i].t.filter((p) => !T[j].t.some((q) => same(p, q))), its = T[j].t.filter((p) => !T[i].t.some((q) => same(p, q)));
      if (own.length !== 1 || its.length !== 1) continue;
      const [e, f] = T[i].t.filter((p) => p !== own[0]), a = own[0], x = e.clone().sub(a), y = f.clone().sub(a);
      if (!same(a.clone().add(x).add(y), its[0]) || Math.abs(x.dot(y)) > 2e-3 * x.length() * y.length()) continue;
      T[i].used = T[j].used = true;
      parts.push(['q', mi, a.clone().add(its[0]).multiplyScalar(0.5), x, y, T[i].n, [x.length(), y.length(), 0], 0]); break;
    }
    if (!T[i].used) parts.push(['t', mi, T[i].t[0], T[i].t[1], T[i].t[2], T[i].n, [0, 0, 0], 0]);
  }
}
const geo = Batcher.prototype.geo;
Batcher.prototype.geo = function (m, geometry, opt = {}) {
  const g = geo.call(this, m, geometry, opt), mi = matOf(m), n = parts.length;
  if (/Decal$/.test(m.userData.key)) { decals.push({ m: mi, poly: geometry.userData.poly || null, frame: opt.noDrape ? null : { ...this.frame }, lift: geometry.userData.lift ?? 0, y: geometry.attributes.position.getY(0), P: Array.from(g.attributes.position.array, (v) => Math.round(v * 1000) / 1000) }); return g; }
  shapes(geometry, g, mi);
  if (opt.detail) for (let i = n; i < parts.length; i++) parts[i][7] = { ...(parts[i][7] || {}), detail: 1 };
  return g;
};

// everything the game knows of the place, with what is shared kept shared
const funcs = [];
function graph(roots) {
  const list = [], ids = new Map(), shapesOf = new Map(), keys = [];
  const val = (v, path) => {
    if (v === undefined) return '@u'; if (v === null) return '@u';
    if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 1e5) / 1e5 : v > 0 ? '@i' : v < 0 ? '@j' : '@n';
    if (typeof v === 'boolean') return v; if (typeof v === 'string') return v[0] === '@' ? '@' + v : v;
    if (typeof v === 'function') { funcs.push(path); return '@u'; }
    if (ids.has(v)) return '@' + ids.get(v);
    const id = list.length; ids.set(v, id); list.push(null); let o;
    if (v.isTexture || v.isMaterial || v.isObject3D || v.isBufferGeometry || v instanceof HTMLElement) { funcs.push(path + ' (' + (v.type || v.constructor.name) + ')'); list[id] = [1, 0]; if (!shapesOf.has('')) { shapesOf.set('', keys.length); keys.push([]); } list[id] = [1, shapesOf.get('')]; return '@' + id; }
    if (v.isVector3) { o = [4, val(v.x), val(v.y), val(v.z)]; } else if (v instanceof Map) { o = [2]; for (const [k, x] of v) o.push(val(k, path + '.key'), val(x, `${path}.get(${k})`)); } else if (v instanceof Set) { o = [3]; for (const x of v) o.push(val(x, path + '[]')); } else if (Array.isArray(v) || ArrayBuffer.isView(v)) { o = [0]; for (let i = 0; i < v.length; i++) o.push(val(v[i], `${path}[${i}]`)); } else {
      const ks = Object.keys(v).filter((k) => v[k] !== undefined && v[k] !== null && (typeof v[k] !== 'function' || (funcs.push(path + '.' + k), false))), s = ks.join('|'); if (!shapesOf.has(s)) { shapesOf.set(s, keys.length); keys.push(ks); }
      o = [1, shapesOf.get(s)]; const proto = Object.getPrototypeOf(v); if (proto && proto !== Object.prototype) funcs.push(path + ' is a ' + v.constructor.name); for (const k of ks) o.push(val(v[k], path + '.' + k)); }
    list[id] = o; return '@' + id;
  };
  const out = {}; for (const [k, v] of Object.entries(roots)) out[k] = val(v, k);
  return { roots: out, list, keys };
}

window.__export = async () => {
  globalThis.ROBUX = "ใช้ Robux"; // (on the seller's sign: ปืนหักคอ is not for baht there)
  G.touch = false; G.settings = {}; G.materialTier = 'high'; setMaterialTier('high');
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
  const renderer = new THREE.WebGLRenderer({ antialias: false }); G.renderer = renderer; setAniso(1);
  const scene = G.scene = new THREE.Scene(); G.camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 1500);
  G.physics = new Physics(8);
  buildCampus(scene);
  G.sky = new Sky(scene, renderer, 'high'); G.sky.initLamps(); G.sky.buildCover();
  const TR = G.terrain, C = TR.cache, W = G.world, veg = W.veg.items;
  delete W.batcher; delete W.staticMeshes; delete W.hillMats; W.veg = null;
  const cols = G.physics.colliders.map((c) => ({ x: c.x, z: c.z, hx: c.hx, hz: c.hz, rot: c.rot, minY: c.minY, maxY: c.maxY, tag: c.tag, walkable: c.walkable, solid: c.solid }));
  // the colliders by their number, wherever something points at one
  const num = new Map(G.physics.colliders.map((c, i) => [c, i])), L = G.loose;
  const loose = { cones: L.cones.map((c) => ({ ...c, col: num.get(c.col) })), posts: L.posts.map((c) => ({ ...c, col: num.get(c.col) })), poles: L.poles.map((c) => ({ ...c, col: num.get(c.col) })), stakes: L.stakes.map((c) => ({ ...c, col: num.get(c.col) })) };
  const world = graph({ world: W, pits: G.physics.pits });
  const texture = (t) => { const c = t.image; if (!c || !c.width) return null; const s = document.createElement('canvas'); s.width = s.height = 8; const x = s.getContext('2d'); x.drawImage(c, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0, a = 0; for (let i = 0; i < d.length; i += 4) { r += d[i] * d[i + 3]; g += d[i + 1] * d[i + 3]; b += d[i + 2] * d[i + 3]; a += d[i + 3]; } return { w: c.width, h: c.height, avg: a ? [r / a, g / a, b / a].map(Math.round) : [0, 0, 0], alpha: a / 255 / 64, ops: c.__ops || null, rx: t.repeat.x, ry: t.repeat.y }; };
  const M = [...mats.values()].map((m) => ({ ...m, tex: m.tex ? texture(m.tex) : null }));
  const r3 = (v) => [v.x, v.y, v.z].map((q) => Math.round(q * 1e5) / 1e5);
  // which of the ground is bare earth
  const smooth = (a, b, q) => { const t = Math.min(1, Math.max(0, (q - a) / (b - a))); return t * t * (3 - 2 * t); }, earth = []; // (0-99 at every point of the grid, as on the web: terrain.js)
  for (let j = 0; j < C.nz; j++) for (let i = 0; i < C.nx; i++) { const x = C.x0 + i * C.step, z = C.z0 + j * C.step; earth.push(TR.green && TR.green(x, z) ? 0 : Math.round(99 * Math.min(1, Math.max(TR.bare(x, z) * smooth(1.0, 3.5, TR.nat(x, z)), smooth(0.42, 0.8, TR.slope(x, z)))))); }
  const bare = []; for (let j = 0; j < C.nz; j += 2) for (let i = 0; i < C.nx; i += 2) bare.push(Math.round(earth[j * C.nx + i] / 11));
  const far = []; for (let z = -810; z <= 810; z += 20) for (let x = -710; x <= 890; x += 20) far.push(Math.round(TR.base(x, z) * 100) / 100);
  // the land round the road to ทานพอ (way.js): large squares, smaller ones near the road; [x, z, side, four heights]
  const wide = [], low = (x, z) => Math.round((TR.base(x, z) - 0.6 - TR.way.sink(x, z)) * 100) / 100, near = (x, z, s) => { let b = 1e9; for (const p of TR.way.pts) b = Math.min(b, Math.hypot(Math.max(Math.abs(p[0] - x - s / 2) - s / 2, 0), Math.max(Math.abs(p[1] - z - s / 2) - s / 2, 0))); return b; };
  const split = (x, z, s) => { const q = near(x, z, s); if ((s > 100 && q < 200) || (s > 50 && q < 90) || (s > 30 && q < 62)) { const t = s / 2; for (const [a, b] of [[0, 0], [t, 0], [0, t], [t, t]]) split(x + a, z + b, t); return; } wide.push([x, z, s, low(x, z), low(x + s, z), low(x, z + s), low(x + s, z + s)]); };
  for (let x = 190; x < 2190; x += 200) for (let z = -2210; z < 190; z += 200) if (x >= 890 ? true : z < -210) split(x, z, 200);
  // none of it may come through the strip: where it would, its corners go down
  { const H = new Map(), key = (x, z) => x + ',' + z, at = new Map(); wide.forEach((q) => { const [x, z, t] = q; if (near(x, z, t) < 62) for (let a = Math.floor(x / 25); a < (x + t) / 25; a++) for (let b = Math.floor(z / 25); b < (z + t) / 25; b++) at.set(a * 1000 + b, q); [[x, z], [x + t, z], [x, z + t], [x + t, z + t]].forEach(([X, Z], i) => { const k = key(X, Z); H.set(k, Math.min(H.get(k) ?? 1e9, q[3 + i])); }); });
    for (let round = 0; round < 3; round++) for (let s = 4; s < TR.way.len - 2; s += 2) for (let o = -56; o <= 56; o += 4) { const p = TR.way.point(s, o), y = TR.way.h(p.x, p.z), q = at.get(Math.floor(p.x / 25) * 1000 + Math.floor(p.z / 25)); if (!q || y === null) continue; const [x, z, t] = q, f = (p.x - x) / t, g = (p.z - z) / t, B = key(x + t, z), C = key(x, z + t), A = key(f + g < 1 ? x : x + t, f + g < 1 ? z : z + t), F = f + g < 1 ? [1 - f - g, f, g] : [f + g - 1, 1 - g, 1 - f], over = H.get(A) * F[0] + H.get(B) * F[1] + H.get(C) * F[2] - (y - 0.4); if (over > 0) { const n = F[0] * F[0] + F[1] * F[1] + F[2] * F[2]; [A, B, C].forEach((k, i) => H.set(k, H.get(k) - over * F[i] / n)); } }
    for (const q of wide) { const [x, z, t] = q; [[x, z], [x + t, z], [x, z + t], [x + t, z + t]].forEach(([X, Z], i) => { q[3 + i] = Math.round(H.get(key(X, Z)) * 100) / 100; }); } }
  const under = []; const ROAD_LEN = roadLength(); for (let s = 0; s < ROAD_LEN; s += 3) { const q = roadAt(s), w = roadAt(Math.min(ROAD_LEN, s + 1)), L = Math.hypot(w.x - q.x, w.z - q.z) || 1; for (const o of [-7, 0, 7]) under.push([q.x - (w.z - q.z) / L * o, q.z + (w.x - q.x) / L * o, TR.h(q.x, q.z)].map((v) => Math.round(v * 100) / 100)); } // (the road by the school, for the far ground under it)
  return JSON.stringify({ way: TR.way.data(), wide, under, parts: parts.map((p) => [p[0], p[1], r3(p[2]), r3(p[3]), r3(p[4]), r3(p[5]), p[6].map((q) => Math.round(q * 1e4) / 1e4), p[7]]), decals, mats: M, cols, loose, veg: veg.map((v) => ({ ...v })), terrain: { x0: C.x0, z0: C.z0, step: C.step, nx: C.nx, nz: C.nz, h: Array.from(C.data, (v) => Math.round(v * 1000)), bare: bare.join(''), earth }, far, road: { prof: Array.from(TR.road.prof) }, cover: { w: G.sky.coverW, h: G.sky.coverH, top: Array.from(G.sky.cover2d, (v) => Math.round(v * 20)) }, world, funcs, odd });
};
