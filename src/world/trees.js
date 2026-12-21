// Instanced vegetation: rubber plantations (Mai Riang is rubber country),
// พญาสัตบรรณ (the school tree), coconut palms, mango/rain trees, bushes.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { rng } from '../core/util.js';
import { T } from './textures.js';

const r = rng(99);

function frondGeo(n = 9, len = 3.2, droop = 1.4) {
  const pos = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const segs = 4;
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs, t1 = (s + 1) / segs;
      const w0 = 0.35 * Math.sin(Math.PI * Math.max(0.15, t0)), w1 = 0.35 * Math.sin(Math.PI * Math.max(0.15, t1));
      const p0 = [ca * len * t0, -droop * t0 * t0, sa * len * t0];
      const p1 = [ca * len * t1, -droop * t1 * t1, sa * len * t1];
      const nx = -sa, nz = ca;
      const a0 = [p0[0] + nx * w0, p0[1], p0[2] + nz * w0], b0 = [p0[0] - nx * w0, p0[1], p0[2] - nz * w0];
      const a1 = [p1[0] + nx * w1, p1[1], p1[2] + nz * w1], b1 = [p1[0] - nx * w1, p1[1], p1[2] - nz * w1];
      pos.push(...a0, ...b0, ...a1, ...b0, ...b1, ...a1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function tieredGeo() {
  // three whorled tiers — the silhouette of an Alstonia scholaris (พญาสัตบรรณ)
  const parts = [];
  const tiers = [[1.0, 0], [0.78, 1.1], [0.52, 2.1], [0.28, 2.9]];
  for (const [rad, y] of tiers) {
    const c = new THREE.CylinderGeometry(rad * 0.7, rad, 0.7, 9, 1);
    c.translate(0, y, 0);
    parts.push(c.toNonIndexed());
  }
  const out = mergeSimple(parts);
  return out;
}

function mergeSimple(list) {
  let n = 0;
  for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    o += g.attributes.position.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
}

const TYPES = {
  rubber: { trunkH: [6, 8.5], trunkR: [0.11, 0.16], canopy: 'blob', cR: [1.8, 2.6], cH: [2.2, 3.0], color: [0.22, 0.42, 0.18], trunkCol: [0.55, 0.52, 0.47] },
  alstonia: { trunkH: [3.2, 4.2], trunkR: [0.22, 0.3], canopy: 'tier', cR: [3.0, 4.0], cH: [1.2, 1.5], color: [0.24, 0.5, 0.2], trunkCol: [0.5, 0.46, 0.4] },
  round: { trunkH: [2.4, 3.4], trunkR: [0.2, 0.32], canopy: 'blob', cR: [3.0, 4.5], cH: [2.6, 3.6], color: [0.25, 0.48, 0.18], trunkCol: [0.42, 0.32, 0.24] },
  palm: { trunkH: [7, 10], trunkR: [0.14, 0.2], canopy: 'frond', cR: [1, 1.2], cH: [1, 1.2], color: [0.32, 0.55, 0.2], trunkCol: [0.55, 0.48, 0.38] },
  bush: { trunkH: [0, 0], trunkR: [0, 0], canopy: 'blob', cR: [0.7, 1.3], cH: [0.6, 1.0], color: [0.25, 0.5, 0.2], trunkCol: [0, 0, 0] },
  orchard: { trunkH: [1.6, 2.2], trunkR: [0.16, 0.22], canopy: 'blob', cR: [2.0, 2.8], cH: [2.2, 3.0], color: [0.2, 0.4, 0.16], trunkCol: [0.4, 0.3, 0.22] },
  banana: { trunkH: [1.8, 2.4], trunkR: [0.12, 0.15], canopy: 'frond', cR: [0.6, 0.8], cH: [0.8, 1.0], color: [0.45, 0.65, 0.25], trunkCol: [0.45, 0.55, 0.3] }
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
    const leafTex = T.leaves(120);
    const barkTex = T.bark();
    const trunkMat = new THREE.MeshLambertMaterial({ map: barkTex });
    const leafMat = new THREE.MeshLambertMaterial({ map: leafTex, flatShading: true });
    const frondMat = new THREE.MeshLambertMaterial({ map: leafTex, side: THREE.DoubleSide });
    const trunkGeo = new THREE.CylinderGeometry(0.7, 1, 1, 6, 1, true); trunkGeo.translate(0, 0.5, 0);
    const blobGeo = new THREE.IcosahedronGeometry(1, 1);
    const blobLow = new THREE.IcosahedronGeometry(1, 0);
    const tierGeo = tieredGeo();
    const fGeo = frondGeo();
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
        const low = it.type === 'rubber' || it.type === 'orchard' || it.type === 'bush';
        push((low ? 'blobL' : 'blob') + ck, low ? blobLow : blobGeo, leafMat, m, col, true);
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
        push('tier' + ck, tierGeo, leafMat, m, col, true);
      } else if (t.canopy === 'frond') {
        q.setFromEuler(e.set(0, it.rot, 0));
        p.set(topX, topY, topZ); sc.set(it.cr, it.ch, it.cr);
        m.compose(p, q, sc);
        push('frond' + ck, fGeo, frondMat, m, col, true);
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
