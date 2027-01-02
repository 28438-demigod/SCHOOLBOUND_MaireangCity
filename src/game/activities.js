// Everyday school life: shops + food, seats + attending class, recycling,
// golden-leaf collectibles, outfits, nurse, going home, flag + fans.
import * as THREE from 'three';
import { Oddities } from './oddities.js';
import { Sorcerer } from './sorcerer.js';
import { litMat } from '../world/builder.js';
import { G } from '../core/game.js';
import { fmtMoney, rng, clamp } from '../core/util.js';
import { runQuiz } from './quiz.js';
import { OUTFIT_SHOP } from './rings.js';
import { inRoom } from './conduct.js';
import { PLAYER_CLASS, PLAYER_SEAT } from '../entities/npc.js';
import { T } from '../world/textures.js';
import { saveGame } from './state.js';
import { SCHOOL_DAY } from './clock.js';
import { roadZAt } from '../world/campus.js';

// what there is to eat: name, price, health it gives back (0: not food)
const SIT_DOWN = 1.2;
export const ROAD_SHOP = [['ข้าวกะเพราหมูสับไข่ดาว', 45, 55], ['ข้าวผัดหมู', 40, 48], ['ราดหน้าหมู', 40, 45], ['คั่วกลิ้งราดข้าว', 45, 52], ['ขนมกรุบกรอบ', 10, 8], ['น้ำอัดลม', 15, 6], ['ไก่ทอด', 20, 22], ['ลูกชิ้นปิ้ง', 10, 12], ['ไอติมกะทิ', 10, 6], ['ข้าวเหนียวหมูทอด', 25, 30]];
const GROCERY = [['น้ำเย็นขวด', 7, 4], ['น้ำอัดลมขวดแก้ว', 12, 8], ['ไอติมหลอด', 5, 5], ['ขนมกรุบกรอบ', 5, 6], ['กล้วยฉาบ', 10, 12], ['ไข่ต้ม 2 ฟอง', 14, 20], ['มาม่าถ้วยใส่ไข่', 25, 34], ['ข้าวเหนียวไก่ทอด', 30, 42], ['สบู่ก้อน', 15, 0]];
const pickLine = (a) => a[Math.floor(Math.random() * a.length)];
const COOP = [['น้ำเปล่า', 7, 4], ['นมกล่อง', 12, 10], ['ขนมปังสังขยา', 12, 12], ['บ๊วยจอมพลัง', 5, 3], ['สมุด', 15, 0], ['ปากกา', 10, 0]];

// what เอเย่นต์นะโม sells: name, price, seconds without tiring, what is said over it
const PLUMS = [['บ๊วยจอมพลัง 1 ซอง', 5, 60, 'ซองเดียวรู้เรื่อง เปรี้ยวถึงใจ'], ['บ๊วยจอมพลัง 1 กระปุก', 20, 300, 'ลูกค้ารายใหญ่! กระปุกนี้วิ่งรอบโรงเรียนได้เลย']];

export class Activities {
  constructor(scene) {
    this.scene = scene;
    this.food = null;           // carried food {name, heal}
    this.more = [];             // and what else has been brought (delivery.js)
    this.attended = new Set();  // "day:period"
    this.litter = [];
    this.leaves = [];
    this.flag = null;
  }

