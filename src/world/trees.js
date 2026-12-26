// Instanced vegetation: rubber plantations (Mai Riang is rubber country),
// พญาสัตบรรณ (the school tree), coconut palms, mango/rain trees, bushes.
import * as THREE from 'three';
import { litMat } from './builder.js';
import { G } from '../core/game.js';
import { rng } from '../core/util.js';
import { T } from './textures.js';

const r = rng(99);

// ---------------------------------------------------------------- foliage --
// Canopies are clusters of alpha-tested leaf cards. Card normals point away
// from the canopy centre, so a tree is shaded like one soft volume instead
// of many flat planes, and the cards sway a little in the wind.
export const wind = { value: 0 };

function leafCanvas(kind) {
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  const rr = rng(kind === 'rubber' ? 7 : kind === 'small' ? 9 : 11);
  const n = kind === 'small' ? 620 : 120;
  for (let i = 0; i < n; i++) {
    const px = rr.range(14, S - 14), py = rr.range(14, S - 14);
    // keep leaves inside a soft round blob so card edges never show
    const dx = (px - S / 2) / (S / 2), dy = (py - S / 2) / (S / 2);
    if (dx * dx + dy * dy > 0.9 * rr.range(0.7, 1.05)) continue;
    const L = kind === 'small' ? rr.range(6.5, 11.5) : rr.range(11, 19), W = L * (kind === 'rubber' ? 0.38 : 0.5);
    const shade = rr.range(0.42, 0.86), hue = rr.range(-0.06, 0.1);
    x.save(); x.translate(px, py); x.rotate(rr.range(0, Math.PI * 2));
    x.fillStyle = `rgb(${Math.round(255 * shade * (0.86 + hue))},${Math.round(255 * shade)},${Math.round(255 * shade * (0.8 - hue))})`;
    x.beginPath(); x.moveTo(0, -L); x.quadraticCurveTo(W, -L * 0.2, 0, L); x.quadraticCurveTo(-W, -L * 0.2, 0, -L); x.fill();
    x.strokeStyle = 'rgba(40,60,20,0.35)'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(0, -L * 0.9); x.lineTo(0, L * 0.9); x.stroke();
    x.restore();
  }
  return c;
}

function frondCanvas() {
  // a pinnate palm frond: u across the frond, v from base (0) to tip (1)
  const W = 128, H = 512, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.strokeStyle = 'rgb(205,200,150)'; x.lineWidth = 4;
  x.beginPath(); x.moveTo(W / 2, H); x.lineTo(W / 2, 0); x.stroke();
  const rr = rng(5);
  for (let y = H - 20; y > 6; y -= 7) {
    const t = 1 - y / H, len = (W / 2 - 4) * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95)) * rr.range(0.8, 1);
    for (const sgn of [-1, 1]) {
      const g = Math.round(rr.range(185, 240));
      x.strokeStyle = `rgb(${Math.round(g * 0.85)},${g},${Math.round(g * 0.7)})`; x.lineWidth = rr.range(2.5, 4);
      x.beginPath(); x.moveTo(W / 2, y); x.quadraticCurveTo(W / 2 + sgn * len * 0.6, y - 10, W / 2 + sgn * len, y - 4 + rr.range(-6, 10)); x.stroke();
    }
  }
  return c;
}

// a banana leaf: broad, with a pale rib and tears at its edge
function bananaCanvas() {
  const W = 128, H = 256, c = document.createElement('canvas'), x = (c.width = W, c.height = H, c.getContext('2d')), rr = rng(6);
  const half = (t) => (W / 2 - 5) * Math.min(1, Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.9)), 0.6));
  for (let y = 2; y < H - 6; y += 2) { const t = 1 - y / H, w = half(t); for (const s of [-1, 1]) { const g = Math.round(rr.range(188, 232)); x.strokeStyle = `rgb(${Math.round(g * 0.82)},${g},${Math.round(g * 0.6)})`; x.lineWidth = 2.6; x.beginPath(); x.moveTo(W / 2, y + 5); x.lineTo(W / 2 + s * w, y - 3); x.stroke(); } }
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 15; i++) { const s = i % 2 ? 1 : -1, y = rr.range(24, H - 40); x.beginPath(); x.moveTo(W / 2 + s * rr.range(16, 34), y + 5); x.lineTo(W / 2 + s * W / 2, y - 8); x.lineTo(W / 2 + s * W / 2, y - 2); x.fill(); }
  x.globalCompositeOperation = 'source-over'; x.strokeStyle = 'rgb(226,226,160)'; x.lineWidth = 5; x.beginPath(); x.moveTo(W / 2, H); x.lineTo(W / 2, 6); x.stroke();
  return c;
}

