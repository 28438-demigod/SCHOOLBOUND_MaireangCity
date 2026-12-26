// Little scenes that go on by themselves in the school yard (user):
//  - ศรีพุท and ขาวมี (ม.1/2), who carry a tank of fighting fish up and down together;
//  - ประธานต้นอ้อ, who steps into the open drain beside the road between the canteen and
//    the futsal court, every single time, and สแน็ป into the one before the light blue building;
//  - the smell round เขียว and เมฆ, who come to school in muddy clothes;
//  - the flies and the stink over the rubbish heap beside ห้องน้ำร้าง, and what people say of it;
//  - ครูหมี with a whistle at the shut gate of โรงเรียนวัดไม้เรียง.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G } from '../core/game.js';
import { clamp, damp, lerp } from '../core/util.js';
import { litMat } from '../world/builder.js';
import { texFromCanvas } from '../world/textures.js';
import { pointInPoly } from './player.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const LEN = 0.8, WIDE = 0.29, HIGH = 0.27, GAP = 1.36; // the tank; how far apart the two walk
const FREE = ['walk', 'wait', 'pause', 'idle'];

const PUT = ['วาง ๆ ๆ เดี๋ยวปลาตกใจ!', 'ปลาก่อน! วางตู้ก่อน!'];
const LIFT = ['นับสามนะ หนึ่ง สอง ฮึบ!', 'เอ้า ยก! เบา ๆ นะ'];
// who falls in: on the way down, down there, and out again; and to whoever helps
const FALLS = {
  tonor: [['โอ๊ย!! ท่ออีกแล้ว!', 'เฮ้ย! ฝาท่อไปไหน!', 'อ้าว... ตุ้บ!'], ['ทำเรื่องขอฝาท่อไปสามรอบแล้วนะ', 'ประธานสบายดี ไม่ต้องถ่ายรูป', 'วาระแรกของสภานักเรียน: ฝาท่อ', 'ในนี้เย็นดีนะ จริง ๆ'], ['ไม่มีใครเห็นใช่ม้าย...', 'โอเค ไปต่อ งานสภารออยู่', 'พรุ่งนี้จะเดินอีกฝั่ง... มั้ง'], ['ขอบใจนะ! เรื่องนี้เก็บเป็นความลับด้วย', 'ขอบคุณมาก! สมัยหน้าเลือกเราอีกนะ']],
  snap: [['เฮ้ย!! ใครผลัก!', 'ว่าแล้ว! มันวางกับดักไว้!', 'อ๊าก! ท่อมันรออยู่!'], ['ใครอยู่ข้างบน! ตอบมา!', 'ท่อนี้มันตามเรามาแน่ ๆ', 'เมื่อวานรูมันอยู่ตรงโน้น... ขยับมาเองชัวร์', 'อย่าเพิ่งขึ้น... เผื่อมันยังอยู่'], ['ปลอดภัย... หรือเปล่า?', 'มีคนมองอยู่ รู้สึกได้เลย', 'รอบหน้าจะไม่หันหลัง... แต่ก็ต้องหันอยู่ดี'], ['ขอบใจ... เดี๋ยว นายมาช่วยทันได้ไง?!', 'ขอบใจนะ แต่ถอยไปสามก้าวก่อน']]
};
const REEK = ['เหม็นเน่า!!', 'กลั้นหายใจ เดินเร็ว ๆ!', 'แหวะ... ข้าวกล่องใครเนี่ย', 'แมลงวันมาทั้งหมู่บ้านเลย', 'โอ้โห กลิ่นขึ้นสมอง'], EMPTY = ['ขยะทั้งโรงเรียนมาจบตรงนี้แหละ', 'อึ๊บ! ถุงนี้หนักจัง', 'แยกขยะกันมั่งก็ดีนะ'];
const SHUT = ['ปรี๊ด!! ห้ามเข้า! ประตูปิดอยู่!', 'ปรี๊ด! ถอยออกมาจากรั้วเลย!', 'ปรี๊ด! ปีนไม่ได้นะ ครูเห็นอยู่!'], SLOW = ['ปรี๊ด!! ขับช้า ๆ! หน้าโรงเรียน!', 'ปรี๊ด! เบา ๆ หน่อย เด็กข้ามถนน!'];
const SCARE = ['ใครอะ!!', 'เดินตามเรามาใช่ม้าย!', 'เมื่อกี้ได้ยินเสียงม้าย?', 'อย่าเข้ามาเงียบ ๆ แบบนี้ดิ!'];

