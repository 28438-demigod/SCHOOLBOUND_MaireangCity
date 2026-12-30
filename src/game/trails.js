// What a shot leaves behind it in the air (user): a streak of light after a bullet, white wind
// after a slingshot's pellet, smoke after ฉับโผงยักษ์. Each is a ribbon through the places the
// shot has been, turned to the camera; it fades from the far end. One mesh for light and one
// for wind and smoke, built anew while there is something to see.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp } from '../core/util.js';

// life: seconds a place stays to be seen; step: metres between places; w: half the width, new and old
const KINDS = {
  light: { glow: true, life: 0.13, step: 2.2, w: [0.028, 0.012], color: [1, 0.86, 0.5], a: 0.95 },
  spark: { glow: true, life: 0.2, step: 1.1, w: [0.03, 0.008], color: [1, 0.6, 0.18], a: 0.9 }, // the seeds of ปืนหักคอ
  wind: { life: 0.6, step: 0.3, w: [0.032, 0.012], color: [1, 1, 1], a: 0.95, twist: 3 },
  smoke: { life: 1.5, step: 0.5, w: [0.07, 0.3], color: [0.27, 0.27, 0.27], a: 0.9, rough: true, rise: 0.22 }
};
const QUADS = 1400;

// soft at both edges; the second half of the sheet is clouded, for smoke
function sheet() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const x = c.getContext('2d'), im = x.createImageData(128, 128), R = [];
  for (let i = 0; i < 90; i++) R.push([64 + Math.random() * 64, Math.random() * 128, 5 + Math.random() * 11, 0.25 + Math.random() * 0.4]);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) {
    const k = (j * 128 + i) * 4, u = (i % 64) / 63 * 2 - 1; let a = Math.pow(1 - u * u, 1.4);
    if (i >= 64) { let s = 0; for (const [cx, cy, r, w] of R) { const dy = Math.min(Math.abs(j - cy), 128 - Math.abs(j - cy)), d = Math.hypot(i - cx, dy) / r; if (d < 1) s += (1 - d * d) * w; } a *= clamp(0.25 + s, 0, 1); }
    im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = a * 255;
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; return t;
}

export class Trails {
  constructor(scene) {
    const map = sheet();
    this.list = [];
    this.layers = [true, false].map((glow) => {
      const g = new THREE.BufferGeometry(), N = QUADS * 4, ix = new Uint16Array(QUADS * 6);
      for (let q = 0; q < QUADS; q++) ix.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 2, q * 4 + 1, q * 4 + 3], q * 6);
      const at = (n) => { const a = new THREE.BufferAttribute(new Float32Array(N * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
      g.setAttribute('position', at(3)); g.setAttribute('uv', at(2)); g.setAttribute('color', at(4)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setDrawRange(0, 0);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending }));
      m.frustumCulled = false; m.visible = false; m.renderOrder = 6; scene.add(m);
      return { glow, m, g };
    });
  }
  // a new one from here; `to` as the shot flies on, `end` when it has stopped
  start(kind, x, y, z) { const t = { K: KINDS[kind], kind, pts: [x, y, z, G.time, 0], len: 0, done: false, turn: Math.random() * 6 }; this.list.push(t); return t; }
  to(t, x, y, z) {
    const p = t.pts, n = p.length - 5, dx = x - p[n], dy = y - p[n + 1], dz = z - p[n + 2], d = Math.hypot(dx, dy, dz), k = Math.max(1, Math.round(d / t.K.step));
    if (d < 1e-3) return;
    for (let i = 1; i <= k; i++) p.push(p[n] + dx * i / k, p[n + 1] + dy * i / k, p[n + 2] + dz * i / k, G.time, t.len + d * i / k);
    t.len += d;
  }
  end(t) { if (t) t.done = true; }

  update() {
    if (!this.list.length) { for (const l of this.layers) l.m.visible = false; return; }
    const now = G.time, cam = G.camera.position;
    this.list = this.list.filter((t) => { const p = t.pts; let c = 0; while (c < p.length && now - p[c + 3] > t.K.life) c += 5; if (c >= p.length && !t.done) c = p.length - 5; if (c > 0) p.splice(0, c); return p.length > 0 && !(t.done && p.length <= 5 && now - p[3] > 0.05); });
    for (const l of this.layers) {
      const P = l.g.attributes.position.array, U = l.g.attributes.uv.array, C = l.g.attributes.color.array; let q = 0;
      for (const t of this.list) {
        const K = t.K, p = t.pts, n = p.length / 5; if (!!K.glow !== l.glow || n < 2) continue;
        for (let s = 0; s < (K.twist || 1); s++) for (let i = 0, had = false; i < n; i++) {
          const o = i * 5, a = Math.max(0, i - 1) * 5, b = Math.min(n - 1, i + 1) * 5, age = clamp((now - p[o + 3]) / K.life, 0, 1);
          let x = p[o], y = p[o + 1], z = p[o + 2], dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2]; const l3 = Math.hypot(dx, dy, dz) || 1; dx /= l3; dy /= l3; dz /= l3;
          if (K.twist) { // three threads round one another, opening as they fade: the wind of it
            const h = Math.hypot(dx, dz) || 1, rx = dz / h, rz = -dx / h, th = p[o + 4] * 1.5 + t.turn + s * 2.094, r = (0.018 + 0.09 * age) * Math.min(1, p[o + 4] * 0.8), c = Math.cos(th) * r, v = Math.sin(th) * r;
            x += rx * c - dy * dx / h * v; y += h * v; z += rz * c - dy * dz / h * v;
          }
          if (K.rise) { const w = p[o + 4] * 0.9 + t.turn; y += K.rise * age * age + Math.sin(w * 1.7) * 0.05 * age; x += Math.sin(w) * 0.09 * age; z += Math.cos(w * 1.3) * 0.09 * age; }
          let sx = dy * (cam.z - z) - dz * (cam.y - y), sy = dz * (cam.x - x) - dx * (cam.z - z), sz = dx * (cam.y - y) - dy * (cam.x - x); const w = (K.w[0] + (K.w[1] - K.w[0]) * Math.sqrt(age)) / (Math.hypot(sx, sy, sz) || 1); sx *= w; sy *= w; sz *= w;
          const alpha = K.a * (K.rough ? (1 - age) : (1 - age) * (1 - age)) * Math.min(1, (p[o + 4] + 0.1) * 1.4), v = p[o + 4] * (K.rough ? 0.55 : 0.1) + t.turn;
          // this place is the end of one piece and the start of the next
          for (const e of [had && q > 0 ? (q - 1) * 4 + 2 : -1, i < n - 1 && q < QUADS ? q * 4 : -1]) {
            if (e < 0) continue;
            for (let k = 0; k < 2; k++) {
              const m = e + k, d = k ? 1 : -1; P[m * 3] = x + sx * d; P[m * 3 + 1] = y + sy * d; P[m * 3 + 2] = z + sz * d;
              U[m * 2] = K.rough ? 0.508 + k * 0.484 : 0.008 + k * 0.484; U[m * 2 + 1] = v; C[m * 4] = K.color[0]; C[m * 4 + 1] = K.color[1]; C[m * 4 + 2] = K.color[2]; C[m * 4 + 3] = alpha;
            }
          }
          if (i < n - 1 && q < QUADS) { q++; had = true; } else had = false;
        }
      }
      l.m.visible = q > 0; l.g.setDrawRange(0, q * 6);
      if (q) for (const [k, n] of [['position', 3], ['uv', 2], ['color', 4]]) { const a = l.g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, q * 4 * n); a.needsUpdate = true; }
    }
  }
}
