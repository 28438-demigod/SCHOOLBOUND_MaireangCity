// "ระดับความผิด" — the school version of a wanted level. Stars come only from
// something the player does to somebody (hitting, running over, snatching a
// vehicle, speeding on after a warning), never from missing a class or being somewhere.
// Any of it is one star: teachers who see the player come running, but nobody tells them
// where to look (npc.js hunters). More stars only for teachers out cold since the chase began (user: once they
// have given up, nothing is remembered):
// two of them, two stars, and more people search in a widening circle; five, three stars,
// and they always know where the player is. Break line of sight to cool off. Health
// 0 with a teacher there = BUSTED (ครูออย's staff room in อาคารการงาน), otherwise ห้องพยาบาล.
import { G } from '../core/game.js';
import { clamp } from '../core/util.js';
import { pointInPoly } from '../entities/player.js';
import { isStaff } from '../entities/npc.js';

export const OFFENCES = {
  pee: { stars: 1, points: 8, label: 'ฉี่ใส่คอมแอร์ท่านรอง' },
  fight: { label: 'ชกต่อยเพื่อน', stars: 1, points: 4 },
  extort: { label: 'ไถตังเพื่อน', stars: 1, points: 6 },
  hitTeacher: { label: 'ทำร้ายครู', stars: 1, points: 12 },
  resist: { label: 'สู้กับครู', stars: 1, points: 3 },
  hitAdult: { label: 'ทำร้ายผู้อื่น', stars: 1, points: 8 },
  hit: { label: 'ขับรถชนคน', stars: 1, points: 10 },
  speeding: { label: 'ขับรถเร็วในโรงเรียน', stars: 1, points: 3 },
  borrow: { label: 'เอารถคนอื่นไปขี่', stars: 0, points: 1 },
  steal: { label: 'แย่งรถชาวบ้าน', stars: 1, points: 8 }
};
const SCHOOL_MAX = 3; // stars; past that the police come
const OUT = [0, 0, 2, 5]; // so many teachers out cold in one chase for two stars, for three (user)
const OUT_ONLINE = 4, COPS = 5, ARMY = 4; // among other players (user): teachers for two stars; policemen, and soldiers, for the next star
const FINE = 100; // baht
const CALL = ['ฮัลโหล ตำรวจไหม! มีคนทำร้ายกัน!', 'แจ้งตำรวจเดี๋ยวนี้เลย!', 'ช่วยด้วย! ใครก็ได้โทรเรียกตำรวจที!'];
const isTown = (n) => n.type === 'villager' || n.type === 'shopkeeper';
const POLICE_AT = 0.7; // this part of the whole staff out cold on one day, and the police come (user)