// ---- the tank: four rooms, a fish in each (they would fight)
function fishGeo(body, fin) {
  const P = [], add = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const q = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) q.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); P.push(g); };
  const fan = (cx, cy, r, a0, a1, c, w = 0.12) => { // a fin like a fan, both sides, its edge in waves
    const v = [], n = 12, at = (i) => { const a = a0 + (a1 - a0) * i / n, q = r * (1 + (i % 2 ? w : -w)); return [0.004 * (i % 2 ? 1 : -1), cy + Math.sin(a) * q, cx + Math.cos(a) * q]; };
    for (let i = 0; i < n; i++) { const a = [0, cy, cx], b = at(i), d = at(i + 1); v.push(...a, ...b, ...d, ...a, ...d, ...b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); add(g, c);
  };
  { const g = new THREE.SphereGeometry(1, 10, 7); g.scale(0.0095, 0.0125, 0.034); add(g, body); }
  fan(-0.026, 0, 0.056, Math.PI * 0.62, Math.PI * 1.38, fin); fan(-0.004, 0.006, 0.04, Math.PI * 0.42, Math.PI * 0.8, fin); fan(0.0, -0.006, 0.046, Math.PI * 1.15, Math.PI * 1.66, fin);
  for (const s of [1, -1]) { const g = new THREE.SphereGeometry(0.0028, 6, 5); g.translate(s * 0.0072, 0.003, 0.024); add(g, '#0c0c0e'); }
  return mergeGeometries(P);
}
function tank() {
  const g = new THREE.Group(), P = [], box = (c, x, y, z, w, h, d) => { const b = new THREE.BoxGeometry(w, h, d).toNonIndexed(); b.deleteAttribute('uv'); b.translate(x, y, z); const q = new THREE.Color(c), n = b.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) q.toArray(a, i * 3); b.setAttribute('color', new THREE.BufferAttribute(a, 3)); P.push(b); };
  box('#8a6238', 0, 0.011, 0, WIDE + 0.03, 0.022, LEN + 0.03); box('#d8c79a', 0, 0.031, 0, WIDE - 0.012, 0.018, LEN - 0.012); // the board they hold, and sand
  for (const y of [0.026, HIGH + 0.018]) { for (const s of [1, -1]) { box('#15161a', s * WIDE / 2, y, 0, 0.012, 0.012, LEN + 0.012); box('#15161a', 0, y, s * LEN / 2, WIDE + 0.012, 0.012, 0.012); } }
  for (const x of [1, -1]) for (const z of [1, -1]) box('#15161a', x * WIDE / 2, HIGH / 2 + 0.02, z * LEN / 2, 0.01, HIGH, 0.01);
  for (const k of [-1, 0, 1]) box('#2c3a44', 0, 0.02 + (HIGH - 0.03) / 2, k * LEN / 4, WIDE - 0.01, HIGH - 0.03, 0.005);
  for (const [z, c, h] of [[-0.34, '#3f8a3a', 0.12], [-0.13, '#58a344', 0.09], [0.06, '#3f8a3a', 0.13], [0.33, '#6bb24c', 0.1]]) for (const d of [-0.012, 0, 0.012]) box(c, -0.09 + d * 2, 0.04 + h / 2, z + d, 0.008, h * (1 - Math.abs(d) * 18), 0.004); // weed
  const solid = new THREE.Mesh(mergeGeometries(P), litMat({ vertexColors: true }, { roughness: 0.6 })); solid.castShadow = true;
  const water = new THREE.Mesh(new THREE.BoxGeometry(WIDE - 0.008, HIGH - 0.075, LEN - 0.008), new THREE.MeshBasicMaterial({ color: 0x7fd0e6, transparent: true, opacity: 0.2, depthWrite: false }));
  water.position.y = 0.04 + (HIGH - 0.075) / 2;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(WIDE, HIGH, LEN), new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.13, depthWrite: false }));
  glass.position.y = 0.022 + HIGH / 2; glass.renderOrder = 2;
  g.add(solid, water, glass);
  const mat = litMat({ vertexColors: true, side: THREE.DoubleSide }, { roughness: 0.45 });
  g.userData.fish = [['#b3121c', '#e8323a'], ['#17318f', '#3a78e8'], ['#e9e4da', '#f29ab8'], ['#0f6a62', '#29c0a6']].map(([a, b], i) => { const m = new THREE.Mesh(fishGeo(a, b), mat); m.scale.setScalar(1.25); m.userData.z = (i - 1.5) * LEN / 4; m.position.set(0, 0.14, m.userData.z); g.add(m); return m; });
  return g;
}

