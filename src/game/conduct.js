// "ระดับความผิด" — the school version of a wanted level. Teachers who witness
// an offence add stars; discipline teachers chase; break line of sight to
// cool off. Getting caught = BUSTED (ห้องฝ่ายปกครอง); health 0 = ห้องพยาบาล.
import { G } from '../core/game.js';
import { clamp } from '../core/util.js';
import { pointInPoly } from '../entities/player.js';

export const OFFENCES = {
  shove: { label: 'ผลักเพื่อน', stars: 1, points: 3 },
  shoveTeacher: { label: 'ทำร้ายครู', stars: 3, points: 15 },
  fight: { label: 'ชกต่อยเพื่อน', stars: 1, points: 4 },
  hitTeacher: { label: 'ทำร้ายครู', stars: 3, points: 15 },
  hitAdult: { label: 'ทำร้ายผู้อื่น', stars: 2, points: 8 },
  hit: { label: 'ขับรถชนคน', stars: 2, points: 10 },
  speeding: { label: 'ขับรถเร็วในโรงเรียน', stars: 1, points: 3 },
  borrow: { label: 'แอบเอารถคนอื่น', stars: 1, points: 3 },
  steal: { label: 'แย่งรถชาวบ้าน', stars: 2, points: 8 },
  skip: { label: 'โดดเรียน', stars: 1, points: 2 },
  escape: { label: 'หนีออกนอกโรงเรียน', stars: 2, points: 5 },
  trespass: { label: 'เข้าห้องโดยไม่ได้รับอนุญาต', stars: 1, points: 2 },
  roof: { label: 'ปีนที่สูงอันตราย', stars: 1, points: 2 }
};

export class Conduct {
  constructor() {
    this.stars = 0;
    this.unseen = 0;
    this.seen = false;
    this.cool = {};
    this.checkT = 0;
    this.skipWarned = -1;
    this.skipGrace = 0;
    this.busy = false;
    this.lineChecked = -1;
    this.wasInside = true;
  }
  get points() { return G.state.conduct; }

  inCampus(x, z) {
    const c = G.world.campus;
    return x > c.x0 && x < c.x1 && z > c.z0 && z < c.zAt(x);
  }

  report(type, pos, opts = {}) {
    const o = OFFENCES[type];
    if (!o || this.busy) return false;
    if (G.missions && G.missions.excused && G.missions.excused(type)) return false;
    const now = G.time;
    if (this.cool[type] && now - this.cool[type] < 2.5) return false;
    let w = opts.seen ? [opts.seen] : G.npcs.witnesses(pos.x, pos.y, pos.z);
    if (opts.victim) w = w.filter((n) => n !== opts.victim);
    if (!w.length) {
      if (opts.victim && opts.victim.type === 'student' && Math.random() < 0.3) opts.victim.say('เดี๋ยวฟ้องครูฝ่ายปกครองเลย!');
      return false;
    }
    this.cool[type] = now;
    const before = this.stars;
    this.stars = clamp(this.stars + o.stars, 0, 5);
    this.unseen = 0;
    G.state.conduct = Math.max(0, G.state.conduct - o.points);
    const t = w[0];
    if (o.stars) t.sayRandom('chase');
    G.hud.notify(`<b>${t.name}</b> เห็น! ${o.label} <span style="color:#ff8a8a">−${o.points} คะแนนความประพฤติ</span>`, 'bad', 4);
    if (this.stars > before) { G.audio.whistle(); G.hud.flashStars(); }
    if (before === 0 && this.stars > 0) G.hud.help('คุณถูก<b>ครูฝ่ายปกครอง</b>ตามตัว! หนีให้พ้นสายตาครูจนดาวหายไป หรือยอมให้จับ');
    this.checkPoints();
    return true;
  }

  checkPoints() {
    if (G.state.conduct <= 0) {
      G.state.conduct = 50;
      G.hud.banner('เชิญผู้ปกครอง!', 'คะแนนความประพฤติหมด — ทำความดีชดเชยนะ', { fail: true, time: 4 });
    }
  }

  clear(msg = true) {
    if (this.stars && msg) G.hud.notify('รอดตัวไป! ครูเลิกตามแล้ว', 'money');
    this.stars = 0; this.unseen = 0;
  }

