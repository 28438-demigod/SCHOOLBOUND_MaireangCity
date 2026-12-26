// Three odd corners of the place (user): หลวงพ่อ in the hall of วัดไม้เรียง, who takes a star of the
// teachers off whoever pays their respects, once a day; the dancer who moonwalks behind the closed
// toilets and changes the colour of one's skin; the compressor outside the deputy's room.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp } from '../core/util.js';
import { litMat } from '../world/builder.js';
import { smokeTex } from '../entities/models.js';
import { SKIN } from '../entities/face.js';

const TONES = { light: 'โทนอ่อน', tan: 'โทนกลาง', brown: 'โทนเข้ม', dark: 'โทนเข้มที่สุด' };
const BLESS = ['เจริญพร โยม ตั้งใจเรียนเข้านะ', 'ใจเย็นไว้นะโยม โกรธเมื่อไหร่ นับหนึ่งถึงสิบก่อน', 'ทำดีได้ดี โยม ครูบาอาจารย์เขาหวังดีทั้งนั้น', 'มีสติทุกก้าวนะโยม โดยเฉพาะตอนขี่มอเตอร์ไซค์'];
const LEN = 8, SPEED = 0.95, DROPS = 26, WET = 3.4;

export class Oddities {
  constructor(scene) {
    this.monk = G.npcs.get('luangpor'); this.dancer = G.npcs.get('moon'); this.moonU = 0; this.dir = 1; this.spin = 0; this.still = 0;
    const c = this.comp = G.world.spots.comp;
    // the fan behind the grille goes round, until somebody spoils it for the day
    this.fan = new THREE.Group(); const blade = litMat({ color: 0x3a3f45 }, { roughness: 0.6 });
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.012), blade); m.rotation.z = i * Math.PI / 3; this.fan.add(m); }
    this.fan.position.set(...c.fan); this.fan.rotation.order = 'YXZ'; this.fan.rotation.y = c.h + Math.PI; scene.add(this.fan); this.fanV = 14; this.broken = -1;
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.016, 6, 5), new THREE.MeshBasicMaterial({ color: 0xf2e27a, transparent: true, opacity: 0.85 }), DROPS); this.drops.frustumCulled = false; this.drops.visible = false; scene.add(this.drops);
    const map = smokeTex(); this.steam = Array.from({ length: 7 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return s; });
    this.act = null; this.wai = null;
    const I = G.interact, free = () => { const p = G.player; return !this.act && !this.wai && !p.seat && !p.vehicle && !p.down && !G.conduct.busy && !G.missions.active; };
    I.add({ x: c.at[0], y: c.at[1], z: c.at[2], r: 1.3, dy: 1, any: true, priority: 2, label: 'ฉี่ใส่คอมแอร์', when: () => free() && !G.conduct.stars && this.broken !== G.clock.day, run: () => this.pee() });
    const m = G.world.spots.monk;
    I.add({ x: m.before[0], y: m.before[1], z: m.before[2], r: 1.9, dy: 1.2, any: true, priority: 3, label: 'ไหว้หลวงพ่อ', when: () => free() && !!this.monk && this.monk.present, run: () => this.bow() });
  }

  // ---- หลวงพ่อ: a star less, once a day. Without one the merit is kept for that day (conduct.js)
  bow() {
    const p = G.player, n = this.monk, C = G.conduct, day = G.clock.day;
    p.heading = p.yaw = Math.atan2(n.pos.x - p.pos.x, n.pos.z - p.pos.z); p.control = false; p.vel.set(0, 0, 0);
    p.model.set('wai', true);
    this.wai = { t: 0, done: false, health: p.health, run: () => {
      const line = BLESS[Math.floor(Math.random() * BLESS.length)];
      n.say(line, 3.5); G.hud.subtitle(n.name, line, 3.5);
      if (G.state.monkDay === day) return;
      G.state.monkDay = day; G.audio.success();
      if (C.stars > 0 && C.stars <= 3) C.mercy(); else C.merit = day;
    } };
  }

  // broken off: a blow, a fall, or taken away
  stopped(a) { const p = G.player; return p.health < a.health - 0.5 || p.down || G.conduct.busy; }
  give(mode) { const p = G.player; p.model.set(mode, false); if (!G.conduct.busy) p.control = true; }

  // ---- the moonwalk: gliding backwards along the boards, a turn on the spot at the end, and back
  dance(n, dt) {
    if (n.state !== 'idle' || n.goalKey !== 'stay:post' || !n.present) { n.model.set('moon', false); this.on = false; return 0; }
    if (n.heed || n.talkT > 0) { n.model.set('moon', false); return 0; }
    const [x, z, h] = n.def.post, sx = Math.sin(h), sz = Math.cos(h);
    if (!this.on) { this.on = true; this.spin = 0; this.moonU = clamp((n.pos.x - x) * sx + (n.pos.z - z) * sz, -LEN / 2, LEN / 2); } // back on the boards: from where they stand
    n.targetHeading = null;
    if (this.spin > 0) { // two turns, then up on the toes for a moment
      this.spin = Math.max(0, this.spin - dt); n.model.set('moon', false);
      const u = 1 - this.spin / 1.1; n.heading = this.from + clamp(u / 0.7, 0, 1) * Math.PI * 5;
      if (!this.spin) { n.heading = this.from + Math.PI; this.dir *= -1; }
    } else {
      n.model.set('moon', true);
      this.moonU += this.dir * SPEED * dt; n.heading = this.dir > 0 ? h + Math.PI : h;
      if (Math.abs(this.moonU) > LEN / 2) { this.moonU = this.dir * LEN / 2; this.spin = 1.1; this.from = n.heading; }
    }
    n.pos.x = x + sx * this.moonU; n.pos.z = z + sz * this.moonU;
    return this.spin ? 0 : SPEED;
  }
  skin() {
    const p = G.player, n = this.dancer, R = G.missions.rings, h = Math.atan2(n.pos.x - p.pos.x, n.pos.z - p.pos.z) + Math.PI, x = p.pos.x, y = p.pos.y, z = p.pos.z, ux = Math.sin(h), uz = Math.cos(h);
    p.heading = p.yaw = h;
    const back = R.pose([x + ux * 1.7, y + 1.5, z + uz * 1.7], [x, y + 1.18, z]);
    R.tryOn({ title: 'ขัดสีผิว', sub: 'ฟรี · เปลี่ยนกลับเมื่อไหร่ก็ได้', field: 'skin', ok: 'เอาสีนี้', choices: Object.entries(SKIN).map(([k, c]) => [k, { label: `<i class="tone" style="background:${c}"></i>${TONES[k] || k}` }]), done: back, onChosen: () => G.hud.subtitle(n.name, 'ฮี่ฮี่! เรียบร้อย มั่นใจในตัวเองไว้นะ', 3) });
  }

  // ---- the compressor. Seen from behind, a thin stream, and then it coughs and steams
  pee() {
    const p = G.player, c = this.comp;
    this.act = { t: 0, mode: p.mode, coughed: false, health: p.health };
    p.spawn(c.stand[0], c.stand[1], c.stand[2], c.h); p.mode = 'tp'; p.yaw = c.h + 0.35; p.pitch = -0.12; p.control = false; p.vel.set(0, 0, 0);
    p.model.set('pee', true); G.audio.zip();
  }
  peeing(dt) {
    const a = this.act, p = G.player, c = this.comp, t = a.t += dt, m4 = a.m || (a.m = new THREE.Matrix4());
    const on = t > 0.7 && t < 0.7 + WET, H = p.model.H, fx = Math.sin(c.h), fz = Math.cos(c.h), y0 = p.pos.y + 0.5 * H, dx = c.fan[0] - p.pos.x, dz = c.fan[2] - p.pos.z, far = Math.abs(dx * fx + dz * fz) - 0.1;
    this.drops.visible = t > 0.7 && t < 0.7 + WET + 0.5;
    for (let i = 0; i < DROPS; i++) { // each falls along the same arc, one after the other
      const life = 0.42, q = ((t * 1.0 + i / DROPS * life) % life) / life, born = t - q * life, s = born > 0.7 && born < 0.7 + WET ? 1 : 0, w = Math.sin(born * 5) * 0.012;
      m4.makeScale(s, s * 1.6, s); m4.setPosition(p.pos.x + fx * (0.13 + (far - 0.13) * q) + fz * w, y0 + (0.35 * q - (y0 - c.fan[1] + 0.35) * q * q), p.pos.z + fz * (0.13 + (far - 0.13) * q) - fx * w); this.drops.setMatrixAt(i, m4);
    }
    this.drops.instanceMatrix.needsUpdate = true;
    if (this.stopped(a)) { this.act = null; this.drops.visible = false; p.mode = a.mode; this.give('pee'); return; }
    if (on && (a.snd = (a.snd || 0) - dt) <= 0) { a.snd = 0.11; G.audio.noise(0.13, { vol: 0.05 + Math.random() * 0.03, freq: 2600 + Math.random() * 900, q: 1.2 }); }
    if (t > 2.2 && !a.coughed) { a.coughed = true; this.broken = G.clock.day; this.steamT = 0; G.audio.play('ping', 0.5, { rate: 0.6, at: { x: c.fan[0], y: c.fan[1], z: c.fan[2] }, near: 5, far: 40 }); G.audio.noise(1.2, { vol: 0.2, freq: 3200, q: 0.6, attack: 0.05 }); G.hud.notify('💨 แอร์ท่านรองดังกึก ๆ แล้วเงียบไปเลย'); }
    if (t < 0.7 + WET + 0.7) return;
    this.give('pee'); p.mode = a.mode; this.act = null; this.drops.visible = false; G.audio.zip();
    const d = G.npcs.get('dep');
    if (!G.conduct.report('pee', p.pos) && d && d.present && d.pos.distanceTo(p.pos) < 16) { const s = 'เอ๊ะ แอร์ทำไมลมร้อน... แล้วกลิ่นอะไรเนี่ย'; d.say(s, 3.5); G.hud.subtitle(d.name, s, 3.5); }
  }

  update(dt) {
    const p = G.player, c = this.comp;
    if (this.wai) { const w = this.wai; w.t += dt; if (w.t > 1.3 && !w.done) { w.done = true; w.run(); } if (w.t > 2.3 || this.stopped(w)) { this.give('wai'); this.wai = null; } }
    if (this.act) this.peeing(dt);
    const ok = this.broken !== G.clock.day; this.fanV += ((ok ? 14 : 0) - this.fanV) * Math.min(1, dt * 0.9);
    this.fan.rotation.z += this.fanV * dt;
    if (this.steamT != null) {
      this.steamT += dt; let any = false;
      this.steam.forEach((s, i) => { const u = (this.steamT - i * 0.22) / 2.1; s.visible = u > 0 && u < 1; if (!s.visible) { if (u <= 0) any = true; return; } any = true; const k = 0.25 + u * 1.1; s.scale.set(k, k, 1); s.position.set(c.fan[0] - Math.sin(c.h) * (0.1 + u * 0.5) + Math.sin(i * 2.1) * 0.2 * u, c.fan[1] + 0.15 + u * 1.5, c.fan[2] - Math.cos(c.h) * (0.1 + u * 0.5) + Math.cos(i * 1.7) * 0.2 * u); s.material.opacity = 0.5 * (1 - u) * Math.min(1, u * 6); });
      if (!any) this.steamT = null;
    }
  }
}
