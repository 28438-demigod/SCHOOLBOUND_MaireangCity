// Telling ครูออย about the plum eaters (user; talk.js): cut to behind the toilet beside the gym, with
// ครูออย, ครูธง and ครูปอ along. The whole gang jumps up and runs, the three run after them, bring them
// down and stamp on them, and for as long as that lasts the player may as well: no stars for it
// (`quarry`, npc.js). Ten points for telling. Once a day; the gang stays away from there until tomorrow.
import { G } from '../core/game.js';
import { dampAngle } from '../core/util.js';
import { saveGame } from '../game/state.js';

const POINTS = 10, STAMPS = 4, TIME = 55;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const COME = ['หยุดอยู่ตรงนั้นทุกคน!', 'วางบ๊วยลงเดี๋ยวนี้!', 'จับได้คาซองเลยนะ!'], RUN = ['ครูมา!! หนีเร็ว!', 'ใครฟ้องเนี่ย!', 'ทิ้งบ๊วยก่อน! ไป ๆ!', 'แยกกันหนี!', 'เฮ้ย! ตัวใครตัวมัน!'];
const WHILE = ['นี่แน่ะ! บ๊วยอร่อยนักใช่มั้ย!', 'บอกกี่รอบแล้ว!', 'หนีครูพ้นเหรอ!', 'เวลาเรียนไม่ใช่เวลากินบ๊วย!'], SORRY = ['โอ๊ย! ไม่กินแล้วครับ!', 'ยอมแล้วครับครู!', 'ซองเดียวเองครับ! โอ๊ย!', 'เข็ดแล้วครับ!'];

export class Raid {
  constructor(mgr) { this.mgr = mgr; this.on = false; this.squad = []; this.prey = []; }
  init() { this.gang = this.mgr.list.filter((n) => n.def.day === 'backwc'); }
  get over() { return G.state.raidDay === G.clock.day; }
  off(n) { return this.over && !(this.on && this.t < 0) && n.def.day === 'backwc'; } // (to their lessons like everybody else)
  there(n) { return n.present && !n.out && !n.scripted && ['sit', 'idle'].includes(n.state) && /backwc/.test(n.goalKey); }
  get can() { return !this.on && !this.over && !G.conduct.stars && !G.conduct.busy && !G.missions.active && !G.bout.on && this.gang.filter((n) => this.there(n)).length > 1; }

  start() {
    if (!this.can) return;
    const p = G.player;
    this.on = true; this.t = -1; G.state.raidDay = G.clock.day; p.control = false; p.vel.set(0, 0, 0);
    G.hud.fade(true);
    this.timer = setTimeout(() => { this.timer = 0; this.arrive(); }, 900);
  }
  take(n) { // out of whatever they were doing
    const M = this.mgr; if (n === M.follower) M.unfollow(); if (G.talk.n === n) G.talk.drop();
    const q = M.queue.indexOf(n); if (q >= 0) M.queue.splice(q, 1);
    n.releaseSeat(); n.setPose(null); n.path = n.way = n.awayTo = n.after = null; n.model.set('fall', false);
    n.scripted = true; n.errand = this; n.state = 'errand'; n.goalKey = 'raid'; n.stunT = 0;
  }
  arrive() {
    const p = G.player, M = this.mgr, c = G.world.rooms.get('backwc').center, put = (n, dx, dz) => { const at = { x: c[0] + dx, z: c[2] + dz }; G.physics.resolveCircle(at, 0.3, c[1] + 0.45, c[1] + 1.7); n.appear(at.x, c[1], at.z, -Math.PI / 2); };
    this.prey = this.gang.filter((n) => this.there(n));
    this.prey.forEach((n, i) => { this.take(n); n.quarry = n.began = true; n.stamped = 0; n.runAt = 0.5 + i * 0.16 + Math.random() * 0.4; });
    this.squad = ['d0', 'd1', 'thong'].map((id) => M.get(id)).filter((n) => n && !n.out);
    this.squad.forEach((n, i) => { this.take(n); n.hits = 0; n.cd = 0; n.mark = null; put(n, 6.1 + i * 0.25, [0.2, -1.1, 1.4][i]); });
    p.spawn(c[0] + 7.6, c[1], c[2] + 0.3, -Math.PI / 2);
    this.t = 0;
    const st = G.state, got = Math.min(100, st.conduct + POINTS) - st.conduct; st.conduct += got; saveGame(st);
    G.hud.fade(false); p.control = true;
    G.audio.whistle(); if (this.squad[0]) { const s = pick(COME); this.squad[0].say(s, 2.6); G.hud.subtitle(this.squad[0].name, s, 2.4); }
    G.hud.notify(`📣 ฟ้องครูออยแล้ว <span style="color:#8dffa0">${got ? `+${got} คะแนนความประพฤติ` : 'คะแนนความประพฤติเต็มร้อยอยู่แล้ว'}</span>`, 'good', 4.5);
    G.hud.objective('ช่วยครูไล่จับแก๊งบ๊วยจอมพลัง! <small>ตอนนี้กระทืบพวกนี้ได้ ไม่ติดดาว</small>');
  }
  leave(n) { n.errand = undefined; n.scripted = n.quarry = false; n.goalKey = ''; n.way = n.path = n.mark = null; n.hits = 0; if (!n.out) n.began = false; if (n.state === 'errand') n.state = 'idle'; }
  end(word) {
    if (word && this.squad[0] && this.squad[0].state === 'errand') { const s = this.prey.some((n) => n.out) ? 'ขอบใจมากที่มาบอกครู ที่เหลือครูจัดการเอง' : 'หนีไปได้หมดเลย... แต่ขอบใจมากนะที่มาบอก', d0 = this.squad[0]; d0.say(s, 3.4); G.hud.subtitle(d0.name, s, 3.4); }
    for (const n of [...this.prey, ...this.squad]) this.leave(n);
    this.prey = []; this.squad = []; this.on = false; G.hud.objective('');
  }
  // the clock jumps, or another game is loaded
  reset() { if (this.timer) { clearTimeout(this.timer); this.timer = 0; G.hud.fade(false); G.player.control = true; } if (this.on) this.end(); }