  update(dt) {
    const p = G.player;
    if (!p || this.busy) return;
    this.checkT -= dt;
    const pos = p.vehicle ? p.vehicle.pos : p.pos;
    if (this.stars > 0) {
      const seen = G.npcs.pursuers.some((n) => n.canSee) || (this.checkT <= 0 && G.npcs.witnesses(pos.x, pos.y, pos.z, 18).length > 0);
      if (seen) this.unseen = 0; else this.unseen += dt;
      this.seen = seen;
      const need = 8 + this.stars * 5;
      if (this.unseen > need) this.clear();
    }
    if (this.checkT > 0) return;
    this.checkT = 0.6;
    const clock = G.clock;
    const min = clock.minute;
    // leaving campus during school hours
    const inside = this.inCampus(pos.x, pos.z);
    if (!inside && this.wasInside && clock.isSchoolTime() && !clock.weekend) this.report('escape', pos);
    this.wasInside = inside;
    // truancy during class
    const ph = clock.phase();
    if (ph.period && !clock.weekend && min > ph.start + 6 && !(G.missions && G.missions.excused('skip'))) {
      if (!this.inClassPlace(pos)) {
        const w = G.npcs.witnesses(pos.x, pos.y, pos.z, 22);
        if (w.length) {
          if (this.skipWarned !== ph.id) {
            this.skipWarned = ph.id;
            this.skipGrace = G.time + 20;
            w[0].say('นี่! คาบเรียนแล้ว ไปเข้าห้องเรียนเดี๋ยวนี้!');
            G.hud.notify(`ครูเห็นคุณอยู่นอกห้องเรียน — ไป<b>${this.classPlaceName()}</b> ภายใน 20 วินาที`, 'bad', 5);
          } else if (G.time > this.skipGrace) {
            this.report('skip', pos, { seen: w[0] });
            this.skipGrace = G.time + 30;
          }
        }
      }
    }
    // line-up check at 08:00
    if (!clock.weekend && min >= 480 && min < 500 && this.lineChecked !== clock.day) {
      this.lineChecked = clock.day;
      const [lx, lz] = G.world.spots.playerLine;
      if (Math.hypot(pos.x - lx, pos.z - lz) > 8 && !(G.missions && G.missions.excused('late'))) {
        G.state.conduct = Math.max(0, G.state.conduct - 2);
        G.hud.notify('ไม่มาเข้าแถวเคารพธงชาติ −2 คะแนนความประพฤติ', 'bad', 4);
      } else if (Math.hypot(pos.x - lx, pos.z - lz) <= 8) {
        G.state.conduct = Math.min(100, G.state.conduct + 1);
        G.hud.notify('เข้าแถวตรงเวลา +1 คะแนนความประพฤติ', 'money', 3);
      }
    }
  }

  classPlaceName() {
    const sr = G.clock.subjectRoom();
    if (sr === 'field') return 'สนามฟุตบอล (วิชาพละ)';
    if (sr === 'recycle') return 'ธนาคารขยะ 3R';
    const r = G.world.rooms.get(sr === 'm41' ? 'm41' : sr);
    return r ? `${r.name} (${r.buildingName} ชั้น ${r.floor + 1})` : 'ห้องเรียน';
  }

  inClassPlace(pos) {
    const sr = G.clock.subjectRoom();
    if (!sr) return true;
    if (sr === 'field') { const s = G.world.spots; return pointInPoly(pos.x, pos.z, s.trackOuter); }
    if (sr === 'recycle') return Math.hypot(pos.x - 70, pos.z - 14) < 10;
    const r = G.world.rooms.get(sr);
    return r ? inRoom(r, pos) : true;
  }

  caught(by) {
    if (this.busy || this.stars === 0) return;
    this.busy = true;
    const p = G.player;
    p.control = false;
    if (p.vehicle) G.vehicles.exit(p);
    G.state.stats.busted++;
    const extra = 3 + this.stars * 2;
    G.state.conduct = Math.max(0, G.state.conduct - extra);
    G.audio.fail();
    G.hud.banner('โดนจับ!', `${by ? by.name : 'ครู'} พาไปห้องฝ่ายปกครอง  −${extra} คะแนน`, { fail: true, time: 3.2 });
    if (G.missions) G.missions.fail('โดนครูจับได้');
    setTimeout(() => G.hud.fade(true), 2200);
    setTimeout(() => {
      this.stars = 0; this.unseen = 0;
      const r = G.world.rooms.get('discipline');
      const n = G.world.nav.nodes[r.nodes.corr];
      p.spawn(n.x, n.y, n.z, Math.PI);
      G.clock.advance(40);
      const d0 = G.npcs.get('d0');
      if (d0) { d0.state = 'idle'; d0.goalKey = ''; }
      G.hud.fade(false);
      p.control = true;
      this.busy = false;
      G.hud.subtitle('ครูฝ่ายปกครอง', 'คราวหน้าอย่าทำอีกนะ! เขียนทัณฑ์บนไว้แล้ว ไปได้', 4);
      this.checkPoints();
    }, 3300);
  }

  faint(why = '') {
    if (this.busy) return;
    this.busy = true;
    const p = G.player;
    p.control = false;
    if (p.vehicle) G.vehicles.exit(p);
    G.state.stats.fainted++;
    G.audio.fail();
    G.hud.banner('หมดสติ!', why ? `สาเหตุ: ${why}` : 'ตื่นมาอีกทีที่ห้องพยาบาล', { fail: true, time: 3.2 });
    if (G.missions) G.missions.fail('หมดสติ');
    setTimeout(() => G.hud.fade(true), 2000);
    setTimeout(() => {
      this.stars = 0; this.unseen = 0;
      const r = G.world.rooms.get('nurse');
      p.spawn(r.center[0], r.center[1], r.center[2], 0);
      if (r.seats[0]) p.sitAt(r.seats[0]);
      p.health = 70; p.stamina = 100; p.hunger = Math.max(p.hunger, 40);
      G.clock.advance(60);
      G.hud.fade(false);
      p.control = true;
      this.busy = false;
      G.hud.subtitle('ครูห้องพยาบาล', 'ฟื้นแล้วหรือหู? พักก่อนนะ ดื่มน้ำเยอะ ๆ แล้วระวังตัวด้วย', 4.5);
    }, 3200);
  }
}

export function inRoom(r, pos) {
  const b = r.bounds;
  if (pos.y < b.y0 - 0.5 || pos.y > b.y1) return false;
  const dx = pos.x - b.x, dz = pos.z - b.z;
  const c = Math.cos(b.rot), s = Math.sin(b.rot);
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return Math.abs(lx) <= b.hx + 0.3 && Math.abs(lz) <= b.hz + 0.3;
}