export class Conduct {
  constructor() {
    this.stars = 0;
    this.forget();
    this.sentAt = 0; // since when there are so many
    this.unseen = 0;
    this.seen = false;
    this.cool = {};
    this.checkT = 0;
    this.skipWarned = -1;
    this.skipGrace = 0;
    this.busy = false;
    this.lineChecked = -1;
    this.wasInside = null; // not looked at yet
  }
  forget() { this.who = new Set(); this.down = new Set(); this.law = false; } // (law: a villager has called the police)
  // Who comes: 4 the police with ซ้อน้ำ, 5 the army, 6 all of them and the two brothers; 0: only the school's own people
  // (or the policemen a villager has called). Online one star earlier than alone (user).
  get wave() { return G.online ? (this.stars >= 3 ? this.stars + 1 : 0) : this.stars >= 4 ? this.stars : 0; }
  need(k) { return !G.online ? OUT[k] : k === 2 ? OUT_ONLINE : Math.ceil(G.npcs.list.filter((n) => isStaff(n) || n.type === 'guard').length / 2); }
  // How bad it is by now, with this one added. { fresh: somebody new, level: stars }
  count(type, who) {
    const o = OFFENCES[type], id = who ? who.id : '', fresh = !id || !this.who.has(id);
    if ((type === 'hitTeacher' || type === 'resist') && !isStaff(who) && who.type !== 'guard' && who.type !== 'warden') return { fresh: false, level: 0 }; // (police and soldiers)
    if (id) this.who.add(id);
    return { fresh, level: o.stars && this.level() };
  }
  // the stars there are for anything now: by how many teachers lie there
  // (with the police called: by villagers too, just as many)
  level() { const s = this.staffOut().now, t = this.law ? this.townOut() : 0; return s >= this.need(3) || t >= OUT[3] ? 3 : s >= this.need(2) || t >= OUT[2] ? 2 : 1; }
  setStars(k) {
    const before = this.stars;
    if (k > before && k <= 3 && this.merit === G.clock.day) { // (they have paid their respects at the temple that day: oddities.js)
      this.merit = null; k--; G.hud.notify('🙏 บุญที่ไหว้หลวงพ่อไว้ช่วยแล้ว ดาวครูหายไป 1 ดวง', 'good', 4);
      if (k <= before) { if (!k) this.forget(); return; }
    }
    this.stars = clamp(k, 0, 5);
    if (this.stars <= before) return;
    this.unseen = 0;
    G.audio.whistle(); G.hud.flashStars();
    this.arrived = false; this.sentAt = G.time;
    if (this.stars === 1 && !this.told) { this.told = true; G.hud.notify('ครูที่<b>เห็นเรา</b>จะวิ่งมาจับ หนีให้พ้นสายตา', 'bad', 4); }
    if (this.stars === 2) G.hud.notify('<b>ครูบอกต่อกันแล้ว!</b> ออกตามหากันเป็นวงกว้างขึ้นเรื่อย ๆ', 'bad', 4);
    if (G.online && this.stars > 2) {
      const [big, small] = [['ตำรวจมาแล้ว!', 'ซ้อน้ำมาด้วย คราวนี้ตำรวจถือปืน'], ['ทหารมาแล้ว!', 'เสี่ยหนูพาทหาร หน่วยจู่โจม และเฮลิคอปเตอร์มาเอง'], ['ท่านเปรมกับท่านปลื้มมาแล้ว!', 'วิ่งไว ล้มไม่ลง โดน 3 หมัดจอด หนีอย่างเดียว!']][this.stars - 3];
      G.audio.siren(); G.hud.banner(big, small, { fail: true, time: 4 }); G.audio.fail(); return;
    }
    if (this.stars === 3) G.hud.notify('<b>ครูรู้ที่อยู่ของเราตลอดแล้ว!</b> วิ่งให้ไว', 'bad', 4);
    if (this.stars === 4) { G.audio.siren(); G.hud.banner('ตำรวจมาแล้ว!', 'ครูหมดสภาพเกือบทั้งโรงเรียน ซ้อน้ำยกตำรวจมาทั้งโรงพัก', { fail: true, time: 4 }); G.audio.fail(); }
    if (this.stars === 5) { G.hud.banner('ทหารมาแล้ว!', 'ซ้อน้ำหมดสภาพ เสี่ยหนูพาทหาร หน่วยจู่โจม และเฮลิคอปเตอร์มาเอง', { fail: true, time: 4 }); G.audio.fail(); }
  }
  // หลวงพ่อ takes one off (oddities.js)
  mercy() {
    if (this.stars > 1) { this.stars--; this.unseen = 0; } else this.clear(false);
    G.hud.notify(`🙏 ดาวครูลดลง 1 ดวง${this.stars ? '' : ' ครูเลิกตามแล้ว'}`, 'good', 4);
  }
  // somebody has been knocked out cold (npc.js finish)
  beaten(n) {
    if (this.busy || (G.bout && G.bout.has(n))) return;
    if (this.stars > 0) this.down.add(n);
    if (this.stars > 0 && this.stars < SCHOOL_MAX) this.setStars(Math.max(this.stars, this.level()));
    this.escalate();
  }
  // the player has killed another one who had not begun it (online.js)
  murder() { this.merit = null; if (!this.busy && this.stars < 3) this.setStars(3); }
  townOut() { return G.npcs.list.filter((n) => isTown(n) && n.out && this.down.has(n)).length; }
  // how many of the staff are out cold today, how many of them in this chase (`now`), how many it takes for the police to come, and
  // how many for the next star
  staffOut() {
    const all = G.npcs.list.filter((n) => isStaff(n) || n.type === 'guard'), out = all.filter((n) => n.out && n.outDay === G.clock.day).length, need = Math.ceil(all.length * POLICE_AT), now = all.filter((n) => n.out && this.down.has(n)).length;
    return { out, now, need, all: all.length, next: now < this.need(2) ? [this.need(2), 2] : now < this.need(3) ? [this.need(3), 3] : out < need && !G.online ? [need, 4] : null };
  }
  escalate() {
    if (G.online) { // (user) ซ้อน้ำ or five policemen down, then เสี่ยหนู or four soldiers; after that nothing ends it but getting away
      const fell = (t) => [...this.down].filter((n) => n.type === t || n.id === t).length;
      if (this.stars === 3 && (fell('sonam') || fell('police') >= COPS)) this.setStars(4);
      else if (this.stars === 4 && (fell('sia') || fell('soldier') >= ARMY)) this.setStars(5);
      return;
    }
    const day = G.clock.day, out = (id) => { const n = G.npcs.get(id); return n && n.out && n.outDay === day; };
    if (this.stars === 3 && !out('sia')) { const s = this.staffOut(); if (s.out >= s.need) this.setStars(4); }
    if (this.stars === 4 && out('sonam')) this.setStars(5);
    if (this.stars === 5 && out('sia')) {
      this.clear(false);
      G.hud.banner('เสี่ยหนูหมดสภาพ!', 'ทหารถอยหมดแล้ว ไม่มีใครเอาอยู่', { time: 4.5 });
    }
  }
  get points() { return G.state.conduct; }

