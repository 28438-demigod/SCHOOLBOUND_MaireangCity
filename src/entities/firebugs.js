// Three of ม.3/2 and ข้าวปุ้น of ม.3/3 in front of the dirty toilet beside the gym (user): the latter and จูเนียร์ pour from
// their cans, ผมอบ strikes one match after another, and the school is still there. Nothing ever
// catches: what is in the cans came out of the tap round the corner. A little flame at the match,
// it falls in the puddle, a hiss and a puff of smoke; then they blame one another and start again.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { armMesh } from './arms.js';
import { texFromCanvas } from '../world/textures.js';
import { damp } from '../core/util.js';

const FAR = 55, DROPS = 46, ROUND = 9.5, _v = new THREE.Vector3(), _e = new THREE.Vector3();
const STRIKE = 1.6, LIT = 3.6, DROP = 4.05, OUT = 5.0; // seconds into a round: the match catches, falls, lies in the puddle, is out
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const TALKS = [ // [who, what] one after the other, when it has gone out again
  [['phomop', 'ดับอีกแล้ว!! ก้านที่สี่สิบแล้วนะ'], ['khaopan', 'ก็ราดไปหมดแกลลอนแล้วเนี่ย!'], ['junior32', 'ข้าวปุ้น... แกลลอนนี้เติมมาจากไหน'], ['khaopan', 'ก๊อกหลังห้องน้ำ ทำไมอะ']],
  [['junior32', 'ทำไมมันไม่ติดซักที'], ['phomop', 'หรือว่ามีคนแอบเป่า... ใครอยู่ข้างหลัง!']],
  [['khaopan', 'ราดเพิ่มอีก เดี๋ยวก็ติด'], ['junior32', 'พื้นสะอาดกว่าตอนมาอีกนะเนี่ย']],
  [['phomop', 'รอบนี้ติดแน่...'], ['phomop', '...ดับอีก'], ['khaopan', 'ภารโรงเดินมาขอบคุณเมื่อเช้าด้วย']],
  [['junior32', 'ปั้น ดมดูดิ ไม่เห็นมีกลิ่นเลย'], ['khaopan', 'รุ่นไร้กลิ่นไง']]
];

export class Firebugs {
  constructor(mgr) { this.mgr = mgr; this.list = []; this.k = 0; this.round = -1; this.talk = null; }