  get left() { return this.prey.filter((n) => n.quarry && !n.out && n.present); }
  update(dt) {
    if (!this.on || this.t < 0) return;
    this.t += dt;
    for (const n of this.prey) if (n.quarry && !n.out && (n.state === 'idle' || n.state === 'pause')) n.state = 'errand'; // (up again: on they run)
    for (const n of [...this.squad]) if (n.state !== 'errand') { this.leave(n); this.squad = this.squad.filter((q) => q !== n); } // (hit by the player)
    if (G.conduct.stars || G.conduct.busy) { this.end(); return; }
    if (!this.left.length || this.t > TIME || !this.squad.length) this.end(true);
  }

  step(n, dt) { return n.quarry ? this.flee(n, dt) : this.hunt(n, dt); } // (npc.js, `errand`)
  flee(n, dt) {
    const M = this.mgr, near = [...this.squad.map((q) => q.pos), G.player.pos].sort((a, b) => a.distanceToSquared(n.pos) - b.distanceToSquared(n.pos))[0];
    if (this.t < n.runAt) { n.heading = dampAngle(n.heading, Math.atan2(near.x - n.pos.x, near.z - n.pos.z), 10, dt); return 0; }
    if (n.runAt) { if (Math.random() < 0.6) n.say(pick(RUN), 2.2); n.runAt = 0; }
    if (n.stunT > 0) { n.stunT -= dt * 1.6; return 0; }
    if (near.distanceTo(n.pos) > 42) { this.leave(n); n.say('รอดแล้ว...', 2); return 0; } // (got away)
    const [ux, uz] = M.runner.away(n, near, dt), sp = Math.max(3.1, 4.3 - this.t * 0.035);
    n.pos.x += ux * sp * dt; n.pos.z += uz * sp * dt;
    G.physics.resolveCircle(n.pos, 0.28, n.pos.y + 0.45, n.pos.y + 1.7); M.settle(n, n.pos.y, dt);
    n.heading = dampAngle(n.heading, Math.atan2(ux, uz), 10, dt);
    return sp;
  }
  hunt(n, dt) {
    const M = this.mgr, R = M.runner, face = (x, z) => { n.heading = dampAngle(n.heading, Math.atan2(x - n.pos.x, z - n.pos.z), 11, dt); };
    n.cd -= dt;
    let r = n.mark;
    if (!r || r.out || !r.quarry || !r.present) { // the nearest that nobody else is after
      const l = this.left, open = l.filter((q) => !this.squad.some((o) => o !== n && o.mark === q));
      r = n.mark = (open.length ? open : l).sort((a, b) => a.pos.distanceToSquared(n.pos) - b.pos.distanceToSquared(n.pos))[0] || null; n.hits = 0;
      if (!r) return 0;
    }
    if (r.state === 'fall') { // beside where they lie
      const bx = -Math.sin(r.heading), bz = -Math.cos(r.heading), s = this.squad.indexOf(n) % 2 ? -1 : 1, mx = r.pos.x + bx * 0.75, mz = r.pos.z + bz * 0.75, at = (n.aidAt ||= { x: 0, y: 0, z: 0 });
      at.x = mx + bz * s * 0.62; at.z = mz - bx * s * 0.62; at.y = r.pos.y; r.fallT = Math.max(r.fallT, 1.2);
      if (n.hits > 0 && (n.hits -= dt) <= 0) this.stamp(n, r);
      if (Math.hypot(at.x - n.pos.x, at.z - n.pos.z) > 0.45 && n.pos.distanceTo(r.pos) > 0.9) return R.go(n, at, 5, dt, { hold: 0.15 });
      face(mx, mz);
      if (n.cd <= 0) { n.cd = 0.74; n.model.punch = { kind: 'stomp', side: 1, t: 0, dur: 0.6 }; n.hits = 0.32; }
      return 0;
    }
    const d = n.pos.distanceTo(r.pos);
    if (n.hits > 0) { // the foot is on its way
      face(r.pos.x, r.pos.z);
      if ((n.hits -= dt) <= 0 && d < 2.1) { const x = r.pos.x - n.pos.x, z = r.pos.z - n.pos.z, l = Math.hypot(x, z) || 1; G.audio.blow('kick', 1, r.pos); G.audio.ouch(r); M.knock(r, x / l, z / l, 2.4, 'fight'); r.fallT = 4.5; if (Math.random() < 0.6) n.say(pick(WHILE), 2); }
      return 0;
    }
    if (d < 1.4 && n.cd <= 0) { n.cd = 0.85; n.hits = 0.17; n.model.punch = { kind: 'kick', side: 1, t: 0, dur: 0.46 }; return 0; }
    return R.go(n, r.pos, 5.5, dt, { hold: 1.0 });
  }
  stamp(n, r) {
    if (r.out || r.state !== 'fall') return;
    G.audio.blow('stomp', 1, r.pos); r.model.hitT = 0.3; r.model.hitSide = Math.random() < 0.5 ? 1 : -1;
    if (++r.stamped >= STAMPS) { G.audio.ouch(r, true); this.mgr.finish(r); return; }
    if (r.stamped % 2) { G.audio.ouch(r); r.say(pick(SORRY), 1.8); } else n.say(pick(WHILE), 1.6);
  }
}
