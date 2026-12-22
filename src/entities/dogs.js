// The campus dogs. They wait around ครูเรย์'s food bowls, trot about nearby,
// and can be petted.
import * as THREE from 'three';
import { litMat } from '../world/builder.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G } from '../core/game.js';
import { damp, dampAngle, rng } from '../core/util.js';

let mat = null;
const dogMat = () => mat || (mat = litMat({ vertexColors: true }, { roughness: 0.85 }));

function box(list, color, sx, sy, sz, x, y, z, rx = 0, ball = false) {
  let g = ball ? new THREE.SphereGeometry(0.5, 8, 6) : new THREE.BoxGeometry(1, 1, 1);
  g = g.toNonIndexed(); g.deleteAttribute('uv');
  g.scale(sx, sy, sz); if (rx) g.rotateX(rx); g.translate(x, y, z);
  const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = 0.88 + 0.12 * (g.attributes.normal.getY(i) * 0.5 + 0.5); col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  list.push(g);
}
const merged = (P) => { const g = mergeGeometries(P); for (const p of P) p.dispose(); return new THREE.Mesh(g, dogMat()); };

function buildDog(coat, light) {
  const g = new THREE.Group(), P = [];
  box(P, coat, 0.21, 0.23, 0.5, 0, 0.42, 0, 0, true); box(P, coat, 0.19, 0.2, 0.4, 0, 0.42, 0);
  box(P, light, 0.15, 0.12, 0.3, 0, 0.34, 0.05);
  box(P, coat, 0.12, 0.2, 0.13, 0, 0.53, 0.22, 0.5);
  const body = merged(P); g.add(body);
  const H = [];
  box(H, coat, 0.17, 0.16, 0.18, 0, 0, 0, 0, true); box(H, light, 0.08, 0.075, 0.14, 0, -0.03, 0.11);
  box(H, '#16110d', 0.035, 0.03, 0.02, 0, -0.005, 0.185);
  for (const s of [1, -1]) { box(H, coat, 0.045, 0.09, 0.03, s * 0.055, 0.09, -0.02); box(H, '#16110d', 0.02, 0.02, 0.012, s * 0.04, 0.02, 0.078); }
  const head = merged(H); head.position.set(0, 0.63, 0.3); g.add(head);
  const T = []; box(T, coat, 0.04, 0.24, 0.04, 0, 0.11, 0); const tail = merged(T); tail.position.set(0, 0.48, -0.23); tail.rotation.x = -0.6; g.add(tail);
  const legs = [];
  for (const [x, z] of [[0.07, 0.16], [-0.07, 0.16], [0.07, -0.16], [-0.07, -0.16]]) {
    const L = []; box(L, coat, 0.05, 0.26, 0.055, 0, -0.13, 0); box(L, light, 0.055, 0.08, 0.07, 0, -0.28, 0.01);
    const m = merged(L); m.position.set(x, 0.32, z); g.add(m); legs.push(m);
  }
  return { group: g, head, tail, legs };
}

const DOGS = [
  { name: 'เจ้าน้ำตาล', coat: '#8a5a32', light: '#d9b98c' },
  { name: 'เจ้าดำ', coat: '#26211d', light: '#7a6552' },
  { name: 'เจ้าขาว', coat: '#ddd2bd', light: '#f6f1e6' }
];

export class Dogs {
  constructor(scene) { this.scene = scene; this.list = []; this.R = rng(41); }

  // `at`: the spot on the open ground floor of อาคาร 1 where ครูเรย์ feeds them
  spawnAll({ x, y, z }) {
    this.home = [x, z];
    // food bowls in front of the teacher
    const P = [];
    for (let i = 0; i < 3; i++) { box(P, '#b8c0c8', 0.24, 0.07, 0.24, (i - 1) * 0.55, 0.035, 0.75 + (i === 1 ? 0.2 : 0), 0, false); box(P, '#8a5a2e', 0.19, 0.03, 0.19, (i - 1) * 0.55, 0.07, 0.75 + (i === 1 ? 0.2 : 0)); }
    const bowls = merged(P); bowls.position.set(x, y, z); this.scene.add(bowls);
    DOGS.forEach((d, i) => {
      const m = buildDog(d.coat, d.light);
      this.scene.add(m.group);
      const bx = x + (i - 1) * 0.55, bz = z + 1.35 + (i === 1 ? 0.2 : 0);
      this.list.push({ ...d, ...m, i, bowl: [bx, bz], pos: new THREE.Vector3(bx, G.physics.groundAt(bx, bz, y + 0.5), bz), h: Math.PI, state: 'eat', t: 4 + i * 5, sp: 0, ph: i, happy: 0 });
    });
    G.interact.provider((px, py, pz) => {
      let best = null, bd = 1.5;
      for (const d of this.list) { const q = Math.hypot(d.pos.x - px, d.pos.z - pz); if (q < bd && Math.abs(d.pos.y - py) < 1) { bd = q; best = d; } }
      return best ? [{ x: best.pos.x, y: best.pos.y, z: best.pos.z, r: 1.5, label: 'ลูบหัว ' + best.name, run: () => this.pet(best) }] : null;
    });
  }