  inCampus(x, z) {
    const c = G.world.campus;
    const f = c.farm; if (f && x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1) return true; // (แปลงเกษตร is the school's as well)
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
    const town = type === 'hitAdult' && opts.victim && isTown(opts.victim) ? G.npcs.townsfolk(pos.x, pos.y, pos.z, opts.victim) : []; // (one villager struck before another)
    if (!w.length && !town.length) {
      if (opts.victim && opts.victim.type === 'student' && Math.random() < 0.3) opts.victim.say('เดี๋ยวฟ้องครูฝ่ายปกครองเลย!');
      return false;
    }
    if (town.length && !this.law && this.stars <= SCHOOL_MAX) {
      this.law = true; this.arrived = false; this.sentAt = now; G.audio.siren(0.5);
      const words = CALL[Math.floor(Math.random() * CALL.length)]; if (town[0].present) town[0].say(words, 3);
      G.hud.notify(`🚓 <b>${town[0].name}</b> เห็น! โทรแจ้ง<b>ตำรวจ</b>แล้ว`, 'bad', 4.5);
    }
    const { fresh, level } = this.count(type, opts.victim || opts.seen);
    if (o.stars) this.unseen = 0;
    if (!fresh && this.cool[type] && now - this.cool[type] < 15) return true; // the same person again: known already
    this.cool[type] = now;
    if (this.stars < SCHOOL_MAX) this.setStars(Math.max(this.stars, Math.min(level, SCHOOL_MAX)));
    this.escalate();
    if (!level && o.stars) return true; // (police and soldiers: nothing more to write down)
    if (!w.length) return true; // (villagers keep no marks)
    G.state.conduct = Math.max(0, G.state.conduct - o.points);
    const t = w[0];
    if (o.stars) t.sayRandom('chase'); else if (o === OFFENCES.borrow) t.say('รถใครน่ะ? ใช้เสร็จแล้วเอามาคืนที่เดิมด้วยนะ');
    G.hud.notify(`<b>${t.name}</b> เห็น! ${o.label} <span style="color:#ff8a8a">−${o.points} คะแนนความประพฤติ</span>`, 'bad', 4);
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
    if (this.stars && msg) G.hud.notify(this.stars > 3 ? 'รอดตัวไป! พวกนั้นถอยกลับแล้ว' : 'รอดตัวไป! ครูเลิกตามแล้ว', 'money');
    this.stars = 0; this.unseen = 0; this.forget();
  }