  init() {
    const I = G.interact, W = G.world;
    // ---------- canteen stalls
    const canteen = W.rooms.get('canteen');
    canteen.stalls.forEach((st, i) => {
      I.add({
        x: st.front[0], y: st.front[1], z: st.front[2], r: 1.9, ...this.counter('v' + i)
      });
    });
    // ---------- road shop
    const rs = W.spots.roadShop;
    I.add({ x: rs.counter[0], y: rs.counter[1], z: rs.counter[2], r: 2.0, ...this.counter('shopkeeper') });
    // ---------- the little shop of ลุงกับป้า: the first thing bought there in a day comes with a sweet
    const gs = W.spots.grocery;
    I.add({ x: gs.counter[0], y: gs.counter[1], z: gs.counter[2], r: 1.9, ...this.counter('paa') });
    G.on('bought', (name, title) => {
      if (title !== 'ร้านชำลุงกับป้า') return;
      const n = G.npcs.get('paa'), first = G.state.sweetDay !== G.clock.day, line = first ? 'อะ ลูกอมนี่ป้าแถมให้ กินแล้วมีแรงนะลูก' : pickLine(['ขอบใจนะลูก', 'กินให้อร่อยนะลูก', 'ค่อย ๆ เดินกลับนะ']);
      if (first) { G.state.sweetDay = G.clock.day; this.heal(5); G.player.stamina = 100; G.hud.notify('🍬 ป้าแถม<b>ลูกอม</b> แรงเต็ม เลือด +5', 'money'); }
      if (n) { n.talkT = 3; n.say(line); G.hud.subtitle(n.name, line, 3); }
    });
    // ---------- coop shop
    const coop = W.rooms.get('coop');
    if (coop) I.add({ x: coop.center[0], y: coop.center[1], z: coop.center[2], r: 3.2, dy: 1, label: 'ซื้อของ: สหกรณ์โรงเรียน', when: () => G.clock.minute > 450 && G.clock.minute < 960 && !G.clock.weekend, run: () => this.coopMenu() });
    // ---------- water coolers (free drink)
    for (const [x, y, z] of [[-33.2, 0.25, -2], [64.2, canteen.center[1], -58.6]]) I.add({ x, y, z, r: 1.8, label: 'ดื่มน้ำเย็น (ฟรี)', run: () => {
      G.player.stamina = 100; G.audio.drink(); G.hud.notify('ชื่นใจ! แรงเต็ม 💧');
    } });
    // ---------- the green building's toilet (stepping on the red ring there does the same)
    const wash = W.rooms.get('toiletM');
    I.add({ x: wash.center[0], y: wash.center[1], z: wash.center[2], r: 1.3, dy: 1, label: 'เปลี่ยนชุด / ล้างหน้า', run: () => G.missions.rings.wardrobe() });
    // ---------- nurse
    const nurse = W.rooms.get('nurse');
    // ---------- a bed in the nurse's room: sleep eight hours away
    for (const b of nurse.beds) I.add({ x: b.at[0], y: b.at[1], z: b.at[2], r: 1.15, dy: 1, any: true, priority: 2, label: 'นอนบนเตียง (ข้ามไป 8 ชั่วโมง)',
      when: () => !G.player.seat && !G.conduct.stars && !G.conduct.busy && !G.missions.active, run: () => this.sleep(b) });
    // ---------- the player's own house (user): the bed, until the morning; the wardrobe
    const home = W.spots.home, free = () => !G.player.seat && !G.conduct.stars && !G.conduct.busy && !G.missions.active, night = () => !G.clock.always && (G.clock.minute >= 1080 || G.clock.minute < 330);
    I.add({ x: home.at[0], y: home.at[1], z: home.at[2], r: 1.2, dy: 1, any: true, priority: 2, label: 'นอนถึงเช้า (เซฟ)', when: () => night() && free(), run: () => this.sleep(home, true) });
    I.add({ x: home.at[0], y: home.at[1], z: home.at[2], r: 1.2, dy: 1, any: true, priority: 2, label: 'งีบหลับ (2 ชั่วโมง)', when: () => !night() && free(), run: () => this.sleep(home, false, 120) });
    I.add({ x: home.wardrobe[0], y: home.wardrobe[1], z: home.wardrobe[2], r: 0.95, dy: 1, any: true, priority: 2, label: 'เปลี่ยนชุด', when: () => !G.player.seat, run: () => G.missions.rings.wardrobe({ pos: home.wardrobe, h: 0 }) });
    // ---------- ศาลาพระ: once a day
    for (const ph of [W.spots.phra, W.spots.phra2]) I.add({ x: ph.front[0], y: ph.front[1], z: ph.front[2], r: 1.9, label: 'ไหว้พระ', when: () => !G.conduct.stars && this.prayed !== G.clock.day, run: () => {
      this.prayed = G.clock.day;
      const p = G.player;
      p.yaw = p.heading = ph.h; p.stamina = 100;
      G.state.conduct = Math.min(100, G.state.conduct + 1);
      G.audio.success();
      G.hud.notify('🙏 ไหว้พระแล้ว ใจสงบขึ้น · ความประพฤติ +1');
    } });
    // ---------- the boys behind the toilet beside the gym share their sweets
    const wc = W.rooms.get('backwc');
    I.add({ x: wc.center[0], y: wc.center[1], z: wc.center[2], r: 3.2, label: 'ขอบ๊วยจอมพลัง', when: () => Math.abs(G.clock.minute + G.clock.day * 1440 - (this.plumAt ?? -1e9)) > 30 && !!this.plumFriend(), run: () => {
      const n = this.plumFriend();
      this.plumAt = G.clock.minute + G.clock.day * 1440;
      G.player.stamina = 100;
      G.audio.pickup();
      G.hud.subtitle(n.name, 'เอาไปเม็ดนึง บ๊วยจอมพลัง เปรี้ยวจี๊ด แรงมาเลย!', 3);
      G.hud.notify('ได้<b>บ๊วยจอมพลัง</b> แรงเต็ม');
    } });
    // ---------- bulletin board
    I.add({ x: 44.4, y: 0, z: -9, r: 2, label: 'อ่านป้ายประกาศ', run: () => G.ui.panel(`
      <div class="info-card">📢 <b>เข้าแถวเคารพธงชาติ</b> ทุกวัน 07:45 น. ที่ลานหน้าเสาธง</div>
      <div class="info-card">♻️ <b>ธนาคารขยะ 3R</b> นำขวด/ถุงพลาสติกมาแลกเงินได้ ชิ้นละ 2 บาท</div>
      <div class="info-card">⚽ ชมรมฟุตบอล ซ้อมทุกเย็นหลังเลิกเรียน · 🏀 สนามบาสเปิดช่วงพัก</div>
      <div class="info-card">🍃 <b>ตามหาใบยางทองคำ</b> 20 ใบ ซ่อนอยู่ทั่วโรงเรียน!</div>
      <div class="info-card">🚫 ห้ามขับขี่รถจักรยานยนต์เร็วในบริเวณโรงเรียน · ห้ามออกนอกโรงเรียนในเวลาเรียน</div>`, { title: 'ป้ายประกาศ ม.ป.' }) });
    // ---------- seats (provider: nearest free seat in the room the player is in)
    I.provider((px, py, pz) => {
      const p = G.player;
      if (p.seat) return this.seatActions();
      const room = this.roomAt(p.pos);
      const out = [];
      const ph = G.clock.phase(), sr = G.clock.subjectRoom();
      // outdoors, or in a small room where the class has taken every seat: standing
      const full = room && room.id === sr && room.seats.every((s) => s.taken);
      if (ph.period && (sr === 'field' || sr === 'recycle' || full) && !this.attended.has(G.clock.day + ':' + ph.id) && G.conduct.inClassPlace(p.pos)) {
        out.push({ x: px, y: py, z: pz, r: 5, any: true, priority: 3, label: 'เรียนคาบนี้: ' + G.clock.subject(), run: () => this.attendClass() });
      }
      if (room && room.seats.length) {
        let best = null, bd = 1.3;
        for (const s of room.seats) {
          if (s.taken) continue;
          const d = Math.hypot(s.x - px, s.z - pz);
          if (d < bd && Math.abs(s.y - py) < 0.6) { bd = d; best = s; }
        }
        if (best) out.push({ x: best.x, y: best.y, z: best.z, r: 1.3, any: true, label: room.type === 'canteen' && this.food ? 'นั่งกิน ' + this.food.name : 'นั่ง', run: () => this.sit(best, room) });
      }
      if (this.food && !out.length) out.push({ x: px, y: py, z: pz, r: 5, any: true, priority: -5, label: 'กิน ' + this.food.name + ' (ยืนกิน)', run: () => this.eat(false) });
      return out;
    });
    // ---------- 3R recycling station
    I.add({ x: W.spots.recycle[0], y: 0, z: W.spots.recycle[1], r: 3, label: 'ขายขยะรีไซเคิล', when: () => (G.state.inventory.litter || 0) > 0, run: () => {
      const n = G.state.inventory.litter || 0;
      G.state.inventory.litter = 0;
      G.state.money += n * 2; G.state.stats.litter += n;
      G.state.conduct = Math.min(100, G.state.conduct + Math.min(3, Math.ceil(n / 3)));
      G.audio.cash();
      G.hud.notify(`♻️ ขายขยะ ${n} ชิ้น ได้ ${fmtMoney(n * 2)} · ความประพฤติดีขึ้น`, 'money');
      G.emit('recycled', n);
    } });
    // ---------- the rubbish heap: it is tidy to bring it here, but nobody pays for it
    I.add({ x: W.spots.dump.front[0], y: 0, z: W.spots.dump.front[1], r: 2.6, label: 'ทิ้งขยะลงกอง', when: () => (G.state.inventory.litter || 0) > 0 && !G.missions.active, run: () => {
      const n = G.state.inventory.litter || 0;
      G.state.inventory.litter = 0; G.state.stats.litter += n;
      G.state.conduct = Math.min(100, G.state.conduct + Math.min(3, Math.ceil(n / 3)));
      G.audio.thud(); G.hud.notify(`🗑️ ทิ้งขยะ ${n} ชิ้น · ความประพฤติดีขึ้น <small>(ที่ธนาคารขยะ 3R ขายได้ชิ้นละ 2 บาท)</small>`);
    } });
    // ---------- going home at the gate
    I.add({ x: 66.5, y: 0, z: 80, r: 3, label: 'กลับบ้าน (เซฟ + ข้ามไปวันพรุ่งนี้)', when: () => (G.clock.minute >= 920 || G.clock.minute < 360 || G.clock.weekend) && !G.missions.active, run: () => this.goHome() });

    this.odd = new Oddities(this.scene); this.mage = new Sorcerer(this.scene);
    this.spawnLitter();
    this.spawnLeaves();
    this.buildFlag();
    this.buildFans();
    G.on('newDay', () => { this.spawnLitter(); this.attended.clear(); });
  }

