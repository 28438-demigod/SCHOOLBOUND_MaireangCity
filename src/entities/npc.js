// NPC population: students, teachers, staff. Schedule-driven goals, nav-graph
// walking, seats, line-up, chasing (discipline teachers), reactions + chatter.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, damp, dampAngle, rng, angleDiff, lerp, drawl, lisp } from '../core/util.js';
import { Humanoid, dressed, SKIN } from './humanoid.js';
import { WEAPONS, GUNS, isGun } from './arms.js';
import { CAST, ATHLETES, VENDORS, ROAMERS, SELLERS, FORCES, CLASSMATES, VILLAGERS, GATE, fullName } from './cast.js';
import { BUMPED, DEALS } from '../game/banter.js';
import { myClass, myLine } from '../game/clock.js';
import { Skits } from './skits.js';
import { Welders } from './welders.js';
import { Firebugs } from './firebugs.js';
import { Bully } from './bully.js';
import { Raid } from './raid.js';
import { Runner } from './runner.js';
import { PassBy } from './passby.js';

// --------------------------------------------------------------- content --
export const LINES = {
  student: [
    'ไปไหนมาหู', 'กินข้าวแล้วม้าย?', 'วันนี้ร้อนจังหู', 'แหลงไหรหู ไม่เข้าใจ', 'ข้าวแกงป้าวันนี้หรอยจังหู',
    'ทำไหรอยู่นิ?', 'พรือมั่งช่วงนี้?', 'ยังไม่ได้ทำการบ้านเลยหู', 'คาบหน้าสอบนะ อ่านหรือยัง?', 'เย็นนี้ไปเตะบอลกันม้าย',
    'เย็นนี้ไปร้านป้าจิ๊บกัน', 'ฝนตั้งเค้าแล้วหู', 'ง่วงจังหู เมื่อคืนนอนดึก', 'ครูฝ่ายปกครองอยู่ไหนหู?', 'เสื้อเปียกเหงื่อหมดแล้ว',
    'แลนี่ ๆ คลิปนี้ตลกจัง', 'ไม่หอนนิ ไม่เชื่อ', 'พรุ่งนี้มีกิจกรรมที่อาคารอเนกประสงค์นะ', 'ไปห้องสมุดกันม้าย แอร์ไม่มีแต่พัดลมเย็น', 'อย่าลืมเอาขยะไปธนาคารขยะนะ',
    'หรอยจังหู ไก่ทอดป้า', 'จะหลบบ้านแล้ว', 'เด็กใหม่หรือ? ยินดีต้อนรับสู่ ม.ป. นะ', 'อยู่ ม.{cls} ใช่ม้าย?', 'สนามบอลใหม่สวยจังหู'
  ],
  angry: ['โอ๊ย! ทำไหรหู้!', 'ต่อยทำไมนิ!', 'เดี๋ยวฟ้องครูเลย!', 'อย่ามาเล่นแรงนิ!', 'เจ็บนะหู!', 'บ้าหรือไง!'],
  scared: ['ว้าย!', 'ระวังหน่อยนิ!', 'ขับรถพรือนิ!', 'ช่วยด้วย!'],
  teacher: ['ไปเข้าห้องเรียนได้แล้วจ้ะ', 'แต่งกายให้เรียบร้อยนะ', 'อย่าวิ่งในอาคารนะ', 'ตั้งใจเรียนนะลูก', 'การบ้านส่งครบหรือยัง?', 'อย่าลืมสวัสดีครูนะ'],
  lost: ['หายไปไหนแล้วเนี่ย', 'วิ่งเร็วจริง ๆ เด็กคนนี้', 'เมื่อกี้ยังเห็นอยู่เลย', 'คราวหน้าเจอแน่!'],
  search: ['ช่วยกันหาหน่อยค่ะ!', 'แยกกันหา!', 'ทางนี้ไม่มี ไปดูอีกฝั่ง', 'บอกครูทุกคนแล้ว อยู่แถวนี้แหละ', 'เห็นวิ่งไปทางโน้น!'],
  chase: ['หยุดนะ! อย่าหนี!', 'มานี่เดี๋ยวนี้!', 'จะหนีไปไหน!', 'ครูเห็นนะ!', 'ปรี๊ดดด! หยุด!'],
  vendor: ['เอาไหรดีหู?', 'วันนี้แกงไตปลาหรอยนะ', 'ซื้อไปกินหน่อยลูก', 'มาแล้วหู เลือกเลย'],
  guard: ['สวัสดีลูก มาแต่เช้าเลย', 'ขับรถเข้าโรงเรียนช้า ๆ นะ', 'ประตูปิดหกโมงเย็นนะ', 'อย่าหนีเรียนนะ ลุงเห็นหมด'],
  staff: ['สวัสดีจ้ะ', 'วันนี้ร้อนจังหู', 'ช่วยกันรักษาความสะอาดนะ', 'มีอะไรให้ช่วยม้าย?', 'เดินดี ๆ นะหู'],
  staffHit: ['โอ๊ย! ทำอะไรของเธอ!', 'หยุดเดี๋ยวนี้นะ!', 'ไปห้องปกครองเดี๋ยวนี้เลย!', 'ทำร้ายครูได้ยังไง!'],
  thanks: ['ขอบใจหู', 'ขอบคุณนะ', 'ใจดีจังหู']
};
const REACT = ['chase', 'lost', 'search', 'angry', 'scared', 'thanks', 'staffHit']; // said by anyone, not from their own lines

// Subject teachers: the people in cast.js with a subject, t0 to t9 and tb.
const TEACHERS = CAST.filter((o) => o.type === 'teacher').sort((a, b) => (a.id < b.id ? -1 : 1));
const STAFF = ['teacher', 'discipline', 'director', 'office'];
export const PUPILS = ['student', 'athlete', 'barber', 'roamer', 'seller'];
// what they shoot with. The policemen only in the online game, from three stars on (user)
export const gunOf = (n) => n.def.gun || (G.online && n.type === 'police' && G.conduct.wave ? 'police' : null);
export const isStaff = (n) => STAFF.includes(n.type);
// with several players nobody can knock down those the others want to buy from or to help (user): NPC.spared
const VITAL = (type, def) => ['vendor', 'shopkeeper', 'seller', 'barber'].includes(type) || !!def.sells || !!def.grocer || !!def.ferry || !!def.market || ['t0', 't5', 't8', 'boem', 'guard', 'dan', 'eggoat', 'it', 'waen', 'lung', 'paa'].includes(def.id);
const HUNTERS = (n) => (STAFF.includes(n.type) || n.type === 'guard') && n.type !== 'director'; // who runs after the player
// Pairs of rooms the classes go round (see lessons)
const TRACKS = [
  ['math1', 'physics'], ['math2', 'art'], ['math3', 'science'], // white building
  ['thai1', 'thai2'], ['social2', 'thai3'], ['eng4', 'health'], // blue building
  ['eng1', 'lab'], ['biolab', 'eng2'], ['eng3', 'computer'], ['dance', 'music'], // green building
  ['home-ec', 'career1'], ['library', 'career2']
];
// staff in the line at assembly, one behind another beside the classes
const LINE = CAST.filter((o) => o.type === 'discipline' || (o.type === 'teacher' && !o.stay) || (!o.type && (o.lunch || o.route || o.slides || o.breaks))).map((o) => o.id);
export const CLASSES = ['ม.1/1', 'ม.1/2', 'ม.2/1', 'ม.2/2', 'ม.3/1', 'ม.3/2', 'ม.4/1', 'ม.4/2', 'ม.5/1', 'ม.5/2', 'ม.6/1', 'ม.6/2'];
const LIFE = 10; // punches, kicks and stamps somebody takes before they stay down for the day
export const PLAYER_CLASS = 6; // ม.4/1, where the player starts; myLine() (clock.js): where they are now
const BAND = ['kan', 'kit', 'gan', 'bat', 'mos', 'alek']; // the MP band
export const PLAYER_SEAT = 7;

const tmp = new THREE.Vector3();
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];

// ------------------------------------------------------------------- NPC --
// The bones of two hundred people are most of what there is to work out for a picture. Whoever is hidden, or far
// off and between two of their steps (`still`), keeps the ones they had: nothing of it is to be seen. (`force` comes from the
// scene for every picture, and says nothing: they stand in the scene itself)
function rest(mesh) {
  const world = mesh.updateMatrixWorld, sk = mesh.skeleton, bones = sk.update; let done = false; mesh.userData.still = false;
  mesh.updateMatrixWorld = function (force) { if (this.visible && !this.userData.still) { world.call(this, force); done = false; } };
  sk.update = function () { if (!done) { done = true; bones.call(this); } };
}
class NPC {
  constructor(mgr, def, R) {
    this.mgr = mgr;
    this.def = def;
    this.id = def.id; this.name = fullName(def); this.nick = def.name; this.type = def.type; this.title = def.title || '';
    this.model = new Humanoid(def.look, true);
    this.model.mesh.castShadow = false;
    this.mesh = this.model.mesh;
    this.mesh.visible = false; this.lag = 0; rest(this.mesh);
    mgr.scene.add(this.mesh);
    this.pos = new THREE.Vector3(0, -50, 0);
    this.heading = 0;
    this.speed = 0;
    this.walk = def.walk || R.range(1.2, 1.55);
    this.present = false;
    this.goal = null; this.goalKey = '';
    this.path = null; this.pathI = 0; this.seg = null;
    this.state = 'idle';
    this.waitT = 0;
    this.fallT = 0;
    this.seat = null;
    this.pose = null;
    this.gestureT = R.range(2, 8);
    this.r = R;
    this.shoved = 0;
    this.pals = []; // who stands up for them (spawnAll, rally); a villager off their motorbike has nobody
    this.vital = VITAL(this.type, def); // (who sells something, or has a quest to give)
    this.hp = 100; this.fightT = 0; this.atkCd = 0; this.after = null;
    this.lastSay = -99;
    this.patrolI = 0;
    this.life = def.life || LIFE; this.hurtAt = -99; this.out = false; // out: beaten unconscious, back the next day
  }

  get spared() { return !!this.def.holy || (this.vital && !!G.online && !this.quarry); } // (holy: nobody lifts a hand against หลวงพ่อ)
  setPose(p) {
    const m = this.model;
    for (const k of ['sit', 'eat', 'play', 'game', 'cut', 'phone', 'cheer', 'wave', 'point', 'crouch', 'strum', 'drum', 'weld', 'squat', 'grind', 'pour', 'match']) m.set(k, false);
    if (p) m.set(p, true);
    if (p === 'weldlow') m.set('squat', true);
    if (p === 'eat' || p === 'play' || p === 'game') m.set('sit', true);
    this.pose = p;
  }

  appear(x, y, z, h = this.heading) {
    if (this.wears) this.mgr.dress(this);
    this.present = true;
    if (G.physics) y = G.physics.groundAt(x, z, y + 0.6);
    this.pos.set(x, y, z);
    this.heading = h;
    this.mesh.visible = true; this.mesh.userData.still = false; this.fresh = true;
  }
  hide() {
    this.present = false;
    this.mesh.visible = false; this.model.setFar(true); this.model.slim();
    this.releaseSeat();
    this.path = null;
    this.state = 'idle';
  }
  releaseSeat() { if (this.seat && this.seat.taken === this) this.seat.taken = null; this.seat = null; }

  say(text, dur = 3.2) {
    if (this.def.lisp) text = lisp(text);
    if (this.def.slow) { text = drawl(text); dur = Math.max(dur, text.length * 0.13 + 1.5); }
    this.speech = { text, t: dur, dur };
    this.lastSay = G.time;
  }
  shout() {
    if (this.def.star && !this.def.boss) { if (G.time - (this.mgr.shoutT ?? -9) < 2.2) return; this.mgr.shoutT = G.time; } // (not all of them at once)
    this.say(pickOne(this.def.star ? this.def.say : LINES.chase));
  }
  sayRandom(kind) {
    if (this.def.star && kind !== 'thanks') { this.shout(); return; }
    const d = this.def, own = !REACT.includes(kind);
    const arr = kind === 'angry' && d.angry ? d.angry : d.coach && own && this.goalKey === 'coach' ? d.coach : d.say && own ? d.say : LINES[kind];
    if (arr) this.say(pickOne(arr).replace('{cls}', myClass()));
  }
}