export class Skits {
  constructor(mgr) { this.mgr = mgr; this.up = true; this.k = 1; this.box = null; this.from = new THREE.Vector3(); this.airs = []; }

  init() {
    this.a = this.mgr.get('sriphut'); this.b = this.mgr.get('khaomi');
    this.box = tank(); this.box.visible = false; this.mgr.scene.add(this.box);
    const c = document.createElement('canvas'); c.width = 32; c.height = 128;
    const x = c.getContext('2d'), fade = x.createLinearGradient(0, 0, 0, 128); fade.addColorStop(0, 'rgba(255,255,255,0)'); fade.addColorStop(0.3, '#fff'); fade.addColorStop(0.75, '#fff'); fade.addColorStop(1, 'rgba(255,255,255,0)');
    x.strokeStyle = fade; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(16 + Math.sin(i / 40 * Math.PI * 4) * 8, 6 + i * 2.9); x.stroke();
    const map = texFromCanvas(c, { repeat: false });
    this.stink(map);
    for (const n of this.mgr.list) if (n.def.smell) {
      const g = new THREE.Group(); g.visible = false; this.mgr.scene.add(g);
      for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: 0xb9c46a, transparent: true, depthWrite: false, opacity: 0 })); s.scale.set(0.1, 0.38, 1); g.add(s); }
      this.airs.push({ n, g });
    }
  }

  // ---- the rubbish heap: flies in a cloud over it, and the smell going up in waves
  stink(map) {
    const d = G.world.spots.dump, N = 70, g = new THREE.BufferGeometry(); if (!d) return;
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
    const flies = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x0c0c0c, size: 0.035, transparent: true, opacity: 0.9, depthWrite: false })), fume = new THREE.Group(); flies.frustumCulled = false; flies.visible = fume.visible = false;
    for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: 0xa9bd4e, transparent: true, depthWrite: false, opacity: 0 })); s.scale.set(0.34, 1.5, 1); fume.add(s); }
    this.mgr.scene.add(flies, fume); fume.position.set(d.x, d.y, d.z);
    this.heap = { ...d, flies, fume, seeds: Array.from({ length: N }, () => [Math.random() * 6.28, 0.6 + Math.random() * 3.6, 0.5 + Math.random() * 1.5, 0.7 + Math.random() * 1.6, Math.random() * 6.28]), hum: 0, say: 0, day: -1 };
  }
  reeks(dt) {
    const h = this.heap, p = G.player; if (!h) return;
    const d = Math.hypot(p.pos.x - h.x, p.pos.z - h.z), on = d < 34 && Math.abs(p.pos.y - h.y) < 9; h.flies.visible = h.fume.visible = on;
    const near = on && !G.cutCam ? clamp((9 - d) / 5, 0, 1) : 0; h.k = damp(h.k || 0, near, 3, dt); G.hud.stink(h.k);
    if (!on) return;
    const t = G.time, a = h.flies.geometry.attributes.position;
    h.seeds.forEach(([o, r, y, w, q], i) => { const u = o + t * w, e = Math.sin(t * 5.3 * w + q); a.setXYZ(i, h.x + Math.cos(u) * r * 0.62 + e * 0.16, h.y + y + Math.sin(t * 3.1 * w + q) * 0.3, h.z + Math.sin(u * 1.13 + q) * r + Math.cos(t * 6.1 * w + o) * 0.14); });
    a.needsUpdate = true;
    h.fume.children.forEach((s, i) => { const k = (t * 0.16 + i / 9) % 1, b = i * 2.4; s.position.set(Math.cos(b) * (0.5 + i % 3 * 0.5), 0.9 + k * 2.6, Math.sin(b) * (0.6 + i % 4 * 0.75)); s.material.opacity = 0.5 * Math.sin(Math.PI * k) * clamp((34 - d) / 10, 0, 1); });
    // the hum of the flies
    if ((h.hum -= dt) <= 0 && d < 11) { h.hum = 0.22 + Math.random() * 0.4; const f = 170 + Math.random() * 90; G.audio.tone(f, 0.34, { type: 'sawtooth', vol: 0.016 * Math.pow(1 - d / 11, 1.5), slide: (Math.random() - 0.5) * 50 }); }
    if (d < 6 && h.day !== G.clock.day && !G.cutCam && p.control) { h.day = G.clock.day; G.hud.notify('🤢 <b>กองขยะ</b> เหม็นเน่ามาก! ขยะทั้งโรงเรียนมาทิ้งที่นี่', 'bad', 4); }
    // whoever goes past
    if ((h.say -= dt) <= 0) {
      h.say = 0.5;
      for (const n of this.mgr.list) {
        if (!n.present || !FREE.includes(n.state) || n.talkT > 0 || t < (n.reekT ?? 0) || n.def.smell) continue;
        const dx = n.pos.x - h.x, dz = n.pos.z - h.z; if (dx * dx + dz * dz > 100 || n.pos.distanceTo(p.pos) > 26) continue;
        n.reekT = t + 70; h.say = 5; n.say(pick(n.type === 'janitor' ? EMPTY : REEK), 2.4); break;
      }
    }
  }
  // Whoever is inside that school all the same (a game saved there before it had its fence) is
  // put out in front of the gate: from in there nobody could get out again.
  keepOut() {
    const W = G.world.spots.wat, p = G.player, { x, z } = p.pos; if (x < 134 || x > 322 || z < 20 || z > 105 || G.cutCam) return;
    for (const [a, b] of [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) if (!pointInPoly(x + a, z + b, W.poly)) return;
    if (p.vehicle) G.vehicles.exit(p, true);
    p.climb = null; p.spawn(W.apron[0], G.terrain.h(...W.apron) + 0.1, W.apron[1], Math.PI); G.hud.notify('โรงเรียนวัดไม้เรียง<b>ยังไม่เปิดให้เข้า</b> ออกมารอหน้าประตูก่อนนะ', '', 4);
  }
  // ---- ครูหมี: the whistle for whoever comes right up to the gate or the wall, or races past
  watch(dt) {
    const n = this.mgr.get('mee'), W = G.world.spots.wat, p = G.player; if (!n || !n.present || n.out || !FREE.includes(n.state) || n.goalKey !== 'watgate' || n.talkT > 0 || G.cutCam) return;
    const d = n.pos.distanceTo(p.pos), v = p.vehicle; if (d > 30) return;
    if (n.state === 'idle' && !this.met && d < 9 && !v) { this.met = true; n.say('หยุดก่อน โรงเรียนยังไม่เปิดนะ', 3); return; }
    const dx = p.pos.x - W.gate[0], dz = p.pos.z - W.gate[1], c = Math.cos(W.rot), s = Math.sin(W.rot), u = dx * c - dz * s, w = dx * s + dz * c; // (u along the gate, w into the school)
    const why = v ? (Math.abs(v.speed || 0) > 15 && d < 22 ? SLOW : null) : (Math.abs(u) < 3.6 && w > -0.95) || (d < 22 && p.climb) ? SHUT : null;
    if (!why || G.time < (this.blowT ?? 0)) return;
    this.blowT = G.time + 7; G.audio.whistle(n.pos); n.say(pick(why), 2.6); n.model.set('point', true); setTimeout(() => n.model.set('point', false), 1300);
    n.heading = Math.atan2(p.pos.x - n.pos.x, p.pos.z - n.pos.z);
  }

  // ---- the two with the tank. `up`: they are carrying it; otherwise it stands on the ground
  // at `box` and they go back to it, one at each end, as soon as they can.
  goal(n) {
    if (this.up) return n === this.b ? { key: 'carry', type: 'carry' } : { key: 'patrol', type: 'patrol', route: n.def.route };
    const h = this.box.rotation.y, s = n === this.b ? 1 : -1, p = this.box.position, x = p.x + Math.sin(h) * s * GAP / 2, z = p.z + Math.cos(h) * s * GAP / 2;
    return { key: 'totank', type: 'spot', x, y: p.y, z, h: h + (s > 0 ? Math.PI : 0), pose: null };
  }
  // a new day, or the clock has jumped
  reset() { this.up = !(this.a && [this.a, this.b].some((n) => n.out && n.outDay === G.clock.day)); this.k = 1; if (!this.up && !this.box.visible) { const w = G.world.nav.nodes[G.world.nav.id(this.a.def.route[0])]; this.box.position.set(w.x, w.y, w.z); this.box.visible = true; } }
  // ขาวมี takes hold of the other end
  join(n) {
    n.state = 'carry'; n.path = null; n.targetHeading = null;
    if (!this.a.present) { n.hide(); return; }
    n.appear(this.a.pos.x - Math.sin(this.a.heading) * GAP, this.a.pos.y, this.a.pos.z - Math.cos(this.a.heading) * GAP, this.a.heading);
  }
  holds(n) { return this.up && this.a.present && this.b.present && (n === this.a || n === this.b); }
  listening(n) { return this.up && (n === this.a || n === this.b) && (this.a.heed || this.b.heed); }
  // Where ศรีพุท goes, the tank and the other one follow, like a trailer; they face each
  // other, so one of them always walks backwards.
  trail(n, dt) {
    const a = this.a, px = n.pos.x, pz = n.pos.z;
    let dx = px - a.pos.x, dz = pz - a.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.05) { dx = -Math.sin(a.heading); dz = -Math.cos(a.heading); d = 1; }
    n.pos.x = a.pos.x + dx / d * GAP; n.pos.z = a.pos.z + dz / d * GAP;
    this.mgr.settle(n, a.pos.y, dt);
    return Math.min(3, Math.hypot(n.pos.x - px, n.pos.z - pz) / Math.max(dt, 1e-3));
  }
  hold(n, dt) {
    const o = n === this.a ? this.b : this.a, m = n.model, dx = o.pos.x - n.pos.x, dz = o.pos.z - n.pos.z, h = Math.atan2(dx, dz), p = G.player.pos;
    n.heading = h; n.targetHeading = null; m.set('carry', true);
    const mx = n.pos.x - (n.hx ?? n.pos.x), mz = n.pos.z - (n.hz ?? n.pos.z); n.hx = n.pos.x; n.hz = n.pos.z;
    if (Math.abs(mx) + Math.abs(mz) > 1e-4) m.back = mx * dx + mz * dz < 0 ? -1 : 1;
    let look = 0; if (n.talkT > 0) { look = Math.atan2(p.x - n.pos.x, p.z - n.pos.z) - h; look = clamp(Math.atan2(Math.sin(look), Math.cos(look)), -1.15, 1.15); }
    m.lookYaw = damp(m.lookYaw || 0, look, 6, dt);
  }
  letGo(n) { const m = n.model; m.set('carry', false); m.back = 1; m.lookYaw = 0; }
  put() {
    const a = this.a, b = this.b, q = this.box;
    this.up = false; this.still = 0;
    if (b.present || a.present) { // set down gently, the fish unharmed
      const P = G.physics, x = q.position.x, z = q.position.z; q.position.y = P.groundAt(x, z, q.position.y, 0) + 0.035; q.rotation.x = 0; q.rotation.z = 0; G.audio.thud(q.position, 0.3);
    }
    for (const n of [a, b]) { this.letGo(n); if (n.state === 'carry') n.state = 'idle'; if (FREE.includes(n.state)) { n.goalKey = ''; if (n.present && !n.out) n.say(pick(PUT), 2.2); } }
  }
  carry(dt) {
    const a = this.a, b = this.b, q = this.box; if (!a) return;
    if (this.up) {
      if (!a.present && !b.present) { q.visible = false; return; } // (gone home, and the tank with them)
      if (a.present && !b.present && !b.out) this.join(b);
      if (!a.present && b.present && b.state === 'carry') { b.hide(); return; }
      if (a.scripted || b.scripted || a.out || b.out || !FREE.includes(a.state) || b.state !== 'carry') { if (b.present && b.state !== 'carry' && b.goalKey === 'carry' && FREE.includes(b.state) && !b.out) this.join(b); else { this.put(); return; } }
      q.visible = true; this.k = Math.min(1, this.k + dt / 0.5);
      const A = a.model.reach, B = b.model.reach, ya = a.pos.y + A[1], yb = b.pos.y + B[1], k = ss(0, 1, this.k), sway = Math.sin(G.time * 5.2) * 0.012 * clamp(a.model.speed, 0, 1);
      const x = (a.pos.x + b.pos.x) / 2, y = (ya + yb) / 2 - 0.02, z = (a.pos.z + b.pos.z) / 2;
      q.position.set(lerp(this.from.x, x, this.k < 1 ? k : 1), lerp(this.from.y, y, this.k < 1 ? k : 1), lerp(this.from.z, z, this.k < 1 ? k : 1));
      q.rotation.order = 'YXZ'; q.rotation.y = Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z); q.rotation.x = Math.atan2(ya - yb, GAP) * k; q.rotation.z = sway;
    } else {
      if (!a.present && !b.present) { if (!a.out && !b.out) this.up = true; return; }
      const at = (n) => n.present && !n.out && !n.scripted && n.state === 'idle' && n.goalKey === 'totank' && n.goal && Math.hypot(n.pos.x - n.goal.x, n.pos.z - n.goal.z) < 0.3;
      this.still = at(a) && at(b) ? (this.still || 0) + dt : 0;
      if (this.still > 0.9) { this.up = true; this.k = 0; this.from.copy(q.position); a.goalKey = ''; b.goal = { key: 'carry', type: 'carry' }; b.goalKey = 'carry'; b.state = 'carry'; a.say(pick(LIFT), 2.2); }
    }
    // the fish go to and fro, each in its own room
    if (q.position.distanceToSquared(G.camera.position) < 900) q.userData.fish.forEach((f, i) => {
      const t = G.time * (0.5 + i * 0.09) + i * 2.1, u = Math.sin(t), turn = Math.cos(t);
      f.position.set(u * 0.085, 0.13 + Math.sin(t * 1.7 + i) * 0.025, f.userData.z + Math.sin(t * 0.6) * 0.03);
      f.rotation.set(0, Math.atan2(clamp(turn * 4, -1, 1), 0.25) + Math.sin(G.time * 9 + i) * 0.12, 0);
    });
  }

  // ---- ประธานต้นอ้อ and สแน็ป, each with a drain (`def.trips`). s: 0 walks on, 1 falls, 2 stands in it, 3 climbs out, 4 dusts off
  trip(n) { n.state = 'drain'; n.path = null; n.trip = { s: 0, t: 0, v: 0, said: 0, q: G.world.spots.drains[n.def.trips] }; }
  inDrain(n) { return n.state === 'drain' && n.trip.s === 2; }
  help(n) { if (this.inDrain(n)) { n.trip.helped = true; n.trip.t = 99; } }
  thanks(n) { return pick(FALLS[n.id][3]); }
  tripStep(n, dt) {
    const D = n.trip, q = D.q, m = n.model, cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, [dx, dz] = q.dir, half = (dx ? q.x1 - q.x0 : q.z1 - q.z0) / 2, near = n.pos.distanceTo(G.player.pos) < 22, [fall, down, out] = FALLS[n.id];
    const px = n.pos.x - cx, pz = n.pos.z - cz, u = px * dx + pz * dz, v = px * dz - pz * dx, go = (a, b = 0) => { n.pos.x = cx + dx * a + dz * b; n.pos.z = cz + dz * a - dx * b; }; // (u: along it from the middle, v: beside it)
    D.t += dt;
    if (D.s === 0) {
      if (n.heed) return 0;
      n.heading = Math.atan2(dx, dz); go(u + 1.25 * dt, damp(v, 0, 6, dt)); n.pos.y = q.y;
      if (u > 0.1 - half) { D.s = 1; D.t = 0; m.set('air', true); m.airV = -1; n.say(pick(fall), 2.6); }
      return 1.25;
    }
    if (D.s === 1) {
      go(Math.min(0, u + 1.3 * dt), v); D.v -= 13 * dt; n.pos.y += D.v * dt;
      if (n.pos.y <= q.floor) { n.pos.y = q.floor; D.s = 2; D.t = 0; D.stay = 4.5 + Math.random() * 2; m.set('air', false); m.landDip = 1; m.landAmt = 1; if (near) G.audio.thud(n.pos); }
      return 0;
    }
    if (D.s === 2) {
      go(damp(u, 0, 8, dt)); n.pos.y = q.floor;
      if (n.heed && !D.helped) { D.t = Math.min(D.t, D.stay - 1); return 0; }
      if (D.t > 2.7 && !D.said) { D.said = 1; n.say(pick(down), 3); if (near) { m.set('wave', true); setTimeout(() => m.set('wave', false), 1500); } }
      if (D.t > D.stay) { D.s = 3; D.t = 0; D.u = u; m.climbKind = 'climb'; n.heading = Math.atan2(dx, dz); m.set('wave', false); }
      return 0;
    }
    if (D.s === 3) {
      const k = Math.min(1, D.t / (D.helped ? 0.75 : 1.2)); m.climbT = k;
      n.pos.y = lerp(q.floor, q.y, ss(0.1, 0.72, k)); go(lerp(D.u, half + 0.42, ss(0.45, 1, k)));
      if (k >= 1) { m.climbT = null; m.landDip = 0.6; m.landAmt = 0.4; D.s = 4; D.t = 0; if (!D.helped) n.say(pick(out), 2.8); }
      return 0;
    }
    if (D.t < 1.4 || n.heed) return 0;
    n.trip = null; n.patrolI++; this.mgr.requestPath(n, G.world.nav.id(q.id + 'B'));
    return 0;
  }
  // สแน็ป is sure that somebody is after them: always looking round, and starts when anybody comes near
  nervous(n, dt) {
    const p = G.player.pos, m = n.model, calm = n.talkT > 0 || !FREE.includes(n.state) && n.state !== 'drain';
    if ((n.lookT = (n.lookT ?? 0) - dt) <= 0) { n.lookT = 0.35 + Math.random() * 1.1; const a = Math.random(); n.lookTo = a < 0.2 ? 0 : (a < 0.6 ? 1 : -1) * (0.6 + Math.random() * 0.75); }
    m.lookYaw = damp(m.lookYaw || 0, calm ? 0 : n.lookTo, 11, dt);
    if (n.present && !calm && !n.heed && !n.trip && G.time > (n.scareT ?? 0) && n.pos.distanceTo(p) < 4.2 && !G.player.vehicle) { n.scareT = G.time + 16; n.lookTo = 0; m.landDip = 0.8; m.landAmt = 0.35; n.say(pick(SCARE), 2.4); }
  }
  // knocked over, or the clock jumped, in the middle of it
  untrip(n) { if (!n.trip) return; n.trip = null; n.model.climbT = null; n.model.set('air', false); n.model.set('wave', false); }

  // จ๋า at the track: whenever แดน comes past there is a cheer, and แดน answers now and then (cast.js `cheers`)
  cheer(dt) {
    const b = this.fan ||= this.mgr.list.find((n) => n.def.cheers), a = b && this.mgr.get(b.def.cheers.who);
    if (!a || (this.cheerT = (this.cheerT || 0) - dt) > 0) return;
    if (this.reply) { this.reply = false; this.cheerT = 14; if (a.present && a.state !== 'fall') a.say(pick(['ขอบใจ! อีกรอบเดียว!', 'เห็นแล้ว ๆ!', 'เก็บน้ำไว้ให้ด้วย!']), 2.4); return; }
    if (b.goalKey !== 'cheers' || b.state !== 'idle' || b.heed || !a.present || a.state === 'fall' || a.pos.distanceTo(b.pos) > 8) return;
    b.targetHeading = Math.atan2(a.pos.x - b.pos.x, a.pos.z - b.pos.z);
    b.model.set('wave', true); setTimeout(() => b.model.set('wave', false), 1700);
    b.say(pick(['แดน สู้ ๆ!', 'แดน! อีกรอบเดียว!', 'ไวกว่าเมื่อวานอีก!', 'น้ำอยู่นี่นะ!']), 2.4); this.reply = true; this.cheerT = 1.6;
  }

  update(dt) {
    this.carry(dt); this.reeks(dt); this.cheer(dt); this.keepOut(); this.watch(dt);
    const p = G.player, q = Object.values(G.world.spots.drains).find((d) => p.pos.x > d.x0 - 0.1 && p.pos.x < d.x1 + 0.1 && p.pos.z > d.z0 - 0.1 && p.pos.z < d.z1 + 0.1);
    // the player can go down there as well
    if (q && !p.vehicle && p.onGround && p.pos.y < q.y - 0.5 && p.pos.x > q.x0 - 0.1 && p.pos.x < q.x1 + 0.1 && p.pos.z > q.z0 - 0.1 && p.pos.z < q.z1 + 0.1) { if (!this.fell) { this.fell = true; G.audio.thud(); G.hud.notify('ตกท่อ! <b>กดกระโดด</b>เพื่อปีนขึ้น', '', 3.5); } } else if (p.onGround) this.fell = false;
    // the smell: three wavy lines going up, for whoever comes near
    for (const { n, g } of this.airs) {
      const d = n.present && n.state !== 'fall' && !n.out ? n.pos.distanceTo(p.pos) : 99, on = d < 13;
      g.visible = on; if (!on) continue;
      const low = n.model.blend.sit > 0.5 || n.model.blend.crouch > 0.5 ? 0.45 : 0, H = n.model.H - low;
      g.position.copy(n.pos);
      g.children.forEach((s, i) => { const t = (G.time * 0.42 + i / 3) % 1; s.position.set(Math.sin(i * 2.1 + 0.6) * 0.24, H * 0.72 + t * 0.62, Math.cos(i * 2.1 + 0.6) * 0.24); s.material.opacity = 0.62 * Math.sin(Math.PI * t) * clamp((13 - d) / 4, 0, 1); });
      if (d < 2 && n.smeltDay !== G.clock.day && !G.cutCam && p.control) { n.smeltDay = G.clock.day; G.hud.notify(`💨 กลิ่นโคลนกับเหงื่อจาก <b>${n.name}</b> ${n.def.smell}`, '', 3.5); }
    }
  }
}