  // At a counter the player talks to whoever is behind it; buying is one of the choices that come
  // up then (user: not two prompts for one person). talk.js
  counter(id) { return { label: 'คุยกับ ' + G.npcs.get(id).name, when: () => this.vendorHere(id), run: () => G.npcs.talkTo(G.npcs.get(id)) }; }
  // what somebody sells just now: [the choice, what it does], or null
  shopOf(n) {
    const W = G.world, near = (at) => Math.hypot(n.pos.x - at[0], n.pos.z - at[2]) < 5, buy = 'ซื้อของ';
    if (n.type === 'seller') return [buy, () => G.arms.shop(n)];
    if (n.def.sells === 'ink') return G.missions.rings.inkOpen() ? ['ดูลายสัก', () => G.missions.rings.tattoo()] : null;
    if (n.def.sells) return ['ซื้อบ๊วยจอมพลัง', () => this.plumMenu(n)];
    if (n.def.market) return ['ซื้อ / ขายของ', () => G.farm.shop(n)];
    if (n.def.spell) return G.missions.active ? null : [this.mage.offer, () => this.mage.touch()];
    if (n.type === 'vendor') { const st = n.stall; return near(st.front) ? [buy, () => this.foodMenu(st.name, st.items.filter((it) => it[1] > 0).map(([a, p]) => [a, p, 25 + p * 0.6]), n)] : null; }
    if (n.type === 'shopkeeper') return near(W.spots.roadShop.counter) ? [buy, () => this.foodMenu('ตามสั่งป้าจิ๊บ', ROAD_SHOP, n)] : null;
    if (n.def.grocer) { const p = G.npcs.get('paa'); return p.present && p.state !== 'fall' ? [buy, () => this.foodMenu('ร้านชำลุงกับป้า', GROCERY, n)] : null; }
    return null;
  }
  vendorHere(id) { const n = G.npcs.get(id); return n && n.present && n.state !== 'fall' && n.pos.distanceTo(G.player.pos) < 5; }
  plumFriend() { return G.npcs.list.find((n) => n.def.day === 'backwc' && n.present && n.state === 'sit' && n.pos.distanceTo(G.player.pos) < 5); }
  roomAt(pos) {
    for (const r of G.world.rooms.values()) if (r.bounds && inRoom(r, pos)) return r;
    return null;
  }