// --------------------------------------------------------------- manager --
export class NPCs {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    this.byId = new Map();
    this.queue = [];
    this.chatterT = 4;
    this.decideT = 0;
    this.pursuers = [];
    this.by = new PassBy(this); this.runner = new Runner(this);
    this.fistT = 0; this.crowd = false; // (updatePack)
    this.R = rng(777);
  }

  spawnAll() {
    const R = this.R;
    const world = G.world;
    const lineEnd = CLASSES.map(() => 0); // how far back each class stands at assembly
    const rm = (id) => world.rooms.get(id), canteen = rm('canteen'), nst = canteen.stalls.length;
    let eaters = 0;
    // ---- teachers and office staff: the council's list, nobody else
    CAST.forEach((o, i) => {
      const npc = this.add({ type: 'office', walk: 1.2, ...o }, R);
      npc.castK = i;
      if (o.type === 'teacher') { npc.arrive = 370 + R() * 40; npc.leave = 990 + R() * 60; if (o.coach) npc.leave = 1050; }
    });
    // ---- the athletes at the track
    for (const o of ATHLETES) this.add(o, R);
    // ---- gate and shop
    for (const o of GATE) this.add(o, R);
    canteen.stalls.forEach((st, i) => { this.add({ id: 'v' + i, type: 'vendor', title: 'ร้าน' + st.name, stall: i, ...VENDORS[i] }, R).stall = st; });
    // the ones the council added later: they come last, so that everybody else stays as they were
    const R2 = rng(4242);
    for (const o of [...ROAMERS, ...SELLERS, ...FORCES]) this.add(o, R2);
    const gangs = new Map();
    CLASSMATES.forEach((o, i) => { // pupils like the others: the same bells, lessons and line
      const n = this.add(o, R2), sit = !!o.at && typeof o.at[0] === 'string';
      if (o.gang && !gangs.has(o.gang)) gangs.set(o.gang, i);
      const w = (o.gang ? gangs.get(o.gang) : i) % 19 * 2; // (a gang at one time)
      n.seatIdx = o.k * 7 + o.cls * 3; n.stays = !o.home; n.leave = o.home ? 931 : 1002 + w;
      // (user: the school is full from the first step on. Only one in twelve, nobody with a part to play, comes in by the road in the morning)
      n.arrive = i % 12 === 5 && !o.gang && !o.post && !o.day && !o.sells && !o.carry && !o.route && !o.trips ? 420 + w : 366 + w;
      n.hang = sit || !o.at ? [-33, -20] : o.at; n.hangA = i; n.hangI = i; n.lineK = o.band || o.day ? 0 : ++lineEnd[o.cls];
      if (o.eats) { n.lunchStay = true; n.lunchSeat = eaters < 4 ? canteen.staffSeats + eaters : 7 + eaters * 5; n.stallK = eaters % nst; n.stallI = Math.floor(eaters++ / nst); }
      if (sit) n.table = [rm(o.at[0]), o.at[1]];
      if (o.cls === PLAYER_CLASS) { n.lounge = true; n.ownSeat = this.seatIndexFor(rm('m41'), o.cls, o.k); }
    });
    for (const o of VILLAGERS) this.add(o, R2);
    // whoever is hit fights or runs, and nobody takes it up for them but these (user): the athletes,
    // the girls of ม.5/2, and พีคุง and ไข่ด้วง for each other
    const of = (n) => [n.def.squad && 'squad', n.def.gang === 'girls52' && 'girls52', n.def.shooter && 'shooters'].filter(Boolean);
    for (const n of this.list) { const g = of(n); n.pals = this.list.filter((q) => q !== n && of(q).some((k) => g.includes(k))); }
    this.skits = new Skits(this); this.skits.init();
    this.welders = new Welders(this); this.welders.init();
    this.firebugs = new Firebugs(this); this.firebugs.init();
    this.bully = new Bully(this); this.bully.init();
    this.raid = new Raid(this); this.raid.init();
    // interaction provider (talk)
    G.interact.provider((px, py, pz, fx, fz) => {
      let best = null, bd = 2.2;
      for (const n of this.list) {
        if (!n.present || n.state === 'fall' || n.state === 'chase') continue;
        const d = Math.hypot(n.pos.x - px, n.pos.z - pz);
        if (d < bd && Math.abs(n.pos.y - py) < 1.2) { bd = d; best = n; }
      }
      if (!best) return null;
      const n = best;
      return [{ x: n.pos.x, y: n.pos.y, z: n.pos.z, r: 2.2, label: (n.def.talkLabel || 'คุยกับ') + ' ' + n.name, priority: n === this.follower ? -3 : n.questMark ? 2 : 0, run: () => this.talkTo(n) }]; // (whoever follows is always near: everything else first)
    });
    for (const n of this.list) if (n.def.room && n.def.seat != null) { const s = G.world.rooms.get(n.def.room)?.seats[n.def.seat]; if (s) s.own = n; } // (a teacher's own chair)
    G.on('timeSkip', () => this.placeAll());
    this.placeAll();
  }

  // Half the pupils come in PE clothes and half in uniform, taking turns by the day; on
  // Thursdays ม.ต้น are all scouts and guides.
  wearOf(def) { const c = G.clock; return def.wear || (c.dow === 3 && (def.cls < 6 || def.junior) ? 'scout' : (def.dressK + c.day) % 2 ? 'pe' : 'uniform'); }
  wearing(def, k) { return { ...dressed(def.look, k), ...(k === 'scout' || k === 'run' ? {} : def.over), ...(def.holds && { arm: k === 'run' ? null : def.holds }) }; } // (holds: carried in the hand, put away for running)
  dress(n) {
    const k = n.def.trains && n.goalKey === 'laps' ? 'run' : this.wearOf(n.def);
    if (k === n.wears) return;
    n.wears = k; n.def.look = this.wearing(n.def, k);
    n.model.wear(n.def.look);
    if (n.def.holds) n.model.arm = n.def.look.arm;
  }

  behind(n) { const c = G.camera.matrixWorld.elements; return (n.pos.x - c[12]) * c[8] + (n.pos.z - c[14]) * c[10] > 0.5; }

  add(def, R) {
    const wears = def.dressK != null ? this.wearOf(def) : null;
    if (wears) { def = { ...def }; def.look = this.wearing(def, wears); }
    const n = new NPC(this, def, R);
    n.wears = wears;
    this.list.push(n);
    this.byId.set(def.id, n);
    return n;
  }
  get(id) { return this.byId.get(id); }

  seatIndexFor(room, ci, k) { // in ม.4/1's own room, never the player's seat
    const n = room.seats.length, order = [];
    for (let i = 0; i < n; i++) order.push((i * 7 + ci * 3) % n);
    return order.filter((i) => i !== PLAYER_SEAT)[k];
  }
  // one seat stays free for the player in the room where their class has its lesson
  keptSeat(r, period) { return period && r.id !== 'm41' && this.lessons(period).cls.get(myLine()) === r.id ? r.kept ||= r.seats.filter((q) => !q.own).pop() || null : null; }
  playerSeat() { return G.world.rooms.get('m41').seats[PLAYER_SEAT]; }

  // ---------------------------------------------------- schedule logic --
  // Who teaches whom, and where, in one period of today: { teacher: id → room,
  // cls: class → room }. Classes go round the subject rooms (TRACKS): for two
  // periods running a class keeps to one pair of rooms near each other, the first
  // in one period, the second in the next. So a teacher has a class every other
  // period or so, and is in the staff room in between. ม.4/1 and the player's class
  // follow timetables of their own (clock.js); whoever was to have such a room, or
  // teacher, takes a room those leave free. The `rare` teachers come now and then; at
  // other times their class works by itself.
  lessons(period) {
    const clock = G.clock, day = clock.day, first = !!(G.missions && G.missions.active && G.missions.active.def.id === 'first_day'), my = myClass(), me = myLine(), key = day + ':' + period + first + my;
    if (this._lk === key) return this._lessons;
    const L = { teacher: new Map(), cls: new Map() }, dow = clock.dow, room = (rid) => G.world.rooms.get(rid);
    const set = [[PLAYER_CLASS, first ? 'm41' : clock.subjectRoom(period, '4/1'), first ? 'โฮมรูม' : clock.subject(period, '4/1')]];
    if (my !== '4/1') set.push([me, clock.subjectRoom(period), clock.subject(period)]);
    for (const q of set) q.push(q[1] && this.teacherOf(q[1], q[2]));
    const health = set.some((q) => q[1] === 'health'), theirs = (ci) => set.some((q) => q[0] === ci);
    const odd = (period + dow) % 2, block = (period - 1) >> 1, draw = (day * 7 + period * 3) % 5;
    const visit = health ? null : draw === 0 ? 'health' : draw === 1 ? 'social1' : draw === 2 ? 'boxing' : null; // where a rare one goes this time
    const roomAt = (ci) => {
      const rid = TRACKS[(ci * 5 + block * 7 + dow * 3) % 12][odd ? 0 : 1];
      if (rid === 'health' && (visit === 'social1' || health || (visit !== 'health' && period % 4 < 2))) return 'social1';
      return rid === 'career1' && visit === 'boxing' ? 'boxing' : rid;
    };
    const pe = this.peClass(period), taken = new Set(set.flatMap(([, rid, , who]) => [rid, ...(who ? who.def.teach : [])]));
    for (const [ci, rid, , who] of set) if (rid) { L.cls.set(ci, rid); if (who) L.teacher.set(who.id, rid); }
    for (let ci = 0; ci < 12; ci++) {
      if (theirs(ci) || !this.learns(ci) || this.off(ci, period)) continue;
      let rid = ci === pe ? 'field' : roomAt(ci);
      if (rid !== 'field' && taken.has(rid)) {
        rid = roomAt(PLAYER_CLASS);
        if (set[1] && (taken.has(rid) || [...L.cls.values()].includes(rid))) { const used = [...L.cls.values()]; rid = [roomAt(me), ...TRACKS.flat()].find((q) => !taken.has(q) && !used.includes(q) && ![0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].some((c) => c > ci && !theirs(c) && roomAt(c) === q)) || rid; }
      }
      if (rid !== 'field' && !room(rid)) continue;
      L.cls.set(ci, rid);
      const t = this.list.find((n) => n.def.teach && n.def.teach.includes(rid));
      if (t && !L.teacher.has(t.id) && (!t.def.rare || rid === visit)) L.teacher.set(t.id, rid);
    }
    this._lk = key; this._lessons = L;
    return L;
  }
  // who has them there: whose room it is, else whose subject
  teacherOf(rid, subj) { return this.list.find((n) => n.def.subj && n.def.subj.includes(subj) && (rid === 'm41' || !n.def.teach || !n.def.teach.length || n.def.teach.includes(rid) || !G.world.rooms.get(rid))) || this.list.find((n) => n.def.teach && n.def.teach.includes(rid)) || null; }
  subjectTeacher(subj) { return this.list.find((n) => n.def.subj && n.def.subj.includes(subj)) || null; }
  // ม.4/1 go to their lessons like everybody, and sit together at the tables under the white
  // building when the timetable has nothing for them (clock.js), at breaks and at noon (user).
  stayOut(n, period) { return n.def.idles ? (period + G.clock.day) % 2 === 0 : n.def.often ? this.off(n.def.cls, period) : (n.lounge || n.def.cls === myLine()) && !this.lessons(period).cls.has(n.def.cls); }
  // (idles: these two only, while their classes go on.)
  // a class with nothing on this period: every other one for those who sit out `often` (cast.js)
  // (the player's class goes by its timetable)
  off(ci, period) { return ci === myLine() ? G.clock.free(period) : (period + G.clock.day) % 2 === 0 && this.list.some((n) => n.def.often && n.def.cls === ci); }
  // is there anybody in this class who goes to lessons?
  learns(ci) { return (this._learns ||= CLASSES.map((_, c) => c === PLAYER_CLASS || this.list.some((n) => n.type === 'student' && n.def.cls === c && !['day', 'post', 'route', 'carry'].some((k) => n.def[k]))))[ci]; }
  peClass(period) {
    const clock = G.clock;
    if (clock.subjectRoom(period, '4/1') === 'field') return PLAYER_CLASS;
    if (clock.subjectRoom(period) === 'field') return myLine();
    let c = (period * 5 + clock.dow * 3) % 12;
    while (c === PLAYER_CLASS || c === myLine() || !this.learns(c) || this.off(c, period)) c = (c + 1) % 12;
    return c;
  }

  decide(n) {
    const clock = G.clock, min = clock.minute, ph = clock.phase(), id = ph.id;
    const world = G.world, sp = world.spots;
    const weekend = clock.weekend;
    const room = (rid) => world.rooms.get(rid);
    const seatGoal = (r, idx, pose = 'sit') => {
      if (!r || !r.seats.length) return null;
      const f = r.first || 0, len = r.seats.length - f; // (`first`: the seats before it are kept free)
      let s = r.seats[f + ((idx % len) + len) % len];
      const kept = t === 'student' && this.keptSeat(r, ph.period);
      if ((s.taken && s.taken !== n) || (s.own && s.own !== n) || s === kept) { const mine = r.seats.indexOf(n.seat); s = mine >= f ? n.seat : r.seats.find((q, i) => i >= f && !q.taken && !q.own && q !== kept) || null; } // (somebody has it, or it is the teacher's: any free one, and stay there)
      if (!s) { const at = this.standAt(r, n); return { key: 'in:' + r.id, type: 'spot', x: at[0], y: r.center[1], z: at[1], h: at[2], node: r.nodes.center, pose: null }; }
      return { key: 'seat:' + r.id + ':' + r.seats.indexOf(s), type: 'seat', seat: s, node: s.node ?? r.nodes.center, pose };
    };
    const deskGoal = (rid, pose = 'play') => ({ key: 'seat:' + rid + ':desk', type: 'seat', seat: room(rid).desk, node: room(rid).nodes.center, pose });
    const place = () => {
      if (n.def.desk) return deskGoal(n.def.room, 'sit');
      const r = room(n.def.room), s = r.seats[n.def.seat];
      return { key: 'seat:' + r.id + ':' + n.def.seat, type: 'seat', seat: s, node: r.nodes.center, pose: 'sit' };
    };
    // with a class, in whichever of their rooms it is this period
    const teaching = () => {
      const rid = this.lessons(ph.period).teacher.get(n.id), r = rid && room(rid);
      if (!rid) return null;
      if (rid === 'field') return spot('pe', sp.fieldCenter[0], 0.05, sp.fieldCenter[2], 0);
      if (rid === 'recycle') return spot('recycle', sp.recycle[0] + 2, 0, sp.recycle[1] - 3, Math.PI);
      if (n.def.plays || n.def.stay) return deskGoal(rid, n.def.plays ? 'play' : 'sit');
      const q = r.teacher, node = r.nodes.center; // (by the room's own door, not from the stairs on the other side of the wall)
      return { ...(q ? spot('teach:' + rid, q.x, q.y, q.z, q.h) : spot('teach:' + rid, r.center[0], r.center[1], r.center[2], 0)), node };
    };
    const spot = (key, x, y, z, h, pose = null) => ({ key, type: 'spot', x, y, z, h, pose });
    const lineZ = -25.6 + LINE.indexOf(n.id) * 1.25;
    const hideGoal = (key, node) => ({ key: 'hide:' + key, type: 'hide', node });
    const t = n.type;
    if (ph.period && n.def.teach && !weekend) { const g = teaching(); if (g) return g; }

    if (t === 'student') {
      if (n.def.carry && !n.def.route && this.skits.up) return this.skits.goal(n); // (always with the other one)
      if (!clock.always && (weekend || min < n.arrive || min >= n.leave || id === 'night' || id === 'dawn' || id === 'late' || id === 'evening')) return hideGoal(n.leaveNode || 'roadW', n.leaveNode || 'roadW');
      const ci = n.def.cls;
      if (n.def.day === 'petanque') return { key: 'petanque', type: 'wander', area: 'petanque' };
      const day = !this.raid.off(n); // (the plum gang has been told on)
      if (day && n.def.sells) { const q = room(n.def.day).stand; return { ...spot('stay:' + n.def.day, q.x, q.y, q.z, q.h), node: q.node }; }
      if (day && n.def.pals) return { key: 'stay:' + n.def.day, type: 'seat', seat: room(n.def.day).pals[n.def.place], node: room(n.def.day).nodes.center, pose: n.def.pose };
      if (day && n.def.day) return { ...seatGoal(room(n.def.day), n.def.place, n.def.pose), key: 'stay:' + n.def.day };
      if (G.vehicles && G.vehicles.isOut(n.id)) return { key: 'drive', type: 'hide', node: 'houses' };
      if (n.def.post && !this.bully.off(n)) return spot('stay:post', n.def.post[0], G.terrain.h(n.def.post[0], n.def.post[1]), n.def.post[1], n.def.post[2], n.def.pose || null);
      if (n.def.carry) return this.skits.goal(n);
      if (n.def.route) return { key: 'patrol', type: 'patrol', route: n.def.route };
      if (n.def.band && (id === 'assembly' || id === 'after')) return this.bandSpot(n, id === 'after');
      if (id === 'after' && n.def.fan) return seatGoal(room('music'), n.def.fan);
      if (id === 'morning') return this.hangGoal(n);
      if (id === 'assembly') {
        const row = world.lineup[ci].row;
        const p = row[Math.min(row.length - 1, n.lineK)];
        return spot('line', p[0], 0.03, p[1], -Math.PI / 2);
      }
      if (ph.period) {
        if (this.stayOut(n, ph.period)) return this.hangGoal(n);
        const rid = this.lessons(ph.period).cls.get(ci), r = room(rid);
        if (rid === 'recycle') return spot('recycle', sp.recycle[0] + Math.cos(n.hangA) * 2.4, 0, sp.recycle[1] - 0.6 + Math.sin(n.hangA) * 1.2, 0, 'crouch');
        return r ? seatGoal(r, rid === 'm41' ? n.ownSeat : n.seatIdx) : this.peGoal(n, ph.period);
      }
      if (id === 'break') { // out to friends, or still in the room of the lesson before
        return this.hangGoal(n);
      }
      if (id === 'lunch') {
        const c = room('canteen');
        if (!n.lunchStay) return this.hangGoal(n, true);
        if (n.def.often && min >= 736) return this.hangGoal(n);
        if (min < 716 + (n.def.k % 5) * 2 && n.stallI < 10) {
          const st = c.stalls[n.stallK];
          // in two rows along the counter
          const side = (n.stallI % 5 - 2) * 0.7, back = Math.floor(n.stallI / 5) * 0.75, s = Math.sin(st.h), q = Math.cos(st.h);
          return spot('stall', st.front[0] + s * back + q * side, st.front[1], st.front[2] + q * back - s * side, st.h + Math.PI);
        }
        return seatGoal(c, n.lunchSeat, 'eat');
      }
      if (id === 'after') {
        if (n.def.trains) return this.laps(n, n.def.trains);
        if (n.stays) return n.def.kicks ? this.footballGoal(n) : this.hangGoal(n);
        return clock.always ? this.hangGoal(n) : hideGoal('home', n.leaveNode || 'roadW'); // (always day: nobody goes home)
      }
      return this.hangGoal(n);
    }
    if (t === 'athlete') {
      if (n.id === 'eggoat' ? min < 330 || min >= 1200 : min < 400 || min > 1090) return hideGoal('home', 'roadW');
      if (n.def.jog != null) return this.laps(n, n.def.jog);
      const [x, z] = n.def.post;
      return spot('warmup', x, G.terrain.h(x, z), z, n.def.face ?? Math.atan2(22.6 - x, 42.7 - z));
    }
    if (t === 'teacher') {
      if (weekend || min < n.arrive || (min >= n.leave && !clock.always) || !['morning', 'assembly', 'break', 'lunch', 'after'].includes(id) && !ph.period) return hideGoal('home', 'houses');
      const hi = TEACHERS.findIndex((x) => x.id === n.id);
      if (n.def.stay) return place();
      if (n.def.coach && id === 'after') return { key: 'coach', type: 'wander', area: 'petanque' }; // (cast.js: with the players on the pétanque courts)
      if (id === 'assembly') return spot('line', -24, 0.03, lineZ, Math.PI / 2);
      if (n.id === 't5') return { key: 'chair', type: 'seat', seat: sp.coachSeat, node: world.nav.nearest(sp.coachSeat.x, sp.coachSeat.y, sp.coachSeat.z, 2.5), pose: 'sit' }; // his folding chair by the track
      if (n.def.feeds && !ph.period) { const d = sp.dogs; return spot('feed', d.x, d.y, d.z, 0, 'crouch'); }
      if (id === 'lunch') return seatGoal(room('canteen'), (200 + hi * 4) % room('canteen').staffSeats, 'eat');
      if (n.def.plays) return deskGoal(n.def.room);
      return place();
    }
    if (t === 'discipline') {
      if (weekend || min < 380 || min > 1000) return hideGoal('home', 'houses');
      if (id === 'assembly') return spot('line', -24, 0.03, lineZ, Math.PI / 2);
      if (ph.period && ((ph.period + clock.dow) >> 1) % 2) return place(); // at his desk, or on his rounds
      return { key: 'patrol', type: 'patrol', route: n.id === 'd0' ? PATROL_A : this.patrolB() };
    }
    if (t === 'director') {
      if (weekend || min < 420 || min > 1000) return hideGoal('home', 'houses');
      if (id === 'assembly') return spot('flag', sp.flagpole[0] + 3.2, 0.9, sp.flagpole[2], Math.PI / 2);
      return seatGoal(room('director'), 0);
    }
    if (t === 'office') {
      if (weekend || min < 385 || min > 1000) return hideGoal('home', 'houses');
      if (id === 'assembly' && LINE.includes(n.id)) return spot('line', -24, 0.03, lineZ, Math.PI / 2);
      if (id === 'lunch' && n.def.lunch) return seatGoal(room('canteen'), (220 + n.castK * 3) % room('canteen').staffSeats, 'eat');
      if (n.def.slides) return { key: 'slide', type: 'slide' };
      if (n.def.breaks && !ph.period) return { key: 'wander', type: 'wander', area: 'plaza' };
      if (n.def.route && !(n.def.room && ph.period && (ph.period + clock.dow) % 2 === 0)) return { key: 'patrol', type: 'patrol', route: PATROL_COURT };
      return place();
    }
    if (t === 'driver') {
      // away while driving; otherwise beside the van
      if (G.vehicles && G.vehicles.nakobAway) return { key: 'drive', type: 'hide', node: 'houses' };
      if (weekend || min < 380 || min > 1080) return hideGoal('home', 'houses');
      const [x, z, h] = n.def.post;
      return spot('post', x, G.terrain.h(x, z), z, h);
    }
    if (t === 'barber') { // กอล์ฟ at his table, playing on the phone
      if (min < 420 || min > 1080) return hideGoal('home', 'roadE');
      const r = room('barber'), b = sp.barber.golf, s = r.seats[n.def.seat];
      if (r.seats[0].taken) return spot('barber:cut', b[0], b[1], b[2], b[3], 'cut'); // somebody took the place beside him
      return { key: 'barber', type: 'seat', seat: s, node: s.node, pose: n.def.pose };
    }
    if (t === 'guard') {
      if (min > 400 && min < 1080) return spot('gate', 69.5, 0, 63.5, Math.PI);
      return seatGoal(room('deputy'), 1); // he rests in the deputy director's room
    }
    if (t === 'warden') { // ครูหมี, before the shut gate of the other school from early till late
      if (min < 330 || min > 1260) return hideGoal('home', 'watE');
      const [x, z, h] = sp.wat.post; return spot('watgate', x, G.terrain.h(x, z), z, h);
    }
    if (t === 'janitor') {
      if (weekend || min < 380 || min > 1020) return hideGoal('home', 'houses');
      if (n.id === 'janitor2' && ((min >= 604 && min < 626) || (min >= 936 && min < 966))) return spot('dump', sp.dump.at[0], G.terrain.h(...sp.dump.at), sp.dump.at[1], sp.dump.h); // with the day's rubbish (user: it all goes there)
      return { key: 'wander', type: 'wander', area: 'plaza' };
    }
    if (t === 'vendor') {
      if (weekend || min < 390 || min > 870) return hideGoal('home', 'roadE');
      const st = n.stall;
      return spot('stall', st.vendor[0], st.vendor[1], st.vendor[2], st.h, null); // facing the customers
    }
    if (t === 'shopkeeper') {
      const rs = sp.roadShop;
      if (min < 360 || min > 1230) return hideGoal('home', 'roadshopIn');
      return spot('shop', rs.keeper[0], rs.keeper[1], rs.keeper[2], rs.h + Math.PI);
    }
    if (n.def.ferry) { const s = G.farm ? G.farm.stop : sp.stops[0], q = s.stand; return spot('stay:' + s.id, q[0], q[1], q[2], q[3]); } // (beside the truck, where the player is: farm.js)
    if (n.def.market) { const q = sp.market && sp.market[n.def.market]; if (!q) return hideGoal('home', 'roadW'); return spot('stay:market', q[0], q[1], q[2], q[3]); }
    if (n.def.holy) return { key: 'monk', type: 'seat', seat: G.world.spots.monk, node: null };
    if (n.def.spell) return spot('stay:post', n.def.post[0], G.terrain.h(n.def.post[0], n.def.post[1]), n.def.post[1], n.def.post[2]); // (nobody has seen him come or go)
    if (n.def.grocer) { const s = sp.grocery; if (min < 350 || min > 1250) return hideGoal('home', 'groIn'); return n.def.grocer === 'chair' ? { key: 'grocer', type: 'seat', seat: s.chair, node: s.chair.node } : spot('shop', s.keeper[0], s.keeper[1], s.keeper[2], 0); }
    if (n.def.star) return hideGoal('gone', 'roadE'); // police and soldiers: only there while they are after the player
    if (n.def.guru) return min < 360 || min > 1140 ? hideGoal('home', n.def.from) : spot('stay:post', n.def.post[0], G.terrain.h(n.def.post[0], n.def.post[1]), n.def.post[1], n.def.post[2]);
    if (t === 'roamer') {
      if (weekend || min < 380 || min > 1015) return hideGoal('home', 'roadW');
      return { key: 'roam', type: 'patrol', route: n.def.route || ROAM[n.def.loop] };
    }
    if (t === 'seller') {
      if (min < 360 || min > 1110) return hideGoal('home', 'roadW'); // (user: they stand there waiting, whatever the day)
      const q = room('career1').sellers[n.def.stand];
      return { ...spot('sell', q.x, q.y, q.z, q.h), node: room('career1').nodes.center };
    }
    if (n.def.rides) { // came off their motorbike: back to it, or home on foot if it is gone
      const v = n.def.rides;
      return n.present && !v.driver && !v.ai && n.pos.distanceTo(v.pos) < 45 ? { key: 'bike', type: 'bike' } : hideGoal('home', 'roadE');
    }
    if (t === 'villager') {
      if (min < 360 || min > 1200) return hideGoal('home', 'roadW');
      if (n.def.drives && G.vehicles && G.vehicles.isOut(n.id)) return { key: 'drive', type: 'hide', node: 'vroad7' };
      if (n.def.post) return spot('stay:post', n.def.post[0], G.terrain.h(n.def.post[0], n.def.post[1]), n.def.post[1], n.def.post[2]);
      return { key: 'road', type: 'patrol', route: n.def.route };
    }
    return null;
  }

  patrolB() {
    if (!this._patrolB) {
      const nav = G.world.nav;
      const ids = nav.nodes.filter((nd) => nd.tag === 'corr' && Math.abs(nd.x + 4) < 40 && Math.abs(nd.z - 24) < 14).map((nd) => nd.id);
      const pick = [];
      for (let i = 0; i < ids.length; i += 5) pick.push(ids[i]);
      this._patrolB = pick.length ? pick : PATROL_A;
    }
    return this._patrolB;
  }

  // The MP band: in a row beside the classes at assembly, in front of the keyboard after school.
  bandSpot(n, practice) {
    const i = BAND.indexOf(n.id);
    if (!practice) return { key: 'band', type: 'spot', x: -17 + i * 1.7, y: 0.03, z: 1.7, h: -Math.PI / 2, pose: n.def.band };
    const r = G.world.rooms.get('music'), h = r.desk.h - Math.PI, [a, b] = [[-0.25, -0.2], [-1.6, 0], [-2.95, -0.1], [1.1, -1.05], [2.95, -0.25], [-4.1, -0.5]][i];
    return { key: 'practice', type: 'spot', x: r.center[0] + a * Math.cos(h) + b * Math.sin(h), y: r.center[1], z: r.center[2] - a * Math.sin(h) + b * Math.cos(h), h: r.desk.h, node: r.nodes.center, pose: n.def.band };
  }
  // the band is heard as far as one can hear a guitar and a drum in the open; everybody
  // plays their own part, and only while they are there
  bandPlays(dt) {
    let far = 40; const on = {};
    for (const id of BAND) {
      const n = this.get(id);
      if (!n || !n.present || n.state !== 'idle' || n.pose !== n.def.band) continue;
      on[n.def.look.gear] = true;
      far = Math.min(far, n.pos.distanceTo(G.player.pos));
    }
    if (far >= 40 || (G.missions && G.missions.active && G.clock.phase().id === 'assembly')) return; // (not over the anthem)
    this.beatT = (this.beatT || 0) - dt;
    if (this.beatT > 0) return;
    this.beatT = Math.max(0.05, this.beatT + 0.3); const k = this.beatK = ((this.beatK || 0) + 1) % 32, v = Math.pow(1 - far / 40, 2), A = G.audio;
    if (on.guitar && [1, 0, 1, 1, 0, 1, 1, 0][k % 8]) [[220, 262, 330], [175, 220, 262], [196, 262, 330], [196, 247, 294]][k >> 3].forEach((f, i) => A.tone(f, 0.42, { vol: 0.075 * v, type: 'triangle', delay: i * 0.014 }));
    if (on.bass && [1, 0, 0, 1, 0, 0, 1, 1][k % 8]) A.tone([110, 87.3, 130.8, 98][k >> 3] * (k % 8 === 7 ? 1.5 : 1), 0.3, { vol: 0.2 * v, type: 'triangle' });
    if (on.electric) { const f = [[0, 0, 659, 0, 523, 587, 0, 440], [0, 0, 523, 0, 440, 523, 0, 349], [0, 0, 659, 0, 784, 659, 0, 523], [587, 0, 494, 0, 440, 0, 392, 0]][k >> 3][k % 8]; if (f) A.tone(f, 0.3, { vol: 0.035 * v, type: 'sawtooth' }); }
    if (on.trumpet) { const f = [[440, 0, 523, 659, 0, 659, 587, 523], [523, 0, 440, 349, 0, 440, 523, 0], [659, 0, 784, 0, 659, 523, 392, 0], [587, 587, 0, 494, 587, 0, 784, 0]][k >> 3][k % 8]; if (f) for (const [m, q] of [[1, 0.05], [2, 0.022], [3, 0.012]]) A.tone(f * m, 0.26, { vol: q * v, type: 'sawtooth' }); }
    if (on.drum) {
      if (k % 4 === 0) A.tone(92, 0.14, { vol: 0.24 * v, slide: -38 });
      if (k % 4 === 2 || k === 31) A.noise(0.11, { vol: 0.17 * v, freq: 1900, q: 0.5 });
      if (k % 2) A.noise(0.035, { vol: 0.05 * v, freq: 6500, q: 1.2 });
    }
  }
  // ไข่ติด's loudspeaker: heard from a long way off, nearer = louder.
  boomPlays(dt) {
    const n = this.get('khaitit'), far = 55;
    if (!n || !n.present || n.out || n.state === 'fall') return;
    const d = n.pos.distanceTo(G.player.pos); if (d >= far || G.clock.phase().id === 'assembly') return; // (off for the anthem)
    this.boomT = (this.boomT || 0) - dt; if (this.boomT > 0) return;
    this.boomT = Math.max(0.05, this.boomT + 0.155); // sixteenths, a village-fair beat
    const k = this.boomK = ((this.boomK || 0) + 1) % 64, v = Math.pow(1 - d / far, 2), A = G.audio, s = k % 16, bar = k >> 4, root = [110, 87.3, 98, 82.4][bar];
    if (s % 4 === 0) A.tone(66, 0.13, { vol: 0.34 * v, slide: -26 });
    if (s === 4 || s === 12) A.noise(0.09, { vol: 0.22 * v, freq: 1700, q: 0.5 });
    if (s % 2) A.noise(0.028, { vol: 0.075 * v, freq: 7200, q: 1.3 });
    if ([0, 3, 6, 8, 11, 14].includes(s)) A.tone(root, 0.14, { vol: 0.24 * v, type: 'sawtooth' });
    if ([0, 3, 6, 10, 12].includes(s)) A.tone(root * [4, 5, 6, 5, 4.5][[0, 3, 6, 10, 12].indexOf(s)] * (bar === 3 && s > 6 ? 1.2 : 1), 0.16, { vol: 0.085 * v, type: 'square' });
  }
  // More pupils than seats: the rest stand where the floor is clear, each at a place of their own.
  standAt(r, n) {
    if (!r.stands) {
      const b = r.bounds, c = Math.cos(b.rot), s = Math.sin(b.rot), at = (u, v) => [b.x + u * c + v * s, b.z - u * s + v * c], y = r.center[1], out = [];
      for (let v = -b.hz + 0.8; v <= b.hz - 0.7; v += 0.85) for (let u = -b.hx + 0.8; u <= b.hx - 0.7; u += 0.85) {
        const [x, z] = at(u, v), t = r.teacher;
        if (!G.physics.free(x, y + 0.35, z, 0.3, 1.3) || Math.abs(G.physics.groundAt(x, z, y + 0.6) - y) > 0.15 || r.seats.some((q) => Math.hypot(q.x - x, q.z - z) < 0.62) || (t && Math.hypot(t.x - x, t.z - z) < 1.1)) continue;
        out.push([x, z, t ? Math.atan2(t.x - x, t.z - z) : Math.atan2(r.center[0] - x, r.center[2] - z)]);
      }
      const from = r.teacher ? [r.teacher.x, r.teacher.z] : [r.center[0], r.center[2]];
      r.stands = out.length ? out.sort((p, q) => Math.hypot(q[0] - from[0], q[1] - from[1]) - Math.hypot(p[0] - from[0], p[1] - from[1])) : [[r.center[0], r.center[2], n.heading]];
    }
    return r.stands[(n.def.k || 0) % r.stands.length];
  }

  laps(n, from) { return { key: 'laps', type: 'patrol', route: n.laps || (n.laps = TRACK_ROUTE.map((_, i) => TRACK_ROUTE[(i + from) % 12])), run: true }; }
  hangGoal(n, lunch = false) {
    if (n.def.cheers && !G.clock.phase().period && !(lunch && G.clock.minute < 735)) { const [x, z, h] = n.def.cheers.at; return { key: 'cheers', type: 'spot', x, y: G.terrain.h(x, z), z, h, pose: null }; } // (a clap for whoever runs past: skits.js)
    if (n.def.stroll) return { key: 'stroll', type: 'patrol', route: n.def.stroll }; // (walks about at breaks)
    if (n.def.dogs) { const d = G.world.spots.dogs; return { key: 'dogs', type: 'spot', x: n.hang[0], y: d.y, z: n.hang[1], h: Math.atan2(d.x - n.hang[0], d.z - n.hang[1]), pose: 'crouch' }; }
    if (n.table) { const [r, i] = n.table, q = r.seats[i]; if (!q.taken || q.taken === n) return { key: 'table' + r.id + i, type: 'seat', seat: q, node: q.node ?? r.nodes.center, pose: lunch && (n.def.at || n.lounge) ? 'eat' : n.lounge && n.def.k % 4 === 1 ? 'game' : 'sit' }; } // (game: on their phone)
    const [cx, cz] = n.hang; let i = n.hangI;
    // rings of 6, 12, 18... people around the spot, about a metre apart
    let ring = 1; while (i >= ring * 6) { i -= ring * 6; ring++; }
    const a = cx + (i / (ring * 6)) * Math.PI * 2, r = 0.25 + ring * 0.85;
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    const pose = n.def.k % 4 === 0 ? 'phone' : null;
    return { key: 'hang' + cx + ',' + cz, type: 'spot', x, y: 0.03, z, h: Math.atan2(cx - x, cz - z), pose };
  }
  peGoal(n, period) {
    const fc = G.world.spots.fieldCenter;
    if (n.def.k % 2 === 0) return { key: 'jog', type: 'patrol', route: TRACK_ROUTE, run: true };
    const a = (n.def.k / 6) * Math.PI * 2;
    const far = 6 + Math.floor(n.def.k / 6) * 1.4, x = fc[0] + Math.cos(a) * far, z = fc[2] + Math.sin(a) * far;
    return { key: 'pe', type: 'spot', x, y: 0.05, z, h: Math.atan2(fc[0] - x, fc[2] - z), pose: null };
  }
  footballGoal(n) {
    const fc = G.world.spots.fieldCenter;
    return { key: 'football', type: 'wander', area: 'field', center: fc, run: true };
  }

  // ---------------------------------------------------------- movement --
  assign(n, goal) {
    n.goal = goal;
    n.goalKey = goal ? goal.key : '';
    if (!goal) return;
    if (goal.type === 'bike') { n.state = 'toBike'; n.path = null; n.backT = 0; n.segFrom = null; return; }
    n.releaseSeat();
    if (['sit', 'eat', 'play', 'game', 'cut'].includes(n.pose)) n.setPose(null);
    n.patrolI = 0;
    if (goal.type === 'carry') { this.skits.join(n); return; }
    if (!n.present) {
      if (goal.type === 'hide') return;
      // walk in from outside
      const ways = ['roadW', 'roadMW', 'roadE', 'gateOut'];
      const startName = n.def.from ? n.def.from : n.def.gang ? ways[[...n.def.gang].reduce((q, c) => q + c.charCodeAt(0), 0) % 4] : n.type === 'student' ? this.R.pick(ways) : STAFF.includes(n.type) || n.type === 'driver' ? this.R.pick(['houses', 'deputyYard']) : 'roadE';
      const sid = G.world.nav.id(startName);
      const s = G.world.nav.nodes[sid];
      n.leaveNode = n.type === 'student' ? startName : null;
      n.appear(s.x + this.R.range(-1, 1), s.y, s.z + this.R.range(-1, 1));
      this.requestPath(n, sid);
      return;
    }
    this.requestPath(n);
  }

  requestPath(n, fromNode = null) {
    n.state = 'wait';
    n.path = null;
    if (!this.queue.includes(n)) this.queue.push(n);
    n.fromNode = fromNode;
  }

  // On the way to a lesson people walk briskly; out of the player's sight they make
  // up the distance, so that a class on the far side of the school begins in time.
  hurry(n, player) {
    if (n.runT > G.time) return 2.5; // (away from ต้าเรดด็อก)
    if (!n.goal || (n.goal.type !== 'seat' && n.goal.type !== 'spot') || !G.clock.inClass()) return 1;
    const dx = n.pos.x - player.pos.x, dz = n.pos.z - player.pos.z, d = Math.hypot(dx, dz), a = player.mode === 'fp' || player.mode === 'tp' ? player.yaw : 0;
    if (G.online && G.online.folk.near(n.pos, 50)) return 1.45;
    return d > 55 || (d > 12 && dx * Math.sin(a) + dz * Math.cos(a) < 0) ? 3 : 1.45;
  }

  goalTarget(n) {
    const g = n.goal, nav = G.world.nav;
    if (!g) return null;
    if (g.type === 'seat') return { node: g.node, x: g.seat.x, y: g.seat.y, z: g.seat.z };
    if (g.type === 'spot') { g.y = G.physics.footing(g.x, g.y, g.z); if (g.node == null) g.node = nav.nearest(g.x, g.y, g.z, 1.6); return { node: g.node, x: g.x, y: g.y, z: g.z }; }
    if (g.type === 'slide') { const s = G.world.spots.slide.top; return { node: nav.nearest(s[0], s[1], s[2], 2.5), x: s[0], y: s[1], z: s[2] }; }
    if (g.type === 'hide') {
      const id = typeof g.node === 'number' ? g.node : nav.id(g.node); const nd = nav.nodes[id];
      if (!nd) { this.missingNode(g.node, n); return null; }
      return { node: id, x: nd.x, y: nd.y, z: nd.z };
    }
    if (g.type === 'patrol') {
      const route = g.route;
      const name = route[(n.patrolI || 0) % route.length];
      const id = typeof name === 'number' ? name : nav.id(name);
      const nd = nav.nodes[id];
      if (!nd) { this.missingNode(name, n); return null; }
      return { node: id, x: nd.x, y: nd.y, z: nd.z };
    }
    if (g.type === 'wander') {
      let x, z, y = 0;
      if (g.area === 'petanque') { // to throw from one of the circles, or beside one to look on
        const all = G.world.spots.petanque.courts, busy = n.def.bowls ? this.list.filter((o) => o !== n && o.def.bowls && o.present).map((o) => o.court) : [], q = n.court = this.R.pick(all.filter((c) => !busy.includes(c))), a = n.def.bowls ? 0 : this.R.pick([-1.15, 1.15]), b = n.def.bowls ? 0 : -0.5;
        x = q.x + Math.cos(q.h) * a + Math.sin(q.h) * b; z = q.z - Math.sin(q.h) * a + Math.cos(q.h) * b; g.face = q.h - Math.sign(a) * 0.35;
      } else if (g.area === 'field') { const c = g.center; x = c[0] + this.R.range(-22, 22); z = c[2] + this.R.range(-10, 10); y = 0.05; }
      else { x = this.R.range(-28, 40); z = this.R.range(-30, 4); y = 0.03; }
      y = G.physics.footing(x, y, z);
      return { node: nav.nearest(x, y, z, 1.6), x, y, z };
    }
    return null;
  }

  missingNode(name, n) {
    this._missing = this._missing || new Set();
    if (!this._missing.has(name)) { this._missing.add(name); console.warn('nav node missing:', name, 'for', n.id); }
  }

  // the point of the paths they stand by; not the stairs half a storey below the corridor
  nodeAt(n) { const nav = G.world.nav, i = nav.nearest(n.pos.x, n.pos.y, n.pos.z, 1.2); return i >= 0 ? i : nav.nearest(n.pos.x, n.pos.y, n.pos.z, 1.8); }

  computePath(n) {
    const nav = G.world.nav;
    const tgt = this.goalTarget(n);
    n.target = tgt;
    if (!tgt) { n.state = 'idle'; return; }
    const from = n.fromNode != null ? n.fromNode : this.nodeAt(n);
    n.fromNode = null;
    let p = nav.path(from, tgt.node);
    if (!p) p = [];
    // skip first node if we are already past it
    n.path = p;
    n.pathI = 0;
    n.state = 'walk';
    n.segFrom = n.pos.clone();
  }

  // place everyone instantly at their goals (new game / time skip)
  placeAll() {
    this.unfollow();
    if (G.bout) G.bout.cancel();
    this.skits.reset(); this.bully.reset(); this.raid.reset();
    for (const n of this.list) n.releaseSeat(); // (first of all, or the seats of the lesson before are in the way and everybody changes places again)
    for (const n of this.list) {
      if (n.ghost) continue; // (another player's device says where: folk.js)
      if (n.out) { if (n.outDay === G.clock.day) { n.hide(); continue; } this.revive(n); }
      n.model.set('fall', false); this.skits.untrip(n);
      const g = this.decide(n);
      n.goal = g; n.goalKey = g ? g.key : '';
      n.releaseSeat();
      n.setPose(null);
      n.state = 'idle'; n.path = null; n.fallT = 0;
      if (!g || g.type === 'hide') { n.hide(); continue; }
      if (g.type === 'carry') { this.skits.join(n); continue; }
      const t = this.goalTarget(n);
      if (!t) { n.hide(); continue; }
      n.appear(t.x, t.y, t.z);
      this.arrive(n);
      if (g.type === 'wander' || g.type === 'patrol') n.waitT = this.R.range(0, 6);
    }
  }

  // straight to where they should be now, without the walk
  goNow(n) {
    n.releaseSeat(); n.setPose(null); n.path = null;
    n.goal = this.decide(n); n.goalKey = n.goal.key;
    this.goalTarget(n);
    this.arrive(n);
    if (n.goal.h != null) n.heading = n.goal.h;
  }

  arrive(n) {
    const g = n.goal;
    n.path = null;
    n.state = 'idle';
    if (!g) return;
    if (g.type === 'hide') { n.hide(); return; }
    if (g.type === 'slide') { n.state = 'slide'; n.slideT = 0; n.slidK = 0; return; }
    if (g.type === 'seat') {
      const s = g.seat;
      if (s.taken && s.taken !== n) { n.state = 'idle'; n.heading = s.h; return; }
      s.taken = n; n.seat = s;
      n.pos.set(s.x, s.y, s.z); n.heading = s.h; n.targetHeading = null; // (forget the way they faced before)
      const ahead = G.physics.groundAt(s.x + Math.sin(s.h) * 0.5, s.z + Math.cos(s.h) * 0.5, s.y + 1.05) - s.y;
      n.model.sitAt(ahead > 0.55 ? ahead : 0); n.setPose(g.pose || 'sit');
      n.state = 'sit';
      return;
    }
    if (g.type === 'spot') {
      n.pos.set(g.x, g.y, g.z);
      n.targetHeading = g.h ?? null;
      n.setPose(g.pose || null);
      return;
    }
    if (g.type === 'patrol' && n.def.trips && g.route[n.patrolI % g.route.length] === n.def.trips + 'A') { this.skits.trip(n); return; }
    if (g.type === 'patrol') { n.patrolI++; n.waitT = g.run || n.def.nonstop ? 0 : this.R.range(1, 5); n.state = 'pause'; return; }
    if (g.type === 'wander') { n.waitT = g.run ? this.R.range(0.5, 3) : g.face != null ? this.R.range(8, 22) : this.R.range(3, 10); n.state = 'pause'; return; }
  }

  // Keep the feet on the ground. The path only gives a rough height (which
  // storey, how far up the stairs); the surface under the person decides.
  settle(n, y, dt) {
    const x = n.pos.x, z = n.pos.z, t = G.terrain.h(x, z);
    let g = G.physics.groundAt(x, z, Math.max(y, t) + 0.45, 0.05);
    if (y - t > 2.2 && y - g > 0.8) g = y; // a gap between two upstairs slabs is not a drop
    n.pos.y = Math.abs(n.pos.y - g) > 1.2 ? g : clamp(damp(n.pos.y, g, 16, dt), g - 0.1, g + 0.25);
    n.gx = x; n.gz = z;
  }

  stepToward(n, tx, ty, tz, speed, dt) {
    const dx = tx - n.pos.x, dz = tz - n.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-3) return 0;
    const st = Math.min(d, speed * dt);
    n.pos.x += dx / d * st; n.pos.z += dz / d * st;
    n.heading = dampAngle(n.heading, Math.atan2(dx, dz), 10, dt);
    // vertical: interpolate along the segment
    const sf = n.segFrom;
    if (sf) {
      const total = Math.hypot(tx - sf.x, tz - sf.z) || 1;
      const left = Math.hypot(tx - n.pos.x, tz - n.pos.z);
      ty = lerp(ty, sf.y, clamp(left / total, 0, 1));
    }
    this.settle(n, ty, dt);
    return d - st;
  }

  // ------------------------------------------------------------- update --
  update(dt) {
    const player = G.player;
    const clock = G.clock, folk = G.online ? G.online.folk : null; // (several players: folk.js)
    if (folk) folk.check(dt);
    // re-decide goals every ~0.5 s
    this.decideT -= dt;
    if (this.decideT <= 0) {
      this.decideT = 0.5;
      for (const n of this.list) {
        if (n.ghost) { if (!n.out) { n.goal = this.decide(n); n.goalKey = n.goal ? n.goal.key : ''; } continue; }
        if (n.out) { if (n.outDay === clock.day) continue; this.revive(n); }
        if (n.state === 'chase' || n.state === 'fall' || n.state === 'brawl' || n.state === 'flee' || n.state === 'toBike' || n.state === 'rope' || n.state === 'carry' || n.state === 'drain' || n.scripted) continue;
        if (n.state === 'slide' && n.slidK !== 0) continue; // finish the act first
        const g = this.decide(n);
        const key = g ? g.key : '';
        if (key !== n.goalKey) {
          // far from the player: teleport instead of a long walk
          const away = n.present && n.pos.distanceTo(player.pos) > 140 && !(folk && folk.near(n.pos, 140));
          if (g && g.type !== 'hide' && away) {
            const t = (n.goal = g, n.goalKey = key, n.releaseSeat(), this.goalTarget(n));
            if (t) { n.setPose(null); n.targetHeading = null; n.pos.set(t.x, t.y, t.z); this.arrive(n); continue; } // (up from the chair first, or they went about sitting)
          }
          if (g && g.type === 'hide' && away) { n.goal = g; n.goalKey = key; n.hide(); continue; }
          this.assign(n, g);
        }
      }
    }
    this.bandPlays(dt); this.boomPlays(dt); this.skits.update(dt); this.welders.update(dt); this.firebugs.update(dt); this.bully.update(dt); this.raid.update(dt);
    // path budget
    let budget = 5;
    while (budget-- > 0 && this.queue.length) {
      const n = this.queue.shift();
      if (n.state === 'wait') this.computePath(n);
    }
    // pursuers
    this.updatePursuit(dt);
    this.updatePack(dt);

    this.by.frame();
    const cam = G.camera.position;
    this.makeT = (this.makeT || 0) - dt; this.tick = (this.tick || 0) + 1; let nth = 0;
    const near = G.see.near ?? (G.plain ? 0 : { low: 7, medium: 11 }[G.quality] || 15); // metres within which people get the full model
    for (const n of this.list) {
      if (!n.present) continue;
      if (n.speech) { n.speech.t -= dt; if (n.speech.t <= 0) n.speech = null; }
      if (n.slip) { const q = n.slip, k = Math.min(dt, q.t); n.pos.x += q.x * k; n.pos.z += q.z * k; G.physics.resolveCircle(n.pos, 0.28, n.pos.y + 0.45, n.pos.y + 1.7); if ((q.t -= dt) <= 0) n.slip = null; } // (out of the way of a blow)
      let speed = 0;
      if (n.ghost) speed = folk.step(n, dt);
      else if (n.state === 'fall') {
        n.fallT -= dt;
        n.pos.x += n.knockV.x * dt; n.pos.z += n.knockV.z * dt;
        if (n.fly != null) { // thrown off a motorbike: through the air, a bounce, then along the ground
          n.fly -= 15 * dt; n.pos.y += n.fly * dt; n.heading += n.spin * dt;
          const g = G.physics.groundAt(n.pos.x, n.pos.z, n.pos.y + 0.5);
          if (n.fly < 0 && n.pos.y <= g) {
            n.pos.y = g; n.knockV.multiplyScalar(0.65); n.spin *= 0.3;
            if (n.pos.distanceTo(player.pos) < 30) G.audio.thud(n.pos);
            n.fly = n.fly < -3 ? -n.fly * 0.28 : null;
          }
        } else n.knockV.multiplyScalar(Math.max(0, 1 - dt * 4));
        G.physics.resolveCircle(n.pos, 0.28, n.pos.y + 0.45, n.pos.y + 1.7);
        if (n.out) { // carried off once nobody is looking
          n.outT += dt;
          if (n.outT > 60 || (n.outT > 20 && n.pos.distanceTo(player.pos) > 25)) { n.hide(); continue; }
        } else if (n.fallT <= 0 && n.fly == null) {
          n.model.set('fall', false); n.state = 'idle'; n.goalKey = '';
          if (n.def.up) { n.model.blend.fall = 0; n.model.hitT = n.def.stagger || 0.3; } // (on their feet at once: only reeling is seen)
          // back on their feet: square up to the player, or run off
          if (n.after && !n.scripted) this.square(n, n.after);
          if (n.wrath) this.getEven(n);
          n.after = null;
        }
      } else if (n.state === 'slide') {
        speed = n.heed && n.slidK !== 1 && n.slidK !== 2 ? 0 : this.slideStep(n, dt);
      } else if (n.state === 'brawl' || n.state === 'flee') {
        speed = this.fightStep(n, dt);
      } else if (n.state === 'chase') {
        speed = this.chaseStep(n, dt);
      } else if (n.state === 'follow') {
        speed = this.followStep(n, dt);
      } else if (n.state === 'rope') {
        speed = G.force.ropeStep(n, dt);
      } else if (n.state === 'box') {
        speed = G.bout.step(n, dt);
      } else if (n.state === 'toBike') {
        speed = G.vehicles.toBike(n, dt);
        if (!n.present) continue;
      } else if (n.state === 'errand') {
        speed = (n.errand || G.delivery).step(n, dt);
        if (!n.present) continue;
      } else if (n.state === 'carry') {
        speed = this.skits.trail(n, dt);
      } else if (n.state === 'drain') {
        speed = this.skits.tripStep(n, dt);
      } else if (n.state === 'walk' && n.path && (n.heed || this.skits.listening(n))) { // stops to listen
      } else if (n.state === 'walk' && n.path) {
        const run = n.goal && n.goal.run;
        const sp = run ? n.goal.sp || 3.2 : n.walk * this.hurry(n, player);
        let tx, ty, tz;
        const nav = G.world.nav;
        if (n.pathI < n.path.length) { const nd = nav.nodes[n.path[n.pathI]]; tx = nd.x; ty = nd.y; tz = nd.z; }
        else { tx = n.target.x; ty = n.target.y; tz = n.target.z; }
        if (run && n.goal.lane) { const [ox, oz] = G.world.spots.trackOut(tx, tz); tx += ox * n.goal.lane; tz += oz * n.goal.lane; }
        const at = n.aim && n.aim.x === tx && n.aim.z === tz ? n.aim : (n.aim = { x: tx, y: ty, z: tz });
        n.standing = false;
        const left = this.by.walk(n, at, sp, dt); // (round vehicles in the way)
        speed = n.standing ? 0 : sp;
        if (left < 0.25) {
          n.segFrom = n.pos.clone();
          if (n.pathI < n.path.length) n.pathI++;
          else {
            const x = n.pos.x, z = n.pos.z;
            this.arrive(n);
            if (n.shut && n.state === 'idle' && n.present) { n.aside = { x: n.pos.x, y: n.pos.y, z: n.pos.z, key: n.goalKey }; n.pos.x = x; n.pos.z = z; } // (a vehicle stands on their place: beside it)
            if ((run || n.def.nonstop && n.state === 'pause') && n.goal.type === 'patrol') { this.computePath(n); n.pathI = 1; } // runners do not stop at the marks, nor does ประธานต้นอ้อ (user: so that they fall in the drain often)
          }
        }
      } else if (n.state === 'pause') {
        if (!n.heed) n.waitT -= dt;
        if (n.goal && n.goal.face != null) n.heading = dampAngle(n.heading, n.goal.face, 4, dt);
        if (n.waitT <= 0) this.requestPath(n);
      } else if (n.state === 'idle' && n.aside && !n.scripted && !(n.talkT > 0) && !n.heed) { n.standing = false; speed = this.by.back(n, dt);
      } else if (n.state === 'idle' || n.state === 'sit') {
        // the gate guard alternates between watching the campus and the road
        if (n.type === 'guard' && n.goal && n.goal.key === 'gate' && !n.scripted) {
          const cyc = (G.time + 7) % 26;
          n.targetHeading = cyc < 13 ? Math.PI + Math.sin(G.time * 0.6) * 0.7 : Math.sin(G.time * 0.5) * 0.8;
          n.lookingRoad = cyc >= 13;
        }
        if (n.targetHeading != null) n.heading = dampAngle(n.heading, n.targetHeading, n.type === 'guard' ? 1.6 : 4, dt);
        // ambient gestures
        n.gestureT -= dt;
        if (n.gestureT <= 0 && n.state === 'idle' && !n.pose) {
          n.gestureT = this.R.range(4, 12);
          const gst = this.R.pick(['wave', 'point', null, null]);
          if (gst) { n.model.set(gst, true); setTimeout(() => n.model.set(gst, false), 1200); }
        }
      }
      // face the player while talking
      n.goes = speed;
      if (n.talkT > 0) {
        n.talkT -= dt;
        n.heading = dampAngle(n.heading, Math.atan2(player.pos.x - n.pos.x, player.pos.z - n.pos.z), 6, dt);
      }
      if (n.def.carry && this.skits.holds(n)) this.skits.hold(n, dt);
      if (n.leap && G.time - n.leap.at > 0.05) this.runner.land(n); // (knocked down in the middle of it)
      if (!n.ghost) this.by.push(n, dt);
      // knocked, pushed or thrown somewhere else: stand on the ground there
      if (!n.ghost && !n.leap && n.state !== 'sit' && n.state !== 'walk' && n.state !== 'rope' && n.state !== 'drain' && !(n.state === 'fall' && n.fly != null) && (Math.abs(n.pos.x - (n.gx ?? 1e9)) > 0.005 || Math.abs(n.pos.z - n.gz) > 0.005)) this.settle(n, n.pos.y, dt);
      // visuals
      const d2 = (n.pos.x - cam.x) ** 2 + (n.pos.z - cam.z) ** 2;
      const see = G.see, vis = d2 < see.far * see.far, off = d2 > see.step * see.step && n.mesh.visible && !n.fresh && (this.tick + ++nth) % see.one > 0; // (far off they do not move at every picture)
      if (!vis && n.mesh.visible) { n.model.setFar(true); n.model.slim(); }
      n.mesh.visible = vis; n.mesh.userData.still = off;
      if (vis) {
        // full models are made one at a time, so walking up to a crowd does not stutter
        if (n.model.setFar(d2 > (n.model.lod ? near : near + 2) ** 2, this.makeT <= 0)) this.makeT = 0.08;
        if (d2 > 3600) n.model.slim();
        n.model.lookUp = damp(n.model.lookUp || 0, n.talkT > 0 || n.state === 'brawl' ? 1 : 0, 6, dt);
        if (n.def.nervous) this.skits.nervous(n, dt);
        if (n.def.moonwalk && G.activities && G.activities.odd) speed = G.activities.odd.dance(n, dt) || speed;
        if (n.def.trains && (n.goalKey === 'laps') !== (n.wears === 'run') && (d2 > 900 || this.behind(n))) this.dress(n); // changes for running, and back, where the player does not see it
        if (d2 < see.limbs * see.limbs || Math.abs(n.model.target.sit - n.model.blend.sit) > 0.05) { n.lag += dt; if (!off) { n.model.update(n.lag, speed); n.lag = 0; n.fresh = false; } } else n.fresh = false; // (far away: only until they have sat down or stood up)
        n.mesh.position.copy(n.pos);
        n.mesh.rotation.y = n.heading;
        if (n.def.slides) { // lie along the slope while sliding
          let lean = 0;
          if (n.state === 'slide' && (n.slidK === 1 || n.slidK === 2)) { const bx = n.pos.x - Math.sin(n.heading), bz = n.pos.z - Math.cos(n.heading); lean = clamp(Math.atan(G.physics.groundAt(bx, bz, n.pos.y + 1.6) - n.pos.y), 0, 0.9) * n.model.blend.fall; }
          n.lean = damp(n.lean || 0, lean, 12, dt);
          n.mesh.rotation.order = 'YXZ'; n.mesh.rotation.x = n.lean;
        }
        n.mesh.castShadow = d2 < 35 * 35 && G.quality !== 'low';
      }
    }

    // ทิวลี่ is heard from the next building
    this.loudT = (this.loudT || 0) - dt;
    if (this.loudT <= 0) {
      this.loudT = this.R.range(9, 16);
      const n = this.list.find((q) => q.def.loud && q.present && (q.state === 'sit' || q.state === 'idle') && !q.heed && q.pos.distanceTo(player.pos) < 28);
      if (n) n.sayRandom('student');
    }
    // the best customer orders again, and เอเย่นต์นะโม answers
    if ((this.dealT = (this.dealT ?? 4) - dt) <= 0) {
      const a = this.get('spy'), b = this.get('namo'), here = (n) => n && n.present && !n.heed && ['sit', 'idle'].includes(n.state) && /backwc/.test(n.goalKey) && n.pos.distanceTo(player.pos) < 14;
      this.dealT = this.R.range(14, 24);
      if (this.deal) { const line = this.deal; this.deal = null; if (here(b)) b.say(line, 2.6); }
      else if (here(a) && here(b)) { const [ask, reply] = pickOne(DEALS); a.say(ask, 2.4); this.deal = reply; this.dealT = 2.5; }
    }
    // ambient chatter near the player
    this.chatterT -= dt;
    if (this.chatterT <= 0) {
      this.chatterT = this.R.range(5, 11);
      const near = this.list.filter((n) => n.present && n.state !== 'chase' && n.state !== 'fall' && n.pos.distanceTo(player.pos) < 14 && G.time - n.lastSay > 15);
      if (near.length) {
        const n = this.R.pick(near);
        n.sayRandom(n.type === 'student' ? 'student' : n.type === 'vendor' || n.type === 'shopkeeper' ? 'vendor' : n.type === 'guard' || n.type === 'warden' ? 'guard' : n.type === 'teacher' ? 'teacher' : 'student');
      }
    }
  }

  // ------------------------------------------------------------ pursuit --
  updatePursuit(dt) {
    const stars = G.conduct ? G.conduct.stars : 0, wave = G.conduct ? G.conduct.wave : 0, p = G.player, pp = p.pos, at = p.vehicle ? p.vehicle.pos : pp;
    // ครูปอ comes first, with the stick; then the other PE teachers, the gate
    // guard and the rest.
    let want = [];
    const up = (id) => { const n = this.byId.get(id); return n && !n.out; };
    // three stars is as far as the school goes. With several teachers out cold the
    // police come, with ซ้อน้ำ, and after ซ้อน้ำ soldiers with เสี่ยหนู (conduct.js).
    const folk = G.online ? G.online.folk : null;
    if (wave) { for (const n of this.list) if ((n.def.star === wave || (wave === 6 && (n.def.star === 5 || n.type === 'police'))) && !n.out && !(folk && !folk.fair(n))) want.push(n.id); }
    else if (stars === 3) { // they always know where the player is
      want.push(['d1', 'thong', 't5', 'guard', 't1', 't8'].find(up) || 'd0', 'thong', 'd0', 'guard', 't5');
      // the place of one who is out cold is taken by the next: it goes on until nearly
      // the whole staff is down (conduct.js)
      const size = 5, on = [...new Set(want)].filter(up), can = (n) => n.present && !n.out && !n.scripted && !on.includes(n.id) && STAFF.includes(n.type) && HUNTERS(n);
      if (on.length < size) {
        const more = this.list.filter(can).sort((a, b) => (b.state === 'chase') - (a.state === 'chase') || a.pos.distanceToSquared(pp) - b.pos.distanceToSquared(pp));
        for (const n of more.slice(0, size - on.length)) on.push(n.id);
      }
      want = on;
    } else if (stars) want = this.hunters(stars, at, dt);
    // a villager called the police: a few of them with one star, more with two and three; not ซ้อน้ำ (user)
    if (G.conduct && G.conduct.law && stars > 0 && !wave) for (const n of this.list) if (n.type === 'police' && n.def.ride < stars && !n.out) want.push(n.id);
    if (folk) want = want.filter((id) => { const n = this.byId.get(id); return !n || (!n.spared && !folk.taken(n)); });
    // release
    for (const n of this.pursuers) {
      if (!want.includes(n.id)) { if (n.state === 'chase') { n.state = 'idle'; if (stars && stars < 4 && G.time - n.lastSay > 2 && !n.out) n.sayRandom('lost'); } n.goalKey = ''; n.scripted = false; n.way = n.spot = null; n.model.set('guard', false); n.model.set('armed', false); n.model.set('aim', false); n.hitPending = 0; n.striker = n.shooter = false; n.canSee = false; if (n.state === 'rope') { n.model.set('rope', false); n.state = 'idle'; } }
    }
    this.pursuers = [];
    for (const id of want) {
      const n = this.byId.get(id);
      if (!n || n.out || this.pursuers.includes(n)) continue;
      if (n.ghost) this.take(n);
      if (n.state !== 'chase') {
        if (n.state === 'fall') continue;
        n.releaseSeat(); n.setPose(null);
        n.model.set('guard', false); n.after = null;
        if (n.state === 'rope') { this.pursuers.push(n); n.canSee = false; continue; } // on the way down
        if (!n.present && n.def.star) { if (!G.force.deliver(n, wave || stars)) continue; if (n.state === 'rope') { this.pursuers.push(n); continue; } } // (still on the way here)
        else if (!n.present) {
          // reinforcements arrive from the admin building
          const nav = G.world.nav;
          const s = nav.nodes[nav.nearest(32, 0, -40, 2)];
          n.appear(s.x, s.y, s.z);
        }
        n.state = 'chase'; n.path = n.way = n.spot = null; n.whistleT = 0; n.atkCd = 0.9; n.hitPending = 0; n.swingT = 0; n.pullT = 0;
        n.shout();
      }
      this.pursuers.push(n);
    }
    // those with a gun use the butt of it only when they are among the nearest
    const near = this.pursuers.filter((n) => n.canSee && !(n.stunT > 0));
    near.sort((a, b) => a.pos.distanceToSquared(pp) - (a.striker ? 1.5 : 0) - b.pos.distanceToSquared(pp) + (b.striker ? 1.5 : 0));
    for (const n of this.pursuers) n.striker = false;
    near.slice(0, 3).forEach((n) => { n.striker = true; });
    if (wave) {
      // where the player was seen last; out of sight for a while, they have to search
      const known = near.length || G.force.sees || !this.lastSeen || !G.conduct.arrived; // (somebody told them on the way here)
      if (known || G.time - this.lastSeen.t < 2) this.sighted(at, known ? G.time : this.lastSeen.t);
      // three soldiers shoot at a time, taking turns, and always เสี่ยหนู
      const guns = near.filter(gunOf), now = guns.filter((n) => n.shooter && !n.def.boss);
      this.turnT = (this.turnT || 0) - dt;
      if (this.turnT <= 0 || now.length < Math.min(3, guns.filter((n) => !n.def.boss).length)) {
        if (this.turnT <= 0) { this.turnT = 3; now.length = 0; }
        for (const n of guns.filter((q) => !q.def.boss && !now.includes(q)).sort(() => Math.random() - 0.5)) if (now.length < 3) now.push(n);
      }
      for (const n of this.pursuers) n.shooter = !!gunOf(n) && (n.def.boss ? guns.includes(n) : now.includes(n));
    } else if (stars === 1 || stars === 2) { if (near.length || !this.lastSeen) this.sighted(at); } else this.lastSeen = null;
    this.spread(this.pursuers.slice(), pp, dt);
  }
  // the player is there, or was at the time `t`
  sighted(at, t = G.time) {
    const v = G.player.vehicle, h = v ? v.heading : 0, L = this.lastSeen = { x: at.x, y: at.y, z: at.z, t, vx: v ? Math.sin(h) * v.speed : G.player.vel.x, vz: v ? Math.cos(h) * v.speed : G.player.vel.z };
    return L;
  }
  // One star: nobody tells the staff where the player is. Whoever sees them comes running, and
  // gives up when they have lost them. Two stars: the word goes round, more and more of them come,
  // and they search round the place where the player was seen last, wider and wider (user).
  hunters(stars, at, dt) {
    if ((this.eyeT = (this.eyeT || 0) - dt) <= 0) {
      this.eyeT = 0.3;
      const l = this.witnesses(at.x, at.y, at.z, G.player.crouching ? 12 : 28);
      if (l.length) this.sighted(at);
      for (const n of l) n.sawT = G.time;
    }
    const L = this.lastSeen || this.sighted(at), size = stars === 1 ? 3 : Math.min(6, 3 + Math.floor((G.time - G.conduct.sentAt) / 5));
    const knows = (n) => G.time - (n.sawT ?? -99) < (stars === 1 ? 8 : 30), off = (n) => Math.hypot(n.pos.x - L.x, n.pos.z - L.z) + Math.abs(n.pos.y - L.y) * 3;
    const l = this.list.filter((n) => n.present && !n.out && !n.scripted && !n.spared && HUNTERS(n) && !(n.ghost && G.online.folk.taken(n)) && (knows(n) || (stars > 1 && (n.state === 'chase' || off(n) < 110))));
    l.sort((a, b) => (b.state === 'chase') - (a.state === 'chase') || knows(b) - knows(a) || off(a) - off(b));
    return l.slice(0, size).map((n) => n.id);
  }
  // how far round that place they are looking by now (null: they see the player, or are told where they are)
  searching() {
    const L = this.lastSeen, s = G.conduct.stars;
    if (!L || !s || s === 3 || G.time - L.t < 1.5) return null;
    return { x: L.x, z: L.z, r: s === 1 ? 9 : s === 2 ? Math.min(46, 12 + (G.time - L.t) * 2.4) : 24 };
  }

  // They come by the gate if that is near, or else from some way off where the player
  // cannot see them appear; all of them by the same way.
  arriveForce(n) {
    const nav = G.world.nav, p = G.player.vehicle ? G.player.vehicle.pos : G.player.pos;
    if (!this.forceAt || G.time - this.forceAt.t > 4) {
      const hidden = (q) => { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); return (dx * Math.sin(G.player.yaw) + dz * Math.cos(G.player.yaw)) / d < 0.3 || !G.physics.lineOfSight(p.x, p.y + 1.6, p.z, q.x, q.y + 1.2, q.z); };
      const fit = (q) => { const d = Math.hypot(q.x - p.x, q.z - p.z); return d > 34 && d < 72; }, gate = nav.nodes[nav.id('gateIn')] || nav.nodes[nav.id('gateOut')];
      let at = gate && fit(gate) ? gate : null;
      if (!at) {
        const from = nav.nearest(p.x, p.y, p.z, 3), far = nav.nodes.filter((q) => fit(q) && q.y - G.terrain.h(q.x, q.z) < 0.6);
        far.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
        at = far.find((q) => hidden(q) && nav.path(q.id, from)) || far[0] || nav.nodes[nav.id('gateOut')];
      }
      this.forceAt = { t: G.time, at };
    }
    const at = this.forceAt.at, i = this.list.filter((q) => q.def.star === n.def.star).indexOf(n);
    const pos = { x: at.x + (i % 2 ? 1 : -1) * (0.4 + (i >> 1) * 0.8), z: at.z + (i >> 1) * 0.8 };
    G.physics.resolveCircle(pos, 0.3, at.y + 0.45, at.y + 1.7);
    n.appear(pos.x, at.y, pos.z, Math.atan2(p.x - at.x, p.z - at.z));
    n.hp = 100; if (G.time - n.hurtAt > 60) n.life = n.def.life;
  }

  // Once the player has slipped away they have to come upon them again: they see what is in front
  // of them, and somebody crouching only from nearby.
  notices(n, dx, dz, d) {
    const s = G.conduct.wave || G.conduct.stars;
    if (s === 3 || !this.lastSeen || G.time - this.lastSeen.t < (s > 3 ? 3 : 1) || d < (s > 3 ? 4 : 2.5)) return true;
    return d < (G.player.crouching ? 13 : 26) && dx * Math.sin(n.heading) + dz * Math.cos(n.heading) > d * (s > 3 ? 0.3 : 0);
  }

  // Where one of them goes when the player is out of sight: after them for a moment, for they heard
  // which way; then to the place where they were last seen; then, two stars and more, from one
  // point to another round about it. null: stands and looks round.
  hunted(n, tgt) {
    const L = this.lastSeen, s = G.conduct.wave || G.conduct.stars;
    if (s === 3 || !L || G.time - L.t < (s > 3 ? 3 : s === 2 ? 2 : 1.1)) { n.spot = null; return tgt; }
    const here = n.spot && Math.hypot(n.spot.x - n.pos.x, n.spot.z - n.pos.z) < 1.2;
    if (!n.spot || n.spotFor !== L) { // (a little further on, the way they were running)
      const k = Math.min(1, 7 / (Math.hypot(L.vx, L.vz) || 1)) * 0.9, q = { x: L.x + L.vx * k, y: null, z: L.z + L.vz * k }, on = this.runner.clear(L, q);
      n.spotFor = L; n.spotT = G.time + 9; n.restT = 0;
      n.spot = on ? { x: q.x, y: G.physics.groundAt(q.x, q.z, L.y + 0.6), z: q.z } : { x: L.x, y: L.y, z: L.z };
      return n.spot;
    }
    if (n.restT > G.time) return null;
    if (here || G.time > n.spotT) {
      n.restT = G.time + (s > 3 ? 0.7 : 1.1) + Math.random() * 0.8; n.lookH = n.heading;
      if (s === 1) { n.restT = G.time + 9; return null; }
      if (s === 2 && Math.random() < 0.35 && G.time - n.lastSay > 4) n.sayRandom('search');
      const r = this.searching().r, l = G.world.nav.nodes.filter((q) => Math.hypot(q.x - L.x, q.z - L.z) < r && Math.abs(q.y - L.y) < 4);
      // not where another one is looking already
      let best = null, bs = -Infinity;
      for (let i = 0; i < 6 && l.length; i++) {
        const q = l[Math.floor(Math.random() * l.length)];
        let k = Math.min(18, Math.hypot(q.x - n.pos.x, q.z - n.pos.z)) * 0.3;
        for (const o of this.pursuers) if (o !== n && o.spot) k += Math.min(14, Math.hypot(q.x - o.spot.x, q.z - o.spot.z)) / this.pursuers.length;
        if (k > bs) { bs = k; best = q; }
      }
      n.spot = best || L; n.spotT = G.time + 11;
      return null;
    }
    return n.spot;
  }
  // stands and looks about
  peer(n, dt) {
    n.model.set('guard', false);
    n.heading = dampAngle(n.heading, (n.lookH ?? n.heading) + Math.sin((n.restT - G.time) * 2.6) * 1.5, 5, dt);
    return 0;
  }

  // Somebody with a gun: keeps a few metres off, aims, shoots in bursts when it is their
  // turn and nobody stands in the way. Up close the butt of the rifle does (chaseStep).
  gunStep(n, dt) {
    const p = G.player, gun = gunOf(n), g = GUNS[gun], m = n.model, tgt = p.vehicle ? p.vehicle.pos : p.pos, dx = tgt.x - n.pos.x, dy = tgt.y - n.pos.y, dz = tgt.z - n.pos.z, d = Math.hypot(dx, dz) || 1;
    const open = p.control && p.health > 0 && !G.cutCam && !G.conduct.busy, ph = p.vehicle ? 1.1 : p.crouching ? 0.75 : 1.3;
    n.canSee = d < 40 && Math.abs(dy) < 14 && this.notices(n, dx, dz, d) && G.physics.sees(n.pos.x, n.pos.y + 1.45, n.pos.z, tgt.x, tgt.y + ph, tgt.z);
    m.arm = g.arm || gun; m.set('guard', false); n.swingT = 0; n.hitPending = 0;
    n.whistleT -= dt; if (n.whistleT <= 0 && d < 40) { n.whistleT = 5 + Math.random() * 5; if (Math.random() < 0.4) n.shout(); }
    if (!n.canSee) { m.set('aim', false); m.set('armed', g.two); n.seenT = 0; n.burst = 0; const to = this.hunted(n, tgt); return to ? this.navTo(n, to, g.run, dt) : this.peer(n, dt); }
    n.seenT = (n.seenT || 0) + dt;
    // keep the distance, and do not stand still for long
    const [lo, hi] = g.range; let sp = 0, ux = dx / d, uz = dz / d;
    if (d > hi) { if (open) sp = this.navTo(n, tgt, n.burst > 0 ? 1.1 : d > hi + 7 ? g.run : 2.6, dt); }
    else if (d < lo && !n.def.boss) { sp = 1.9; ux = -ux; uz = -uz; }
    else {
      n.sideT = (n.sideT || 0) - dt;
      if (n.sideT <= 0) { n.sideT = 1.2 + Math.random() * 2; n.side = n.burst || Math.random() < 0.45 ? 0 : Math.random() < 0.5 ? 1 : -1; }
      if (n.side) { sp = 1.3; const x = ux; ux = uz * n.side; uz = -x * n.side; }
    }
    if (n.burst > 0) sp = Math.min(sp, 1.1);
    if (d > hi) n.side = 0;
    else if (sp && open) {
      const a = { x: n.pos.x + ux * sp * dt, z: n.pos.z + uz * sp * dt };
      G.physics.resolveCircle(a, 0.28, n.pos.y + 0.45, n.pos.y + 1.7);
      if (Math.abs(G.physics.groundAt(a.x, a.z, n.pos.y + 0.5) - n.pos.y) < 0.6) { n.pos.x = a.x; n.pos.z = a.z; this.settle(n, n.pos.y, dt); } else n.side = 0;
    } else sp = 0;
    const running = sp > 3;
    n.heading = dampAngle(n.heading, Math.atan2(dx, dz), 9, dt);
    m.set('aim', !running); m.set('armed', running && g.two); m.aimUp = damp(m.aimUp || 0, Math.atan2(dy + ph - 1.35, d), 10, dt);
    if (!open || !n.shooter || running || n.seenT < 0.9) { n.burst = 0; return sp; }
    if (n.burst > 0) {
      n.gapT -= dt;
      if (n.gapT <= 0) {
        n.gapT = g.gap; n.burst--; m.recoil = 1;
        if (!n.burst) n.atkCd = g.rest[0] + Math.random() * (g.rest[1] - g.rest[0]);
        G.arms.gun(n, this.muzzle(n, g, dx / d, dz / d), g, d);
        this.scatter(n);
      }
    } else if ((n.atkCd -= dt) <= 0) {
      if (this.clearLine(n, tgt, d)) { n.burst = g.burst; n.gapT = 0; } else n.atkCd = 0.25;
    }
    return sp;
  }
  muzzle(n, g, ux, uz) {
    const at = [n.pos.x + ux * 0.75, n.pos.y + 1.33, n.pos.z + uz * 0.75], pr = n.model.prop;
    if (pr && n.model.held === (g.arm || n.def.gun || 'pistol') && n.mesh.visible && n.pos.distanceTo(G.camera.position) < 40) {
      const v = new THREE.Vector3(...g.muzzle); pr.updateWorldMatrix(true, false); pr.localToWorld(v);
      if (Math.hypot(v.x - n.pos.x, v.z - n.pos.z) < 1.3 && Math.abs(v.y - n.pos.y - 1.3) < 0.8) { at[0] = v.x; at[1] = v.y; at[2] = v.z; }
    }
    return at;
  }
  // nobody else between the gun and the player
  clearLine(n, t, d) {
    const ux = (t.x - n.pos.x) / d, uz = (t.z - n.pos.z) / d;
    return !this.list.some((q) => { if (q === n || !q.present || q.state === 'fall' || Math.abs(q.pos.y - n.pos.y) > 2) return false; const x = q.pos.x - n.pos.x, z = q.pos.z - n.pos.z, a = x * ux + z * uz; return a > 0.3 && a < d - 0.3 && Math.abs(x * uz - z * ux) < 0.42; });
  }
  // pupils and staff out in the open run from the shooting
  scatter(n) {
    if (G.time - (this.scatterT ?? -9) < 1.5) return;
    this.scatterT = G.time;
    const p = G.player.pos; let shouts = 2;
    for (const q of this.list) {
      if (!q.present || q.ghost || q.scripted || q.def.star || q.out || !['walk', 'idle', 'pause'].includes(q.state) || q.talkT > 0 || Math.abs(q.pos.y - p.y) > 3) continue;
      if (q.pos.distanceTo(p) > 20 && q.pos.distanceTo(n.pos) > 14) continue;
      this.square(q, 'flee', 7);
      if (shouts-- > 0) q.sayRandom('scared');
    }
  }

  // Run after the player and fight, GTA style: a blow every couple of seconds,
  // each with a wind-up that can be dodged. Nobody is caught by a touch: the
  // player's health has to run out first (player.damage → conduct.caught).
  chaseStep(n, dt) {
    if (n.grip) return 0; // (has hold of the player: haul.js)
    if (n.stunT > 0) { n.stunT -= dt; return 0; }
    const p = G.player;
    const tgt = p.vehicle ? p.vehicle.pos : p.pos;
    const stars = G.conduct.stars;
    if (gunOf(n)) { // guns from afar, a blow when the player is within reach
      const near = Math.hypot(tgt.x - n.pos.x, tgt.z - n.pos.z), reach = !p.vehicle && Math.abs(tgt.y - n.pos.y) < 1.1 && near < (n.close ? 2.4 : 1.6);
      n.close = reach && (n.def.boss || n.striker || n.close);
      if (!n.close) return this.gunStep(n, dt);
      n.model.arm = n.def.look.arm; n.model.set('aim', false); n.burst = 0;
    }
    const speed = n.def.run || [3.4, 3.4, 3.8, 4.2, 4.5, 4.8][stars] + (n.def.boss ? 0.35 : 0);
    const dx = tgt.x - n.pos.x, dz = tgt.z - n.pos.z, dy = tgt.y - n.pos.y;
    const d = Math.hypot(dx, dz);
    n.whistleT -= dt;
    if (n.whistleT <= 0 && d < 40) { n.whistleT = 4 + Math.random() * 3; if (n.type === 'discipline' || n.type === 'teacher') { G.audio.whistle(n.pos); if (Math.random() < 0.5) n.sayRandom('chase'); } else if (n.def.star && Math.random() < 0.6) n.shout(); }
    const los = d < 30 && Math.abs(dy) < 2.2 && this.notices(n, dx, dz, d) && G.physics.sees(n.pos.x, n.pos.y + 1.5, n.pos.z, tgt.x, tgt.y + (p.crouching ? 0.75 : 1.3), tgt.z);
    n.canSee = los;
    const hold = p.vehicle ? 1.5 : CLOSE + (n.ring || 0) * 0.6; // right up to the player at a run (user)
    const open = p.control && p.health > 0 && !G.cutCam && !G.conduct.busy; // not in a talk or cutscene
    const door = p.vehicle && los && !p.hauled ? G.vehicles.hauls.door(n) : null; // (to the door they sit behind)
    const swinging = n.swingT > 0, to = door || (los ? tgt : this.hunted(n, tgt));
    if (swinging) n.swingT -= dt;
    let pace = 0;
    if (!to) return this.peer(n, dt);
    if (open || !los) pace = this.runner.go(n, to, speed * (swinging ? 0.5 : 1), dt, { hold: to === tgt ? hold : door ? 0.12 : 0.3, lead: los && !swinging && !door ? this.pace(p) : null });
    if (los) {
      if (d < 3) n.heading = dampAngle(n.heading, Math.atan2(dx, dz), swinging ? 3 : 12, dt);
      const armed = !!(n.def.look.stick || n.def.look.arm);
      n.model.set('guard', !armed && d < 4); n.model.set('armed', !!n.def.look.arm && d < 8);
      // in a stopped vehicle: pulled out first
      if (p.vehicle) {
        G.vehicles.hauls.try(n, dt, d, open, pickOne(['ลงมาจากรถเดี๋ยวนี้!', 'ลงมา! ดับเครื่อง!']));
        return pace;
      }
      n.atkCd = Math.max(n.atkCd - dt, p.roll && p.roll.toss ? 0.4 : -9); // (lets them get up first)
      const inReach = d < 1.45 && Math.abs(dy) < 1.1;
      if (open && !swinging && n.atkCd <= 0 && d < 1.25 && Math.abs(dy) < 1.1 && this.fistT <= 0) {
        const stick = armed;
        this.fistT = [2.2, 2.2, 2.2, 1, 0.63, 0.58][stars]; // (one blow at a time, however many they are)
        n.atkCd = [2, 2.1, 1.9, 1.7, 1.55, 1.4][stars] + Math.random() * 0.7;
        n.model.punch = stick ? { kind: 'swing', side: 1, t: 0, dur: 0.95 } : { kind: 'punch', side: Math.random() < 0.5 ? 1 : -1, t: 0, dur: 0.6 };
        n.hitPending = stick ? 0.57 : 0.18; n.swingT = n.model.punch.dur;
        G.audio.swing(1, stick, n.pos);
      }
      if (n.hitPending > 0) {
        n.hitPending -= dt;
        if (n.hitPending <= 0 && inReach && open) {
          if (p.seat) p.stand();
          p.damage(n.def.blow || ([6, 6, 7, 8, 8, 9][stars] + Math.random() * 3 + (armed ? 1.5 : 0)) * (n.def.power || 1), 'โดนจับได้', n);
          p.pos.x += dx / (d || 1) * 0.18; p.pos.z += dz / (d || 1) * 0.18;
          if (Math.random() < 0.3) n.sayRandom('chase');
        }
      }
    }
    return pace;
  }
  pace(p) { const v = p.vehicle; return v ? { x: Math.sin(v.heading) * v.speed, z: Math.cos(v.heading) * v.speed } : p.vel; }

  // after somebody who moves about, round whatever is in the way
  navTo(n, tgt, speed, dt) { return this.runner.go(n, tgt, speed, dt); }

  // ----------------------------------------------------- interactions --
  // (several players: from now on they are led here. folk.js)
  take(n, rough = true) { if (n && n.ghost) G.online.folk.take(n, rough); }
  talkTo(n) {
    this.take(n, false);
    n.talkT = 3;
    if (n.onTalk && n.onTalk(n) !== false) return;
    if (n.state === 'sit' || n.state === 'idle') n.targetHeading = null;
    let kind = 'student';
    if (n.type === 'teacher') kind = 'teacher';
    else if (n.type === 'vendor' || n.type === 'shopkeeper') kind = 'vendor';
    else if (n.type === 'guard' || n.type === 'warden') kind = 'guard';
    else if (n.type === 'discipline') kind = 'teacher';
    n.sayRandom(kind);
    G.hud.subtitle(n.name, n.speech.text, 3);
    G.audio.select();
    if (G.talk) G.talk.offer(n);
  }

  // A punch or kick from the player lands on whoever is in front.
  // `kind`: punch, kick, stomp, stick
  meleeHit(player, kind = 'punch') {
    const ring = G.bout && G.bout.on ? G.bout.n : null; // in the ring only the opponent
    if (kind === 'stomp') return this.stomp(player);
    const yaw = player.mode === 'fp' ? player.yaw : player.heading;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const reach = kind === 'stick' ? WEAPONS.stick.reach : kind === 'kick' ? 1.7 : 1.5;
    let best = null, bs = -Infinity;
    for (const n of this.around) {
      if (!n.present || n.state === 'fall' || (ring && n !== ring) || n.spared) continue; // (nobody lifts a hand against หลวงพ่อ)
      const dx = n.pos.x - player.pos.x, dz = n.pos.z - player.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > reach || Math.abs(n.pos.y - player.pos.y) > 1) continue;
      const cs = (dx * fx + dz * fz) / (d || 1);
      if (cs < 0.5) continue;
      const sc = cs - d * 0.35;
      if (sc > bs) { bs = sc; best = n; }
    }
    // somebody riding past, or waiting on their motorbike: they are knocked off it
    const rv = !ring && G.vehicles && G.vehicles.riderAt(player.pos.x, player.pos.y, player.pos.z, fx, fz, reach + 0.6);
    if (rv && !(best && best.pos.distanceTo(player.pos) < rv.pos.distanceTo(player.pos))) return this.hitRider(rv, fx, fz, kind === 'kick' || kind === 'stick' ? 5.5 : 4, kind === 'stick' ? WEAPONS.stick.life : 1);
    if (best && best.def.spell) return G.activities.mage.cast(); // หมอแปลก
    if (!best) return !ring && !!G.vehicles && G.vehicles.wrecks.struck(player, kind, reach); // (against a car, or a motorbike: they can be wrecked)
    if (ring) return G.bout.hit(kind, fx, fz);
    if (this.evades(best, kind, fx, fz)) return best.def.evade === 'block';
    this.land(player, best, kind, fx, fz);
    return true;
  }
  // Two of them often see it coming (user: 30 times in 100, in the street, not in the ring; cast.js `evade`):
  // ตาต้า is no longer where the blow goes, เมฆ takes it on both arms. It was an attack all the same, and the
  // answer comes at once. True when nothing came of it.
  evades(n, kind, fx, fz) {
    const how = n.def.evade, m = n.model;
    if (!how || n.scripted || n.out || n.state === 'sit' || n.seat || Math.random() >= EVADE) return false;
    n.releaseSeat(); n.setPose(null);
    if (how === 'dodge') { // to the side where there is more room
      const free = [1, -1].map((s) => { const c = { x: n.pos.x + fz * s * 0.6, z: n.pos.z - fx * s * 0.6 }; return G.physics.resolveCircle(c, 0.3, n.pos.y + 0.45, n.pos.y + 1.7) === 0; }), s = free[0] === free[1] ? (Math.random() < 0.5 ? 1 : -1) : free[0] ? 1 : -1;
      n.slip = { t: 0.2, x: (fz * s * 0.52 - fx * -0.12) / 0.2, z: (-fx * s * 0.52 - fz * -0.12) / 0.2 };
      m.dodge = { t: 0, dur: 0.46, side: -s }; G.audio.swing(1.2, false, n.pos);
    } else { m.block = { t: 0, dur: 0.6 }; n.slip = { t: 0.12, x: fx, z: fz }; G.audio.blow('block', 1.25, n.pos); }
    m.punch = null; m.hitT = 0; n.stunT = 0; n.hitPending = 0; n.heading = Math.atan2(-fx, -fz);
    this.blame(n, n.state === 'chase');
    if (n.state !== 'chase') { if (n.state !== 'brawl') this.square(n); n.fightT = Math.max(n.fightT, 8); n.atkCd = Math.min(n.atkCd, how === 'dodge' ? 0.16 : 0.42); }
    this.rally(n);
    if (G.time - (n.wittyT ?? -9) > 1.2) { n.wittyT = G.time; n.say(pickOne(how === 'dodge' ? DODGED : BLOCKED), 1.5); }
    return true;
  }
  // Run over, or rammed off their motorbike, by the player (user): they do not leave it at that. Up again they
  // say so, run after the vehicle and pull the player out of it when it stops. The staff have their stars (conduct.js).
  resent(n) {
    if (!n || n.scripted || n.out || STAFF.includes(n.type) || n.def.star || n.downChase) return;
    n.wrath = true; n.after = n.def.meek ? null : 'brawl';
  }
  getEven(n) {
    n.wrath = false;
    if (n.scripted) return;
    const words = pickOne(RAMMED), near = n.pos.distanceTo(G.player.pos) < 40;
    n.say(words, 3); if (near) G.hud.subtitle(n.name, words, 2.8);
    if (n.state === 'brawl') { n.pack = true; n.fightT = 30; n.atkCd = 0.3; }
    else { n.state = 'pause'; n.waitT = 2.5; n.path = null; n.heading = Math.atan2(G.player.pos.x - n.pos.x, G.player.pos.z - n.pos.z); } // (ไข่ติด has words, no fists)
  }
  // A blow of the player's reaches somebody: fist, foot, stave or a shot.
  // `k`: a part of the body that hurts more; `pull`: how far a slingshot was drawn, 0 to 1
  land(player, n, kind, fx, fz, k = 1, pull = 0) {
    if (n.peer) { G.online.strike(n, kind, kind === 'sling' ? pull : kind === 'breaker' ? k / 6 : k); return; } // (another player)
    if (n.spared) return;
    this.take(n);
    const W = WEAPONS[kind], shot = kind === 'sling' || isGun(kind), of = (q) => (W.full ? lerp(W[q], W.full[q], pull) : W[q]);
    const dmg = (W ? of('dmg') : kind === 'kick' ? 45 : 24) * (player.sprinting && !shot ? 1.3 : 1) * k;
    n.hp -= dmg * (n.def.boss ? 0.4 : 1) / (n.def.tough || 1); // (ซ้อน้ำ and เสี่ยหนู do not go down so easily)
    G.audio.blow(shot ? 'shot' : kind, 1, n.pos);
    G.state.stats.shoves++;
    const staff = STAFF.includes(n.type);
    const chasing = n.state === 'chase';
    if (n === G.delivery.n) G.delivery.struck();
    this.blame(n, chasing);
    const beaten = this.hurt(n, (W ? of('life') : 1) * k);
    G.audio.ouch(n, beaten);
    // how they take it: students and villagers fight back or run;
    // staff leave it to the discipline system (stars + chase)
    if (!staff && !chasing && !n.scripted && n.state !== 'brawl' && n.state !== 'flee') {
      const tough = PUPILS.includes(n.type) ? (n.def.look && n.def.look.female ? 0.25 : 0.55) : n.type === 'guard' || n.type === 'warden' ? 0.9 : 0.3;
      n.after = n.def.meek ? 'flee' : n.def.squad || n.def.power || n.def.shooter || n.def.pistol || Math.random() < tough ? 'brawl' : 'flee';
    }
    if ((n.state === 'brawl' || n.state === 'flee') && !n.scripted) { n.after = n.state; n.fightT = Math.max(n.fightT, 6); }
    this.rally(n);
    if (beaten || n.hp <= 0 || (kind === 'kick' && n.hp < 60 && !chasing)) {
      this.knock(n, fx, fz, kind !== 'punch' ? 3.2 : 2.2, 'fight');
      n.hp = 100;
      if (beaten) this.finish(n);
    } else {
      // stagger back a step
      n.model.hitT = n.def.stagger || 0.3; n.model.hitSide = Math.random() < 0.5 ? 1 : -1;
      n.stunT = n.def.stagger ? n.def.stagger * 2 : n.def.boss ? 0.45 : shot ? 0.8 : 1.4; // (fightStep: at double speed) reeling: cannot chase or hit back yet, so there is a chance to run
      n.hitPending = 0; n.swingT = 0; if (chasing) n.model.punch = null;
      n.releaseSeat(); n.setPose(null);
      n.pos.x += fx * (shot ? 0.12 : 0.3); n.pos.z += fz * (shot ? 0.12 : 0.3);
      G.physics.resolveCircle(n.pos, 0.28, n.pos.y + 0.45, n.pos.y + 1.7);
      n.heading = Math.atan2(-fx, -fz);
      n.sayRandom(staff ? 'staffHit' : 'angry');
      if (n.after && !chasing && n.state !== n.after) this.square(n, n.after);
      else if (n.after) n.after = null;
      else if (!chasing && n.state !== 'slide' && !n.scripted) { n.state = 'pause'; n.waitT = 1.2; n.path = null; }
    }
  }
  // turn on the player, or run from them
  square(n, how = 'brawl', sec = how === 'brawl' ? (n.def.shooter || n.def.pistol ? 30 : 10) : 5) {
    if (n.spared) return;
    n.releaseSeat(); n.setPose(null);
    n.state = how; n.fightT = sec; n.atkCd = n.def.stagger ? 0.25 : 0.7; n.seeT = 0; n.sees = false; n.path = n.way = n.awayTo = null; n.after = null;
    if (how === 'brawl' && n.def.pistol) { n.burst = 0; n.atkCd = 1.1; n.model.punch = null; if (G.time - (n.warnT ?? -99) > 20) { n.warnT = G.time; G.hud.notify(`<b>${n.name}</b> ชักปืนออกมา! หาที่หลบเร็ว`, 'bad', 3); } }
    if (how === 'brawl' && n.def.pen) { n.model.arm = 'pen'; if (G.time - (n.warnT ?? -99) > 20) { n.warnT = G.time; G.hud.notify(`<b>${n.name}</b> ชักปากกาออกมา! ถอยเร็ว`, 'bad', 3); } }
  }
  // Somebody with a short temper starts it: hitting back is no offence.
  provoke(n, soon = 0) {
    if (n.spared) return;
    this.take(n);
    if (n.scripted || n.out || !n.present || ['fall', 'chase', 'brawl'].includes(n.state)) return;
    n.began = true;
    this.square(n, 'brawl', soon ? 24 : 14);
    if (n.def.shooter) this.rally(n);
    if (soon) n.atkCd = soon; else n.sayRandom('angry');
  }
  hitRider(v, fx, fz, force, life = 1) {
    if (v.rider && v.rider.spared) return false;
    const n = G.vehicles.unseat(v, fx, fz, force, 'fight');
    if (!n) return false;
    G.audio.blow('punch', 1, n.pos); G.audio.ouch(n);
    G.state.stats.shoves++;
    this.blame(n, false); if (this.hurt(n, life + clamp(Math.abs(v.speed) * 0.12, 0, 1.2))) { this.finish(n); return true; } // (the blow, and the fall)
    n.after = Math.random() < 0.5 ? 'brawl' : 'flee';
    return true;
  }
  // tell the conduct system. Staff who get hit know exactly who did it: no other witness needed
  blame(n, chasing) {
    if (n === this.follower) this.unfollow();
    if (n.began || (G.bout && G.bout.has(n))) return; // they started it, or both agreed to it
    const staff = STAFF.includes(n.type) || n.type === 'warden', adult = !staff && !PUPILS.includes(n.type);
    G.conduct && G.conduct.report(staff || chasing ? (chasing ? 'resist' : 'hitTeacher') : adult ? 'hitAdult' : 'fight', n.pos, staff || chasing ? { seen: n } : { victim: n });
  }
  // one blow less to take; true when that was the last. A minute's peace and they have recovered.
  hurt(n, k = 1) {
    if (n.spared || n.def.spell || n.def.ever) return false; // (ever: nobody gets them down for good)
    if (G.time - n.hurtAt > 60) n.life = n.def.life || LIFE;
    n.hurtAt = G.time; n.life -= k;
    if (n.scripted && !n.quarry) n.life = Math.max(1, n.life); // a mission needs them (quarry: raid.js)
    return n.life <= 0;
  }
  // out cold: they do not get up again today
  finish(n) {
    n.out = true; n.outT = 0; n.outDay = G.clock.day; n.fallT = Infinity; n.after = null; n.speech = null;
    G.conduct && G.conduct.beaten(n);
    const s = G.conduct && (isStaff(n) || n.type === 'guard') ? G.conduct.staffOut() : null;
    G.hud && G.hud.notify(`<b>${n.name}</b> หมดสภาพ ลุกไม่ขึ้นแล้ว${s && s.next ? ` <small>ครูหมดสภาพ ${s.next[1] < 4 ? s.now : s.out} คน (ครบ ${s.next[0]} คน = ${s.next[1]} ดาว)</small>` : ''}`, 'bad', 3);
    G.drops && G.drops.from(n);
  }
  revive(n) {
    if (n.state === 'fall') n.state = 'idle';
    n.out = false; n.life = n.def.life || LIFE; n.hp = 100; n.began = false; n.fallT = 0; n.goalKey = ''; n.model.set('fall', false);
  }

  // Somebody lying within reach of the player's foot, unless a person standing
  // in front should get the punch. They lie on their back, feet at `pos`.
  downed(player) {
    if (G.bout && G.bout.on) return null;
    const yaw = player.mode === 'fp' ? player.yaw : player.heading, fx = Math.sin(yaw), fz = Math.cos(yaw), P = player.pos;
    let best = null, bd = 1.15;
    for (const n of this.list) {
      if (!n.present || n.out || Math.abs(n.pos.y - P.y) > 1) continue;
      const dx = n.pos.x - P.x, dz = n.pos.z - P.z;
      if (n.state !== 'fall') { const d = Math.hypot(dx, dz); if (d < 1.5 && (dx * fx + dz * fz) / (d || 1) > 0.5) return null; continue; }
      const bx = -Math.sin(n.heading), bz = -Math.cos(n.heading), t = clamp(-(dx * bx + dz * bz), 0, 1.6);
      const qx = dx + bx * t, qz = dz + bz * t, d = Math.hypot(qx, qz);
      if (d < bd && (d < 0.55 || (qx * fx + qz * fz) / d > 0.2)) { bd = d; best = n; }
    }
    return best;
  }
  stomp(player) {
    const n = this.downed(player);
    if (!n) return false;
    this.take(n);
    G.audio.blow('stomp', 1, n.pos);
    G.state.stats.shoves++;
    n.model.hitT = 0.3; n.model.hitSide = Math.random() < 0.5 ? 1 : -1;
    n.fallT = Math.max(n.fallT, n.def.up ?? 1.6);
    this.blame(n, !!n.downChase);
    this.rally(n);
    const beaten = this.hurt(n);
    G.audio.ouch(n, beaten);
    if (beaten) this.finish(n);
    else if (Math.random() < 0.4) n.sayRandom(STAFF.includes(n.type) ? 'staffHit' : 'angry');
    return true;
  }

  // Some stand up for each other at once (user): the athletes, the girls of ม.5/2, พีคุง and ไข่ด้วง
  // (`pals`). Whoever goes for one of them has all of them to deal with who are about.
  rally(victim) {
    if (victim.def.squad && G.missions && G.missions.active && G.missions.active.def.training) G.missions.fail('มีเรื่องกับเพื่อนนักกีฬา');
    let words = 2;
    for (const n of victim.pals) {
      if (!n.present || (n.ghost && G.online.folk.taken(n)) || n.scripted || n.out || n.def.meek || ['chase', 'box', 'drain', 'toBike'].includes(n.state)) continue;
      if (n.state === 'fall') { n.after = 'brawl'; n.pack = true; continue; }
      if (n.pos.distanceTo(G.player.pos) > (n.def.squad ? 130 : 75)) continue;
      if (n.state !== 'brawl') {
        this.square(n); n.stunT = 0; n.atkCd = 0.3 + Math.random() * 0.5; n.gestureT = 9; for (const k of ['wave', 'point']) n.model.set(k, false);
        if (words-- > 0) n.say(pickOne(n.def.shooter ? ['ยิงมันเลย!', 'ฉับโผงเราไม่ได้มีไว้โชว์นะ!', 'สองกระบอกเลย เอาม้าย!'] : RALLY));
      }
      n.pack = true; n.fightT = 45;
    }
  }
  // Everybody who is after the player with their fists comes right up: the nearest shoulder to
  // shoulder round them, the next at their backs (`ring`). Of more than two only one at a time
  // gets a blow in (`fistT`), so a gang can be beaten, or run from.
  updatePack(dt) {
    const pp = G.player.pos, g = this.list.filter((n) => n.state === 'brawl' && !n.ghost && n.present && !n.def.shooter && !n.def.pistol);
    this.fistT -= dt; this.crowd = g.length > 2;
    this.spread(g, pp, dt);
  }
  spread(g, pp, dt) {
    g.sort((a, b) => a.pos.distanceTo(pp) + (a.ring || 0) * 0.3 - b.pos.distanceTo(pp) - (b.ring || 0) * 0.3);
    g.forEach((n, i) => {
      n.ring = i < 6 ? 0 : i < 14 ? 1 : 2;
      const dx = n.pos.x - pp.x, dz = n.pos.z - pp.z, d = Math.hypot(dx, dz); // (and not shoved into the player by the others)
      if (d < 0.62 && d > 1e-3 && !G.player.vehicle && Math.abs(n.pos.y - pp.y) < 1) { const m = (0.62 - d) * Math.min(1, dt * 14) / d; n.pos.x += dx * m; n.pos.z += dz * m; }
    });
    for (let i = 0; i < g.length; i++) for (let j = 0; j < i; j++) { // not inside one another
      const a = g[i], b = g[j]; if (a.state === 'rope' || b.state === 'rope') continue;
      const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.62 && Math.abs(a.pos.y - b.pos.y) < 1) { const m = (0.62 - d) * Math.min(1, dt * 9) * 0.5, ux = d > 1e-3 ? dx / d : 1, uz = d > 1e-3 ? dz / d : 0; a.pos.x += ux * m; a.pos.z += uz * m; b.pos.x -= ux * m; b.pos.z -= uz * m; }
    }
  }
  tryShove(player) { return this.meleeHit(player, 'punch'); }

  // ครูทวีพร's act: slip at the top of the bank, slide down on the back, get
  // up, walk back up the stairs and do it again.
  slideStep(n, dt) {
    const S = G.world.spots.slide, m = n.model;
    n.slideT += dt;
    const go = (p, sp) => { n.segFrom = null; const d = Math.hypot(p[0] - n.pos.x, p[2] - n.pos.z); this.stepToward(n, p[0], n.pos.y, p[2], sp, dt); return d < 0.12; };
    const next = (k) => { n.slidK = k; n.slideT = 0; };
    const out = Math.atan2(S.top[0] - S.bottom[0], S.top[2] - S.bottom[2]);
    if (n.slidK === 0) { // at the top: wave, look down the bank
      n.heading = dampAngle(n.heading, out + Math.PI, 5, dt);
      m.set('wave', n.slideT < 1.6);
      if (n.slideT > 2.4) { next(1); m.set('fall', true); if (G.player.pos.distanceTo(n.pos) < 25) { G.audio.thud(n.pos, 0.7); n.say(n.def.say[0]); } }
      return 0;
    }
    if (n.slidK === 1) { // sliding on the back, feet first
      const u = clamp((n.slideT - 0.25) / 1.3, 0, 1), k = u * u * (3 - 2 * u);
      n.pos.x = lerp(S.top[0], S.bottom[0], k); n.pos.z = lerp(S.top[2], S.bottom[2], k);
      n.pos.y = G.physics.groundAt(n.pos.x, n.pos.z, n.pos.y + 0.6);
      n.heading = out + Math.PI;
      if (n.slideT > 3) { next(2); m.set('fall', false); if (G.player.pos.distanceTo(n.pos) < 25) n.say(n.def.say[1]); }
      return 0;
    }
    if (n.slidK === 2) { if (n.slideT > 1.2) next(3); return 0; }
    const way = [S.stairFoot, S.stairTop, S.top], p = way[n.slidK - 3];
    if (go(p, 1.25)) next(n.slidK === 5 ? 0 : n.slidK + 1);
    else if (n.slideT > 14) { n.pos.set(...S.top); next(0); }
    return 1.25;
  }

  // ---- a teacher who was asked to come along (talk.js). They walk in the player's
  // footsteps, which are always walkable, and straight up to them in the open; where
  // the player climbed or dropped, round by the paths.
  follow(n) {
    if (this.follower) this.unfollow();
    n.releaseSeat(); n.setPose(null); n.path = null; n.after = null; n.targetHeading = null;
    for (const k of ['fall', 'wave', 'guard']) n.model.set(k, false);
    const q = this.queue.indexOf(n);
    if (q >= 0) this.queue.splice(q, 1);
    n.scripted = true; n.state = 'follow'; n.goal = { key: 'follow', type: 'follow' }; n.goalKey = 'follow';
    n.segFrom = n.pos.clone();
    Object.assign(n, { trail: [G.player.pos.clone()], off: false, still: false, followT: 0, stillT: 0, came: 0, lookT: 0, sp: 0, rideT: 0, called: false, inSchool: G.conduct.inCampus(n.pos.x, n.pos.z) });
    this.follower = n;
  }
  unfollow(text = '') {
    const n = this.follower;
    if (!n) return;
    this.follower = null; n.trail = null; n.scripted = false; n.goalKey = ''; n.path = null;
    if (n.state === 'follow') n.state = 'idle';
    if (text) { n.say(text); if (n.pos.distanceTo(G.player.pos) < 25) G.hud.subtitle(n.name, text, 3); }
  }
  openWay(a, b) { // nothing in between, and level ground
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), ox = -dz / d * 0.3, oz = dx / d * 0.3, P = G.physics;
    for (const s of [-1, 1]) if (!P.lineOfSight(a.x + ox * s, a.y + 0.5, a.z + oz * s, b.x + ox * s, b.y + 0.5, b.z + oz * s)) return false;
    let y = a.y;
    for (let i = 1, m = Math.ceil(d / 0.6); i <= m; i++) { const g = P.groundAt(a.x + dx * i / m, a.z + dz * i / m, y + 0.5); if (Math.abs(g - y) > 0.35) return false; y = g; }
    return true;
  }
  followStep(n, dt) {
    const p = G.player, T = n.trail, end = T.length ? T[T.length - 1] : n.pos;
    const dx = p.pos.x - n.pos.x, dz = p.pos.z - n.pos.z, d = Math.hypot(dx, dz), dy = Math.abs(p.pos.y - n.pos.y);
    const step = Math.hypot(p.pos.x - end.x, p.pos.z - end.z);
    n.followT += dt;
    if (p.down || p.health <= 0 || G.conduct.busy || (step > 9 && !p.vehicle && T.length)) { this.unfollow(); return 0; }
    if (G.conduct.stars) { this.unfollow('ไปก่อเรื่องอะไรมาอีก!'); return 0; }
    if (n.inSchool && !G.conduct.inCampus(p.pos.x, p.pos.z)) { this.unfollow('ส่งแค่ในโรงเรียนนะ ข้างนอกไปเองดี ๆ ล่ะ'); return 0; }
    if (n.followT > 200) { this.unfollow('ต้องไปแล้วนะ ไว้เจอกัน'); return 0; }
    const toward = () => { n.heading = dampAngle(n.heading, Math.atan2(dx, dz), 5, dt); };
    if (p.vehicle) { // too fast to walk along with
      if (!n.rideT) n.say('ขับดี ๆ นะ ยืนรออยู่ตรงนี้แหละ');
      n.rideT += dt;
      if (n.rideT > 20 || d > 30) this.unfollow('งั้นไปก่อนนะ ขับช้า ๆ ล่ะ');
      toward();
      return 0;
    }
    if (n.rideT) { n.rideT = 0; n.off = true; T.length = 0; }
    // where the player has been
    if (!n.off && p.onGround && step > 0.45) {
      if (Math.abs(p.pos.y - end.y) > 1 || !G.physics.lineOfSight(end.x, end.y + 0.6, end.z, p.pos.x, p.pos.y + 0.6, p.pos.z)) { n.off = true; T.length = 0; } else T.push(p.pos.clone());
    }
    n.lookT -= dt;
    if (n.lookT <= 0) {
      n.lookT = 0.3;
      if (d > 0.5 && d < 9 && dy < 1 && p.onGround && (n.off || T.length > 1) && this.openWay(n.pos, p.pos)) { n.off = false; T.length = 0; T.push(p.pos.clone()); n.segFrom = n.pos.clone(); n.path = null; }
    }
    const togo = n.off ? d : d + T.length * 0.2;
    if (togo > 45) { this.unfollow('ไปเร็วขนาดนี้ ตามไม่ไหวแล้ว!'); return 0; }
    if (togo > 14 && !n.called) { n.called = true; n.say('รอด้วย ๆ!'); } else if (togo < 5) n.called = false;
    n.still = dy < 0.8 && d < (n.still ? 2.4 : 1.5);
    if (n.still) {
      n.sp = 0; n.stillT += dt;
      toward();
      if (n.stillT > 6 && n.came > 15) { // having been brought somewhere
        n.came = 0;
        const r = G.activities.roomAt(p.pos);
        n.say(r && r.name && Math.random() < 0.6 ? `อ๋อ พามา${/^(ม\.|อาคาร)/.test(r.name) ? 'ที่' : ''}${r.name}นี่เอง` : this.R.pick(['มีอะไรให้ดูหรือ?', 'พามาถึงนี่ มีอะไรหรือเปล่า?', 'เดินไกลเหมือนกันนะเนี่ย', 'ถึงแล้วหรือ?']));
      }
      return 0;
    }
    n.stillT = 0;
    n.sp = damp(n.sp, togo > 18 ? 5.6 : togo > 9 ? 4.8 : togo > 5 ? 3.6 : togo > 3 ? 2.7 : 1.7, 5, dt);
    n.came += n.sp * dt;
    if (n.off) return this.navTo(n, p.pos, n.sp, dt);
    if (!T.length) T.push(p.pos.clone());
    if (this.stepToward(n, T[0].x, T[0].y, T[0].z, n.sp, dt) < 0.12) { T.shift(); n.segFrom = n.pos.clone(); }
    return n.sp;
  }

  // a student squaring up to the player, or running away from them
  fightStep(n, dt) {
    const p = G.player, pen = n.def.pen, iron = n.model.arm === 'wrench', v = p.vehicle, tgt = v ? v.pos : p.pos; // (iron: อิฐ's spanner)
    if (n.grip) { n.fightT = Math.max(n.fightT, 6); return 0; } // (has hold of the player: haul.js)
    n.fightT -= dt;
    const dx = tgt.x - n.pos.x, dz = tgt.z - n.pos.z, d = Math.hypot(dx, dz) || 1;
    if (n.fightT <= 0 || (v && !((n.pack || n.def.pistol) && n.state === 'brawl')) || d > (n.def.squad ? 130 : n.pack ? 85 : n.def.shooter || n.def.pistol ? 45 : pen || n.def.touchy ? 40 : 25) || p.health <= 0 || (G.conduct && G.conduct.busy)) { this.calm(n); return 0; }
    if (n.def.shooter && n.state === 'brawl' && !v) return this.shootStep(n, dt, dx, dz, d);
    if (n.def.pistol && n.state === 'brawl') return this.pistolStep(n, dt, tgt, d);
    if (n.stunT > 0) { n.stunT -= dt * 2; if (n.def.power) return 0; }
    let sp = 0, ux = 0, uz = 0, pace = 0;
    if (n.state === 'flee') { sp = 3.7; [ux, uz] = this.runner.away(n, tgt, dt); }
    else {
      n.model.set('guard', !pen && !iron); n.model.set('armed', !!pen || iron);
      const run = (n.def.squad ? 4.9 : pen ? 5.7 : n.def.touchy ? 4.4 : n.def.power && !n.def.pace ? 4.2 : n.pack ? 4.6 : 3.4) * (n.def.pace || 1), hold = v ? 1.5 : CLOSE + (n.ring || 0) * 0.6;
      // running all the way in, until they stand right up against the player (user), a fist or the pen
      // already on its way; round walls and corners as well
      const door = v && n.sees && !p.hauled ? G.vehicles.hauls.door(n) : null;
      pace = this.runner.go(n, door || tgt, run, dt, { hold: door ? 0.12 : hold, lead: door ? null : this.pace(p) });
      if (d < 3) n.heading = dampAngle(n.heading, Math.atan2(dx, dz), 12, dt);
      n.seeT = (n.seeT || 0) - dt;
      if (n.seeT <= 0) { n.seeT = 0.2; n.sees = d < 4 && Math.abs(tgt.y - n.pos.y) < 1.2 && G.physics.lineOfSight(n.pos.x, n.pos.y + 1.1, n.pos.z, tgt.x, tgt.y + 1, tgt.z); }
      n.atkCd = Math.max(n.atkCd - dt, p.roll && p.roll.toss ? 0.4 : -9); // (lets them get up first)
      if (!n.sees) { n.hitPending = 0; return pace; }
      if (v) G.vehicles.hauls.try(n, dt, d, p.control && p.health > 0, pickOne(['ลงมานี่เลย!', 'มึงลงมาเลย!', 'ลงมาเคลียร์กันก่อน!'])); // out of a vehicle that has stopped
      else if (!v && d < (pen ? 1.9 : iron ? 1.45 : 1.3) && n.atkCd <= 0 && Math.abs(p.pos.y - n.pos.y) < 1 && (!this.crowd || this.fistT <= 0)) {
        this.fistT = 0.62;
        const haste = n.def.haste || 1, quick = Math.max(1, haste / 2); // (very fast hands: one after the other, and each blow is shorter)
        n.atkCd = ((n.def.squad ? 1.2 : 0.9) + Math.random() * 0.7) / haste + (haste > 1 ? Math.max(-dt, n.atkCd) : 0);
        // a stab takes a moment to wind up: only running gets the player out of it, or a blow first
        n.model.punch = pen ? { kind: 'stab', side: 1, t: 0, dur: 0.8 } : iron ? { kind: 'swing', side: 1, t: 0, dur: 0.62 } : { kind: 'punch', side: haste > 1 ? (n.side = -(n.side || 1)) : Math.random() < 0.5 ? 1 : -1, t: 0, dur: 0.34 / quick };
        n.hitPending = pen ? 0.4 : iron ? 0.36 : 0.12 / quick;
        if (pen) n.atkCd = 1.7 + Math.random() * 0.6; else if (iron) { n.atkCd += 0.35; G.audio.swing(0.7, true); }
      }
      if (n.hitPending > 0) {
        n.hitPending -= dt;
        if (n.hitPending <= 0 && d < (iron ? 1.6 : 1.45) && !v) { p.damage((5 + Math.random() * 4) * (n.def.power || 1), pen ? 'โดนปากกาจิ้ม' : iron ? 'โดนประแจฟาด' : 'โดนต่อย'); if (iron) G.audio.blow('stick', 0.8, p.pos); if (n.def.hit && Math.random() < 0.5) n.say(pickOne(n.def.hit)); }
      }
    }
    if (!sp) return pace;
    n.pos.x += ux * sp * dt; n.pos.z += uz * sp * dt;
    G.physics.resolveCircle(n.pos, 0.28, n.pos.y + 0.45, n.pos.y + 1.7);
    this.settle(n, n.pos.y, dt);
    n.heading = dampAngle(n.heading, Math.atan2(ux, uz), 10, dt);
    return sp;
  }
  // Popguns: keep a few metres away, take aim, a little off, and shoot. From behind
  // something they come round to where they can see the player.
  shootStep(n, dt, dx, dz, d) {
    const p = G.player, m = n.model, eye = 1.45;
    const los = Math.abs(p.pos.y - n.pos.y) < 3 && G.physics.sees(n.pos.x, n.pos.y + eye, n.pos.z, p.pos.x, p.pos.y + 1.2, p.pos.z);
    // close by they take out ปืนหักคอ (user), further off the popgun
    const wide = n.wide = d < (n.wide ? 10 : 8.5); m.arm = wide ? 'breaker' : 'popgun';
    if (m.held === 'breaker' && m.prop) { const u = (G.time - (n.shotT ?? -9)) / 1.3; m.prop.userData.fold(clamp((u - 0.25) / 0.15, 0, 1) * (1 - clamp((u - 0.8) / 0.12, 0, 1))); }
    if (n.stunT > 0) { n.stunT -= dt; m.set('aim', false); n.drawT = 0; return 0; }
    if (!los || d > 20) { m.set('aim', false); n.drawT = 0; return this.navTo(n, p.pos, 4.2, dt); }
    n.heading = dampAngle(n.heading, Math.atan2(dx, dz), 10, dt);
    m.set('aim', true); m.aimUp = Math.atan2(p.pos.y - n.pos.y, d);
    n.atkCd -= dt;
    if (n.atkCd <= 0) {
      n.drawT = (n.drawT || 0) + dt;
      if (n.drawT > 0.6) {
        n.drawT = 0; n.atkCd = 1.2 + Math.random() * 0.9;
        if (p.control && !G.cutCam && wide) { n.atkCd += 0.5; n.shotT = G.time; m.recoil = 1; G.arms.burst([n.pos.x + dx / d * 0.6, n.pos.y + eye, n.pos.z + dz / d * 0.6], [p.pos.x + p.vel.x * d / 46 + (Math.random() - 0.5) * 0.05 * d, p.pos.y + 0.7 * p.bodyTop, p.pos.z + p.vel.z * d / 46 + (Math.random() - 0.5) * 0.05 * d], 46, n, 4); }
        else if (p.control && !G.cutCam) G.arms.fire(n, [n.pos.x + dx / d * 0.6, n.pos.y + eye, n.pos.z + dz / d * 0.6], [p.pos.x + p.vel.x * d / 46, p.pos.y + (Math.random() < 0.15 ? 0.93 : 0.7) * p.bodyTop, p.pos.z + p.vel.z * d / 46], 0.045, { speed: 46, dmg: 22, kind: 'popgun' }), m.recoil = 1;
      }
    }
    if (d > 4.5) return 0;
    // too close: back off while there is room
    const a = { x: n.pos.x - dx / d * 2.2 * dt, z: n.pos.z - dz / d * 2.2 * dt };
    G.physics.resolveCircle(a, 0.28, n.pos.y + 0.45, n.pos.y + 1.7);
    n.pos.x = a.x; n.pos.z = a.z; this.settle(n, n.pos.y, dt);
    return 1.6;
  }
  // เอ็มออนิว: a pistol from under the shirt. Keeps some way off, two shots and a rest; a wall, a car or
  // running saves the player, as from the soldiers (weapons.js gun).
  pistolStep(n, dt, tgt, d) {
    const p = G.player, g = GUNS.pistol, m = n.model, v = p.vehicle, dx = tgt.x - n.pos.x, dy = tgt.y - n.pos.y, dz = tgt.z - n.pos.z, ph = v ? 1.1 : p.crouching ? 0.75 : 1.3;
    m.arm = 'pistol'; m.set('guard', false);
    if (n.stunT > 0) { n.stunT -= dt; m.set('aim', false); n.burst = 0; return 0; }
    const sees = d < 32 && Math.abs(dy) < 6 && G.physics.sees(n.pos.x, n.pos.y + 1.45, n.pos.z, tgt.x, tgt.y + ph, tgt.z), [lo, hi] = g.range;
    if (!sees || d > hi + 8) { m.set('aim', false); n.burst = 0; return this.navTo(n, tgt, g.run, dt); }
    n.heading = dampAngle(n.heading, Math.atan2(dx, dz), 10, dt); m.set('aim', true); m.aimUp = damp(m.aimUp || 0, Math.atan2(dy + ph - 1.35, d), 10, dt);
    if (p.control && p.health > 0 && !G.cutCam && !G.conduct.busy) {
      if (n.burst > 0) {
        if ((n.gapT -= dt) <= 0) { n.gapT = g.gap; m.recoil = 1; n.fightT = Math.max(n.fightT, 9); if (!--n.burst) n.atkCd = g.rest[0] + Math.random() * (g.rest[1] - g.rest[0]); G.arms.gun(n, this.muzzle(n, g, dx / d, dz / d), g, d); this.scatter(n); }
      } else if ((n.atkCd -= dt) <= 0) { if (this.clearLine(n, tgt, d)) { n.burst = g.burst; n.gapT = 0; } else n.atkCd = 0.25; }
    }
    const sp = d > hi ? 2.4 : d < lo ? -2 : 0; if (!sp) return 0;
    if (sp > 0) return this.navTo(n, tgt, sp, dt);
    const a = { x: n.pos.x + dx / d * sp * dt, z: n.pos.z + dz / d * sp * dt };
    G.physics.resolveCircle(a, 0.28, n.pos.y + 0.45, n.pos.y + 1.7); n.pos.x = a.x; n.pos.z = a.z; this.settle(n, n.pos.y, dt);
    return 1.6;
  }
  calm(n) { n.began = n.pack = false; n.way = null; n.ring = 0; n.model.arm = n.def.look.arm || null; for (const k of ['aim', 'armed']) n.model.set(k, false); n.state = 'idle'; n.goalKey = ''; n.path = null; n.model.set('guard', false); n.hitPending = 0; }

  knock(n, dx, dz, force, cause) {
    if (n.spared || n.def.spell) return;
    if (n === this.follower) this.unfollow();
    n.releaseSeat(); n.setPose(null); this.skits.untrip(n);
    const chasing = n.state === 'chase';
    n.downChase = chasing;
    for (const k of ['guard', 'armed', 'aim']) n.model.set(k, false);
    n.model.arm = n.def.look.arm || null;
    n.hitPending = 0; n.swingT = 0; n.model.punch = null;
    n.model.set('rope', false); n.burst = 0;
    n.state = 'fall'; n.fallT = n.def.up ?? (n.def.boss ? 2.6 : chasing ? 7 : cause === 'vehicle' ? 4 : 2.4); // a beaten pursuer stays down a while. up: how long ตาต้า and เมฆ do
    n.knockV = new THREE.Vector3(dx * force, 0, dz * force);
    n.model.set('fall', true);
    n.heading = Math.atan2(-dx, -dz);
    n.path = null;
    if (cause === 'vehicle') { G.audio.blow('kick', 1, n.pos); G.audio.ouch(n, true); }
    G.audio.thud(n.pos);
    const isStaff = STAFF.includes(n.type);
    n.sayRandom(isStaff ? 'staffHit' : cause === 'vehicle' ? 'scared' : 'angry');
    n.shoved++;
    if (cause === 'vehicle') G.conduct && G.conduct.report('hit', n.pos, isStaff ? { seen: n } : { victim: n }); // (a teacher knows who it was)
  }

  // A vehicle blows up at `at` (wreck.js): those within `reach` are thrown off their feet, the nearest get no
  // further today; the rest see to it that they get away. `mine`: the player did it.
  blast(at, reach, mine) {
    let cries = 3;
    for (const n of this.list) {
      if (!n.present || n.out || Math.abs(n.pos.y - at.y) > 3) continue;
      const dx = n.pos.x - at.x, dz = n.pos.z - at.z, d = Math.hypot(dx, dz) || 0.01, k = 1 - d / reach;
      if (k <= 0) { if (d < 26 && cries-- > 0 && ['idle', 'walk', 'pause'].includes(n.state)) n.say(pickOne(['ระเบิด!!', 'ว้ากกก! รถระเบิด!', 'หนีเร็ว!']), 2.2); continue; }
      if (n.def.spell) { if (mine) G.activities.mage.cast(); continue; }
      if (n === G.delivery.n) G.delivery.struck();
      if (n.state !== 'fall') this.knock(n, dx / d, dz / d, 4 + 6 * k, mine ? 'vehicle' : 'blast');
      n.fly = 2.4 + 3.4 * k; n.spin = (Math.random() < 0.5 ? -1 : 1) * 4 * k;
      if (this.hurt(n, k * 1.5 * Math.max(LIFE, n.def.life || LIFE))) this.finish(n); else if (mine) this.resent(n);
    }
  }

  // Vehicles hitting people: returns how many went down. `weight`: a car 1, less on two wheels.
  // At full speed nobody gets up again today; slower, it costs a part of what they can take.
  hitAt(x, z, r, vx, vz, speed, byPlayer, weight = 1, y = G.player.pos.y) {
    if (speed < 2.5) return 0;
    let hits = 0;
    for (const n of this.list) {
      if (!n.present || n.state === 'fall' || n.spared) continue;
      const d = Math.hypot(n.pos.x - x, n.pos.z - z);
      if (d < r + 0.3 && Math.abs(n.pos.y - y) < 2) {
        if (n.def.spell) { if (byPlayer) { G.activities.mage.cast(); return hits; } continue; }
        if (n.ghost && !byPlayer) continue; // (whoever leads them sees to it)
        const l = Math.hypot(vx, vz) || 1;
        if (byPlayer && speed < 4.5) { // steps out of the way; a slow bump is no accident
          const sx = -vz / l, sz = vx / l, sg = (n.pos.x - x) * sx + (n.pos.z - z) * sz < 0 ? -1 : 1, m = r + 0.35 - d;
          n.pos.x += sx * sg * m; n.pos.z += sz * sg * m;
          if (G.time - (n.nudgeT ?? -99) > 5) { n.nudgeT = G.time; n.sayRandom('scared'); }
          continue;
        }
        if (byPlayer) {
          hits++;
          if (n === G.delivery.n) G.delivery.struck();
          this.rally(n);
          const share = Math.pow(clamp((speed * weight - 2.5) / 10.5, 0, 1.2), 1.4); // (a car: 47 km/h and over)
          this.knock(n, vx / l, vz / l, Math.min(11, speed * 0.62), 'vehicle');
          if (speed > 7) { n.fly = clamp(speed * 0.26, 2, 5.5); n.spin = (Math.random() < 0.5 ? -1 : 1) * Math.min(6, speed * 0.3); }
          if (this.hurt(n, share * (n.def.boss ? 10 : Math.max(LIFE, n.def.life || LIFE)))) this.finish(n); else this.resent(n);
        }
        else { n.state = 'fall'; n.fallT = n.def.up ?? 2; n.knockV = new THREE.Vector3(vx / l * 3, 0, vz / l * 3); n.model.set('fall', true); G.audio.blow('kick', 1, n.pos); G.audio.ouch(n, true); }
      }
    }
    return hits;
  }

  pushPlayer(pos, r) {
    for (const n of this.list) {
      if (!n.present || n.state === 'fall') continue;
      const dx = pos.x - n.pos.x, dz = pos.z - n.pos.z;
      if (Math.abs(dx) > 1 || Math.abs(dz) > 1 || Math.abs(n.pos.y - G.player.pos.y) > 1.2) continue;
      const d = Math.hypot(dx, dz), min = r + 0.26;
      if (d < min && d > 1e-4) {
        const push = min - d;
        if (n.def.bumps && ['walk', 'idle', 'pause'].includes(n.state) && !G.conduct.stars) this.bump(n, -(G.player.vel.x * dx + G.player.vel.z * dz) / d);
        if (n.state === 'follow') { // steps aside: never in the way in a doorway
          n.pos.x -= (dx + dz * 0.6) / d * push; n.pos.z -= (dz - dx * 0.6) / d * push;
          G.physics.resolveCircle(n.pos, 0.25, n.pos.y + 0.45, n.pos.y + 1.7);
          continue;
        }
        if (n.state === 'walk' || n.state === 'idle' || n.state === 'pause') {
          pos.x += dx / d * push * 0.6; pos.z += dz / d * push * 0.6;
          n.pos.x -= dx / d * push * 0.4; n.pos.z -= dz / d * push * 0.4;
        } else if (n.state === 'brawl' || n.state === 'chase') { // shoulder against shoulder: a ring of people can be pushed through
          const x = n.pos.x, z = n.pos.z;
          n.pos.x -= dx / d * push * 0.55; n.pos.z -= dz / d * push * 0.55;
          G.physics.resolveCircle(n.pos, 0.25, n.pos.y + 0.45, n.pos.y + 1.7);
          const left = Math.max(0, push - Math.hypot(n.pos.x - x, n.pos.z - z));
          pos.x += dx / d * left; pos.z += dz / d * left;
        } else { pos.x += dx / d * push; pos.z += dz / d * push; }
      }
    }
  }

  // The player walks into somebody who does not put up with it (cast.js `bumps`). Each time they
  // are touched anew counts, and shoving on against them; not when it is they who walk into the player.
  bump(n, speed) {
    const t = G.time, apart = t - (n.touchT ?? -99);
    n.touchT = t;
    if (speed < 0.5 || (apart < 0.5 && t - (n.bumpT ?? -99) < 1.8) || t - (n.bumpT ?? -99) < 0.7) return;
    if (n.moodDay !== G.clock.day) { n.moodDay = G.clock.day; n.mood = n.def.bumps[0] + Math.floor(Math.random() * (n.def.bumps[1] - n.def.bumps[0] + 1)); n.bumped = 0; }
    if (t - (n.bumpT ?? -99) > 90) n.bumped = 0; // (forgotten by now)
    n.bumpT = t; n.bumped++;
    const words = BUMPED[n.id], last = n.bumped >= n.mood, text = pickOne(last ? words[words.length - 1] : words[Math.min(n.bumped - 1, words.length - 2)]);
    n.say(text, 2.2); G.hud.subtitle(n.name, text, 2.2);
    if (last) { n.bumped = 0; if (G.talk.n === n) G.talk.drop(); this.provoke(n, 0.35); }
    else if (n.state !== 'pause') { n.state = 'pause'; n.waitT = 1; n.path = null; n.heading = Math.atan2(G.player.pos.x - n.pos.x, G.player.pos.z - n.pos.z); }
  }

  // teachers that can see a point (for the conduct system)
  looksOut(n) { return n.state !== 'fall' && !n.out && ['teacher', 'discipline', 'guard'].includes(n.type); }
  // villagers round about who see what is done to one of them, passing by on a motorbike as well (conduct.js)
  townsfolk(x, y, z, but, far = 30) {
    return this.list.filter((n) => {
      if (n === but || n.out || !['villager', 'shopkeeper', 'vendor', 'warden'].includes(n.type)) return false;
      const v = n.def.rides && !n.present ? n.def.rides : null, q = v ? v.pos : n.pos;
      if (v ? !(v.rider === n && v.ai && v.riderModel && v.riderModel.mesh.visible && v.group.visible) : !n.present || n.state === 'fall') return false;
      return Math.hypot(q.x - x, q.z - z) < far && Math.abs(q.y - y) < 4 && G.physics.lineOfSight(q.x, q.y + 1.5, q.z, x, y + 1.2, z);
    }).sort((a, b) => (b.present - a.present) || a.pos.distanceToSquared(G.player.pos) - b.pos.distanceToSquared(G.player.pos));
  }
  witnesses(x, y, z, maxDist = 26, loud = false) {
    const out = [];
    for (const n of this.list) {
      if (!n.present || !this.looksOut(n)) continue;
      const dx = x - n.pos.x, dz = z - n.pos.z, d = Math.hypot(dx, dz);
      if (d > maxDist || Math.abs(y - n.pos.y) > 3) continue;
      if (d > 3 && !loud) {
        // view cone: guards stare ahead (±70°), teachers glance around (±100°)
        const fx = Math.sin(n.heading), fz = Math.cos(n.heading);
        if ((dx * fx + dz * fz) / d < (n.type === 'guard' ? 0.34 : -0.17)) continue;
      }
      if (!G.physics.lineOfSight(n.pos.x, n.pos.y + 1.55, n.pos.z, x, y + 1.2, z)) continue;
      out.push(n);
    }
    return out;
  }

  // ---- for missions: take control of an NPC
  script(n, on) { this.take(n, false); if (n === this.follower) this.unfollow(); n.scripted = on; if (on) { n.state = 'idle'; n.path = null; } else n.goalKey = ''; }
  walkTo(n, x, y, z, h = null, run = false) {
    this.take(n, false);
    n.scripted = true;
    n.goal = { key: 'script' + Math.random(), type: 'spot', x, y, z, h, run };
    n.goalKey = n.goal.key;
    n.releaseSeat(); n.setPose(null);
    if (!n.present) n.appear(x, y, z);
    this.requestPath(n);
  }
  speechList() { return this.around.filter((n) => n.present && n.speech); }
  // everybody who can be met: with the other players, if there are any (online.js)
  get around() { return G.online && G.online.list.length ? [...this.list, ...G.online.targets] : this.list; }
  // who of that name is near enough to be the one speaking
  speaker(name) {
    let best = null, bd = 16;
    for (const n of this.list) if ((n.name === name || n.nick === name) && n.present) { const d = n.pos.distanceTo(G.player.pos); if (d < bd) { bd = d; best = n; } }
    return best;
  }
}

