// Vehicles are repaired at แปลงเกษตร, beside the shelter where they weld, on the side of ตูน and เก็ตปากน้ำ (user): ride one
// into the ring (world/farm.js) and there is a button, "ซ่อมรถ 50 บาท". เก็ตปากน้ำ comes over with a spanner, and in a few
// seconds it is as good as new. (อิฐ การช่าง changes the players' own vehicles: garage.js)
import { G } from '../core/game.js';
import { clamp, dampAngle } from '../core/util.js';
import { makeRing, pulse } from './rings.js';
import { saveGame } from './state.js';

export const PRICE = 50, OWN = 75; // baht: in the ring, and the parts when the player does it (learned from อิฐ: talk.js)
const WORK = 3.6; // seconds of spanners and hammers
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export class Repairs {
  constructor(scene) {
    const q = this.at = G.world.spots.farm.repair;
    this.n = G.npcs.get('getpak'); this.n.errand = this;
    this.ring = makeRing(scene, q.x, G.terrain.h(q.x, q.z), q.z, q.r, true);
    this.job = null; this.told = null; this.cur = null;
    G.interact.riding = () => this.offer();
    G.on('timeSkip', () => { this.stop(); this.give(); });
    this.mine = null; // the player at work on one
  }
  get open() { const n = this.n, p = n.def.post; return !!this.job || (n.present && !n.out && ['idle', 'walk', 'pause'].includes(n.state) && n.goalKey === 'stay:post' && !n.scripted && Math.hypot(n.pos.x - p[0], n.pos.z - p[1]) < 7); }
  inside(v) { return Math.hypot(v.pos.x - this.at.x, v.pos.z - this.at.z) < this.at.r + 0.3 && Math.abs(v.pos.y - this.ring.position.y) < 1.5; }

  // what the button says to somebody riding in the ring (interact.js); null: nothing
  offer() {
    const v = G.player.vehicle;
    if (!v || !this.inside(v) || !this.open) { this.told = null; return this.self(v); }
    if ((this.job && !this.job.home) || !this.open || G.player.mount || v.tum || v.tip || Math.abs(v.speed) > 3 || G.conduct.stars > 3) return null;
    if (v.broken) return this.self(v);
    if (v.cond > 99.5 && !v.dented) {
      if (this.told !== v) { this.told = v; this.say(pick(['คันนี้ยังดีอยู่เลย ไม่ต้องซ่อม เก็บเงินไว้กินหนมเถอะ', 'ฟังเสียงก็รู้ เครื่องยังดี ไปขี่ให้พังก่อนค่อยมา'])); }
      return null;
    }
    if (this.told !== v) { this.told = v; this.say(pick(['โห ไปโดนไหรมา จอดเลย ห้าสิบบาทเหมือนใหม่', 'จอดตรงวงเลย เดี๋ยวจัดให้ ห้าสิบบาท'])); }
    if (!this.cur || this.cur.v !== v) this.cur = { v, label: `ซ่อมรถ ${PRICE} บาท`, icon: 'spanner', run: () => this.start(v) };
    return this.cur;
  }
  say(t) { this.n.say(t, 3); G.hud.subtitle(this.n.name, t, 3); }

  // ---- the player does it (user): anywhere, standing still; get off, kneel down beside it, and a few seconds
  self(v) {
    const p = G.player;
    if (!G.state.canMend || !v || this.mine || p.mount || v.tum || v.tip || v.hold || Math.abs(v.speed) > 1.5 || !(v.cond < 99.5 || v.dented || v.broken)) return null;
    if (!this.cur || this.cur.v !== v || !this.cur.own) this.cur = { v, own: true, label: `ซ่อมเอง ${OWN} บาท`, icon: 'spanner', run: () => this.begin(v) };
    return this.cur;
  }
  begin(v) {
    const p = G.player;
    if (this.mine) return;
    if (G.state.money < OWN) { G.audio.fail(); G.hud.notify(`🔧 ค่าอะไหล่ <b>${OWN} บาท</b> เงินไม่พอ`, 'bad', 3); return; }
    if (p.vehicle) G.vehicles.exit(p, true);
    const q = this.spot(v, p); p.vel.set(0, 0, 0); p.pos.x = q.x; p.pos.z = q.z; G.physics.resolveCircle(p.pos, 0.3, p.pos.y + 0.45, p.pos.y + 1.7);
    p.crouching = false; p.sprinting = false; p.heading = q.face; p.control = false; p.tool = 'wrench'; p.model.set('squat', true); p.model.set('weld', true); v.speed = 0; v.hold = true;
    this.mine = { v, t: 0, next: 0.3, health: p.health };
    G.audio.arm();
  }
  work(dt) {
    const m = this.mine, p = G.player, v = m.v; m.t += dt;
    if (p.health < m.health - 0.5 || G.conduct.busy || p.vehicle || p.down || G.vehicles.list.indexOf(v) < 0 || Math.hypot(v.pos.x - p.pos.x, v.pos.z - p.pos.z) > v.spec.nose + 1.4) { this.give(); G.hud.notify('ซ่อมไม่เสร็จ ยังไม่เสียเงิน', 'bad', 2.5); return; } // (hit, or it was pushed away)
    if ((m.next -= dt) <= 0) { m.next = 0.16 + Math.random() * 0.3; m.n = (m.n || 0) + 1; G.audio.chip(p.pos, true, 0.7 + Math.random() * 0.5); }
    if (m.t < WORK) return;
    G.state.money -= OWN; this.give(); G.vehicles.wrecks.mend(v); v.cond = 100; v.stir = true;
    G.audio.success(); G.hud.notify(`🔧 ซ่อม<b>${v.name}</b>เสร็จแล้ว <small>−฿${OWN}</small>`, 'good', 3); saveGame(G.state);
  }
  give() { // up again, tools away
    const m = this.mine, p = G.player; if (!m) return;
    this.mine = null; m.v.hold = false; p.tool = null; p.model.set('squat', false); p.model.set('weld', false); if (!G.conduct.busy) p.control = true;
  }

  start(v) {
    const st = G.state, n = this.n;
    if (st.money < PRICE) { G.audio.fail(); this.say('เงินไม่พอนิ ห้าสิบบาทเอง ไปหามาก่อนนะ'); return; }
    st.money -= PRICE; G.audio.cash();
    n.releaseSeat(); n.setPose(null); n.path = null; n.model.set('weld', false); n.model.arm = 'wrench'; n.scripted = true; n.state = 'errand'; n.goalKey = 'repair';
    this.job = { v, t: 0, on: 0, next: 0, home: false }; v.hold = true;
    this.say(pick(['ดับเครื่องแป๊บนึง', 'รอแป๊บ เดี๋ยวจัดให้', 'น็อตหลวมทั้งคันเลยนิ']));
  }
  // where to stand: at its side or its end, wherever they are nearest to
  spot(v, n = this.n) {
    const S = v.spec, c = Math.cos(v.heading), s = Math.sin(v.heading), dx = n.pos.x - v.pos.x, dz = n.pos.z - v.pos.z, a = dx * c - dz * s, b = dx * s + dz * c, m = 0.42;
    let x = clamp(a, -S.half, S.half), z = clamp(b, -S.nose, S.nose);
    if (S.half - Math.abs(a) > S.nose - Math.abs(b) || Math.abs(b) > S.nose) z = (b < 0 ? -1 : 1) * (S.nose + m); else x = (a < 0 ? -1 : 1) * (S.half + m);
    const w = v.toWorld(x, z), e = v.toWorld(clamp(x, -S.half * 0.6, S.half * 0.6), clamp(z, -S.nose * 0.6, S.nose * 0.6));
    return { x: w[0], z: w[1], face: Math.atan2(e[0] - w[0], e[1] - w[1]) };
  }
  // on foot (npc.js calls this): returns the pace
  step(n, dt) {
    const j = this.job, p = n.def.post;
    if (n.stunT > 0) { n.stunT -= dt; return 0; }
    if (!j) { n.state = 'idle'; return 0; }
    if (j.home) {
      const d = Math.hypot(p[0] - n.pos.x, p[1] - n.pos.z);
      if (d < 0.15 || j.t > 12) { this.job = null; n.scripted = false; n.state = 'idle'; n.goalKey = ''; n.model.arm = null; return 0; }
      G.npcs.stepToward(n, p[0], n.pos.y, p[1], 1.6, dt); return 1.6;
    }
    const q = j.q || (j.q = this.spot(j.v)), d = Math.hypot(q.x - n.pos.x, q.z - n.pos.z);
    if (!j.on && d > 0.18 && j.t < 5) { G.npcs.stepToward(n, q.x, n.pos.y, q.z, 2.4, dt); return 2.4; }
    n.heading = dampAngle(n.heading, q.face, 12, dt);
    if (!j.on) { j.on = 1e-6; if (n.pose !== 'weldlow') n.setPose('weldlow'); }
    j.on += dt;
    return 0;
  }

  update(dt, blips) {
    const n = this.n, j = this.job, open = this.open;
    this.ring.visible = open;
    if (open) { pulse(this.ring); blips.push({ x: this.at.x, y: this.ring.position.y, z: this.at.z, color: '#ff4a4a', icon: 'spanner' }); }
    if (this.mine) this.work(dt);
    if (!j) return;
    j.t += dt;
    if (j.home) { if (n.state !== 'errand') this.stop(); return; }
    const v = j.v;
    if (n.state !== 'errand' || !n.present || n.out || Math.hypot(v.pos.x - this.at.x, v.pos.z - this.at.z) > this.at.r + 3) { this.undo(); return; } // (hit, or it has been taken away: the money back)
    if (j.on > 0 && (j.next -= dt) <= 0) { // clink, clink, a spark now and then
      j.next = 0.16 + Math.random() * 0.3; j.n = (j.n || 0) + 1;
      G.audio.chip(n.pos, true, 0.7 + Math.random() * 0.5); if (j.n % 4 === 0) G.audio.tone(90, 0.22, { type: 'sawtooth', vol: 0.03 });
    }
    if (j.on >= WORK) this.done(v);
  }
  done(v) {
    const n = this.n;
    v.hold = false; G.vehicles.wrecks.mend(v); v.cond = 100; v.stir = true;
    if (v.driver === G.player && v.spec.engine) { G.audio.engineStop(v.id); G.audio.engineStart(v.id, v.spec.voice, true); }
    G.audio.success(); G.hud.notify(`🔧 <b>${v.name}</b> ซ่อมเสร็จ เหมือนใหม่!`, 'good', 3);
    n.setPose(null); this.say(pick(['เสร็จแล้ว! เบามือหน่อยนะ', 'เรียบร้อย น็อตเหลือตัวนึง ช่างมัน', 'เหมือนใหม่แล้ว เอาไปซิ่งได้']));
    this.job.home = true; this.job.t = 0; saveGame(G.state);
  }
  undo() { G.state.money += PRICE; G.hud.notify('ซ่อมไม่เสร็จ ได้<b>เงินคืน</b>แล้ว', 'bad', 3); this.stop(); }
  stop() {
    const n = this.n, j = this.job;
    if (!j) return;
    j.v.hold = false; this.job = null; n.scripted = false; n.goalKey = '';
    if (n.state === 'errand') { n.state = 'idle'; n.setPose(null); n.model.arm = null; }
  }
}