// The smaller pictures of a texture are made here, not by the browser: each keeps the colour of the leaves alone
// (no dark rim) and as much of the card covered as the full one. Otherwise the leaves go after a few metres: hedges
// were dots, and the plantations bare poles.
const CUT = 0.45;
function cardTexture(c) {
  let w = c.width, h = c.height, n = w * h;
  const src = c.getContext('2d').getImageData(0, 0, w, h).data, mean = [0, 0, 0], levels = [];
  let A = new Float32Array(n), C = new Float32Array(n * 3), all = 0, full = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = ((h - 1 - y) * w + x) * 4, o = y * w + x, a = A[o] = src[i + 3] / 255; // (first row at the bottom)
    for (let k = 0; k < 3; k++) mean[k] += (C[o * 3 + k] = src[i + k] * a);
    all += a; if (a > CUT) full++;
  }
  const share = full / n;
  for (let k = 0; k < 3; k++) mean[k] /= all;
  for (;;) {
    let gain = 1;
    if (levels.length) { const q = Float32Array.from(A).sort(), at = q[Math.min(n - 1, Math.floor(n * (1 - share)))]; gain = at > 0 ? Math.min(12, CUT / at * 1.02) : 1; }
    const data = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) data[i * 4 + k] = A[i] > 0.004 ? C[i * 3 + k] / A[i] : mean[k];
      data[i * 4 + 3] = Math.min(255, A[i] * gain * 255);
    }
    levels.push({ data, width: w, height: h });
    if (w === 1 && h === 1) break;
    const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), sx = w / W, sy = h / H, a = new Float32Array(W * H), q = new Float32Array(W * H * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = Math.min(H - 1, (y / sy) | 0) * W + Math.min(W - 1, (x / sx) | 0), i = y * w + x;
      a[o] += A[i] / (sx * sy); for (let k = 0; k < 3; k++) q[o * 3 + k] += C[i * 3 + k] / (sx * sy);
    }
    A = a; C = q; w = W; h = H; n = w * h;
  }
  const t = new THREE.DataTexture(levels[0].data, c.width, c.height);
  t.mipmaps = levels; t.generateMipmaps = false;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