  update(dt) {
    const p = G.player;
    if (!p || this.busy) return;
    this.checkT -= dt;
    const pos = p.vehicle ? p.vehicle.pos : p.pos;
    if (this.stars > 0) {
      const seen = G.npcs.pursuers.some((n) => n.canSee) || (this.wave > 4 && G.force.sees) || (this.checkT <= 0 && G.npcs.witnesses(pos.x, pos.y, pos.z, 18).length > 0);
      if (seen) this.unseen = 0; else this.unseen += dt;
      this.seen = seen;
      // (the clock starts once the police or the soldiers are here)
      if ((this.wave || this.law) && !this.arrived) { this.unseen = 0; this.arrived = G.npcs.pursuers.some((n) => n.def.star && n.canSee) || G.time - this.sentAt > (this.wave ? 45 : 28); }
      const need = [0, 11, 18, 19, 20, 20][this.stars];
      if (this.unseen > need) this.clear();
    }
    if (this.checkT > 0) return;
    this.checkT = 0.6;
    const clock = G.clock;
    const min = clock.minute;
    // walking out of the gate during school hours: somebody calls after you
    const inside = this.inCampus(pos.x, pos.z);
    const excused = (k) => !!(G.missions && G.missions.excused && G.missions.excused(k)) || (k === 'skip' && !!G.npcs.follower); // (or out with a teacher)
    if (!inside && this.wasInside && clock.isSchoolTime() && !clock.weekend && !excused('escape')) {
      const w = G.npcs.witnesses(pos.x, pos.y, pos.z);
      if (w.length) w[0].say('ยังไม่เลิกเรียนนะ กลับเข้ามาก่อน!');
    }
    this.wasInside = inside;
    // out of class: well into the period (user: not so soon) a teacher who sees it says so, and
    // once per period it costs two points if the player is still out much later. Never a star.
    const ph = clock.phase();
    if (this.outOf !== clock.day + ph.id) { this.outOf = clock.day + ph.id; this.outAt = G.time; } // (half a minute to get there at least, however fast the clock runs)
    if (ph.period && !clock.weekend && min > ph.start + 20 && G.time - this.outAt > 30 && !this.stars && !G.npcs.raid.on && !excused('skip') && !this.inClassPlace(pos)) {
      const key = clock.day + ph.id;
      if (this.skipWarned !== key || (this.skipGrace && G.time > this.skipGrace)) {
        const w = G.npcs.witnesses(pos.x, pos.y, pos.z, 22);
        if (w.length && this.skipWarned !== key) {
          this.skipWarned = key;
          this.skipGrace = G.time + 40;
          w[0].say(`คาบเรียนแล้ว ไป${this.classPlaceName(true)}ได้แล้วนะ`);
        } else if (w.length) {
          this.skipGrace = 0;
          G.state.conduct = Math.max(0, G.state.conduct - 2);
          w[0].say('ยังไม่เข้าเรียนอีกหรือ ครูจดชื่อไว้แล้วนะ');
          G.hud.notify('ไม่เข้าเรียนคาบนี้ <span style="color:#ff8a8a">−2 คะแนนความประพฤติ</span>', 'bad', 3);
          this.checkPoints();
        }
      }
    }
    // the line-up: whoever stands in it at 08:00 or comes until 08:15 was there
    const [lx, lz] = G.world.spots.playerLine;
    if (!clock.weekend && min >= 480 && min < 500 && this.lineChecked !== clock.day && (min >= 495 || Math.hypot(pos.x - lx, pos.z - lz) <= 8)) {
      this.lineChecked = clock.day;
      if (Math.hypot(pos.x - lx, pos.z - lz) > 8 && !(G.missions && G.missions.excused('late'))) {
        G.state.conduct = Math.max(0, G.state.conduct - 2);
        G.hud.notify('ไม่มาเข้าแถวเคารพธงชาติ −2 คะแนนความประพฤติ', 'bad', 4);
      } else if (Math.hypot(pos.x - lx, pos.z - lz) <= 8) {
        G.state.conduct = Math.min(100, G.state.conduct + 1);
        G.hud.notify('เข้าแถวตรงเวลา +1 คะแนนความประพฤติ', 'money', 3);
      }
    }
  }

  classPlaceName(short = false) {
    const sr = G.clock.subjectRoom();
    if (sr === 'field') return 'สนามฟุตบอล (วิชาพละ)';
    if (sr === 'recycle') return 'ธนาคารขยะ 3R';
    const r = G.world.rooms.get(sr);
    return !r ? 'ห้องเรียน' : short ? r.name.replace(/^ม\./, 'ห้อง ม.') : `${r.name} (${r.buildingName} ชั้น ${r.floor + 1})`;
  }

  inClassPlace(pos) {
    const sr = G.clock.subjectRoom();
    if (!sr) return true;
    if (sr === 'field') { const s = G.world.spots; return pointInPoly(pos.x, pos.z, s.trackOuter); }
    if (sr === 'recycle') return Math.hypot(pos.x - G.world.spots.recycle[0], pos.z - G.world.spots.recycle[1]) < 10;
    const r = G.world.rooms.get(sr);
    return r ? inRoom(r, pos) : true;
  }

