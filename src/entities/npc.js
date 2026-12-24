// NPC population: students, teachers, staff. Schedule-driven goals, nav-graph
// walking, seats, line-up, chasing (discipline teachers), reactions + chatter.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, damp, dampAngle, rng, angleDiff, lerp, drawl } from '../core/util.js';
import { Humanoid, dressed, npcLook, SKIN } from './humanoid.js';
import { dealAgain, pupilLook, pupilOver } from './looks.js';
import { WEAPONS, GUNS } from './arms.js';
import { CAST, ATHLETES, VENDORS, ROAMERS, SELLERS, FORCES, CLASSMATES, VILLAGERS } from './cast.js';
import { BUMPED, DEALS } from '../game/banter.js';
import { Skits } from './skits.js';

// --------------------------------------------------------------- content --
const NAMES_M = ['บ่าวต้น', 'บ่าวเอ็ม', 'บ่าวบอส', 'แบงค์', 'ภูมิ', 'กาย', 'เจ', 'นัท', 'บิว', 'ปั้น', 'ฟิล์ม', 'ปาล์ม', 'ต้นน้ำ', 'เบส', 'ไบร์ท', 'ก้อง', 'โอ๊ต', 'อาร์ม', 'ตั้ม', 'เคน', 'พีช', 'บอล', 'เก่ง', 'ธาม', 'ทอย', 'เต้ย', 'ฟลุ๊ค', 'แชมป์', 'ภู', 'มาร์ค', 'ไผ่', 'โฟกัส', 'ซัน', 'เพชร', 'นนท์'];
const NAMES_F = ['ฝ้าย', 'เมย์', 'ออม', 'แพรว', 'มายด์', 'ฟ้าใส', 'ใบเตย', 'ข้าวหอม', 'น้ำ', 'จีน', 'แพม', 'มุก', 'มะลิ', 'ปราง', 'ขิม', 'ใบบัว', 'ญา', 'หวาน', 'เฟิร์น', 'ไอซ์', 'น้ำฝน', 'ดาว', 'มิ้นท์', 'ส้ม', 'อิงฟ้า', 'เอิง', 'ปิ่น', 'นุ่น'];

export const LINES = {
  student: [
    'ไปไหนมาหู', 'กินข้าวแล้วม้าย?', 'วันนี้ร้อนจังหู', 'แหลงไหรหู ไม่เข้าใจ', 'ข้าวแกงป้าวันนี้หรอยจังหู',
    'ทำไหรอยู่นิ?', 'พรือมั่งช่วงนี้?', 'ยังไม่ได้ทำการบ้านเลยหู', 'คาบหน้าสอบนะ อ่านหรือยัง?', 'เย็นนี้ไปเตะบอลกันม้าย',
    'เย็นนี้ไปร้านป้าจิ๊บกัน', 'ฝนตั้งเค้าแล้วหู', 'ง่วงจังหู เมื่อคืนนอนดึก', 'ครูฝ่ายปกครองอยู่ไหนหู?', 'เสื้อเปียกเหงื่อหมดแล้ว',
    'แลนี่ ๆ คลิปนี้ตลกจัง', 'ไม่หอนนิ ไม่เชื่อ', 'พรุ่งนี้มีกิจกรรมที่อาคารอเนกประสงค์นะ', 'ไปห้องสมุดกันม้าย แอร์ไม่มีแต่พัดลมเย็น', 'อย่าลืมเอาขยะไปธนาคารขยะนะ',
    'หรอยจังหู ไก่ทอดป้า', 'จะหลบบ้านแล้ว', 'เด็กใหม่หรือ? ยินดีต้อนรับสู่ ม.ป. นะ', 'อยู่ ม.4/1 ใช่ม้าย?', 'สนามบอลใหม่สวยจังหู'
  ],
  angry: ['โอ๊ย! ทำไหรหู้!', 'ต่อยทำไมนิ!', 'เดี๋ยวฟ้องครูเลย!', 'อย่ามาเล่นแรงนิ!', 'เจ็บนะหู!', 'บ้าหรือไง!'],
  scared: ['ว้าย!', 'ระวังหน่อยนิ!', 'ขับรถพรือนิ!', 'ช่วยด้วย!'],
  teacher: ['ไปเข้าห้องเรียนได้แล้วจ้ะ', 'แต่งกายให้เรียบร้อยนะ', 'อย่าวิ่งในอาคารนะ', 'ตั้งใจเรียนนะลูก', 'การบ้านส่งครบหรือยัง?', 'อย่าลืมสวัสดีครูนะ'],
  chase: ['หยุดนะ! อย่าหนี!', 'มานี่เดี๋ยวนี้!', 'จะหนีไปไหน!', 'ครูเห็นนะ!', 'ปรี๊ดดด! หยุด!'],
  vendor: ['เอาไหรดีหู?', 'วันนี้แกงไตปลาหรอยนะ', 'ซื้อไปกินหน่อยลูก', 'มาแล้วหู เลือกเลย'],
  guard: ['สวัสดีลูก มาแต่เช้าเลย', 'ขับรถเข้าโรงเรียนช้า ๆ นะ', 'ประตูปิดหกโมงเย็นนะ', 'อย่าหนีเรียนนะ ลุงเห็นหมด'],
  staff: ['สวัสดีจ้ะ', 'วันนี้ร้อนจังหู', 'ช่วยกันรักษาความสะอาดนะ', 'มีอะไรให้ช่วยม้าย?', 'เดินดี ๆ นะหู'],
  staffHit: ['โอ๊ย! ทำอะไรของเธอ!', 'หยุดเดี๋ยวนี้นะ!', 'ไปห้องปกครองเดี๋ยวนี้เลย!', 'ทำร้ายครูได้ยังไง!'],
  thanks: ['ขอบใจหู', 'ขอบคุณนะ', 'ใจดีจังหู']
};
const REACT = ['chase', 'angry', 'scared', 'thanks', 'staffHit']; // said by anyone, not from their own lines

// Subject teachers: the people in cast.js with a subject, t0 to t9 and tb.
const TEACHERS = CAST.filter((o) => o.type === 'teacher').sort((a, b) => (a.id < b.id ? -1 : 1));
const STAFF = ['teacher', 'discipline', 'director', 'nurse', 'office'];
export const PUPILS = ['student', 'athlete', 'barber', 'barberpal', 'roamer', 'seller'];
export const isStaff = (n) => STAFF.includes(n.type);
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
export const PLAYER_CLASS = 6;
const OWN_CLASSES = [PLAYER_CLASS, 1, 2, 4, 7, 9, 10, 11]; // ม.4/1, ม.1/2, ม.2/1, ม.3/1, ม.4/2, ม.5/2, ม.6/1 and ม.6/2
const BAND = ['kan', 'kit', 'gan', 'bat']; // the MP band
export const PLAYER_SEAT = 7;

const HANGOUTS = [
  [-6, -20], [10, -4], [24, -24], [-18, 6], [36, -10], [-26, -24], [44, -14], [62, 40], [44, -33], [-30, -32], [16, 8], [-4, 2], [57, 3], [55, 9.8], [45, -49.6],
  [-55.2, 26], [-45, 14.3], [-47.6, 24.6] // the pétanque courts
];
const DEN_SAY = ['บ๊วยจอมพลังม้าย? เปรี้ยวจี๊ดเลย', 'นั่งตรงนี้แหละ ลมเย็นดี', 'ชู่ว์... อย่าบอกครูนะว่าอยู่หลังนี้', 'ห้องน้ำเหม็นจัง แต่ที่นั่งดี', 'กินบ๊วยอีกซองม้าย?', 'เดี๋ยวเข้าคาบแล้ว กินให้หมดก่อน'];
const tmp = new THREE.Vector3();
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];

// ------------------------------------------------------------------- NPC --
class NPC {
  constructor(mgr, def, R) {
    this.mgr = mgr;
    this.def = def;
    this.id = def.id; this.name = def.name; this.type = def.type; this.title = def.title || '';
    this.model = new Humanoid(def.look, true);
    this.model.mesh.castShadow = false;
    this.mesh = this.model.mesh;
    this.mesh.visible = false;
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
    this.hp = 100; this.fightT = 0; this.atkCd = 0; this.after = null;
    this.lastSay = -99;
    this.patrolI = 0;
    this.life = def.life || LIFE; this.hurtAt = -99; this.out = false; // out: beaten unconscious, back the next day
  }

  setPose(p) {
    const m = this.model;
    for (const k of ['sit', 'eat', 'play', 'game', 'cut', 'phone', 'cheer', 'wave', 'point', 'crouch', 'strum', 'drum']) m.set(k, false);
    if (p) m.set(p, true);
    if (p === 'eat' || p === 'play' || p === 'game') m.set('sit', true);
    this.pose = p;
  }

  appear(x, y, z, h = this.heading) {
    if (this.wears) this.mgr.dress(this);
    this.present = true;
    if (G.physics) y = G.physics.groundAt(x, z, y + 0.6);
    this.pos.set(x, y, z);
    this.heading = h;
    this.mesh.visible = true;
  }
  hide() {
    this.present = false;
    this.mesh.visible = false;
    this.releaseSeat();
    this.path = null;
    this.state = 'idle';
  }
  releaseSeat() { if (this.seat && this.seat.taken === this) this.seat.taken = null; this.seat = null; }