const EVADE = 0.3;
const DODGED = ['ช้าไป!', 'วืด!', 'หลบทัน!', 'มองออกหมดแล้ว!'], BLOCKED = ['กันได้!', 'แค่นี้หรือ!', 'หมัดเบาจังหู!', 'ไม่เข้าหรอก!'];
const RAMMED = ['ขับรถประสาไหร! ลงมานี่!', 'ชนแล้วจะหนีหรือ!', 'เจ็บนะหู! มาเคลียร์กันก่อน!', 'ลงจากรถมาเลย!', 'ไม่เห็นคนเดินอยู่หรือ!', 'วันนี้ไม่จบแน่!'];
const CLOSE = 0.7; // how near somebody who fights runs up to the player: body against body
const RALLY = ['เฮ้ย! ทำเพื่อนเราทำไม!', 'มาช่วยกันเร็ว!', 'รุมมันเลย!', 'แตะเพื่อนเรา ก็เท่ากับแตะเรา!', 'อย่ามายุ่งกับพวกเรา!'];
const PATROL_A = ['gateIn', 'drive32', 'drive0', 'court', 'pz30,-16', 'pz2,-28', 'flag', 'pz-26,6', 'westwalk', 'pz2,6', 'pz30,6', 'drive-16', 'drive-32', 'lane1', 'drive-32', 'pz42,-28', 'pz16,-16'];
// round the school, eyes on the ground
const ROAM = [
  ['pz2,-28', 'pz30,-16', 'court', 'pz30,6', 'flag', 'pz-26,6', 'pz2,6', 'drive0', 'drive32', 'drive0', 'pz16,-16', 'westwalk'],
  ['pz-26,6', 'westwalk', 'flag', 'pz2,-28', 'pz16,-16', 'drive-16', 'drive-32', 'lane1', 'drive-32', 'court', 'pz2,6']
];
const PATROL_COURT = ['pz30,6', 'court', 'pz30,-16', 'pz16,-16', 'pz2,6'];
// the way every race goes round: anticlockwise, the field on the runner's left
export const TRACK_ROUTE = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((i) => 'track' + i);