// N cards inside a unit ellipsoid; `tiers` makes flat whorls (Alstonia)
function canopyGeo(n, { tiers = null, size = 1.0, flat = 0 } = {}) {
  const pos = [], nor = [], uv = [];
  const rr = rng(n * 13 + (tiers ? 3 : 0));
  const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    let cx, cy, cz;
    if (tiers) {
      const tr = tiers[i % tiers.length];
      const ang = rr() * Math.PI * 2, rad = tr[0] * Math.sqrt(rr.range(0.15, 1));
      cx = Math.cos(ang) * rad; cz = Math.sin(ang) * rad; cy = tr[1] + rr.range(-0.2, 0.2);
    } else {
      v.set(rr.range(-1, 1), rr.range(-1, 1), rr.range(-1, 1));
      if (v.lengthSq() > 1) { i--; continue; }
      v.normalize().multiplyScalar(0.45 + 0.5 * Math.sqrt(rr()));
      cx = v.x; cy = v.y * (1 - flat); cz = v.z;
    }
    // card plane: facing outward with a random twist; flat tiers face up
    const out = new THREE.Vector3(cx, tiers ? 2.5 : cy, cz).normalize();
    if (tiers) out.lerp(up, 0.55).normalize();
    a.crossVectors(out, Math.abs(out.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : up).normalize();
    b.crossVectors(a, out).normalize();
    const tw = rr() * Math.PI * 2, ct = Math.cos(tw), st = Math.sin(tw);
    const ax = a.clone().multiplyScalar(ct).addScaledVector(b, st), bx = b.clone().multiplyScalar(ct).addScaledVector(a, -st);
    const s = size * rr.range(0.75, 1.2) * 0.5;
    const corners = [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]];
    const P = corners.map(([u, w]) => [cx + ax.x * u * s + bx.x * w * s, cy + ax.y * u * s + bx.y * w * s, cz + ax.z * u * s + bx.z * w * s]);
    for (const k of [0, 1, 2, 0, 2, 3]) {
      const p = P[k];
      pos.push(...p);
      // radial normal (from slightly below the centre) for volume shading
      const nn = new THREE.Vector3(p[0], (p[1] + 0.35) * (tiers ? 0.6 : 1) + (tiers ? 0.8 : 0), p[2]).normalize();
      nor.push(nn.x, nn.y, nn.z);
      uv.push(corners[k][2], corners[k][3]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// palm/banana fronds as long textured strips that arch and droop
function frondStripGeo(n = 9, len = 3.4, droop = 1.5, width = 0.95, tilt = 0.35) {
  const pos = [], nor = [], uv = [];
  const segs = 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (i % 2) * 0.2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const lift = tilt * (i % 3 === 0 ? 1.3 : 1);
    const pt = (t) => [ca * len * t, lift * len * t - droop * t * t * 1.4, sa * len * t];
    for (let sI = 0; sI < segs; sI++) {
      const t0 = sI / segs, t1 = (sI + 1) / segs;
      const p0 = pt(t0), p1 = pt(t1);
      const nx = -sa, nz = ca;
      const w = width / 2;
      const q = [[p0[0] + nx * w, p0[1], p0[2] + nz * w, 0, t0], [p0[0] - nx * w, p0[1], p0[2] - nz * w, 1, t0],
        [p1[0] - nx * w, p1[1], p1[2] - nz * w, 1, t1], [p1[0] + nx * w, p1[1], p1[2] + nz * w, 0, t1]];
      for (const k of [0, 1, 2, 0, 2, 3]) {
        pos.push(q[k][0], q[k][1] - Math.abs(q[k][3] - 0.5) * 0.25, q[k][2]);
        const nn = new THREE.Vector3(ca * 0.4, 1, sa * 0.4).normalize();
        nor.push(nn.x, nn.y, nn.z);
        uv.push(q[k][3], q[k][4]);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

function foliageMaterial(map, sway = 0.12) {
  const m = litMat({ map, alphaTest: CUT, side: THREE.DoubleSide }, { roughness: 0.85, envMapIntensity: 0.45 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = wind;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 wPh = instanceMatrix[3].xz * 0.21;
        #else
          vec2 wPh = vec2(0.0);
        #endif
        float wAmp = ${sway.toFixed(3)} * max(0.0, position.y + 1.0);
        transformed.x += sin(uWind * 1.7 + wPh.x + position.y * 1.3) * wAmp;
        transformed.z += cos(uWind * 1.3 + wPh.y + position.x * 1.1) * wAmp * 0.7;`);
    // keep the outward normals on both sides of a card (no back-face flip)
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      #ifdef DOUBLE_SIDED
        normal *= faceDirection;
      #endif`);
  };
  m.customProgramCacheKey = () => 'foliage' + sway;
  return m;
}

const TYPES = {
  rubber: { trunkH: [6, 8.5], trunkR: [0.11, 0.16], canopy: 'blob', cR: [1.8, 2.6], cH: [2.2, 3.0], color: [0.22, 0.42, 0.18], trunkCol: [0.55, 0.52, 0.47] },
  alstonia: { trunkH: [3.2, 4.2], trunkR: [0.22, 0.3], canopy: 'tier', cR: [3.0, 4.0], cH: [1.2, 1.5], color: [0.28, 0.54, 0.2], trunkCol: [0.5, 0.46, 0.4] },
  round: { trunkH: [2.4, 3.4], trunkR: [0.2, 0.32], canopy: 'blob', cR: [3.0, 4.5], cH: [2.6, 3.6], color: [0.25, 0.48, 0.18], trunkCol: [0.42, 0.32, 0.24] },
  ashoka: { trunkH: [1.5, 1.8], trunkR: [0.12, 0.15], canopy: 'blob', cR: [0.95, 1.15], cH: [3.2, 3.8], color: [0.2, 0.42, 0.17], trunkCol: [0.4, 0.33, 0.26] },
  palm: { trunkH: [7, 10], trunkR: [0.14, 0.2], canopy: 'frond', cR: [1, 1.2], cH: [1, 1.2], color: [0.32, 0.55, 0.2], trunkCol: [0.55, 0.48, 0.38] },
  areca: { trunkH: [8, 11.5], trunkR: [0.055, 0.075], canopy: 'frond', cR: [0.5, 0.62], cH: [0.7, 0.9], color: [0.24, 0.45, 0.17], trunkCol: [0.72, 0.7, 0.62] }, // (หมาก)
  bush: { trunkH: [0, 0], trunkR: [0, 0], canopy: 'blob', cR: [0.7, 1.3], cH: [0.6, 1.0], color: [0.33, 0.58, 0.2], trunkCol: [0, 0, 0] },
  orchard: { trunkH: [1.6, 2.2], trunkR: [0.16, 0.22], canopy: 'blob', cR: [2.0, 2.8], cH: [2.2, 3.0], color: [0.2, 0.4, 0.16], trunkCol: [0.4, 0.3, 0.22] },
  banana: { trunkH: [1.8, 2.4], trunkR: [0.12, 0.15], canopy: 'leaf', cR: [0.85, 1.1], cH: [0.9, 1.1], color: [0.4, 0.62, 0.2], trunkCol: [0.95, 1.05, 0.6] }
};

export class Vegetation {
  constructor() { this.items = []; }

  add(type, x, z, scale = 1, opts = {}) {
    const t = TYPES[type];
    this.items.push({
      type, x, z, y: opts.y || 0,
      th: r.range(...t.trunkH) * scale, tr: r.range(...t.trunkR) * scale,
      cr: r.range(...t.cR) * scale, ch: r.range(...t.cH) * scale,
      rot: r() * Math.PI * 2, lean: r.range(-0.06, 0.06), leanDir: r() * Math.PI * 2,
      tint: r.range(0.82, 1.15), collide: opts.collide !== false
    });
  }

  // rows like a rubber plantation, skipping points where `skip(x,z)` is true
  plantation(type, x0, z0, x1, z1, dx, dz, rot = 0, skip = null, jitter = 0.4) {
    const c = Math.cos(rot), s = Math.sin(rot);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const hw = (x1 - x0) / 2, hd = (z1 - z0) / 2;
    for (let u = -hw; u <= hw; u += dx) for (let v = -hd; v <= hd; v += dz) {
      const x = cx + u * c + v * s + r.range(-jitter, jitter), z = cz - u * s + v * c + r.range(-jitter, jitter);
      if (skip && skip(x, z)) continue;
      this.add(type, x, z, r.range(0.9, 1.1));
    }
  }

  build(scene) {
    const tierQ = G.materialTier || 'high';
    const nCards = tierQ === 'high' ? 30 : tierQ === 'medium' ? 20 : 12;
    const barkTex = T.bark();
    const trunkMat = litMat({ map: barkTex }, { roughness: 0.95 });
    const leafMat = foliageMaterial(cardTexture(leafCanvas('round')), 0.1);
    const rubberMat = foliageMaterial(cardTexture(leafCanvas('rubber')), 0.14);
    const smallMat = foliageMaterial(cardTexture(leafCanvas('small')), 0.05);
    const frondMat = foliageMaterial(cardTexture(frondCanvas()), 0.18);
    const broadMat = foliageMaterial(cardTexture(bananaCanvas()), 0.14);
    this.mats = [leafMat, rubberMat, smallMat, frondMat, broadMat];
    const trunkGeo = new THREE.CylinderGeometry(0.7, 1, 1, 7, 1, true); trunkGeo.translate(0, 0.5, 0);
    const blobGeo = canopyGeo(nCards, { size: 1.15 });
    const blobLow = canopyGeo(Math.round(nCards * 0.7), { size: 1.25 });
    const bushGeo = canopyGeo(Math.round(nCards * 0.8), { size: 1.0, flat: 0.25 });
    const tierGeo = canopyGeo(Math.round(nCards * 1.6), { tiers: [[1.0, 0], [0.8, 1.05], [0.55, 2.0], [0.3, 2.8]], size: 0.85 });
    const fGeo = frondStripGeo(), bGeo = frondStripGeo(8, 1.75, 0.62, 0.62, 0.95);
    const CH = 90;
    const groups = new Map();
    const push = (key, geo, mat, m, color, cast) => {
      let g = groups.get(key);
      if (!g) { g = { geo, mat, mats: [], cols: [], cast }; groups.set(key, g); }
      g.mats.push(m.clone()); g.cols.push(color);
    };
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    const e = new THREE.Euler();
    for (const it of this.items) {
      const t = TYPES[it.type];
      const ck = `${Math.floor(it.x / CH)},${Math.floor(it.z / CH)}`;
      const lx = Math.cos(it.leanDir) * it.lean, lz = Math.sin(it.leanDir) * it.lean;
      if (it.th > 0) {
        e.set(lx, it.rot, lz); q.setFromEuler(e);
        p.set(it.x, it.y, it.z); sc.set(it.tr, it.th, it.tr);
        m.compose(p, q, sc);
        const tc = new THREE.Color(...t.trunkCol).multiplyScalar(it.tint);
        push('trunk' + ck, trunkGeo, trunkMat, m, tc, true);
        if (it.collide && G.physics) G.physics.add({ x: it.x, z: it.z, hx: Math.max(0.15, it.tr), hz: Math.max(0.15, it.tr), minY: it.y, maxY: it.y + it.th, tag: 'tree', walkable: false });
      }
      const topX = it.x + lx * it.th, topZ = it.z + lz * it.th, topY = it.y + it.th;
      const col = new THREE.Color(...t.color).multiplyScalar(it.tint);
      if (t.canopy === 'blob') {
        q.setFromEuler(e.set(0, it.rot, 0));
        p.set(topX, topY + it.ch * 0.45, topZ); sc.set(it.cr, it.ch, it.cr * 0.9);
        m.compose(p, q, sc);
        const kind = it.type === 'bush' ? 'bush' : it.type === 'rubber' ? 'rub' : it.type === 'orchard' ? 'orc' : 'blob';
        const geo = kind === 'bush' ? bushGeo : kind === 'blob' ? blobGeo : blobLow;
        const mat = kind === 'bush' ? smallMat : kind === 'rub' ? rubberMat : leafMat;
        push(kind + ck, geo, mat, m, col, true);
        if (it.type === 'ashoka') { // slim, drawn out to a point
          p.set(topX, topY + it.ch * 1.12, topZ); sc.set(it.cr * 0.58, it.ch * 0.62, it.cr * 0.55);
          m.compose(p, q, sc); push('blob' + ck, blobGeo, leafMat, m, col, true);
        }
        if (it.type === 'round') {
          p.set(topX + Math.cos(it.rot) * it.cr * 0.5, topY + it.ch * 0.15, topZ + Math.sin(it.rot) * it.cr * 0.5);
          sc.set(it.cr * 0.7, it.ch * 0.7, it.cr * 0.7);
          m.compose(p, q, sc);
          push('blob' + ck, blobGeo, leafMat, m, col.clone().multiplyScalar(0.9), true);
        }
      } else if (t.canopy === 'tier') {
        q.setFromEuler(e.set(0, it.rot, 0));
        p.set(topX, topY - 0.3, topZ); sc.set(it.cr, it.ch, it.cr);
        m.compose(p, q, sc);
        push('tier' + ck, tierGeo, smallMat, m, col, true);
        p.y = topY - 0.05; sc.set(it.tr * 0.62, it.ch * 2.75, it.tr * 0.62); // (the stem goes on through the storeys)
        m.compose(p, q, sc);
        push('trunk' + ck, trunkGeo, trunkMat, m, new THREE.Color(...t.trunkCol).multiplyScalar(it.tint), true);
      } else if (t.canopy === 'frond' || t.canopy === 'leaf') {
        q.setFromEuler(e.set(0, it.rot, 0));
        p.set(topX, topY, topZ); sc.set(it.cr, it.ch, it.cr);
        m.compose(p, q, sc);
        if (t.canopy === 'leaf') push('leaf' + ck, bGeo, broadMat, m, col, true); else push('frond' + ck, fGeo, frondMat, m, col, true);
      }
    }
    const meshes = [];
    for (const g of groups.values()) {
      const im = new THREE.InstancedMesh(g.geo, g.mat, g.mats.length);
      g.mats.forEach((mm, i) => { im.setMatrixAt(i, mm); im.setColorAt(i, g.cols[i]); });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = g.cast; im.receiveShadow = true;
      im.computeBoundingSphere();
      scene.add(im);
      meshes.push(im);
    }
    this.meshes = meshes;
    return meshes;
  }
}