  // ------------------------------------------------------------- food --
  // (from: whoever sells it. They ask again afterwards: something else, or a word?)
  foodMenu(title, items, from = null) {
    G.ui.menu({
      goods: true, title, sub: `เงินของคุณ ${fmtMoney(G.state.money)} · เลือด ${Math.round(G.player.health)}/100`,
      items: items.map(([name, price, heal]) => ({
        label: name, price, desc: heal ? `❤️ เลือด +${Math.round(heal)} <small>(นั่งกิน +${Math.round(heal * SIT_DOWN)})</small>` : 'ของใช้',
        disabled: G.state.money < price,
        onSelect: () => {
          G.state.money -= price;
          G.audio.cash();
          G.state.stats.foodEaten++;
          if (heal) { this.food = { name, heal }; G.hud.notify(`ได้ <b>${name}</b> แล้ว — หาที่นั่งกิน หรือกด E เพื่อยืนกิน`); }
          else G.hud.notify(`ซื้อ ${name} แล้ว`);
          G.emit('bought', name, title);
          if (from) setTimeout(() => { if (!G.ui.modal && G.player.control && from.present && from.pos.distanceTo(G.player.pos) < 4.5) G.talk.offer(from); }, 0);
        }
      }))
    });
  }
  // เอเย่นต์นะโม's sour plums: eaten on the spot, and nothing tires the player for a while
  plumMenu(n) {
    const st = G.state, item = ([label, price, sec, line]) => ({ label, price, desc: `แรงเต็ม วิ่งไม่เหนื่อย ${sec / 60} นาที`, disabled: st.money < price, onSelect: () => {
      if (st.money < price) return;
      st.money -= price; G.audio.cash(); G.audio.eat();
      const p = G.player; p.pep = Math.min(600, Math.max(0, p.pep || 0) + sec); p.stamina = 100;
      n.talkT = 3; n.say(line); G.hud.subtitle(n.name, line, 2.6);
      G.hud.notify(`กิน<b>บ๊วยจอมพลัง</b> วิ่งไม่เหนื่อยอีก ${Math.ceil(p.pep / 60)} นาที`, 'money');
      G.emit('bought', 'บ๊วยจอมพลัง', n.name);
    } });
    G.ui.menu({ goods: true, title: n.name, sub: `เงินของคุณ ${fmtMoney(st.money)} · แผงบ๊วยหลังห้องน้ำ`, items: PLUMS.map(item) });
  }
  coopMenu() {
    const owned = G.state.outfitsOwned;
    const items = COOP.map(([n, p, h]) => [n, p, h]);
    const m = G.ui.menu({
      goods: true, title: 'สหกรณ์โรงเรียน', sub: `เงินของคุณ ${fmtMoney(G.state.money)}`,
      items: [
        ...items.map(([name, price, heal]) => ({ label: name, price, desc: heal ? `❤️ เลือด +${heal}` : 'เครื่องเขียน', disabled: G.state.money < price, onSelect: () => {
          G.state.money -= price; G.audio.cash();
          if (heal) { const got = this.heal(heal); G.audio.drink(); G.hud.notify(`กิน${name} ${got ? `เลือด <b>+${got}</b>` : 'หรอยดี (เลือดเต็มอยู่แล้ว)'}`, 'money'); }
          else { G.state.inventory[name] = (G.state.inventory[name] || 0) + 1; G.hud.notify(`ได้${name}แล้ว`); }
        } })),
        ...OUTFIT_SHOP.map(([id, price, name]) => ({ label: (G.goods ? '' : '👕 ') + name, price: owned.includes(id) ? null : price, right: owned.includes(id) ? 'มีแล้ว' : null, disabled: owned.includes(id) || G.state.money < price,
          desc: 'ปลดล็อกชุดใหม่ — เปลี่ยนชุดได้ที่ห้องน้ำอาคารเขียว', onSelect: () => { G.state.money -= price; owned.push(id); G.audio.cash(); G.hud.notify(`ได้${name}แล้ว`); } }))
      ]
    });
  }
  // food brought to the player: into the hand, or after what they still have there
  hand(f) { if (this.food) this.more.push(f); else this.food = f; }
  // food gives health back; returns how much of it
  heal(n) { const p = G.player, was = Math.round(p.health); p.health = Math.min(100, p.health + n); return Math.round(p.health) - was; }
  eat(sitting) {
    const f = this.food;
    if (!f) return;
    this.food = null;
    const p = G.player;
    const got = this.heal(f.heal * (sitting ? SIT_DOWN : 1)); // (a proper meal at a table does more good)
    p.stamina = 100;
    G.audio.eat();
    if (sitting) p.model.set('eat', true), setTimeout(() => p.model.set('eat', false), 4000);
    G.hud.notify(`${sitting ? 'นั่งกิน' : 'กิน'} <b>${f.name}</b> — หรอยจังหู! 😋 ${got ? `เลือด <b>+${got}</b>` : '<small>เลือดเต็มอยู่แล้ว</small>'}`, 'money');
    if (this.more.length && !this.food) this.food = this.more.shift();
    G.emit('ate', f.name, sitting);
  }