  init() {
    this.list = this.mgr.list.filter((n) => n.def.burn).map((n) => ({ n, can: n.def.burn !== 'match', k: 0 }));
    this.lead = this.list.find((w) => !w.can);
    const s = this.mgr.scene, c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const f = document.createElement('canvas'); f.width = 64; f.height = 96; // a flame: a drop, yellow inside and red outside
    const y = f.getContext('2d'); for (const [w, h, col] of [[26, 88, 'rgba(255,90,20,.55)'], [19, 68, 'rgba(255,150,30,.8)'], [11, 42, 'rgba(255,240,170,1)']]) { y.fillStyle = col; y.beginPath(); y.moveTo(32, 94 - h); y.bezierCurveTo(32 + w * 0.5, 94 - h * 0.5, 32 + w * 1.15, 94 - h * 0.2, 32, 94); y.bezierCurveTo(32 - w * 1.15, 94 - h * 0.2, 32 - w * 0.5, 94 - h * 0.5, 32, 94 - h); y.fill(); }
    const soft = texFromCanvas(c, { repeat: false }), fire = texFromCanvas(f, { repeat: false }), sprite = (map, color, blending) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, opacity: 0, blending })); q.visible = false; s.add(q); return q; };
    this.flame = sprite(fire, 0xffffff, THREE.NormalBlending); this.flame.material.toneMapped = false; this.flame.center.set(0.5, 0.05);
    this.glow = sprite(soft, 0xff9a3c, THREE.AdditiveBlending);
    this.smoke = [0, 1, 2, 3].map(() => sprite(soft, 0xd0d3d6, THREE.NormalBlending));
    for (const w of this.list) if (w.can) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(DROPS * 3), 3));
      w.water = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xcfe4ea, size: 0.024, transparent: true, opacity: 0.8, depthWrite: false })); w.water.frustumCulled = false; w.water.visible = false; s.add(w.water);
      w.p = Array.from({ length: DROPS }, (_, i) => ({ t: i / DROPS * 0.5, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0 }));
    } else { w.box = armMesh('matchbox'); w.box.position.set(0, 0.432 * w.n.model.H - w.n.model.J.elbow, 0.012); w.box.visible = false; w.n.model.bones.foreL.add(w.box); }
  }

  there(n) { const p = n.def.post; return n.present && n.state === 'idle' && n.goalKey === 'stay:post' && Math.hypot(n.pos.x - p[0], n.pos.z - p[1]) < 0.4; }

  update(dt) {
    if (!this.lead) return;
    const pp = G.player.pos, L = this.lead, near = L.n.pos.distanceTo(pp) < FAR || this.list.some((w) => w.n.pos.distanceTo(pp) < FAR), all = this.list.every((w) => this.there(w.n));
    for (const w of this.list) {
      const n = w.n, m = n.model, there = this.there(n), busy = there && !(n.talkT > 0);
      if (there) m.arm = n.def.burn; else if (m.arm === n.def.burn) m.arm = null;
      if (w.box) w.box.visible = there;
      w.k = damp(w.k, busy ? 1 : 0, 6, dt);
      m.set(w.can ? 'pour' : 'match', busy);
      if (w.can) this.pour(w, near && there, dt);
    }
    const t = G.time % ROUND, on = near && this.there(L.n) && !(L.n.talkT > 0), i = Math.floor(G.time / ROUND);
    L.n.model.struck = on && t < STRIKE ? 1 : 0;
    this.burn(on, t, dt);
    if (near && pp.distanceTo(L.n.pos) < 22 && !G.cutCam) this.sounds(on, t);
    // when it is out they talk about it, now and then
    if (i !== this.round && t > OUT + 0.4) { this.round = i; if (on && all && !this.talk && pp.distanceTo(L.n.pos) < 13 && Math.random() < 0.7) this.talk = { lines: pick(TALKS.filter((q) => q !== this.last)), i: 0, t: 0 }; }
    const q = this.talk;
    if (q && (q.t -= dt) <= 0) {
      const line = q.lines[q.i++], n = line && this.mgr.get(line[0]);
      if (!line || !all || this.list.some((w) => w.n.heed || w.n.talkT > 0)) { this.last = q.lines; this.talk = null; } else { n.say(line[1], 2.4); q.t = 2.5; }
    }
  }

  // what runs out of a can: from the spout, in an arc, to the ground
  pour(w, on, dt) {
    const m = w.n.model; w.water.visible = on && !!m.prop && w.k > 0.05; if (!w.water.visible) return;
    m.prop.updateWorldMatrix(true, false); m.prop.localToWorld(_v.set(0, 0.0, 0.15));
    const hx = Math.sin(w.n.heading), hz = Math.cos(w.n.heading), a = w.water.geometry.attributes.position, y0 = w.n.pos.y + 0.015;
    w.p.forEach((q, i) => {
      q.t -= dt;
      if (q.t <= 0) { q.t = 0.5; if (w.k > 0.8) { const r = () => (Math.random() - 0.5) * 0.12; q.x = _v.x; q.y = _v.y; q.z = _v.z; q.vx = hx * 0.75 + r(); q.vz = hz * 0.75 + r(); q.vy = r(); } else q.y = -99; }
      else if (q.y > -50) { if (q.y > y0) { q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y = Math.max(y0, q.y + q.vy * dt); q.z += q.vz * dt; } }
      a.setXYZ(i, q.x, q.y, q.z);
    });
    a.needsUpdate = true;
  }

  // the match: lit in the hand, let go, two breaths in the puddle, gone
  burn(on, t, dt) {
    const n = this.lead.n, m = n.model, F = this.flame, lit = on && !!m.prop && t > STRIKE && t < OUT;
    F.visible = this.glow.visible = lit;
    if (lit) {
      const hx = Math.sin(n.heading), hz = Math.cos(n.heading); _e.set(n.pos.x + hx * 0.85, n.pos.y + 0.03, n.pos.z + hz * 0.85);
      let size = 0.11;
      if (t < LIT) { m.prop.updateWorldMatrix(true, false); m.prop.localToWorld(_v.set(0, -0.1, 0.03)); this.from = (this.from || new THREE.Vector3()).copy(_v); }
      else if (t < DROP && this.from) { const u = (t - LIT) / (DROP - LIT); _v.lerpVectors(this.from, _e, u); _v.y = this.from.y + (_e.y - this.from.y) * u * u; }
      else { _v.copy(_e); const u = (t - DROP) / (OUT - DROP); size = 0.12 + 0.3 * Math.sin(Math.PI * Math.min(1, u * 1.15)); }
      const w = 0.85 + 0.15 * Math.sin(G.time * 31) + 0.1 * Math.sin(G.time * 47);
      F.position.copy(_v); F.scale.set(size * 0.68 * (2 - w), size * w, 1); F.material.opacity = 1;
      this.glow.position.copy(_v); this.glow.position.y += size * 0.4; this.glow.scale.setScalar(size * 5); this.glow.material.opacity = 0.22 * w; (this.at ||= new THREE.Vector3()).copy(_v);
    }
    const u = (t - OUT + 0.12) / 2.4, puff = on && this.at && u > 0 && u < 1;
    this.smoke.forEach((s, i) => { const k = u * 1.25 - i * 0.08; s.visible = puff && k > 0 && k < 1; if (!s.visible) return; s.position.set(this.at.x + Math.sin(k * 5 + i * 2) * 0.07, this.at.y + 0.08 + k * 1.1, this.at.z + Math.cos(k * 4 + i) * 0.07); s.scale.setScalar(0.12 + k * 0.5); s.material.opacity = 0.42 * Math.sin(Math.PI * k); });
  }
  sounds(on, t) {
    const was = this.t0 ?? 0; this.t0 = t; if (!on || t < was) return;
    const past = (q) => was < q && t >= q, v = Math.pow(1 - this.lead.n.pos.distanceTo(G.player.pos) / 22, 1.5);
    if (past(0.35) || past(0.95) || past(STRIKE)) G.audio.noise(0.14, { vol: 0.1 * v, freq: 4200, q: 1.2 });
    if (past(OUT - 0.1)) G.audio.noise(0.7, { vol: 0.13 * v, freq: 5600, q: 0.6 });
  }
}