  say(text, dur = 3.2) {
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
    const arr = kind === 'angry' && d.angry ? d.angry : (this.den || this.gymWc) && this.pose && own ? DEN_SAY : d.say && own ? d.say : LINES[kind];
    if (arr) this.say(pickOne(arr));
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
    this.R = rng(777);
  }

  spawnAll() {
    const R = this.R;
    const world = G.world;
    // ---- students: 5 per class; in the classes of the council's list (OWN_CLASSES) nobody but the pupils on it (cast.js) (user)
    let mi = 0, fi = 0; dealAgain();
    let dens = 0, gyms = 0, hoopers = 0;
    const rm = (id) => world.rooms.get(id), tables = [];
    for (let i = 0; i < 8; i++) { if (i < 6) tables.push([rm('smallsalas'), [15, 0, 13, 2, 14, 3][i]]); tables.push([rm('b2-under2'), [9, 13, 10, 15, 11, 12, 14, 8][i]]); } // (the tables of the ม.5/2 gangs left free, and those of ม.4/1)
    const crowd = new Map(), nst = world.rooms.get('canteen').stalls.length, queue = Array(nst).fill(0); // (at the canteen's stalls)
    let eaters = 0;
    const lineEnd = []; // how far back each class stands at assembly
    CLASSES.forEach((cls, ci) => {
      const n = ci === PLAYER_CLASS ? 9 : 5;
      let lineK = lineEnd[ci] = 0;
      for (let k = 0; k < n; k++) {
        // the ones who sit eating บ๊วยจอมพลัง behind the toilet beside the gym all day are
        // boys, and so (see footballGoal) are the ones who play football (user)
        const den = ci % 3 !== 0 && k === 4;
        const female = R() < 0.5 && !den;
        const name = female ? NAMES_F[fi++ % NAMES_F.length] : NAMES_M[mi++ % NAMES_M.length];
        const look = pupilLook(npcLook({ type: 'student', female, junior: ci < 6 }, R), ci < 6);
        // nobody is made up for these classes; the dice are thrown for them all the same,
        // so that everybody else keeps the looks and the places they had
        if (OWN_CLASSES.includes(ci)) { for (let i = ci === PLAYER_CLASS ? 10 : 11; i > 0; i--) R(); continue; }
        const def = { id: `s${ci}_${k}`, type: 'student', name, cls: ci, look, over: pupilOver(look), k, title: cls, dressK: ci + k };
        const npc = this.add(def, R);
        npc.seatIdx = k * 7 + ci * 3; // in any classroom (7: no two of a class in one seat)
        npc.arrive = 410 + R() * 52;
        npc.stays = R() < (female ? 0.3 : 0.6);
        npc.leave = npc.stays ? 1000 + R() * 40 : 922 + R() * 25;
        npc.hang = HANGOUTS[Math.floor(R() * HANGOUTS.length)];
        npc.hangA = R() * Math.PI * 2;
        // everyone gets a place of their own in the circle of friends and in the line
        npc.hangI = crowd.get(npc.hang) || 0; crowd.set(npc.hang, npc.hangI + 1);
        if (k % 3 === 0) npc.hoopI = hoopers++;
        lineK += 1 + (R() < 0.4 ? 1 : 0);
        npc.lineK = lineEnd[ci] = lineK;
        npc.lunchSeat = Math.floor(R() * 1000);
        npc.lunchStay = R() < 0.65;
        if (npc.lunchStay) { if (eaters < 4) npc.lunchSeat = world.rooms.get('canteen').staffSeats + eaters; npc.stallK = eaters++ % nst; npc.stallI = queue[npc.stallK]++; }
        npc.breakOut = R() < 0.4;
        if (den) npc.den = ++dens;
        // four more boys join them there at breaks
        else if (!female && k === 2 && gyms < 4) { npc.gymWc = ++gyms; npc.breakOut = true; npc.lunchStay = false; }
        // some have their usual seats in the little salas and at the tables under the white building
        else if (npc.breakOut && tables.length) npc.table = tables.shift();
      }
    });
    // ---- teachers and office staff: the council's list, nobody else
    CAST.forEach((o, i) => {
      const npc = this.add({ type: 'office', walk: 1.2, ...o }, R);
      npc.castK = i;
      if (o.type === 'teacher') { npc.arrive = 400 + R() * 40; npc.leave = 990 + R() * 60; }
    });
    // ---- the athletes at the track
    for (const o of ATHLETES) this.add(o, R);
    // ---- gate and shop
    const staff = [
      { id: 'guard', name: 'ลุงยาม', type: 'guard', title: 'ยามโรงเรียน', look: npcLook({ type: 'guard' }, R), walk: 1.1 },
      { id: 'shopkeeper', name: 'ป้าจิ๊บ', type: 'shopkeeper', title: 'ร้านตามสั่งป้าจิ๊บ', look: npcLook({ type: 'vendor', female: true }, R), walk: 1.0 }
    ];
    for (const s of staff) this.add(s, R);
    const canteen = world.rooms.get('canteen');
    for (let k = 0; k < 6; k++) { // (six places; the dice are thrown for each as before)
      const i = canteen.stalls.findIndex((st) => st.slot === k), st = canteen.stalls[i];
      if (k < 5) npcLook({ type: 'vendor', female: k !== 2 && k !== 4 }, R);
      if (!st) { R(); R(); continue; }
      this.add({ id: 'v' + i, type: 'vendor', title: 'ร้าน' + st.name, stall: i, ...VENDORS[i] }, R).stall = st;
    }
    // ---- villagers walking along the road
    for (let i = 0; i < 4; i++) {
      const npc = this.add({ id: 'vil' + i, name: 'ชาวบ้าน', type: 'villager', title: 'ชาวบ้านไม้เรียง', look: npcLook({ type: 'villager' }, R) }, R);
      npc.loopIdx = i;
    }
    // the ones the council added later: they come last, so that everybody else stays as they were
    const R2 = rng(4242);
    for (const o of [...ROAMERS, ...SELLERS, ...FORCES]) this.add(o, R2);
    const gangs = new Map();
    CLASSMATES.forEach((o, i) => { // pupils like the others: the same bells, lessons and line
      const n = this.add(o, R2), sit = !!o.at && typeof o.at[0] === 'string';
      if (o.gang && !gangs.has(o.gang)) gangs.set(o.gang, i);
      const w = (o.gang ? gangs.get(o.gang) : i) % 19 * 2; // (a gang at one time)
      n.seatIdx = o.k * 7 + o.cls * 3; n.arrive = 414 + w; n.stays = !o.home; n.leave = o.home ? 931 : 1002 + w;
      n.hang = sit || !o.at ? [-33, -20] : o.at; n.hangA = i; n.hangI = i; n.hoopI = 0; n.lineK = o.band || o.day ? 0 : ++lineEnd[o.cls];
      n.lunchSeat = 60 + i; n.lunchStay = false; n.breakOut = true;
      if (sit) n.table = [rm(o.at[0]), o.at[1]];
      if (o.cls === PLAYER_CLASS) { n.lounge = true; n.ownSeat = this.seatIndexFor(rm('m41'), o.cls, o.k); }
    });
    for (const o of VILLAGERS) this.add(o, R2);
    this.skits = new Skits(this); this.skits.init();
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
  playerSeat() { return G.world.rooms.get('m41').seats[PLAYER_SEAT]; }

  // ---------------------------------------------------- schedule logic --
  // Who teaches whom, and where, in one period of today: { teacher: id → room,
  // cls: class → room }. Classes go round the subject rooms (TRACKS): for two
  // periods running a class keeps to one pair of rooms near each other, the first
  // in one period, the second in the next. So a teacher has a class every other
  // period or so, and is in the staff room in between. The player's class follows
  // its own timetable; whoever was to have that room, or that teacher, takes the
  // room the player's class leaves free. The `rare` teachers come now and then; at
  // other times their class works by itself.
  lessons(period) {
    const clock = G.clock, day = clock.day, first = !!(G.missions && G.missions.active && G.missions.active.def.id === 'first_day'), key = day + ':' + period + first;
    if (this._lk === key) return this._lessons;
    const L = { teacher: new Map(), cls: new Map() }, dow = clock.dow, room = (rid) => G.world.rooms.get(rid);
    const subj = clock.subject(period), mine = first ? 'm41' : clock.subjectRoom(period), who = mine && this.subjectTeacher(first ? 'โฮมรูม' : subj);
    const odd = (period + dow) % 2, block = (period - 1) >> 1, draw = (day * 7 + period * 3) % 5;
    const visit = mine === 'health' ? null : draw === 0 ? 'health' : draw === 1 ? 'social1' : draw === 2 ? 'boxing' : null; // where a rare one goes this time
    const roomAt = (ci) => {
      const rid = TRACKS[(ci * 5 + block * 7 + dow * 3) % 12][odd ? 0 : 1];
      if (rid === 'health' && (visit === 'social1' || mine === 'health' || (visit !== 'health' && period % 4 < 2))) return 'social1';
      return rid === 'career1' && visit === 'boxing' ? 'boxing' : rid;
    };
    const pe = this.peClass(period), taken = new Set([mine, ...(who ? who.def.teach : [])]);
    if (mine) { L.cls.set(PLAYER_CLASS, mine); if (who) L.teacher.set(who.id, mine); }
    for (let ci = 0; ci < 12; ci++) {
      if ((ci === PLAYER_CLASS && mine) || !this.learns(ci)) continue;
      let rid = ci === pe ? 'field' : roomAt(ci);
      if (rid !== 'field' && taken.has(rid)) rid = roomAt(PLAYER_CLASS);
      if (rid !== 'field' && !room(rid)) continue;
      L.cls.set(ci, rid);
      const t = this.list.find((n) => n.def.teach && n.def.teach.includes(rid));
      if (t && !L.teacher.has(t.id) && (!t.def.rare || rid === visit)) L.teacher.set(t.id, rid);
    }
    this._lk = key; this._lessons = L;
    return L;
  }
  subjectTeacher(subj) { return this.list.find((n) => n.def.subj && n.def.subj.includes(subj)) || null; }
  // ม.4/1 are always together, at the tables under the white building all day long. (But for
  // the first lesson of the player's first day, while somebody shows them round.) (user)
  stayOut(n, period) { return !!n.lounge && !(period === 1 && G.missions && G.missions.active && G.missions.active.def.id === 'first_day'); }
  // is there anybody in this class who goes to lessons? (the two of ม.1/2 carry their tank all day)
  learns(ci) { return (this._learns ||= CLASSES.map((_, c) => c === PLAYER_CLASS || this.list.some((n) => n.type === 'student' && n.def.cls === c && !['day', 'post', 'route', 'carry'].some((k) => n.def[k]))))[ci]; }
  peClass(period) {
    const clock = G.clock;
    if (clock.subjectRoom(period) === 'field') return PLAYER_CLASS;
    let c = (period * 5 + clock.dow * 3) % 12;
    while (c === PLAYER_CLASS || !this.learns(c)) c = (c + 1) % 12;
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
      if ((s.taken && s.taken !== n) || (s.own && s.own !== n)) { const mine = r.seats.indexOf(n.seat); s = mine >= f ? n.seat : r.seats.find((q, i) => i >= f && !q.taken && !q.own) || null; } // (somebody has it, or it is the teacher's: any free one, and stay there)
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
      if (n.def.sells) { const q = room(n.def.day).stand; return { ...spot('stay:' + n.def.day, q.x, q.y, q.z, q.h), node: q.node }; }
      if (n.def.pals) return { key: 'stay:' + n.def.day, type: 'seat', seat: room(n.def.day).pals[n.def.place], node: room(n.def.day).nodes.center, pose: n.def.pose };
      if (n.def.day) return { ...seatGoal(room(n.def.day), n.def.place, n.def.pose), key: 'stay:' + n.def.day };
      if (G.vehicles && G.vehicles.isOut(n.id)) return { key: 'drive', type: 'hide', node: 'houses' };
      if (n.def.post) return spot('stay:post', n.def.post[0], G.terrain.h(n.def.post[0], n.def.post[1]), n.def.post[1], n.def.post[2]);
      if (n.def.carry) return this.skits.goal(n);
      if (n.def.route) return { key: 'patrol', type: 'patrol', route: n.def.route };
      if (n.def.band && (id === 'assembly' || id === 'after')) return this.bandSpot(n, id === 'after');
      if (id === 'after' && n.def.fan) return seatGoal(room('music'), 2);
      if (n.den) return this.hangGoal(n); // all day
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
        const rid = this.lessons(2).cls.get(ci), r = room(rid);
        return n.breakOut || n.lounge || !r ? this.hangGoal(n) : seatGoal(r, rid === 'm41' ? n.ownSeat : n.seatIdx);
      }
      if (id === 'lunch') {
        const c = room('canteen');
        if (!n.lunchStay) return this.hangGoal(n, true);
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
        if (n.stays) return n.gymWc || n.def.at || n.def.look.female ? this.hangGoal(n) : this.footballGoal(n);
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
      if (id === 'assembly') return spot('line', -24, 0.03, lineZ, Math.PI / 2);
      if (n.id === 't5') return { key: 'chair', type: 'seat', seat: sp.coachSeat, node: world.nav.nearest(sp.coachSeat.x, sp.coachSeat.y, sp.coachSeat.z, 2.5), pose: 'sit' }; // his folding chair by the track
      if (n.def.feeds && !ph.period) { const d = sp.dogs; return spot('feed', d.x, d.y, d.z, 0, 'crouch'); }
      if (id === 'lunch') return seatGoal(room('canteen'), (200 + hi * 4) % room('canteen').staffSeats, 'eat');
      if (n.def.plays) return deskGoal(n.def.room);
      return place();
    }
    if (t === 'discipline') {
      if (weekend || min < 410 || min > 1000) return hideGoal('home', 'houses');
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
      if (weekend || min < 430 || min > 1000) return hideGoal('home', 'houses');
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
    if (t === 'nurse') {
      if (weekend || min < 440 || min > 990) return hideGoal('home', 'houses');
      const r = room('nurse');
      return { ...spot('nurse', r.center[0], r.center[1], r.center[2], 0), node: r.nodes.center };
    }
    if (t === 'barber' || t === 'barberpal') { // กอล์ฟ and his friends at their table: eating, playing on the phone
      if (min < 420 || min > 1080) return hideGoal('home', 'roadE');
      const r = room('barber'), b = sp.barber.golf, s = r.seats[n.def.seat];
      if (t === 'barber' && r.seats[0].taken) return spot('barber:cut', b[0], b[1], b[2], b[3], 'cut'); // somebody took the place beside him
      return { key: 'barber', type: 'seat', seat: s, node: s.node, pose: n.def.pose };
    }
    if (t === 'guard') {
      if (min > 400 && min < 1080) return spot('gate', 69.5, 0, 63.5, Math.PI);
      return seatGoal(room('deputy'), 1); // he rests in the deputy director's room
    }
    if (t === 'janitor') {
      if (weekend || min < 380 || min > 1020) return hideGoal('home', 'houses');
      return { key: 'wander', type: 'wander', area: 'plaza' };
    }
    if (t === 'vendor') {
      if (weekend || min < 390 || min > 870) return hideGoal('home', 'roadE');
      const st = n.stall;
      return spot('stall', st.vendor[0], st.vendor[1], st.vendor[2], st.h, null); // facing the customers
    }
    if (t === 'shopkeeper') {
      const rs = sp.roadShop;
      if (min < 360 || min > 1230) return hideGoal('home', 'roadE');
      return spot('shop', rs.keeper[0], rs.keeper[1], rs.keeper[2], rs.h + Math.PI);
    }
    if (n.def.star) return hideGoal('gone', 'roadE'); // police and soldiers: only there while they are after the player
    if (t === 'roamer') {
      if (weekend || min < 425 || min > 1015) return hideGoal('home', 'roadW');
      return { key: 'roam', type: 'patrol', route: n.def.route || ROAM[n.def.loop] };
    }
    if (t === 'seller') {
      if (weekend || min < 440 || min > 1000) return hideGoal('home', 'roadW');
      const q = room('career1').sellers[n.def.stand];
      return { ...spot('sell', q.x, q.y, q.z, q.h), node: room('career1').nodes.center };
    }
    if (n.def.rides) { // came off their motorbike: back to it, or home on foot if it is gone
      const v = n.def.rides;
      return n.present && !v.driver && !v.ai && n.pos.distanceTo(v.pos) < 45 ? { key: 'bike', type: 'bike' } : hideGoal('home', 'roadE');
    }
    if (t === 'villager') {
      if (min < 360 || min > 1200) return hideGoal('home', n.def.route ? 'roadW' : 'roadE');
      if (n.def.route) return { key: 'road', type: 'patrol', route: n.def.route };
      return { key: 'road', type: 'patrol', route: n.loopIdx % 2 ? ['roadW', 'roadMW', 'gateOut', 'roadshopFront', 'roadE'] : ['roadE', 'roadshopFront', 'gateOut', 'roadMW', 'roadW'] };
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
    const r = G.world.rooms.get('music'), h = r.desk.h - Math.PI, [a, b] = [[-0.25, -0.2], [-1.6, 0], [-2.95, -0.1], [1.1, -1.05]][i];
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
    const d = n.pos.distanceTo(G.player.pos); if (d >= far) return;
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
    if (n.def.stroll) return { key: 'stroll', type: 'patrol', route: n.def.stroll }; // (walks about at breaks)
    if (n.def.dogs) { const d = G.world.spots.dogs; return { key: 'dogs', type: 'spot', x: n.hang[0], y: d.y, z: n.hang[1], h: Math.atan2(d.x - n.hang[0], d.z - n.hang[1]), pose: 'crouch' }; }
    if (n.den || n.gymWc) { const r = G.world.rooms.get('backwc'), i = n.den ? n.den - 1 : [7, 9, 10, 11][n.gymWc - 1]; return { key: 'backwc' + i, type: 'seat', seat: r.seats[i], node: r.nodes.center, pose: i % 3 === 2 ? 'sit' : 'eat' }; }
    if (n.table) { const [r, i] = n.table, q = r.seats[i]; if (!q.taken || q.taken === n) return { key: 'table' + r.id + i, type: 'seat', seat: q, node: q.node ?? r.nodes.center, pose: lunch && (n.def.at || n.lounge) ? 'eat' : n.lounge && n.def.k % 4 === 1 ? 'game' : 'sit' }; } // (game: on their phone)
    let [cx, cz] = n.hang, i = n.hangI;
    if (lunch && n.def.k % 3 === 0) { const c = G.world.spots.hoops[0]; cx = c[0] + 3; cz = c[2] + 4; i = n.hoopI; }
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
      const startName = n.def.gang ? ways[[...n.def.gang].reduce((q, c) => q + c.charCodeAt(0), 0) % 4] : n.type === 'student' ? this.R.pick(ways) : STAFF.includes(n.type) || n.type === 'driver' ? this.R.pick(['houses', 'deputyYard']) : 'roadE';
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
    if (!n.goal || (n.goal.type !== 'seat' && n.goal.type !== 'spot') || !G.clock.inClass()) return 1;
    const dx = n.pos.x - player.pos.x, dz = n.pos.z - player.pos.z, d = Math.hypot(dx, dz), a = player.mode === 'fp' || player.mode === 'tp' ? player.yaw : 0;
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
        const q = this.R.pick(G.world.spots.petanque.courts), a = n.def.bowls ? 0 : this.R.pick([-1.15, 1.15]), b = n.def.bowls ? 0 : -0.5;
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
    this.skits.reset();
    for (const n of this.list) n.releaseSeat(); // (first of all, or the seats of the lesson before are in the way and everybody changes places again)
    for (const n of this.list) {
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
    if (g.type === 'patrol') { n.patrolI++; n.waitT = g.run ? 0 : this.R.range(1, 5); n.state = 'pause'; return; }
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
    const clock = G.clock;
    // re-decide goals every ~0.5 s
    this.decideT -= dt;
    if (this.decideT <= 0) {
      this.decideT = 0.5;
      for (const n of this.list) {
        if (n.out) { if (n.outDay === clock.day) continue; this.revive(n); }
        if (n.state === 'chase' || n.state === 'fall' || n.state === 'brawl' || n.state === 'flee' || n.state === 'toBike' || n.state === 'rope' || n.state === 'carry' || n.state === 'drain' || n.scripted) continue;
        if (n.state === 'slide' && n.slidK !== 0) continue; // finish the act first
        const g = this.decide(n);
        const key = g ? g.key : '';
        if (key !== n.goalKey) {
          // far from the player: teleport instead of a long walk
          if (g && g.type !== 'hide' && n.present && n.pos.distanceTo(player.pos) > 140) {
            const t = (n.goal = g, n.goalKey = key, n.releaseSeat(), this.goalTarget(n));
            if (t) { n.pos.set(t.x, t.y, t.z); this.arrive(n); continue; }
          }
          if (g && g.type === 'hide' && n.present && n.pos.distanceTo(player.pos) > 140) { n.goal = g; n.goalKey = key; n.hide(); continue; }
          this.assign(n, g);
        }
      }
    }
    this.bandPlays(dt); this.boomPlays(dt); this.skits.update(dt);
    // path budget
    let budget = 5;
    while (budget-- > 0 && this.queue.length) {
      const n = this.queue.shift();
      if (n.state === 'wait') this.computePath(n);
    }
    // pursuers
    this.updatePursuit(dt);
    this.updateSquad(dt);

    const cam = G.camera.position;
    this.makeT = (this.makeT || 0) - dt;
    const near = { low: 7, medium: 11 }[G.quality] || 15; // metres within which people get the full model
    for (const n of this.list) {
      if (!n.present) continue;
      if (n.speech) { n.speech.t -= dt; if (n.speech.t <= 0) n.speech = null; }
      let speed = 0;
      if (n.state === 'fall') {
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
          if (n.def.up) { n.model.blend.fall = 0; n.model.hitT = n.def.stagger || 0; } // (on their feet at once: only reeling is seen)
          // back on their feet: square up to the player, or run off
          if (n.after && !n.scripted) this.square(n, n.after);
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
        const left = this.stepToward(n, tx, ty, tz, sp, dt);
        speed = sp;
        if (left < 0.25) {
          n.segFrom = n.pos.clone();
          if (n.pathI < n.path.length) n.pathI++;
          else {
            this.arrive(n);
            if (run && n.goal.type === 'patrol') { this.computePath(n); n.pathI = 1; } // runners do not stop at the marks
          }
        }
      } else if (n.state === 'pause') {
        if (!n.heed) n.waitT -= dt;
        if (n.goal && n.goal.face != null) n.heading = dampAngle(n.heading, n.goal.face, 4, dt);
        if (n.waitT <= 0) this.requestPath(n);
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
      if (n.talkT > 0) {
        n.talkT -= dt;
        n.heading = dampAngle(n.heading, Math.atan2(player.pos.x - n.pos.x, player.pos.z - n.pos.z), 6, dt);
      }
      if (n.def.carry && this.skits.holds(n)) this.skits.hold(n, dt);
      // knocked, pushed or thrown somewhere else: stand on the ground there
      if (n.state !== 'sit' && n.state !== 'walk' && n.state !== 'rope' && n.state !== 'drain' && !(n.state === 'fall' && n.fly != null) && (Math.abs(n.pos.x - (n.gx ?? 1e9)) > 0.005 || Math.abs(n.pos.z - n.gz) > 0.005)) this.settle(n, n.pos.y, dt);
      // visuals
      const d2 = (n.pos.x - cam.x) ** 2 + (n.pos.z - cam.z) ** 2;
      const vis = d2 < 170 * 170;
      n.mesh.visible = vis;
      if (vis) {
        // full models are made one at a time, so walking up to a crowd does not stutter
        if (n.model.setFar(d2 > (n.model.lod ? near : near + 2) ** 2, this.makeT <= 0)) this.makeT = 0.08;
        if (d2 > 3600) n.model.slim();
        n.model.lookUp = damp(n.model.lookUp || 0, n.talkT > 0 || n.state === 'brawl' ? 1 : 0, 6, dt);
        if (n.def.nervous) this.skits.nervous(n, dt);
        if (n.def.trains && (n.goalKey === 'laps') !== (n.wears === 'run') && (d2 > 900 || this.behind(n))) this.dress(n); // changes for running, and back, where the player does not see it
        if (d2 < 90 * 90 || Math.abs(n.model.target.sit - n.model.blend.sit) > 0.05) n.model.update(dt, speed); // (far away: only until they have sat down or stood up)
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
        n.sayRandom(n.type === 'student' ? 'student' : n.type === 'vendor' || n.type === 'shopkeeper' ? 'vendor' : n.type === 'guard' ? 'guard' : n.type === 'teacher' ? 'teacher' : 'student');
      }
    }
  }

  // ------------------------------------------------------------ pursuit --
  updatePursuit(dt) {
    const stars = G.conduct ? G.conduct.stars : 0;
    // ครูปอ comes first, with the stick; then the other PE teachers, the gate
    // guard and the rest.
    const want = [];
    const up = (id) => { const n = this.byId.get(id); return n && !n.out; };
    // three stars is as far as the school goes. With several teachers out cold the
    // police come, with ซ้อน้ำ, and after ซ้อน้ำ soldiers with เสี่ยหนู (conduct.js).
    if (stars >= 4) { for (const n of this.list) if (n.def.star === stars && !n.out) want.push(n.id); } else {
      if (stars >= 1) want.push(['d1', 'thong', 't5', 'guard', 't1', 't8'].find(up) || 'd0');
      if (stars >= 2) want.push('thong', 'd0');
      if (stars >= 3) want.push('guard', 't5');
      // the place of one who is out cold is taken by the next: it goes on until nearly
      // the whole staff is down (conduct.js)
      const size = [0, 1, 3, 5][stars], on = [...new Set(want)].filter(up), can = (n) => n.present && !n.out && !n.scripted && !on.includes(n.id) && STAFF.includes(n.type) && !['nurse', 'director'].includes(n.type);
      if (on.length < size && stars) {
        const pp = G.player.pos, more = this.list.filter(can).sort((a, b) => (b.state === 'chase') - (a.state === 'chase') || a.pos.distanceToSquared(pp) - b.pos.distanceToSquared(pp));
        for (const n of more.slice(0, size - on.length)) on.push(n.id);
      }
      want.splice(0, want.length, ...on);
    }
    // release
    for (const n of this.pursuers) {
      if (!want.includes(n.id)) { if (n.state === 'chase') n.state = 'idle'; n.goalKey = ''; n.scripted = false; n.model.set('guard', false); n.model.set('armed', false); n.model.set('aim', false); n.hitPending = 0; n.striker = n.shooter = false; n.canSee = false; if (n.state === 'rope') { n.model.set('rope', false); n.state = 'idle'; } }
    }
    this.pursuers = [];
    for (const id of want) {
      const n = this.byId.get(id);
      if (!n || n.out || this.pursuers.includes(n)) continue;
      if (n.state !== 'chase') {
        if (n.state === 'fall') continue;
        n.releaseSeat(); n.setPose(null);
        n.model.set('guard', false); n.after = null;
        if (n.state === 'rope') { this.pursuers.push(n); n.canSee = false; continue; } // on the way down
        if (!n.present && n.def.star) { if (!G.force.deliver(n, stars)) continue; if (n.state === 'rope') { this.pursuers.push(n); continue; } } // (still on the way here)
        else if (!n.present) {
          // reinforcements arrive from the admin building
          const nav = G.world.nav;
          const s = nav.nodes[nav.nearest(32, 0, -40, 2)];
          n.appear(s.x, s.y, s.z);
        }
        n.state = 'chase'; n.repath = 0; n.path = null; n.whistleT = 0; n.atkCd = 0.9; n.hitPending = 0; n.swingT = 0; n.pullT = 0;
        n.shout();
      }
      this.pursuers.push(n);
    }
    // only the nearest one (two at 3 stars, three at 5) goes in to hit; the rest
    // stand round, so there is always a way out
    const pp = G.player.pos, near = this.pursuers.filter((n) => n.canSee && !(n.stunT > 0));
    near.sort((a, b) => a.pos.distanceToSquared(pp) - (a.striker ? 1.5 : 0) - b.pos.distanceToSquared(pp) + (b.striker ? 1.5 : 0));
    for (const n of this.pursuers) n.striker = false;
    near.slice(0, stars >= 4 ? 3 : stars >= 3 ? 2 : 1).forEach((n) => { n.striker = true; });
    if (stars >= 4) {
      // where the player was seen last; out of sight for a while, they have to search
      const at = G.player.vehicle ? G.player.vehicle.pos : pp;
      const known = near.length || G.force.sees || !this.lastSeen || !G.conduct.arrived; // (somebody told them on the way here)
      if (known || G.time - this.lastSeen.t < 2) { const t = known ? G.time : this.lastSeen.t; this.lastSeen = { x: at.x, y: at.y, z: at.z, t }; }
      // three soldiers shoot at a time, taking turns, and always เสี่ยหนู
      const guns = near.filter((n) => n.def.gun), now = guns.filter((n) => n.shooter && !n.def.boss);
      this.turnT = (this.turnT || 0) - dt;
      if (this.turnT <= 0 || now.length < Math.min(3, guns.filter((n) => !n.def.boss).length)) {
        if (this.turnT <= 0) { this.turnT = 3; now.length = 0; }
        for (const n of guns.filter((q) => !q.def.boss && !now.includes(q)).sort(() => Math.random() - 0.5)) if (now.length < 3) now.push(n);
      }
      for (const n of this.pursuers) n.shooter = n.def.gun && (n.def.boss ? guns.includes(n) : now.includes(n));
    } else this.lastSeen = null;
    for (let i = 0; i < this.pursuers.length; i++) for (let j = 0; j < i; j++) { // not inside one another
      const a = this.pursuers[i], b = this.pursuers[j]; if (a.state === 'rope' || b.state === 'rope') continue; const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.8 && Math.abs(a.pos.y - b.pos.y) < 1) { const m = (0.8 - d) * Math.min(1, dt * 6), ux = d > 1e-3 ? dx / d : 1, uz = d > 1e-3 ? dz / d : 0; a.pos.x += ux * m; a.pos.z += uz * m; }
    }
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

  // Once the player has slipped away, the police and the soldiers have to come upon them again:
  // they see what is in front of them, and somebody crouching only from nearby.
  notices(n, dx, dz, d) {
    if (!n.def.star || !this.lastSeen || G.time - this.lastSeen.t < 3 || d < 4) return true;
    return d < (G.player.crouching ? 13 : 24) && dx * Math.sin(n.heading) + dz * Math.cos(n.heading) > d * 0.3;
  }

  // Where one of the force goes when the player is out of sight: to them for a few seconds,
  // then round about the place where they were last seen.
  hunted(n, tgt) {
    const L = this.lastSeen;
    if (!n.def.star || !L || G.time - L.t < 3) { n.spot = null; return tgt; }
    if (!n.spot || G.time > n.spotT || Math.hypot(n.spot.x - n.pos.x, n.spot.z - n.pos.z) < 1.2) {
      const l = G.world.nav.nodes.filter((q) => Math.hypot(q.x - L.x, q.z - L.z) < 24 && Math.abs(q.y - L.y) < 4);
      n.spot = l.length ? l[Math.floor(Math.random() * l.length)] : L; n.spotT = G.time + 10; n.repath = 0;
    }
    return n.spot;
  }

  // Somebody with a gun: keeps a few metres off, aims, shoots in bursts when it is their
  // turn and nobody stands in the way. Up close the butt of the rifle does (chaseStep).
  gunStep(n, dt) {
    const p = G.player, g = GUNS[n.def.gun], m = n.model, tgt = p.vehicle ? p.vehicle.pos : p.pos, dx = tgt.x - n.pos.x, dy = tgt.y - n.pos.y, dz = tgt.z - n.pos.z, d = Math.hypot(dx, dz) || 1;
    const open = p.control && p.health > 0 && !G.cutCam && !G.conduct.busy, ph = p.vehicle ? 1.1 : p.crouching ? 0.75 : 1.3;
    n.canSee = d < 40 && Math.abs(dy) < 14 && this.notices(n, dx, dz, d) && G.physics.lineOfSight(n.pos.x, n.pos.y + 1.45, n.pos.z, tgt.x, tgt.y + ph, tgt.z);
    m.arm = n.def.gun; m.set('guard', false); n.swingT = 0; n.hitPending = 0;
    n.whistleT -= dt; if (n.whistleT <= 0 && d < 40) { n.whistleT = 5 + Math.random() * 5; if (Math.random() < 0.4) n.shout(); }
    if (!n.canSee) { m.set('aim', false); m.set('armed', g.two); n.seenT = 0; n.burst = 0; return this.navTo(n, this.hunted(n, tgt), g.run, dt); }
    n.path = null; n.repath = 0; n.seenT = (n.seenT || 0) + dt;
    // keep the distance, and do not stand still for long
    const [lo, hi] = g.range; let sp = 0, ux = dx / d, uz = dz / d;
    if (d > hi) { sp = d > hi + 7 ? g.run : 2.6; }
    else if (d < lo && !n.def.boss) { sp = 1.9; ux = -ux; uz = -uz; }
    else {
      n.sideT = (n.sideT || 0) - dt;
      if (n.sideT <= 0) { n.sideT = 1.2 + Math.random() * 2; n.side = n.burst || Math.random() < 0.45 ? 0 : Math.random() < 0.5 ? 1 : -1; }
      if (n.side) { sp = 1.3; const x = ux; ux = uz * n.side; uz = -x * n.side; }
    }
    if (n.burst > 0) sp = Math.min(sp, 1.1);
    if (sp && open) {
      const a = { x: n.pos.x + ux * sp * dt, z: n.pos.z + uz * sp * dt };
      G.physics.resolveCircle(a, 0.28, n.pos.y + 0.45, n.pos.y + 1.7);
      if (Math.abs(G.physics.groundAt(a.x, a.z, n.pos.y + 0.5) - n.pos.y) < 0.6) { n.pos.x = a.x; n.pos.z = a.z; this.settle(n, n.pos.y, dt); } else { n.side = 0; if (d > hi) return this.navTo(n, tgt, g.run, dt); }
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
    if (pr && n.model.held === n.def.gun && n.mesh.visible && n.pos.distanceTo(G.camera.position) < 40) {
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
      if (!q.present || q.scripted || q.def.star || q.out || !['walk', 'idle', 'pause'].includes(q.state) || q.talkT > 0 || Math.abs(q.pos.y - p.y) > 3) continue;
      if (q.pos.distanceTo(p) > 20 && q.pos.distanceTo(n.pos) > 14) continue;
      this.square(q, 'flee', 7);
      if (shouts-- > 0) q.sayRandom('scared');
    }
  }

  // Run after the player and fight, GTA style: a blow every couple of seconds,
  // each with a wind-up that can be dodged. Nobody is caught by a touch: the
  // player's health has to run out first (player.damage → conduct.caught).
  chaseStep(n, dt) {
    if (n.stunT > 0) { n.stunT -= dt; return 0; }
    const p = G.player;
    const tgt = p.vehicle ? p.vehicle.pos : p.pos;
    const stars = G.conduct.stars;
    if (n.def.gun) { // guns from afar, a blow when the player is within reach
      const near = Math.hypot(tgt.x - n.pos.x, tgt.z - n.pos.z), reach = !p.vehicle && Math.abs(tgt.y - n.pos.y) < 1.1 && near < (n.close ? 2.4 : 1.6);
      n.close = reach && (n.def.boss || n.striker || n.close);
      if (!n.close) return this.gunStep(n, dt);
      n.model.arm = n.def.look.arm; n.model.set('aim', false); n.burst = 0;
    }
    const speed = [3.4, 3.4, 3.8, 4.2, 4.5, 4.8][stars] + (n.def.boss ? 0.35 : 0);
    const dx = tgt.x - n.pos.x, dz = tgt.z - n.pos.z, dy = tgt.y - n.pos.y;
    const d = Math.hypot(dx, dz);
    n.whistleT -= dt;
    if (n.whistleT <= 0 && d < 40) { n.whistleT = 4 + Math.random() * 3; if (n.type === 'discipline' || n.type === 'teacher') { G.audio.whistle(n.pos); if (Math.random() < 0.5) n.sayRandom('chase'); } else if (n.def.star && Math.random() < 0.6) n.shout(); }
    const los = d < 30 && Math.abs(dy) < 2.2 && this.notices(n, dx, dz, d) && G.physics.lineOfSight(n.pos.x, n.pos.y + 1.5, n.pos.z, tgt.x, tgt.y + 1.3, tgt.z);
    n.canSee = los;
    if (los) {
      n.path = null;
      const hold = p.vehicle ? 1.5 : n.striker ? 0.95 : 2.4;
      const open = p.control && p.health > 0 && !G.cutCam && !G.conduct.busy; // not in a talk or cutscene
      const swinging = n.swingT > 0;
      if (swinging) n.swingT -= dt;
      const st = open && !swinging ? Math.min(Math.max(0, d - hold), speed * dt) : 0;
      n.pos.x += dx / (d || 1) * st; n.pos.z += dz / (d || 1) * st;
      G.physics.resolveCircle(n.pos, 0.28, n.pos.y + 0.45, n.pos.y + 1.7);
      this.settle(n, n.pos.y, dt);
      n.heading = dampAngle(n.heading, Math.atan2(dx, dz), swinging ? 3 : 12, dt);
      const armed = !!(n.def.look.stick || n.def.look.arm);
      n.model.set('guard', !armed && d < 4); n.model.set('armed', !!n.def.look.arm && d < 8);
      // in a stopped vehicle: pulled out first
      if (p.vehicle) {
        n.pullT = d < 1.9 && !p.mount && Math.abs(p.vehicle.speed) < 1.5 ? (n.pullT || 0) + dt : 0;
        if (n.pullT > 1.1 && open) { n.pullT = 0; n.say('ลงมาจากรถเดี๋ยวนี้!'); G.vehicles.exit(p); n.atkCd = 1.2; }
        return st > 0 ? speed : 0;
      }
      n.atkCd -= dt;
      const inReach = d < 1.45 && Math.abs(dy) < 1.1;
      if (n.striker && open && !swinging && n.atkCd <= 0 && d < 1.25 && Math.abs(dy) < 1.1) {
        const stick = armed;
        n.atkCd = [2, 2.1, 1.9, 1.7, 1.55, 1.4][stars] + Math.random() * 0.7;
        n.model.punch = stick ? { kind: 'swing', side: 1, t: 0, dur: 0.95 } : { kind: 'punch', side: Math.random() < 0.5 ? 1 : -1, t: 0, dur: 0.6 };
        n.hitPending = stick ? 0.57 : 0.18; n.swingT = n.model.punch.dur;
        G.audio.swing(1, stick, n.pos);
      }
      if (n.hitPending > 0) {
        n.hitPending -= dt;
        if (n.hitPending <= 0 && inReach && open) {
          if (p.seat) p.stand();
          p.damage(([6, 6, 7, 8, 8, 9][stars] + Math.random() * 3 + (armed ? 1.5 : 0)) * (n.def.power || 1), 'โดนจับได้', n);
          p.pos.x += dx / (d || 1) * 0.18; p.pos.z += dz / (d || 1) * 0.18;
          if (Math.random() < 0.3) n.sayRandom('chase');
        }
      }
      return st > 0 ? speed : 0;
    }
    return this.navTo(n, this.hunted(n, tgt), speed, dt);
  }

  // along the paths towards somebody who moves about
  navTo(n, tgt, speed, dt) {
    n.repath -= dt;
    const nav = G.world.nav;
    if (!n.path || n.repath <= 0) {
      n.repath = 1.5;
      const from = this.nodeAt(n);
      const to = nav.nearest(tgt.x, tgt.y, tgt.z, 2.5);
      const cur = n.path && n.path[n.pathI]; // where they are heading now
      n.path = nav.path(from, to) || [];
      if (cur != null && cur !== from) { // go on to it unless the nearest point really gives a shorter way
        const len = (ids) => { let d = 0, x = n.pos.x, z = n.pos.z; for (const i of ids) { const q = nav.nodes[i]; d += Math.hypot(q.x - x, q.z - z); x = q.x; z = q.z; } return d; };
        const on = nav.path(cur, to);
        if (on && (!n.path.length || len(on) < len(n.path) + 2)) n.path = on;
      }
      n.pathI = 0; n.segFrom = n.pos.clone();
      if (n.path.length > 1) { // already on the way from the first point to the second: do not turn back to it
        const a = nav.nodes[n.path[0]], b = nav.nodes[n.path[1]], ux = b.x - a.x, uz = b.z - a.z, l2 = ux * ux + uz * uz || 1;
        const t = ((n.pos.x - a.x) * ux + (n.pos.z - a.z) * uz) / l2;
        if (t > 0 && t < 1 && Math.hypot(n.pos.x - a.x - ux * t, n.pos.z - a.z - uz * t) < 1.2 && Math.abs(n.pos.y - a.y - (b.y - a.y) * t) < 1.8) n.pathI = 1;
      }
      n.target = { x: tgt.x, y: tgt.y, z: tgt.z };
    }
    let tx, ty, tz;
    if (n.pathI < n.path.length) { const nd = nav.nodes[n.path[n.pathI]]; tx = nd.x; ty = nd.y; tz = nd.z; }
    else { tx = n.target.x; ty = n.target.y; tz = n.target.z; }
    const left = this.stepToward(n, tx, ty, tz, speed, dt);
    if (left < 0.3) { n.segFrom = n.pos.clone(); if (n.pathI < n.path.length) n.pathI++; else n.repath = 0; }
    return speed;
  }

  // ----------------------------------------------------- interactions --
  talkTo(n) {
    n.talkT = 3;
    if (n.onTalk && n.onTalk(n) !== false) return;
    if (n.state === 'sit' || n.state === 'idle') n.targetHeading = null;
    let kind = 'student';
    if (n.type === 'teacher' || n.type === 'nurse') kind = 'teacher';
    else if (n.type === 'vendor' || n.type === 'shopkeeper') kind = 'vendor';
    else if (n.type === 'guard') kind = 'guard';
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
    for (const n of this.list) {
      if (!n.present || n.state === 'fall' || (ring && n !== ring)) continue;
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
    if (rv && !(best && best.pos.distanceTo(player.pos) < rv.pos.distanceTo(player.pos))) return this.hitRider(rv, fx, fz, kind === 'kick' || kind === 'stick' ? 5.5 : 4);
    if (!best) return false;
    if (ring) return G.bout.hit(kind, fx, fz);
    this.land(player, best, kind, fx, fz);
    return true;
  }
  // A blow of the player's reaches somebody: fist, foot, stave or a shot.
  // `k`: a part of the body that hurts more
  land(player, n, kind, fx, fz, k = 1) {
    const W = WEAPONS[kind], shot = kind === 'sling' || kind === 'popgun';
    const dmg = (W ? W.dmg : kind === 'kick' ? 45 : 24) * (player.sprinting && !shot ? 1.3 : 1) * k;
    n.hp -= dmg * (n.def.boss ? 0.4 : 1) / (n.def.tough || 1); // (ซ้อน้ำ and เสี่ยหนู do not go down so easily)
    G.audio.blow(shot ? 'shot' : kind, 1, n.pos);
    G.state.stats.shoves++;
    const staff = STAFF.includes(n.type);
    const chasing = n.state === 'chase';
    this.blame(n, chasing);
    const beaten = this.hurt(n, (W ? W.life : 1) * k);
    G.audio.ouch(n, beaten);
    // how they take it: students and villagers fight back or run;
    // staff leave it to the discipline system (stars + chase)
    if (!staff && !chasing && !n.scripted && n.state !== 'brawl' && n.state !== 'flee') {
      const tough = PUPILS.includes(n.type) ? (n.def.look && n.def.look.female ? 0.25 : 0.55) : n.type === 'guard' ? 0.9 : 0.3;
      n.after = n.def.meek ? 'flee' : n.def.squad || n.def.power || n.def.shooter || Math.random() < tough ? 'brawl' : 'flee';
    }
    if ((n.state === 'brawl' || n.state === 'flee') && !n.scripted) { n.after = n.state; n.fightT = Math.max(n.fightT, 6); }
    if (n.def.squad) this.rally(n);
    if (n.def.shooter) this.sellersUp(n);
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
  square(n, how = 'brawl', sec = how === 'brawl' ? (n.def.shooter ? 30 : 10) : 5) {
    n.releaseSeat(); n.setPose(null);
    n.state = how; n.fightT = sec; n.atkCd = n.def.stagger ? 0.25 : 0.7; n.seeT = 0; n.path = null; n.after = null; n.repath = 0;
    if (how === 'brawl' && n.def.pen) { n.model.arm = 'pen'; if (G.time - (n.warnT ?? -99) > 20) { n.warnT = G.time; G.hud.notify(`<b>${n.name}</b> ชักปากกาออกมา! ถอยเร็ว`, 'bad', 3); } }
  }
  // Somebody with a short temper starts it: hitting back is no offence.
  provoke(n, soon = 0) {
    if (n.scripted || n.out || !n.present || ['fall', 'chase', 'brawl'].includes(n.state)) return;
    n.began = true;
    this.square(n, 'brawl', soon ? 24 : 14);
    if (n.def.shooter) this.sellersUp(n);
    if (soon) n.atkCd = soon; else n.sayRandom('angry');
  }
  // พีคุง and ไข่ด้วง stand by each other, popguns out: whoever goes for one of them has both to deal with (user)
  sellersUp(victim) {
    for (const n of this.list) {
      if (!n.def.shooter || n === victim || !n.present || n.out || n.state === 'fall') continue;
      if (n.state !== 'brawl') { this.square(n); n.say(pickOne(['เฮ้ย! ทำเพื่อนเราทำไม!', 'ยิงมันเลย!', 'ฉับโผงเราไม่ได้มีไว้โชว์นะ!', 'สองกระบอกเลย เอาม้าย!'])); }
      n.fightT = 30;
    }
  }
  hitRider(v, fx, fz, force) {
    const n = G.vehicles.unseat(v, fx, fz, force, 'fight');
    if (!n) return false;
    G.audio.blow('punch', 1, n.pos); G.audio.ouch(n);
    G.state.stats.shoves++;
    this.blame(n, false); this.hurt(n);
    n.after = Math.random() < 0.5 ? 'brawl' : 'flee';
    return true;
  }
  // tell the conduct system. Staff who get hit know exactly who did it: no other witness needed
  blame(n, chasing) {
    if (n === this.follower) this.unfollow();
    if (n.began || (G.bout && G.bout.has(n))) return; // they started it, or both agreed to it
    const staff = STAFF.includes(n.type), adult = !staff && !PUPILS.includes(n.type);
    G.conduct && G.conduct.report(staff || chasing ? (chasing ? 'resist' : 'hitTeacher') : adult ? 'hitAdult' : 'fight', n.pos, staff || chasing ? { seen: n } : { victim: n });
  }
  // one blow less to take; true when that was the last. A minute's peace and they have recovered.
  hurt(n, k = 1) {
    if (G.time - n.hurtAt > 60) n.life = n.def.life || LIFE;
    n.hurtAt = G.time; n.life -= k;
    if (n.scripted) n.life = Math.max(1, n.life); // a mission needs them
    return n.life <= 0;
  }
  // out cold: they do not get up again today
  finish(n) {
    n.out = true; n.outT = 0; n.outDay = G.clock.day; n.fallT = Infinity; n.after = null; n.speech = null;
    const s = G.conduct && (isStaff(n) || n.type === 'guard') ? G.conduct.staffOut() : null;
    G.hud && G.hud.notify(`<b>${n.name}</b> หมดสภาพ ลุกไม่ขึ้นแล้ว${s && s.out < s.need ? ` <small>ครูหมดสภาพ ${s.out}/${s.need}</small>` : ''}`, 'bad', 3);
    G.conduct && G.conduct.beaten(n);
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
    G.audio.blow('stomp', 1, n.pos);
    G.state.stats.shoves++;
    n.model.hitT = 0.3; n.model.hitSide = Math.random() < 0.5 ? 1 : -1;
    n.fallT = Math.max(n.fallT, n.def.up ?? 1.6);
    this.blame(n, !!n.downChase);
    if (n.def.squad) this.rally(n);
    if (n.def.shooter) this.sellersUp(n);
    const beaten = this.hurt(n);
    G.audio.ouch(n, beaten);
    if (beaten) this.finish(n);
    else if (Math.random() < 0.4) n.sayRandom(STAFF.includes(n.type) ? 'staffHit' : 'angry');
    return true;
  }

  // the athletes stand up for each other
  rally(victim) {
    if (G.missions && G.missions.active && G.missions.active.def.training) G.missions.fail('มีเรื่องกับเพื่อนนักกีฬา');
    let first = true;
    for (const n of this.list) {
      if (!n.def.squad || n === victim || !n.present || n.scripted) continue;
      if (n.state === 'fall') { if (!n.out) n.after = 'brawl'; continue; }
      n.fightT = 45;
      if (n.state === 'brawl') continue;
      n.releaseSeat(); n.setPose(null); n.path = null; n.stunT = 0; n.atkCd = 0.5 + Math.random();
      n.state = 'brawl';
      if (first) { first = false; n.say(this.R.pick(['เฮ้ย! ทำเพื่อนเราทำไม!', 'มาช่วยกันเร็ว!', 'รุมมันเลย!'])); }
    }
  }
  // two of them go in at a time, the rest stand round (so it can be won, or run from)
  updateSquad(dt) {
    const pp = G.player.pos, g = this.list.filter((n) => n.def.squad && n.state === 'brawl' && n.present);
    if (!g.length) return;
    g.sort((a, b) => a.pos.distanceToSquared(pp) - (a.striker ? 2 : 0) - b.pos.distanceToSquared(pp) + (b.striker ? 2 : 0));
    g.forEach((n, i) => { n.striker = i < 2; });
    for (let i = 0; i < g.length; i++) for (let j = 0; j < i; j++) {
      const a = g[i], b = g[j], dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z, d = Math.hypot(dx, dz), min = a.striker && b.striker ? 0.8 : 1.3;
      if (d < min && Math.abs(a.pos.y - b.pos.y) < 1) { const m = (min - d) * Math.min(1, dt * 5) * 0.5, ux = d > 1e-3 ? dx / d : 1, uz = d > 1e-3 ? dz / d : 0; a.pos.x += ux * m; a.pos.z += uz * m; b.pos.x -= ux * m; b.pos.z -= uz * m; }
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
    const p = G.player, pen = n.def.pen;
    n.fightT -= dt;
    const dx = p.pos.x - n.pos.x, dz = p.pos.z - n.pos.z, d = Math.hypot(dx, dz) || 1;
    if (n.fightT <= 0 || p.vehicle || d > (n.def.squad ? 130 : n.def.shooter ? 45 : pen || n.def.touchy ? 40 : 25) || p.health <= 0 || (G.conduct && G.conduct.busy)) { this.calm(n); return 0; }
    if (n.def.shooter && n.state === 'brawl') return this.shootStep(n, dt, dx, dz, d);
    if (n.stunT > 0) { n.stunT -= dt * 2; if (n.def.power) return 0; }
    let sp = 0, ux = 0, uz = 0;
    if (n.state === 'flee') { sp = 3.7; ux = -dx / d; uz = -dz / d; }
    else {
      n.model.set('guard', !pen); n.model.set('armed', !!pen);
      const hold = n.def.squad && !n.striker, run = (n.def.squad ? 4.9 : pen ? 5.7 : n.def.touchy ? 4.4 : n.def.power && !n.def.pace ? 4.2 : 3.4) * (n.def.pace || 1);
      if (n.def.bumps || n.def.touchy) { // those who mean it: round walls and corners as well
        n.seeT = (n.seeT || 0) - dt;
        if (n.seeT <= 0) { n.seeT = 0.25; n.sees = d < 1.5 || (Math.abs(p.pos.y - n.pos.y) < 1.2 && G.physics.lineOfSight(n.pos.x, n.pos.y + 0.7, n.pos.z, p.pos.x, p.pos.y + 0.7, p.pos.z)); if (n.sees) { n.path = null; n.repath = 0; } }
        if ((n.roundT = (n.roundT || 0) - dt) > 0) n.sees = false; // (something low in the way: by the path for a moment)
        if (!n.sees) { n.atkCd -= dt; n.hitPending = 0; return this.navTo(n, p.pos, run, dt); }
      }
      n.heading = dampAngle(n.heading, Math.atan2(dx, dz), 12, dt);
      // running all the way in, the pen even while it comes down; those waiting their turn come up at a walk
      if (d > (hold ? 2.4 : 0.95)) { sp = Math.min(hold && d < 3.4 ? 1.4 : pen || d > 1.7 ? run : 2.2, (d - 0.9) / Math.max(dt, 1e-3)); ux = dx / d; uz = dz / d; }
      n.atkCd -= dt;
      if (!hold && d < (pen ? 1.9 : 1.3) && n.atkCd <= 0 && Math.abs(p.pos.y - n.pos.y) < 1) {
        const haste = n.def.haste || 1, quick = Math.max(1, haste / 2); // (very fast hands: one after the other, and each blow is shorter)
        n.atkCd = ((n.def.squad ? 1.2 : 0.9) + Math.random() * 0.7) / haste + (haste > 1 ? Math.max(-dt, n.atkCd) : 0);
        // a stab takes a moment to wind up: only running gets the player out of it, or a blow first
        n.model.punch = pen ? { kind: 'stab', side: 1, t: 0, dur: 0.8 } : { kind: 'punch', side: haste > 1 ? (n.side = -(n.side || 1)) : Math.random() < 0.5 ? 1 : -1, t: 0, dur: 0.34 / quick };
        n.hitPending = pen ? 0.4 : 0.12 / quick;
        if (pen) n.atkCd = 1.7 + Math.random() * 0.6;
      }
      if (n.hitPending > 0) {
        n.hitPending -= dt;
        if (n.hitPending <= 0 && d < 1.45) { p.damage((5 + Math.random() * 4) * (n.def.power || 1), pen ? 'โดนปากกาจิ้ม' : 'โดนต่อย'); if (n.def.hit && Math.random() < 0.5) n.say(pickOne(n.def.hit)); }
      }
    }
    if (sp) {
      const x0 = n.pos.x, z0 = n.pos.z;
      n.pos.x += ux * sp * dt; n.pos.z += uz * sp * dt;
      G.physics.resolveCircle(n.pos, 0.28, n.pos.y + 0.45, n.pos.y + 1.7);
      n.jamT = d > 1.4 && Math.hypot(n.pos.x - x0, n.pos.z - z0) < sp * dt * 0.35 ? (n.jamT || 0) + dt : 0;
      if (n.jamT > 0.3) { n.jamT = 0; n.roundT = 1.6; n.seeT = 0; n.path = null; n.repath = 0; }
      this.settle(n, n.pos.y, dt);
      if (n.state === 'flee') n.heading = dampAngle(n.heading, Math.atan2(ux, uz), 10, dt);
    }
    return sp;
  }
  // Popguns: keep a few metres away, take aim, a little off, and shoot. From behind
  // something they come round to where they can see the player.
  shootStep(n, dt, dx, dz, d) {
    const p = G.player, m = n.model, eye = 1.45;
    const los = Math.abs(p.pos.y - n.pos.y) < 3 && G.physics.lineOfSight(n.pos.x, n.pos.y + eye, n.pos.z, p.pos.x, p.pos.y + 1.2, p.pos.z);
    m.arm = 'popgun';
    if (n.stunT > 0) { n.stunT -= dt; m.set('aim', false); n.drawT = 0; return 0; }
    if (!los || d > 20) { m.set('aim', false); n.drawT = 0; return this.navTo(n, p.pos, 4.2, dt); }
    n.path = null; n.repath = 0;
    n.heading = dampAngle(n.heading, Math.atan2(dx, dz), 10, dt);
    m.set('aim', true); m.aimUp = Math.atan2(p.pos.y - n.pos.y, d);
    n.atkCd -= dt;
    if (n.atkCd <= 0) {
      n.drawT = (n.drawT || 0) + dt;
      if (n.drawT > 0.6) {
        n.drawT = 0; n.atkCd = 1.2 + Math.random() * 0.9;
        if (p.control && !G.cutCam) G.arms.fire(n, [n.pos.x + dx / d * 0.6, n.pos.y + eye, n.pos.z + dz / d * 0.6], [p.pos.x + p.vel.x * d / 46, p.pos.y + (Math.random() < 0.15 ? 0.93 : 0.7) * p.bodyTop, p.pos.z + p.vel.z * d / 46], 0.045, { speed: 46, dmg: 22, kind: 'popgun' }), m.recoil = 1;
      }
    }
    if (d > 4.5) return 0;
    // too close: back off while there is room
    const a = { x: n.pos.x - dx / d * 2.2 * dt, z: n.pos.z - dz / d * 2.2 * dt };
    G.physics.resolveCircle(a, 0.28, n.pos.y + 0.45, n.pos.y + 1.7);
    n.pos.x = a.x; n.pos.z = a.z; this.settle(n, n.pos.y, dt);
    return 1.6;
  }
  calm(n) { n.began = false; n.model.arm = n.def.look.arm || null; for (const k of ['aim', 'armed']) n.model.set(k, false); n.state = 'idle'; n.goalKey = ''; n.path = null; n.model.set('guard', false); n.hitPending = 0; n.striker = false; }

  knock(n, dx, dz, force, cause) {
    if (n === this.follower) this.unfollow();
    n.releaseSeat(); n.setPose(null); this.skits.untrip(n);
    const chasing = n.state === 'chase';
    n.downChase = chasing;
    for (const k of ['guard', 'armed', 'aim']) n.model.set(k, false);
    n.model.arm = n.def.look.arm || null;
    n.hitPending = 0; n.swingT = 0; n.model.punch = null;
    n.model.set('rope', false); n.burst = 0;
    n.state = 'fall'; n.fallT = n.def.up ?? (n.def.boss ? 2.6 : chasing ? 7 : cause === 'vehicle' ? 4 : 2.4); // a beaten pursuer stays down a while. up: how long ตาต้า does
    n.knockV = new THREE.Vector3(dx * force, 0, dz * force);
    n.model.set('fall', true);
    n.heading = Math.atan2(-dx, -dz);
    n.path = null;
    if (cause === 'vehicle') { G.audio.blow('kick', 1, n.pos); G.audio.ouch(n, true); }
    G.audio.thud(n.pos);
    const isStaff = STAFF.includes(n.type);
    n.sayRandom(isStaff ? 'staffHit' : cause === 'vehicle' ? 'scared' : 'angry');
    n.shoved++;
    if (cause === 'vehicle') G.conduct && G.conduct.report('hit', n.pos, { victim: n });
  }

  // Vehicles hitting people: returns how many went down. `weight`: a car 1, less on two wheels.
  // At full speed nobody gets up again today; slower, it costs a part of what they can take.
  hitAt(x, z, r, vx, vz, speed, byPlayer, weight = 1) {
    if (speed < 2.5) return 0;
    let hits = 0;
    for (const n of this.list) {
      if (!n.present || n.state === 'fall') continue;
      const d = Math.hypot(n.pos.x - x, n.pos.z - z);
      if (d < r + 0.3 && Math.abs(n.pos.y - G.player.pos.y) < 2) {
        const l = Math.hypot(vx, vz) || 1;
        if (byPlayer && speed < 4.5) { // steps out of the way; a slow bump is no accident
          const sx = -vz / l, sz = vx / l, sg = (n.pos.x - x) * sx + (n.pos.z - z) * sz < 0 ? -1 : 1, m = r + 0.35 - d;
          n.pos.x += sx * sg * m; n.pos.z += sz * sg * m;
          continue;
        }
        if (byPlayer) {
          hits++;
          if (n.def.shooter) this.sellersUp(n);
          const share = Math.pow(clamp((speed * weight - 2.5) / 10.5, 0, 1.2), 1.4); // (a car: 47 km/h and over)
          this.knock(n, vx / l, vz / l, Math.min(11, speed * 0.62), 'vehicle');
          if (speed > 7) { n.fly = clamp(speed * 0.26, 2, 5.5); n.spin = (Math.random() < 0.5 ? -1 : 1) * Math.min(6, speed * 0.3); }
          if (this.hurt(n, share * (n.def.boss ? 10 : Math.max(LIFE, n.def.life || LIFE)))) this.finish(n);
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
  witnesses(x, y, z, maxDist = 26) {
    const out = [];
    for (const n of this.list) {
      if (!n.present || n.state === 'fall') continue;
      if (!['teacher', 'discipline', 'guard', 'nurse'].includes(n.type)) continue;
      const dx = x - n.pos.x, dz = z - n.pos.z, d = Math.hypot(dx, dz);
      if (d > maxDist || Math.abs(y - n.pos.y) > 3) continue;
      if (d > 3) {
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
  script(n, on) { if (n === this.follower) this.unfollow(); n.scripted = on; if (on) { n.state = 'idle'; n.path = null; } else n.goalKey = ''; }
  walkTo(n, x, y, z, h = null, run = false) {
    n.scripted = true;
    n.goal = { key: 'script' + Math.random(), type: 'spot', x, y, z, h, run };
    n.goalKey = n.goal.key;
    n.releaseSeat(); n.setPose(null);
    if (!n.present) n.appear(x, y, z);
    this.requestPath(n);
  }
  speechList() { return this.list.filter((n) => n.present && n.speech); }
  // who of that name is near enough to be the one speaking
  speaker(name) {
    let best = null, bd = 16;
    for (const n of this.list) if (n.name === name && n.present) { const d = n.pos.distanceTo(G.player.pos); if (d < bd) { bd = d; best = n; } }
    return best;
  }
}

const PATROL_A = ['gateIn', 'drive32', 'drive0', 'court', 'pz30,-16', 'pz2,-28', 'flag', 'pz-26,6', 'westwalk', 'pz2,6', 'pz30,6', 'drive-16', 'drive-32', 'lane1', 'drive-32', 'pz42,-28', 'pz16,-16'];
// round the school, eyes on the ground
const ROAM = [
  ['pz2,-28', 'pz30,-16', 'court', 'pz30,6', 'flag', 'pz-26,6', 'pz2,6', 'drive0', 'drive32', 'drive0', 'pz16,-16', 'westwalk'],
  ['pz-26,6', 'westwalk', 'flag', 'pz2,-28', 'pz16,-16', 'drive-16', 'drive-32', 'lane1', 'drive-32', 'court', 'pz2,6']
];
const PATROL_COURT = ['pz30,6', 'court', 'pz30,-16', 'pz16,-16', 'pz2,6'];
// the way every race goes round: anticlockwise, the field on the runner's left
export const TRACK_ROUTE = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((i) => 'track' + i);