  // the teacher who is there when the player's health runs out, if any
  arrester() {
    const p = G.player;
    return this.stars > 0 ? G.npcs.pursuers.find((n) => n.canSee && n.state === 'chase' && n.pos.distanceTo(p.pos) < 9) || null : null;
  }

  // What it costs (user): caught, a hundred, and a hundred more each time on the same day; out cold for
  // any other reason, a hundred. Never more than there is. The words for the banner.
  fine(caught) {
    const st = G.state, day = G.clock.day; if (!st.fine || st.fine.day !== day) st.fine = { day, n: 0 };
    const cost = caught ? FINE * ++st.fine.n : FINE, paid = Math.min(cost, Math.max(0, st.money)); st.money -= paid;
    return `${paid < cost ? (paid ? `เสีย ฿${paid} (มีแค่นี้)` : 'ไม่มีเงินให้เสียสักบาท') : `เสีย ฿${cost}`}${caught && st.fine.n > 1 ? ` · โดนจับครั้งที่ ${st.fine.n} ของวัน` : ''}`;
  }

  // beaten (health 0) by the teachers who are after the player
  caught(by) {
    if (this.busy || this.stars === 0) return;
    this.busy = true;
    const p = G.player;
    p.control = false;
    if (p.vehicle) G.vehicles.exit(p, true);
    if (p.seat) p.stand();
    p.model.set('fall', true); p.down = true;
    G.state.stats.busted++;
    const extra = 3 + this.stars * 2, lost = this.fine(true);
    G.state.conduct = Math.max(0, G.state.conduct - extra);
    G.audio.fail();
    G.hud.banner('โดนจับ!', by && by.def.star ? `${by.name}ส่งตัวให้ครูออยที่ห้องพักครู  −${extra} คะแนน · ${lost}` : `${by ? by.name : 'ครู'} พาไปพบครูออยที่ห้องพักครู  −${extra} คะแนน · ${lost}`, { fail: true, time: 3.2 });
    if (G.missions) G.missions.fail('โดนจับได้');
    setTimeout(() => G.hud.fade(true), 2200);
    setTimeout(() => {
      this.stars = 0; this.unseen = 0; this.forget();
      const r = G.world.rooms.get('staff4');
      const n = G.world.nav.nodes[r.nodes.corr];
      p.spawn(n.x, n.y, n.z, Math.PI);
      p.health = 100; p.stamina = 100;
      G.clock.advance(40);
      const d0 = G.npcs.get('d0');
      if (d0) { d0.state = 'idle'; d0.goalKey = ''; }
      G.hud.fade(false);
      p.control = true;
      this.busy = false;
      G.hud.subtitle('ครูออย', 'คราวหน้าอย่าทำอีกนะ! เขียนทัณฑ์บนไว้แล้ว ไปได้', 4);
      this.checkPoints();
    }, 3300);
  }

  faint(why = '') {
    if (G.online) { G.online.die(why); return; }
    if (this.busy) return;
    this.busy = true;
    const p = G.player;
    p.control = false;
    if (p.vehicle) G.vehicles.exit(p, true);
    if (p.seat) p.stand();
    p.model.set('fall', true); p.down = true;
    G.state.stats.fainted++;
    G.audio.fail();
    G.hud.banner('หมดสติ!', `${why ? `สาเหตุ: ${why}` : 'ตื่นมาอีกทีที่ห้องพยาบาล'} · ${this.fine(false)}`, { fail: true, time: 3.2 });
    if (G.missions) G.missions.fail('หมดสติ');
    setTimeout(() => G.hud.fade(true), 2000);
    setTimeout(() => {
      this.stars = 0; this.unseen = 0; this.forget();
      const r = G.world.rooms.get('nurse');
      p.spawn(r.center[0], r.center[1], r.center[2], 0);
      if (r.seats[0]) p.sitAt(r.seats[0]);
      p.health = 70; p.stamina = 100;
      G.clock.advance(60);
      G.hud.fade(false);
      p.control = true;
      this.busy = false;
      G.hud.subtitle('', 'ฟื้นแล้ว... อยู่ในห้องพยาบาล ไม่มีใครอยู่เลย พักให้หายมึนก่อนค่อยลุก', 4.5);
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