  // ------------------------------------------------------------ seats --
  sit(seat, room) {
    const p = G.player;
    p.sitAt(seat);
    p.room = room;
    if (room.type === 'canteen' && this.food) setTimeout(() => this.eat(true), 400);
    G.emit('sat', seat, room);
  }
  seatActions() {
    const p = G.player, room = p.room, clock = G.clock, ph = clock.phase();
    if (!room) return null;
    const out = [];
    const key = clock.day + ':' + ph.id;
    const sr = clock.subjectRoom();
    const isMyClass = ph.period && sr && (room.id === sr);
    if (isMyClass && !this.attended.has(key)) {
      out.push({ x: p.pos.x, y: p.pos.y, z: p.pos.z, r: 3, any: true, priority: 3, label: `เรียนคาบนี้: ${clock.subject()}`, run: () => this.attendClass() });
    }
    if (room.type === 'library') out.push({ x: p.pos.x, y: p.pos.y, z: p.pos.z, r: 3, any: true, label: 'อ่านหนังสือ (พักผ่อน 20 นาที)', run: () => this.readBook() });
    if (room.type === 'nurse') out.push({ x: p.pos.x, y: p.pos.y, z: p.pos.z, r: 3, any: true, label: 'นอนพัก (1 ชั่วโมง)', run: () => this.rest() });
    out.push({ x: p.pos.x, y: p.pos.y, z: p.pos.z, r: 3, any: true, priority: -2, label: 'ลุกขึ้น', run: () => p.stand() });
    return out;
  }

  async attendClass() {
    const clock = G.clock, ph = clock.phase();
    const subj = clock.subject();
    this.attended.add(clock.day + ':' + ph.id);
    const t = G.npcs.teacherOf(clock.subjectRoom(), subj);
    G.hud.subtitle(t ? t.name : 'ครู', `เอาล่ะ เปิดหนังสือวิชา${subj}... ทำแบบฝึกหัดกันหน่อย`, 3);
    G.player.seatLocked = true;
    const res = await runQuiz({ subject: subj, count: 3, teacher: t ? t.name : 'ครู' });
    G.player.seatLocked = false;
    G.state.grades.attended++;
    const reward = 5 + res.right * 10;
    G.state.money += reward;
    G.state.conduct = Math.min(100, G.state.conduct + 1);
    G.hud.banner(res.right === res.total ? 'เยี่ยมมาก!' : res.right ? 'ผ่าน' : 'ต้องพยายามอีก', `ตอบถูก ${res.right}/${res.total} · คะแนนเก็บ +${fmtMoney(reward)}`, { time: 3 });
    res.right === res.total ? G.audio.success() : G.audio.checkpoint();
    // skip to near the end of the period
    G.hud.fade(true);
    setTimeout(() => {
      if (G.clock.minute < ph.end - 2) G.clock.advance(ph.end - 2 - G.clock.minute);
      G.hud.fade(false);
    }, 900);
    G.emit('attended', subj, res);
  }
  readBook() {
    G.hud.fade(true);
    setTimeout(() => { G.clock.advance(20); G.player.stamina = 100; G.hud.fade(false); G.hud.notify('อ่านหนังสือ "ประวัติเมืองนครศรีธรรมราช" จบไปหนึ่งบท 📖'); }, 800);
  }
  rest() {
    G.hud.fade(true);
    setTimeout(() => { this.sleepFor(60); G.player.health = 100; G.player.stamina = 100; G.hud.fade(false); }, 900);
  }
  // Let `minutes` pass asleep, but nobody sleeps through the morning line-up: on a
  // school day the player is woken at 07:45 and stands in the line. Returns how long
  // they slept.
  sleepFor(minutes) {
    const c = G.clock, left = (465 - c.minute + 1440) % 1440, dow = (c.day + (c.minute > 465 ? 1 : 0)) % 7;
    const woken = left > 0 && left <= minutes && dow < 5, slept = woken ? left : minutes;
    if (c.always && c.minute + slept >= SCHOOL_DAY[1]) { c.toMorning(); return { woken: false, slept }; } // (always day: to the next morning at school)
    c.advance(slept + (woken ? 0.01 : 0)); // (just past 07:45, not a rounding error before it)
    if (woken) {
      const p = G.player, [x, z] = G.world.spots.playerLine;
      if (p.seat) p.stand();
      p.spawn(x, 0.03, z, -Math.PI / 2); // in their place in the line, facing the flag
      G.audio.bell();
      G.hud.subtitle('', 'เสียงออดปลุก! 7 โมง 45 แล้ว ได้เวลาเข้าแถว', 4);
      G.hud.notify(`🔔 ${c.hhmm} น. วัน${c.dayName} ถูกปลุกมาเข้าแถวที่ลานหน้าเสาธง`);
    }
    return { woken, slept };
  }