  pet(d) {
    d.happy = 4; d.state = 'sit'; d.t = 4; d.sp = 0;
    G.audio.tone(520, 0.07, { vol: 0.12, slide: -160 });
    G.hud.subtitle(d.name, this.R.pick(['โฮ่ง! (หางกระดิกใหญ่เลย)', 'หงิง ๆ (ชอบให้ลูบหัว)', 'โฮ่ง ๆ!']), 2.5);
  }

  update(dt) {
    const p = G.player.pos;
    for (const d of this.list) {
      const far = Math.hypot(d.pos.x - p.x, d.pos.z - p.z);
      d.group.visible = far < 90;
      if (far > 90) continue;
      d.t -= dt; d.happy = Math.max(0, d.happy - dt);
      if (d.t <= 0) {
        if (d.state === 'walk' || d.state === 'sit') { d.state = this.R() < 0.6 ? 'back' : 'walk'; }
        else d.state = 'walk';
        if (d.state === 'walk') { const a = this.R() * Math.PI * 2, r = this.R.range(1.6, 3.4); d.to = [this.home[0] + Math.cos(a) * r, this.home[1] + Math.sin(a) * r]; } else d.to = d.bowl;
        d.t = 9;
      }
      let sp = 0;
      if (d.state === 'walk' || d.state === 'back') {
        const dx = d.to[0] - d.pos.x, dz = d.to[1] - d.pos.z, q = Math.hypot(dx, dz);
        if (q < 0.12) { const back = d.state === 'back'; d.state = back ? 'eat' : 'sit'; d.t = back ? this.R.range(8, 16) : this.R.range(3, 7); if (back) d.want = Math.PI; }
        else {
          sp = 1.3; d.want = Math.atan2(dx, dz);
          d.pos.x += dx / q * Math.min(q, sp * dt); d.pos.z += dz / q * Math.min(q, sp * dt);
          G.physics.resolveCircle(d.pos, 0.2, d.pos.y + 0.3, d.pos.y + 0.7);
        }
      }
      if (d.want != null) d.h = dampAngle(d.h, d.want, 7, dt);
      d.pos.y = damp(d.pos.y, G.physics.groundAt(d.pos.x, d.pos.z, d.pos.y + 0.4), 15, dt);
      d.sp = damp(d.sp, sp, 8, dt); d.ph += dt * (2 + d.sp * 7);
      const eat = d.state === 'eat' ? 1 : 0, sit = d.state === 'sit' ? 1 : 0, sw = Math.sin(d.ph) * 0.5 * Math.min(1, d.sp);
      d.legs.forEach((l, k) => { l.rotation.x = (k === 0 || k === 3 ? sw : -sw) - (k > 1 ? sit * 1.1 : 0); });
      d.head.position.y = damp(d.head.position.y, eat ? 0.27 + Math.sin(d.ph * 3) * 0.015 : 0.63, 6, dt); d.head.position.z = damp(d.head.position.z, eat ? 0.4 : 0.3, 6, dt);
      d.head.rotation.x = damp(d.head.rotation.x, eat ? 0.7 : 0, 6, dt);
      d.tail.rotation.z = Math.sin(G.time * (d.happy ? 22 : 9) + d.i) * (d.happy ? 0.8 : 0.35);
      d.group.position.copy(d.pos); d.group.rotation.set(-sit * 0.32, d.h, 0, 'YXZ'); d.group.position.y -= sit * 0.04;
    }
  }
}