  // On the nurse's bed (eight hours) or in the player's own (`till`: until half past six): the screen
  // goes dark while the clock runs on (over midnight too, but never past the line-up), then the player
  // gets up beside the same bed.
  sleep(b, till = false, minutes = 480) {
    const p = G.player;
    if (this.asleep) return;
    this.asleep = true;
    p.control = false;
    p.spawn(b.bed[0], b.bed[1], b.bed[2], b.h);
    p.model.set('fall', true); p.down = true;
    G.hud.fade(true);
    setTimeout(() => {
      const c = G.clock, day = c.day;
      if (c.net) { p.model.set('fall', false); p.down = false; p.spawn(b.at[0], b.at[1], b.at[2], b.h + (b.turn ?? Math.PI)); p.health = 100; p.stamina = 100; p.control = true; this.asleep = false; G.hud.fade(false); G.ui.doSave(); G.hud.notify('😴 งีบไปแป๊บเดียว เลือดเต็ม แรงเต็ม <small>(เล่นออนไลน์ เวลาเดินพร้อมกันทุกคน)</small>'); return; }
      const { woken, slept } = this.sleepFor(till ? (390 - c.minute + 1440) % 1440 : minutes);
      p.model.set('fall', false); p.down = false;
      if (!woken) p.spawn(b.at[0], b.at[1], b.at[2], b.h + (b.turn ?? Math.PI));
      p.health = 100; p.stamina = 100;
      p.control = true;
      this.asleep = false; this.late = false;
      G.hud.fade(false);
      if (till) { G.ui.doSave(); this.morning(); }
      else if (!woken) G.hud.notify(`😴 หลับไป ${Math.round(slept / 60)} ชั่วโมง ตอนนี้ ${c.hhmm} น.${c.day !== day ? ' วัน' + c.dayName : ''} · แรงเต็ม เลือดเต็ม`);
    }, 1500);
  }
  morning() { const d = G.clock; if (d.net) return; G.hud.banner(`วัน${d.dayName}`, d.weekend ? 'วันหยุด — โรงเรียนเงียบ ๆ ไปเที่ยวหรือทำภารกิจได้' : 'เช้าวันใหม่ — เข้าแถว 07:45 น. ที่หน้าเสาธง'); }

  // Always day: the hours at school are over, so the next school day begins, with the player
  // where they are. It waits for the end of a mission, a fight in the ring or a chase.
  nextMorning() {
    const p = G.player, c = G.clock;
    this.forced = true; p.control = false;
    G.hud.fade(true);
    setTimeout(() => {
      if (p.seat) p.stand();
      c.toMorning();
      p.health = 100; p.stamina = 100;
      G.ui.doSave();
      G.hud.fade(false);
      p.control = true; this.forced = false;
      G.hud.banner(`วัน${c.dayName}`, 'เช้าวันใหม่ที่ ม.ป. — เพื่อน ๆ มากันครบแล้ว');
    }, 900);
  }

  // ------------------------------------------------------- going home --
  // Home from the gate, or asleep on their feet at two in the morning: they wake up in their own house
  goHome() {
    const p = G.player, b = G.world.spots.home, c = G.clock;
    G.hud.fade(true);
    p.control = false;
    setTimeout(() => {
      if (p.seat) p.stand();
      if (c.always) c.toMorning(); else c.skipTo(c.weekend && c.dow === 5 ? 420 : 410, c.minute >= 390);
      p.spawn(b.at[0], b.at[1], b.at[2], b.h + b.turn);
      p.health = 100; p.stamina = 100; this.late = false;
      G.conduct.clear(false);
      G.ui.doSave();
      G.hud.fade(false);
      p.control = true;
      this.morning();
    }, 1200);
  }

  // ----------------------------------------------------------- litter --
  spawnLitter() {
    for (const l of this.litter) { this.scene.remove(l.mesh); G.interact.remove(l.item); }
    this.litter = [];
    const R = rng(1000 + G.clock.day * 13);
    const geoB = new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8); geoB.rotateZ(Math.PI / 2);
    const mats = [litMat({ color: 0x7fd3ff, transparent: true, opacity: 0.8 }), litMat({ color: 0xe74c3c }), litMat({ color: 0xffffff })];
    const spots = [];
    for (let i = 0; i < 40 && spots.length < 14; i++) {
      const x = R.range(-75, 105), z = R.range(-95, 60);
      if (z > roadZAt(x) - 12) continue;
      const g = G.physics.groundAt(x, z, 0.5);
      if (g > 0.4) continue;
      // avoid inside building footprints
      if (G.world.buildings.some((b) => Math.abs(x - b.x) < b.hx + Math.abs(Math.sin(b.rot)) * b.hz + 1 && Math.abs(z - b.z) < b.hz + 1 + Math.abs(Math.sin(b.rot)) * b.hx)) continue;
      spots.push([x, g, z]);
    }
    spots.forEach(([x, y, z], i) => {
      const mesh = new THREE.Mesh(geoB, mats[i % 3]);
      mesh.position.set(x, y + 0.05, z); mesh.rotation.y = R() * 6;
      mesh.userData.detail = true;
      this.scene.add(mesh);
      const l = { mesh, x, z };
      l.item = G.interact.add({ x, y, z, r: 1.6, any: true, label: 'เก็บขยะ', run: () => {
        this.scene.remove(mesh); G.interact.remove(l.item);
        this.litter.splice(this.litter.indexOf(l), 1);
        G.state.inventory.litter = (G.state.inventory.litter || 0) + 1;
        G.audio.pickup();
        G.hud.notify(`เก็บขยะแล้ว (${G.state.inventory.litter} ชิ้น) — นำไปขายที่ธนาคารขยะ 3R`);
        G.emit('litter', l);
      } });
      this.litter.push(l);
    });
  }

  // ------------------------------------------------- golden leaves ---
  spawnLeaves() {
    const W = G.world;
    const roomPos = (id, dx = 0, dz = 0) => { const r = W.rooms.get(id); return r ? [r.center[0] + dx, r.center[1] + 0.9, r.center[2] + dz] : null; };
    const spots = [
      roomPos('music'), roomPos('library', 2, 1), roomPos('computer'), roomPos('lab', -0.6, -2.1), roomPos('director'),
      roomPos('art'), roomPos('supply'), roomPos('boxing'), roomPos('home-ec'), roomPos('coop'),
      ...[[-51, 20, 0.5], [80.8, 54.6], [76, 64, 0.5], [34, -17.5], [-36, -9, 0.5], [-15, -61.5, 1.6], // outdoors: [x, z, floor above the ground]
        [91, 49.5], [49, -86], [60, 90], [301.3, 59.1, 1.4]].map(([x, z, f = 0]) => [x, G.physics.groundAt(x, z, G.terrain.h(x, z) + f + 0.2, 0.05) + 0.9, z])
    ].filter(Boolean);
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.22); shape.quadraticCurveTo(0.2, 0, 0, 0.26); shape.quadraticCurveTo(-0.2, 0, 0, -0.22);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false });
    const mat = litMat({ color: 0xffd21f, emissive: 0x8a6400, emissiveIntensity: 0.8 });
    const glowMat = new THREE.SpriteMaterial({ map: T.glow('255,220,80'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 });
    spots.slice(0, 20).forEach((p, i) => {
      const id = 'leaf' + i;
      if (G.state.collectibles.includes(id)) return;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(p[0], p[1], p[2]);
      const glow = new THREE.Sprite(glowMat); glow.scale.set(1.2, 1.2, 1); mesh.add(glow);
      mesh.userData.detail = true;
      this.scene.add(mesh);
      this.leaves.push({ id, mesh, p });
    });
  }

  // ------------------------------------------------------------- flag --
  buildFlag() {
    const sp = G.world.spots.flagpole;
    const g = new THREE.PlaneGeometry(1.8, 1.2, 8, 1);
    g.translate(0.95, 0, 0);
    const m = new THREE.Mesh(g, litMat({ map: T.thaiFlag(), side: THREE.DoubleSide }));
    m.position.set(sp[0] + 0.1, 12, sp[2]);
    m.castShadow = true;
    this.scene.add(m);
    this.flag = m;
    this.flagBase = g.attributes.position.array.slice();
    this.flagY = 12;
  }
  flagTargetY() {
    const m = G.clock.minute;
    if (this.flagOverride != null) return this.flagOverride;
    if (m >= 475 && m < 1080) return 12.2;
    return 1.6;
  }

  buildFans() {
    const fans = G.world.fans;
    const blade = new THREE.BoxGeometry(1.1, 0.012, 0.11);
    const g2 = blade.clone(); g2.rotateY(Math.PI * 2 / 3);
    const g3 = blade.clone(); g3.rotateY(-Math.PI * 2 / 3);
    const { mergeGeometries } = THREE_BGU;
    const geo = mergeGeometries([blade, g2, g3]);
    const mesh = new THREE.InstancedMesh(geo, litMat({ color: 0xf1f1f1 }), fans.length);
    mesh.frustumCulled = false;
    this.fanMesh = mesh; this.fanAngle = 0;
    this.scene.add(mesh);
    this.updateFans(0);
  }
  updateFans(dt) {
    const fans = G.world.fans, m = this.fanMesh;
    if (!m) return;
    this.fanAngle += dt * 9;
    const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3();
    const cam = G.camera.position;
    for (let i = 0; i < fans.length; i++) {
      const f = fans[i];
      const near = (f[0] - cam.x) ** 2 + (f[2] - cam.z) ** 2 < 60 * 60;
      q.setFromAxisAngle(UPV, near ? this.fanAngle + i : i);
      pos.set(f[0], f[1], f[2]);
      mat.compose(pos, q, s);
      m.setMatrixAt(i, mat);
    }
    m.instanceMatrix.needsUpdate = true;
  }

  update(dt) {
    const p = G.player;
    // leaves
    for (let i = this.leaves.length - 1; i >= 0; i--) {
      const l = this.leaves[i];
      l.mesh.rotation.y += dt * 2;
      l.mesh.position.y = l.p[1] + Math.sin(G.time * 2 + i) * 0.1;
      const d = Math.hypot(p.pos.x - l.p[0], p.pos.z - l.p[2]);
      if (d < 1.1 && Math.abs(p.pos.y + 1 - l.p[1]) < 1.4) {
        this.scene.remove(l.mesh);
        this.leaves.splice(i, 1);
        G.state.collectibles.push(l.id);
        const n = G.state.collectibles.length;
        G.state.money += 20;
        G.audio.pickup(); G.audio.cash();
        G.hud.notify(`🍃 ใบยางทองคำ ${n}/20 · +฿20`, 'money');
        if (n === 10) { G.state.outfitsOwned.push('house'); G.hud.banner('ครึ่งทางแล้ว!', 'ปลดล็อกชุดคณะสี (เปลี่ยนชุดที่ห้องน้ำ)'); }
        if (n === 20) { G.state.outfitsOwned.push('casual'); G.state.money += 500; G.hud.banner('นักล่าใบยางทองคำ!', 'ครบ 20 ใบ · +฿500 · ปลดล็อกชุดไปรเวท'); }
        saveGame(G.state);
      }
    }
    // flag
    if (this.flag) {
      const ty = this.flagTargetY();
      this.flagY += clamp(ty - this.flagY, -dt * 1.3, dt * 1.3);
      this.flag.position.y = this.flagY;
      const a = this.flag.geometry.attributes.position, b = this.flagBase;
      for (let i = 0; i < a.count; i++) {
        const x = b[i * 3];
        a.array[i * 3 + 2] = Math.sin(x * 3 - G.time * 5) * 0.08 * x;
      }
      a.needsUpdate = true;
      this.flag.rotation.y = -0.6;
    }
    this.updateFans(dt);
    this.odd.update(dt); this.mage.update(dt);
    if (G.clock.over && !this.forced && !this.asleep && p.control && !p.down && !p.dismount && !p.climb && !p.roll && !G.ui.modal && !G.missions.active && !G.conduct.busy && !G.conduct.stars && !G.bout.on) this.nextMorning();
    // the night belongs to the player (user: a house to sleep in): a word at ten o'clock, and only at
    // two in the morning do their eyes fall shut wherever they are
    const m = G.clock.minute, was = this.lastM ?? m; this.lastM = m;
    // always day: a word ten minutes before the next day begins (user)
    if (G.clock.always && was < SCHOOL_DAY[1] - 10 && m >= SCHOOL_DAY[1] - 10 && m < SCHOOL_DAY[1] && !G.clock.weekend) G.hud.notify('🌇 <b>ใกล้ค่ำแล้ว</b> อีก 10 นาทีจะข้ามวันถัดไป', '', 7);
    if (G.clock.net) this.late = false; else if (!G.clock.always && m >= was && m - was < 5) {
      if (was < 1320 && m >= 1320) G.hud.notify('🌙 สี่ทุ่มแล้ว กลับไปนอนที่บ้านได้ <small>(ให้ลุงอูดที่รถสองแถวหน้าโรงเรียนไปส่ง · ไฟฉายอยู่ในโทรศัพท์)</small>', '', 6);
      if (was < 120 && m >= 120) this.late = true;
    } else if (m !== was) this.late = false;
    if (this.late && !this.forced && !this.asleep && p.control && !p.vehicle && !G.ui.modal && !G.missions.active && !G.conduct.busy) {
      this.forced = true; this.late = false;
      G.hud.notify('ตีสองแล้ว ง่วงจนหลับ 😴');
      this.goHome();
      setTimeout(() => { this.forced = false; }, 5000);
    }
  }
}

const UPV = new THREE.Vector3(0, 1, 0);
import * as BGU from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const THREE_BGU = BGU;
