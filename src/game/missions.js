// Mission framework (async scripts driven by per-frame waiters) + the beta's
// story/side missions.
import * as THREE from 'three';
import { litMat } from '../world/builder.js';
import { FONT } from '../world/textures.js';
import { G } from '../core/game.js';
import { fmtMoney, clamp, rng } from '../core/util.js';
import { runQuiz } from './quiz.js';
import { inRoom } from './conduct.js';
import { saveGame } from './state.js';
import { PLAYER_CLASS } from '../entities/npc.js';
import { P as CP } from '../world/campus.js';
import { Vehicle } from '../entities/vehicle.js';

class Abort extends Error { constructor(reason) { super(reason); this.reason = reason; } }

const markerGeo = new THREE.CylinderGeometry(0.85, 0.85, 1.6, 28, 1, true);
markerGeo.translate(0, 0.8, 0);
const markerMat = new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false });
const ringGeo = new THREE.RingGeometry(0.7, 0.95, 32); ringGeo.rotateX(-Math.PI / 2);
const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });

function makeMarker(scene, x, y, z, color = 0xffd21f, scale = 1) {
  const g = new THREE.Group();
  const cyl = new THREE.Mesh(markerGeo, color === 0xffd21f ? markerMat : new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }));
  const ring = new THREE.Mesh(ringGeo, color === 0xffd21f ? ringMat : new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
  ring.position.y = 0.04;
  g.add(cyl, ring);
  // y is a floor height: sit the marker on the ground or floor below it
  g.position.set(x, G.physics ? G.physics.groundAt(x, z, y + 0.6) : y, z);
  g.scale.setScalar(scale);
  g.renderOrder = 5;
  scene.add(g);
  return g;
}

// ไข่โอ้ต's training ring must be found from anywhere on the campus: the track
// is red too, so a white-edged disc, a tall beam of light and a sign above it.
function makeTrainRing(scene, x, y, z) {
  const g = makeMarker(scene, x, y, z, 0xff1a1a, 1.4);
  const flat = (color, opacity, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, fog: false, ...o });
  g.children[0].material = flat(0xff1a1a, 0.5); g.children[1].material = flat(0xffffff, 1);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.72, 32).rotateX(-Math.PI / 2), flat(0xff1a1a, 0.75)); disc.position.y = 0.05;
  const c = document.createElement('canvas'); c.width = 8; c.height = 64;
  let q = c.getContext('2d'); const gr = q.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); q.fillStyle = gr; q.fillRect(0, 0, 8, 64);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 26, 12, 1, true), flat(0xff2a2a, 0.6, { map: new THREE.CanvasTexture(c) })); beam.position.y = 13;
  const s = document.createElement('canvas'); s.width = 512; s.height = 160; q = s.getContext('2d');
  q.fillStyle = '#d81414'; q.strokeStyle = '#fff'; q.lineWidth = 10; q.beginPath(); q.roundRect ? q.roundRect(8, 8, 496, 144, 40) : q.rect(8, 8, 496, 144); q.fill(); q.stroke();
  q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `700 66px ${FONT}`; q.fillText('🏃 ซ้อมวิ่ง', 256, 84);
  const t = new THREE.CanvasTexture(s); t.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); sign.position.y = 2.5; sign.renderOrder = 9;
  g.add(disc, beam, sign);
  g.userData.sign = sign; g.userData.beam = beam;
  return g;
}

const isSchoolDay = (c) => !c.weekend;
const phaseIn = (c, ...ids) => ids.includes(c.phase().id);

// --------------------------------------------------------------- defs ---
export const DEFS = [
  {
    id: 'first_day', title: 'วันแรกที่ ม.ป.', icon: '★', desc: 'เนื้อเรื่องเสริม: วันแรกของนักเรียนใหม่ ม.4/1 (ไม่ทำก็ได้)', where: 'ข้างลุงยามที่ประตูโรงเรียน', whenText: '06:00–14:30 (วันเรียน)', story: true,
    pos: [72.8, 0, 62], when: (c) => isSchoolDay(c) && c.minute >= 360 && c.minute < 870,
    run: tutorial
  },
  {
    id: 'lunch', title: 'ข้าวเที่ยงหรอยจังหู', icon: '🍛', desc: 'พาเพื่อนไปกินข้าวที่โรงอาหาร', where: 'โรงอาหาร', whenText: 'พักเที่ยง 11:50–12:50 (วันเรียน)',
    pos: [-35.5, 0.25, -4], when: (c) => isSchoolDay(c) && c.minute >= 705 && c.minute < 765, reward: 40, run: lunchMission
  },
  {
    id: 'notebook', title: 'สมุดการบ้านหาย', icon: '📒', desc: 'ช่วยครูตาตามหาสมุดการบ้าน', where: 'ห้องวิชาการ (อาคาร 1 ชั้น 2)', whenText: 'ช่วงพัก/ก่อนเรียน/หลังเลิกเรียน',
    pos: null, room: 'academic', when: (c) => isSchoolDay(c) && phaseIn(c, 'morning', 'break', 'lunch', 'after'), reward: 50, run: notebookMission
  },
  {
    id: 'recycle', title: '3R รักษ์โลก', icon: '♻', desc: 'เก็บขยะ 8 ชิ้นไปธนาคารขยะ', where: 'ธนาคารขยะ 3R', whenText: '07:00–18:00',
    pos: [CP.recycle[0], 0.12, CP.recycle[1] - 3], when: (c) => c.minute >= 420 && c.minute < 1080, reward: 60, run: recycleMission
  },
  {
    id: 'snack', title: 'ภารกิจลับ: ขนมร้านป้าจิ๊บ', icon: '🤫', desc: 'แอบออกไปซื้อขนมให้เพื่อนโดยไม่ให้ครูเห็น', where: 'ห้อง ม.4/1', whenText: 'ระหว่างคาบเรียน 2–6',
    pos: null, room: 'm41', when: (c) => isSchoolDay(c) && phaseIn(c, 'p2', 'p3', 'p4', 'p5', 'p6') && c.minute < c.phase().end - 12, reward: 80, run: snackMission
  },
  {
    id: 'penalty', title: 'ดวลจุดโทษกับครูด้วง', icon: '⚽', desc: 'ยิงจุดโทษให้เข้า 3 ใน 5 ลูก', where: 'สนามฟุตบอล', whenText: 'หลังเลิกเรียน / วันหยุด',
    pos: null, when: (c) => (isSchoolDay(c) ? c.minute >= 920 : c.minute >= 480) && c.minute < 1090, reward: 70, run: penaltyMission
  },
  {
    id: 'hoops', title: 'ชู้ตบาสท้าเพื่อน', icon: '🏀', desc: 'ชู้ตลงห่วง 5 ลูกใน 60 วินาที', where: 'แป้นบาส ลานคอนกรีต', whenText: 'พัก / พักเที่ยง / หลังเลิกเรียน',
    pos: [CP.hoopCourt.x - 6.5, 0.05, CP.hoopCourt.z + 1], when: (c) => !c.isSchoolTime() && c.minute > 420 && c.minute < 1100, reward: 100, run: hoopsMission
  },
  {
    id: 'race', title: 'จักรยานรอบลู่', icon: '🚲', desc: 'ปั่นจักรยาน 2 รอบลู่ให้ทันเวลา', where: 'ลู่วิ่งข้างสนาม', whenText: 'หลังเลิกเรียน / วันหยุด',
    pos: [40, 0.05, 27], when: (c) => (isSchoolDay(c) ? c.minute >= 920 : c.minute >= 480) && c.minute < 1100, reward: 80, run: raceMission
  },
  {
    id: 'letter', title: 'จดหมายด่วนถึงลุงยาม', icon: '✉', desc: 'นำจดหมายจากห้องธุรการไปให้ลุงยามให้ทันเวลา', where: 'ห้องธุรการ (อาคารอำนวยการ)', whenText: '08:00–16:00 วันเรียน',
    pos: null, room: 'office', when: (c) => isSchoolDay(c) && c.minute >= 480 && c.minute < 960, reward: 40, run: letterMission
  }
];

// a basic of the open world, no mission needed first: started from the red ring beside ไข่โอ้ต, any number of times
const TRAIN = { id: 'train', title: 'ซ้อมวิ่งกับไข่โอ้ต', training: true, pos: [31, 0, 31.2], from: 330, to: 1200, reward: 0, run: trainRun };
export const MAX_FITNESS = 8;

// ------------------------------------------------------------ manager ---
export class Missions {
  constructor(scene) {
    this.scene = scene;
    this.defs = DEFS;
    this.active = null;
    this.waiters = [];
    this.starts = [];
    this.excuseSet = new Set();
    this.timerT = null;
    this.every = [];
    this.cooldown = 0;
  }

  init() {
    const W = G.world;
    for (const d of this.defs) {
      if (d.room && !d.pos) { const r = W.rooms.get(d.room); if (r) d.pos = [r.center[0], r.center[1], r.center[2]]; }
      if (d.id === 'penalty') { const ps = W.spots.penalty[0]; d.pos = [ps[0] - 2, 0.05, ps[2] + 2]; }
      if (!d.pos) continue;
      if (d.story) d.pos[1] = G.physics.footing(d.pos[0], 0, d.pos[2]);
      const m = makeMarker(this.scene, d.pos[0], d.pos[1], d.pos[2]);
      this.starts.push({ def: d, mesh: m });
    }
    TRAIN.pos[1] = W.spots.coachSeat.y;
    this.trainRing = makeTrainRing(this.scene, ...TRAIN.pos);
    G.npcs.get('eggoat').onTalk = () => (this.canTrain() ? (this.askTrain(), true) : false);
  }

  isDone(id) { return G.state.missions.done.includes(id); }
  available(d) {
    if (d.story && this.isDone(d.id)) return false; // (the story is an extra: nothing waits for it)
    return d.when ? d.when(G.clock) : true;
  }
  excused(type) { return this.excuseSet.has(type); }

  phoneList() {
    const train = { title: '🏃 ' + TRAIN.title, desc: 'วิ่งได้เร็วและนานขึ้นทุกครั้งที่ซ้อมจบ', where: 'วงแดงข้างไข่โอ้ต ริมลู่วิ่ง (มีเสาแสงสีแดง)', when: '05:30–20:00 ทุกวัน', done: false, pos: TRAIN.pos };
    return [train, ...this.defs.filter((d) => !d.story || !this.isDone(d.id)).map((d) => ({
      title: (d.icon ? d.icon + ' ' : '') + d.title, desc: d.desc + (d.reward ? ` · รางวัล ${fmtMoney(d.reward)}` : ''), where: d.where, when: d.whenText,
      done: this.isDone(d.id), pos: d.pos
    }))];
  }

  canTrain() {
    const n = G.npcs.get('eggoat');
    return !this.active && !G.conduct.stars && !G.conduct.busy && n.present && n.state === 'idle' && n.goalKey === 'warmup';
  }
  askTrain() {
    this.trainAsked = true;
    const lv = G.state.fitness || 0;
    G.ui.panel(`<p><b>ไข่โอ้ต:</b> จะซ้อมวิ่งม้าย? วิ่งตามเรารอบสนาม 1 รอบ</p><p style="opacity:.8">${lv >= MAX_FITNESS ? 'ฝีเท้าคุณเต็มขั้นแล้ว วิ่งเล่นได้' : 'ซ้อมจบแล้วจะวิ่งได้เร็วและนานขึ้น'} · ฝีเท้าตอนนี้ ${lv}/${MAX_FITNESS}</p>`, {
      title: 'ซ้อมวิ่ง', name: 'train', buttons: [{ label: 'วิ่ง!', onClick: () => { this.start(TRAIN); } }, { label: 'ไว้ก่อน' }]
    });
  }

  update(dt) {
    this.cooldown -= dt;
    const p = G.player;
    const blips = [];
    for (const s of this.starts) {
      const ok = !this.active && this.available(s.def);
      s.mesh.visible = ok;
      if (!ok) continue;
      s.mesh.children[0].material.opacity = 0.3 + Math.sin(G.time * 3) * 0.08;
      blips.push({ x: s.def.pos[0], y: s.def.pos[1], z: s.def.pos[2], color: this.isDone(s.def.id) ? '#bfa640' : '#ffd21f', icon: s.def.icon });
      const pp = p.vehicle ? p.vehicle.pos : p.pos;
      if (this.cooldown <= 0 && Math.hypot(pp.x - s.def.pos[0], pp.z - s.def.pos[2]) < 1.0 && Math.abs(pp.y - s.def.pos[1]) < 1.2 && !G.conduct.busy && G.conduct.stars === 0 && !p.seat) {
        if (p.vehicle && s.def.id !== 'race') continue;
        this.start(s.def);
      }
    }
    // the red ring: ไข่โอ้ต asks once, and again after the player has stepped out of it
    const can = this.canTrain(), away = Math.hypot(p.pos.x - TRAIN.pos[0], p.pos.z - TRAIN.pos[2]);
    const open = !this.active && G.clock.minute >= TRAIN.from && G.clock.minute < TRAIN.to;
    this.trainRing.visible = open;
    if (open) { // the sign keeps a readable size from far away; the ring breathes
      const k = clamp(away / 14, 0.75, 5); this.trainRing.userData.sign.scale.set(1.5 * k, 0.47 * k, 1); this.trainRing.userData.sign.position.y = 1.9 + 0.55 * k;
      this.trainRing.children[0].material.opacity = 0.4 + Math.sin(G.time * 3) * 0.12;
      this.trainRing.userData.beam.material.opacity = 0.6 * clamp((away - 3) / 12, 0.15, 1);
    }
    if (away > 2.8) this.trainAsked = false;
    if (open) {
      blips.push({ x: TRAIN.pos[0], y: TRAIN.pos[1], z: TRAIN.pos[2], color: '#ff4a4a', icon: '🏃' });
      if (!this.trainAsked && this.cooldown <= 0 && away < 1.35 && Math.abs(p.pos.y - TRAIN.pos[1]) < 1.2 && p.control && !p.vehicle && !p.seat && !G.ui.modal) {
        if (can) this.askTrain();
        else { this.trainAsked = true; G.conduct.stars || G.conduct.busy ? G.hud.subtitle('ไข่โอ้ต', 'ครูตามอยู่นี่! หนีให้พ้นก่อน แล้วค่อยมาซ้อมกันนะ') : G.hud.subtitle('', 'รอไข่โอ้ตกลับมาที่ลู่วิ่งก่อนนะ'); }
      }
    }
    // shops as permanent blips
    blips.push({ x: -50, z: -9, color: '#ff8a3d', icon: '🍛' });
    blips.push({ x: G.world.spots.roadShop.counter[0], z: G.world.spots.roadShop.counter[2], color: '#6fe07a', icon: '฿' });
    blips.push({ x: 70, z: 14, color: '#3aa655', icon: '♻' });
    G.hud.blips = blips;
    if (!this.active) return;
    for (const w of [...this.waiters]) {
      let ok = false;
      try { ok = w.check(); } catch (e) { console.error(e); }
      if (ok) { this.waiters.splice(this.waiters.indexOf(w), 1); w.res(); }
    }
    for (const fn of this.every) fn(dt);
    if (this.timerT != null) {
      this.timerT -= dt;
      G.hud.timer(Math.max(0, this.timerT), this.timerT < 10);
      if (this.timerT <= 0) { this.timerT = null; this.fail('หมดเวลา'); }
    }
  }

  start(def) {
    if (this.active) return;
    const ctx = new Ctx(this, def);
    this.active = { def, ctx };
    G.hud.banner(def.title, def.story || def.training ? '' : 'ภารกิจ', { time: 2.4 });
    G.audio.checkpoint();
    def.run(ctx).then((r) => this.finish(true, r)).catch((e) => {
      if (!(e instanceof Abort)) console.error(e);
      this.finish(false, e && e.reason ? e.reason : 'ภารกิจล้มเหลว');
    });
  }

  fail(reason) {
    if (!this.active) return;
    const a = this.active;
    a.ctx.dead = true; a.ctx.deadReason = reason;
    const ws = this.waiters; this.waiters = [];
    for (const w of ws) w.rej(new Abort(reason));
  }

  finish(ok, r) {
    const a = this.active;
    if (!a) return;
    a.ctx.cleanup();
    this.active = null;
    this.waiters = [];
    this.every = [];
    this.timerT = null;
    this.excuseSet.clear();
    this.cooldown = 4;
    G.hud.timer(null);
    G.hud.objective(null);
    G.hud.objTarget = null;
    if (ok) {
      const res = r || {};
      const money = res.money ?? a.def.reward ?? 0;
      if (money) G.state.money += money;
      if (!a.def.training && !G.state.missions.done.includes(a.def.id)) G.state.missions.done.push(a.def.id);
      G.hud.banner(a.def.training ? 'ซ้อมเสร็จ!' : 'ภารกิจสำเร็จ!', `${res.msg || a.def.title}${money ? `  +${fmtMoney(money)}` : ''}`, { time: 4 });
      G.audio.success();
      G.ui.doSave();
    } else {
      G.hud.banner(a.def.training ? 'เลิกซ้อม' : 'ภารกิจล้มเหลว', r, { fail: true, time: 3.5 });
      G.audio.fail();
    }
  }
}

// ----------------------------------------------------- script context ---
class Ctx {
  constructor(mgr, def) {
    this.m = mgr; this.def = def;
    this.dead = false;
    this.cleanups = [];
    this.markers = [];
    this.scripted = new Set();
  }
  check() { if (this.dead) throw new Abort(this.deadReason || 'ภารกิจล้มเหลว'); }
  waitFor(check) {
    this.check();
    return new Promise((res, rej) => this.m.waiters.push({ check, res, rej }));
  }
  wait(sec) { let t = 0; return this.waitFor(() => (t += G.dtGame) >= sec); }
  until(fn) { return this.waitFor(fn); }
  onCleanup(fn) { this.cleanups.push(fn); }
  cleanup() {
    for (const m of this.markers) this.m.scene.remove(m);
    this.markers = [];
    for (const n of this.scripted) G.npcs.script(n, false);
    this.scripted.clear();
    for (const fn of this.cleanups) { try { fn(); } catch (e) { console.error(e); } }
    G.cutCam = null;
    G.hud.root.classList.remove('cine');
    G.player.control = true;
    G.player.seatLocked = false;
  }
  fail(reason) { this.m.fail(reason); throw new Abort(reason); }

  obj(html) { this.check(); G.hud.objective(html); }
  target(x, y, z) { G.hud.objTarget = x == null ? null : { x, y: G.physics.footing(x, y, z), z }; G.hud.routeT = 0; }
  excuse(...types) { for (const t of types) this.m.excuseSet.add(t); }
  control(on) { G.player.control = on; if (!on) { G.player.vel.x = G.player.vel.z = 0; } }
  timer(sec) { this.m.timerT = sec; }
  stopTimer() { this.m.timerT = null; G.hud.timer(null); }
  every(fn) { this.m.every.push(fn); return () => { const i = this.m.every.indexOf(fn); if (i >= 0) this.m.every.splice(i, 1); }; }
  on(name, fn) { const off = G.on(name, fn); this.cleanups.push(off); return off; }
  event(name, filter = null) {
    let hit = false;
    const off = G.on(name, (...a) => { if (!filter || filter(...a)) hit = true; });
    this.cleanups.push(off);
    return this.waitFor(() => { if (hit) { off(); return true; } return false; });
  }
  marker(x, y, z, color, scale = 0.8) { const mk = makeMarker(this.m.scene, x, y, z, color, scale); this.markers.push(mk); return mk; }
  removeMarker(mk) { this.m.scene.remove(mk); const i = this.markers.indexOf(mk); if (i >= 0) this.markers.splice(i, 1); }

  async go(x, y, z, { r = 1.4, dy = 1.6, marker = true, follow = null } = {}) {
    this.check();
    y = G.physics.footing(x, y, z);
    const mk = marker ? this.marker(x, y, z) : null;
    this.target(x, y, z);
    await this.waitFor(() => {
      const p = G.player, pp = p.vehicle ? p.vehicle.pos : p.pos;
      const tx = follow ? follow.pos.x : x, tz = follow ? follow.pos.z : z, ty = follow ? follow.pos.y : y;
      if (follow) this.target(tx, ty, tz);
      return Math.hypot(pp.x - tx, pp.z - tz) < r && Math.abs(pp.y - ty) < dy;
    });
    if (mk) this.removeMarker(mk);
    this.target(null);
  }

  say(who, text, sec = 3.2) {
    this.check();
    G.hud.subtitle(who, text + ` <span class="skip">${G.touch ? 'แตะจอ' : 'Q'} ▸</span>`, sec + 0.3);
    G.skipDialog = false;
    let t = 0;
    return this.waitFor(() => {
      t += G.dtGame;
      const skip = G.skipDialog || G.input.menuPressed('skip') || G.input.menuPressed('confirm') || (t > 0.4 && G.input.menuPressed('interact'));
      if (skip) { G.skipDialog = false; G.input.consume('interact'); G.input.consume('confirm'); G.hud.subtitle('', '', 0.01); }
      return t >= sec || skip;
    });
  }
  async talk(lines) { for (const [who, text, sec] of lines) await this.say(who, text, sec || Math.max(2.6, text.length * 0.065)); }

  cut(pos, look, snap = true) {
    this.check();
    G.cutCam = { pos, look, snap };
    G.hud.root.classList.add('cine');
  }
  uncut() { G.cutCam = null; G.hud.root.classList.remove('cine'); }

  npc(id) { return G.npcs.get(id); }
  bring(id, x, y, z, h = null, { teleport = false } = {}) {
    const n = this.npc(id);
    if (!n) return null;
    if (n.out) G.npcs.revive(n); // a mission never waits for somebody who was beaten up
    y = G.physics.footing(x, y, z);
    G.npcs.script(n, true);
    this.scripted.add(n);
    n.talkT = 0;
    const far = !n.present || n.pos.distanceTo(new THREE.Vector3(x, y, z)) > 25 || teleport;
    if (far) {
      n.releaseSeat(); n.setPose(null);
      n.appear(x, y, z, h ?? n.heading);
      n.goal = { key: 'script', type: 'spot', x, y, z, h };
      n.goalKey = 'script';
      n.state = 'idle';
      n.targetHeading = h;
    } else {
      G.npcs.walkTo(n, x, y, z, h);
    }
    return n;
  }
  faceEachOther(n) {
    const p = G.player;
    n.targetHeading = Math.atan2(p.pos.x - n.pos.x, p.pos.z - n.pos.z);
    const yaw = Math.atan2(n.pos.x - p.pos.x, n.pos.z - p.pos.z);
    p.yaw = p.heading = yaw; p.pitch = -0.05;
  }
  quiz(subject, count) { this.check(); return runQuiz({ subject, count }); }
}

// ============================================================ MISSIONS ===

async function tutorial(c) {
  const p = G.player, sp = G.world.spots, name = G.state.name;
  c.excuse('late', 'skip', 'escape', 'borrow');
  c.onCleanup(() => { G.activities.flagOverride = null; G.hud.fade(false); }); // (it can be called off half way)
  c.control(false);
  c.cut([62, 22, 128], [40, 2, 20]);
  await c.say('', '<b>โรงเรียนไม้เรียงประชาสรรค์</b> · ต.ไม้เรียง อ.ฉวาง จ.นครศรีธรรมราช', 4.2);
  c.cut([-58, 16, 70], [0, 4, 22]);
  await c.say('', 'โรงเรียนเล็ก ๆ ท่ามกลางสวนยางพารา ใต้เงาเทือกเขาหลวง', 4);
  c.cut([44, 9, -2], [-28, 3, -14]);
  await c.say('', `วันแรกของ <b>${name}</b> นักเรียนย้ายมาใหม่ ชั้น ม.4/1`, 4);
  await c.say('', G.touch
    ? 'จอยซ้าย = เดิน · ลากจอขวา = หันกล้อง · ปุ่มกลางขวา = คุย/ใช้ของ'
    : 'คลิกที่จอเพื่อใช้เมาส์ · <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> เดิน · <kbd>Shift</kbd> วิ่ง · <kbd>E</kbd> คุย/ใช้ของ · <kbd>V</kbd> มุมกล้อง', 5);
  c.uncut();
  c.control(true);
  const guard = c.bring('guard', 69.5, 0, 63.5, Math.PI);
  c.obj('เดินเข้าประตูโรงเรียนไปหา <b>ลุงยาม</b> ที่หน้าประตู');
  await c.go(guard.pos.x, 0, guard.pos.z, { r: 2.8, marker: false, follow: guard });
  c.control(false);
  c.faceEachOther(guard);
  await c.talk([
    ['ลุงยาม', 'อ้าว! เด็กใหม่หรือหู? ยินดีต้อนรับสู่ ม.ป. นะ'],
    [name, 'ครับลุง ผมย้ายมาอยู่ ม.4/1 ครับ'],
    ['ลุงยาม', 'เจ็ดโมงสี่สิบห้าเขาเข้าแถวเคารพธงชาติกันที่ลานหน้าเสาธง'],
    ['ลุงยาม', 'แถว ม.4/1 อยู่แถวที่เจ็ด เดินตามถนนเข้าไป แล้วเลี้ยวซ้ายไปลานปูนกว้าง ๆ นู่น'],
    ['ลุงยาม', 'กลัวหลงก็ดูเส้นสีเหลืองในแผนที่วงกลมเอานะหู']
  ]);
  c.control(true);
  const [lx, lz] = sp.playerLine;
  c.obj('ไปเข้าแถวที่ <b>ลานหน้าเสาธง</b> (แถว ม.4/1)');
  await c.go(lx, 0.03, lz, { r: 1.8 });

  // ---- flag ceremony
  c.control(false);
  p.spawn(lx, 0.03, lz, -Math.PI / 2);
  const late = G.clock.minute >= 500;
  if (!late) {
    if (G.clock.minute < 465) G.clock.advance(465 - G.clock.minute);
    await c.wait(0.3);
    G.audio.bell();
    const [fx, , fz] = sp.flagpole;
    c.cut([lx + 12, 3.2, lz + 7], [fx, 2.5, fz]);
    await c.say('', '07:45 น. — เข้าแถวเคารพธงชาติ', 3);
    G.activities.flagY = 1.6; G.activities.flagOverride = 12.2;
    c.cut([fx + 9, 1.8, fz + 5], [fx, 8, fz]);
    G.audio.anthem && G.audio.anthem();
    await c.say('', '(นักเรียนร่วมร้องเพลงชาติ ขณะธงไตรรงค์ค่อย ๆ ขึ้นสู่ยอดเสา)', 8);
    G.activities.flagOverride = null;
    G.activities.flagY = 12.2;
    c.cut([fx + 14, 2.2, fz - 3], [fx + 3, 1.7, fz]);
    await c.talk([
      ['ผอ.แอ๊ด', 'สวัสดีนักเรียนทุกคน'],
      ['ผอ.แอ๊ด', `วันนี้เรามีเพื่อนใหม่ย้ายมาอยู่ ม.4/1 ชื่อ ${name} ฝากทุกคนช่วยกันดูแลด้วยนะ`],
      ['ผอ.แอ๊ด', 'ขอให้ยึดคติพจน์ของเรา "รักสถาบัน ยึดมั่นคุณธรรม นำวิชาการ ประสานชุมชน"'],
      ['ครูออย', 'และจำไว้! ห้ามโดดเรียน ห้ามขับรถเร็วในโรงเรียน ห้ามทะเลาะวิวาท ครูเห็นมีโทษทุกราย!']
    ]);
    G.hud.fade(true);
    await c.wait(0.8);
    if (G.clock.minute < 500) G.clock.advance(500 - G.clock.minute);
    c.uncut();
    G.hud.fade(false);
    G.audio.bell();
  }
  c.control(true);
  const room = G.world.rooms.get('m41');
  c.obj('ไปห้องเรียน <b>ม.4/1</b> · อาคาร 1 (ตึกเขียว) ชั้น 1 · อยู่ถัดจากห้องสมุด');
  await c.go(room.center[0], room.center[1], room.center[2], { r: 3.4, dy: 1.2, marker: false });
  const seat = G.npcs.playerSeat();
  if (seat.taken && seat.taken !== 'player' && seat.taken.releaseSeat) { const n = seat.taken; n.releaseSeat(); n.state = 'idle'; n.goalKey = ''; }
  c.obj('นั่งที่โต๊ะของคุณ (วงสีเหลือง)');
  await c.go(seat.x, seat.y, seat.z, { r: 0.8, dy: 1 });
  p.sitAt(seat); p.room = room; p.seatLocked = true;
  c.control(false);
  const t = room.teacher;
  const t0 = c.bring('t0', t.x, t.y, t.z, t.h);
  await c.wait(1.5);
  await c.talk([
    ['ครูตา', 'สวัสดีค่ะนักเรียน ครูชื่อครูตา เป็นครูประจำชั้น ม.4/1 สอนเคมีจ้ะ'],
    ['ครูตา', `ยินดีต้อนรับ${name}นะ ลองตอบคำถามเกี่ยวกับโรงเรียนของเราดูหน่อย`]
  ]);
  const res = await c.quiz('โรงเรียน', 3);
  await c.say('ครูตา', res.right >= 2 ? 'เก่งมาก! รู้จักโรงเรียนเราดีแล้วนะ' : 'ไม่เป็นไรจ้ะ อยู่ไปเดี๋ยวก็รู้จักโรงเรียนเราเอง', 3);
  await c.talk([
    ['ครูตา', 'ดูตารางเรียนกับภารกิจได้ในโทรศัพท์นะ' + (G.touch ? ' (ปุ่ม 📱)' : ' (กด T)')],
    ['ครูตา', 'นั่งที่โต๊ะแล้วกด E ตอนคาบเรียนเพื่อเข้าเรียน ได้คะแนนเก็บด้วย'],
    ['ครูตา', 'พักเที่ยงไปกินข้าวที่โรงอาหารนะ ข้าวแกงปักษ์ใต้หรอยจังหู'],
    ['ครูตา', 'ว่าง ๆ ก็เดินเล่นได้ตามสบาย จุดสีเหลืองบนแผนที่คือคนที่มีเรื่องให้ช่วย']
  ]);
  G.activities.attended.add(G.clock.day + ':' + G.clock.phase().id);
  G.state.tutorialDone = true;
  return { money: 100 + res.right * 10, msg: 'ยินดีต้อนรับสู่ ม.ป.!' };
}

async function lunchMission(c) {
  const p = G.player;
  const friend = c.bring('s6_0', -36.5, 0.25, -5.5, -Math.PI / 2);
  friend.name = friend.def.name;
  c.control(false);
  c.faceEachOther(friend);
  await c.talk([
    [friend.name, 'หิวจังหู! ตังค์หมดพอดีเลย เลี้ยงข้าวหน่อยได้ม้าย?'],
    [G.state.name, 'ได้เลย วันนี้เลี้ยงเอง'],
    [friend.name, 'ขอข้าวแกงไตปลาจานนึง กับชาเย็นนะ หรอยนัก!']
  ]);
  c.control(true);
  const stalls = G.world.rooms.get('canteen').stalls;
  const st0 = stalls[0], st4 = stalls[4];
  c.obj('ซื้อ <b>ข้าวแกงไตปลา</b> ที่ร้านข้าวแกงปักษ์ใต้');
  c.target(st0.front[0], st0.front[1], st0.front[2]);
  const follow = c.every(() => {
    if (friend.state === 'walk' || friend.state === 'wait') return;
    if (friend.pos.distanceTo(p.pos) > 3.5) G.npcs.walkTo(friend, p.pos.x - Math.sin(p.heading) * 1.2, p.pos.y, p.pos.z - Math.cos(p.heading) * 1.2);
  });
  await c.event('bought', (name) => name === 'ข้าวแกงไตปลา');
  G.activities.food = null; // carried for the friend
  c.obj('ซื้อ <b>ชาเย็น</b> ที่ร้านน้ำปั่น-น้ำหวาน');
  c.target(st4.front[0], st4.front[1], st4.front[2]);
  await c.event('bought', (name) => name === 'ชาเย็น');
  G.activities.food = null;
  c.obj('ซื้ออาหารของตัวเองสักอย่าง แล้ว<b>นั่งกินที่โต๊ะ</b>');
  c.target(null);
  await c.event('ate', (name, sitting) => sitting);
  follow();
  // friend sits next to the player
  const canteen = G.world.rooms.get('canteen');
  let best = null, bd = 9;
  for (const s of canteen.seats) { if (s.taken) continue; const d = Math.hypot(s.x - p.pos.x, s.z - p.pos.z); if (d < bd) { bd = d; best = s; } }
  if (best) { friend.releaseSeat(); friend.pos.set(best.x, best.y, best.z); best.taken = friend; friend.seat = best; friend.heading = best.h; friend.setPose('eat'); friend.state = 'sit'; }
  await c.talk([
    [friend.name, 'หรอยจังหู! ขอบใจมากนะเพื่อน'],
    [friend.name, 'ต่อไปมีไหรให้ช่วยบอกได้เลย เราเป็นเพื่อนกันแล้ว'],
    [friend.name, 'อ้อ ได้ยินว่ามีใบยางทองคำซ่อนอยู่ในโรงเรียนด้วยนะ ลองหาดูสิ']
  ]);
  return { msg: `ได้เพื่อนสนิท: ${friend.name}` };
}

async function notebookMission(c) {
  const r = G.world.rooms.get('academic');
  const t0 = c.bring('t0', r.center[0] + 1, r.center[1], r.center[2], null);
  c.control(false);
  c.faceEachOther(t0);
  await c.talk([
    ['ครูตา', 'อ้าว มาพอดีเลย ครูทำสมุดการบ้านของ ม.4/1 หายไปเล่มนึง'],
    ['ครูตา', 'จำได้ว่าวางไว้แถว ๆ ศาลา ห้องสมุด หรือไม่ก็โรงอาหาร'],
    ['ครูตา', 'ช่วยไปหามาให้ครูหน่อยได้ไหม ก่อนเข้าคาบหน้านะ']
  ]);
  c.control(true);
  // on the table in front of a seat
  const onTable = (room, i, top) => { const r = G.world.rooms.get(room), st = r.seats[i] || r.seats[0]; return [st.x + Math.sin(st.h) * 0.65, st.y + top, st.z + Math.cos(st.h) * 0.65]; };
  const spots = [
    { name: 'ศาลา', p: [G.world.spots.sala[0], G.world.spots.sala[1] + 0.77, G.world.spots.sala[2] - 1.5] },
    { name: 'ห้องสมุด', p: onTable('library', 2, 0.79) },
    { name: 'โรงอาหาร', p: onTable('canteen', 6, 0.75) }
  ];
  const pick = spots[Math.floor(Math.random() * spots.length)];
  const nb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.2), litMat({ color: 0x2f62d0, emissive: 0x112244 }));
  nb.position.set(...pick.p);
  G.activities.scene.add(nb);
  c.onCleanup(() => G.activities.scene.remove(nb));
  c.timer(150);
  c.obj('ตามหาสมุดการบ้าน: แถว <b>ศาลา</b>, <b>ห้องสมุด</b> หรือ <b>โรงอาหาร</b>');
  for (const s of spots) { const mk = c.marker(s.p[0], s.p[1] - 0.9, s.p[2], 0x7ed957, 1.6); s.mk = mk; }
  let found = false;
  const item = G.interact.add({ x: pick.p[0], y: pick.p[1] - 0.9, z: pick.p[2], r: 2, any: true, label: 'หยิบสมุดการบ้าน', run: () => { found = true; } });
  c.onCleanup(() => G.interact.remove(item));
  c.every(() => {
    for (const s of spots) {
      if (s.mk && s !== pick && Math.hypot(G.player.pos.x - s.p[0], G.player.pos.z - s.p[2]) < 3) {
        c.removeMarker(s.mk); s.mk = null; G.hud.notify(`ไม่มีที่${s.name}... ลองที่อื่น`, 'bad', 2.5);
      }
    }
  });
  await c.until(() => found);
  G.activities.scene.remove(nb);
  G.audio.pickup();
  for (const s of spots) if (s.mk) c.removeMarker(s.mk);
  c.obj('นำสมุดไปคืน <b>ครูตา</b> ที่ห้องวิชาการ');
  await c.go(t0.pos.x, t0.pos.y, t0.pos.z, { r: 2.2, marker: false, follow: t0 });
  c.stopTimer();
  c.faceEachOther(t0);
  await c.say('ครูตา', `เจอที่${pick.name}หรือ! ขอบใจมากนะ เป็นเด็กดีจริง ๆ`, 3);
  G.state.conduct = Math.min(100, G.state.conduct + 2);
  return { msg: 'ครูประทับใจ +2 ความประพฤติ' };
}

async function recycleMission(c) {
  const t = c.bring('t8', CP.recycle[0] + 2, 0.12, CP.recycle[1] - 2.7, Math.PI);
  c.control(false);
  c.faceEachOther(t);
  await c.talk([
    ['ครูธร', 'มาช่วยครูหน่อย! ช่วงนี้ขยะเยอะเหลือเกิน'],
    ['ครูธร', 'เก็บขวด ถุง ขยะรอบโรงเรียนมาให้ได้ 8 ชิ้น แล้วเอามาที่ธนาคารขยะนะ'],
    ['ครูธร', 'Reduce Reuse Recycle — 3R รักษ์โลก!']
  ]);
  c.control(true);
  if (G.activities.litter.length < 10) G.activities.spawnLitter();
  let n = 0;
  c.on('litter', () => { n++; if (n < 8) G.hud.objective(`เก็บขยะรอบโรงเรียน <b>${n}/8</b> ชิ้น`); });
  c.obj('เก็บขยะรอบโรงเรียน <b>0/8</b> ชิ้น (ขวดน้ำ/ถุงพลาสติกบนพื้น)');
  c.timer(240);
  // highlight litter on the radar
  const blipOff = c.every(() => { for (const l of G.activities.litter) G.hud.blips.push({ x: l.x, z: l.z, color: '#7fd3ff', icon: '•' }); });
  await c.until(() => n >= 8);
  blipOff();
  c.obj('นำขยะไปส่งที่ <b>ธนาคารขยะ 3R</b>');
  await c.go(CP.recycle[0], 0.12, CP.recycle[1], { r: 2.5 });
  c.stopTimer();
  const k = G.state.inventory.litter || 0;
  G.state.inventory.litter = 0; G.state.stats.litter += k; G.state.money += k * 2;
  G.state.conduct = Math.min(100, G.state.conduct + 3);
  await c.say('ครูธร', 'เยี่ยมมาก! โรงเรียนเราสะอาดขึ้นเยอะเลย', 3);
  return { msg: `ส่งขยะ ${k} ชิ้น · +3 ความประพฤติ` };
}

async function snackMission(c) {
  const room = G.world.rooms.get('m41');
  const friend = G.npcs.list.find((n) => n.def.cls === PLAYER_CLASS && n.def.look.female) || c.npc('s6_1');
  c.bring(friend.id, room.center[0] + 1, room.center[1], room.center[2] + 1, null);
  c.control(false);
  c.faceEachOther(friend);
  await c.talk([
    [friend.name, 'ชู่ว์... ครูยังไม่เข้าห้องเลย'],
    [friend.name, 'แอบไปซื้อขนมร้านป้าจิ๊บหน้าโรงเรียนให้หน่อย ซื้อมา 2 อย่างนะ เดี๋ยวให้ค่าขนม'],
    [friend.name, 'ระวังอย่าให้ครูหรือลุงยามเห็นล่ะ! ลุงยามชอบหันมองไปมา'],
    [friend.name, 'จุดสีฟ้าบนแผนที่คือครู หลบให้พ้นสายตา แล้วย่อตัวเดินจะเห็นยากกว่า']
  ]);
  c.control(true);
  const ph = G.clock.phase();
  c.timer(Math.min(200, (ph.end - G.clock.minute - 2) / G.clock.scale));
  c.excuse('skip', 'escape');
  let seenT = 0;
  c.every((dt) => {
    const pos = G.player.pos;
    if (inRoom(room, pos)) return;
    const w = G.npcs.witnesses(pos.x, pos.y, pos.z, G.player.crouching ? 14 : 22);
    if (w.length) {
      seenT += dt;
      if (seenT > 0.6) { w[0].say('นี่! ออกมาทำไหรตอนคาบเรียน!'); c.m.fail(`${w[0].name} เห็นคุณ!`); }
    } else seenT = Math.max(0, seenT - dt);
  });
  const rs = G.world.spots.roadShop;
  c.obj('แอบออกไปซื้อขนม <b>2 อย่าง</b> ที่ <b>ร้านตามสั่งป้าจิ๊บ</b> หน้าโรงเรียน');
  c.target(rs.counter[0], rs.counter[1], rs.counter[2]);
  let bought = 0;
  c.on('bought', (name, title) => { if (title.includes('ป้าจิ๊บ')) { bought++; G.activities.food = null; G.hud.objective(`ซื้อขนม <b>${bought}/2</b> อย่าง`); } });
  await c.until(() => bought >= 2);
  c.obj('กลับห้อง <b>ม.4/1</b> โดยไม่ให้ใครเห็น');
  await c.go(room.center[0], room.center[1], room.center[2], { r: 3.2, dy: 1.2, marker: false });
  c.stopTimer();
  await c.say(friend.name, 'สุดยอด! ไม่มีใครเห็นเลยหรือ? ขนมร้านนี้หรอยจังหู นี่ค่าขนม', 3.2);
  return {};
}

async function penaltyMission(c) {
  const sp = G.world.spots, sports = G.sports, ball = sports.football;
  const g = sp.goals[0], ps = sp.penalty[0];
  const rot = CP.track.rot, ca = Math.cos(rot), sa = Math.sin(rot);
  // goal-local frame: x along pitch, z across the mouth
  const toW = (lx, lz) => [g[0] + lx * ca + lz * sa, g[2] - lx * sa + lz * ca];
  const [kx, kz] = toW(-0.6, 0);
  const keeper = c.bring('t5', kx, 0.05, kz, -Math.PI / 2 - rot);
  c.control(false);
  c.faceEachOther(keeper);
  await c.talk([
    ['ครูด้วง', 'อยากดวลจุดโทษกับครูหรือ? ครูเคยเป็นผู้รักษาประตูทีมอำเภอนะ!'],
    ['ครูด้วง', 'ยิง 5 ลูก เข้า 3 ลูกครูยอมแพ้ เงยกล้องขึ้นถ้าอยากเตะโด่ง เอาเลย!']
  ]);
  c.control(true);
  keeper.appear(kx, 0.05, kz, -Math.PI / 2 - rot);
  keeper.targetHeading = Math.atan2(ps[0] - kx, ps[2] - kz);
  let goals = 0, shot = 0;
  let kz0 = 0;
  c.every((dt) => {
    // keeper tracks the ball across the mouth
    const dx = ball.pos.x - g[0], dz = ball.pos.z - g[2];
    const lx = dx * ca - dz * sa, lz = dx * sa + dz * ca;
    let want = clamp(lz * 0.6, -2.2, 2.2);
    if (Math.hypot(ball.vel.x, ball.vel.z) > 3 && lx < -0.5) {
      const vlx = ball.vel.x * ca - ball.vel.z * sa, vlz = ball.vel.x * sa + ball.vel.z * ca;
      if (vlx > 0.5) { const t = -lx / vlx; want = clamp(lz + vlz * t, -2.3, 2.3) * (keeper.guess ?? 0.75); }
    }
    kz0 += clamp(want - kz0, -4.2 * dt, 4.2 * dt);
    const [x, z] = toW(-0.6, kz0);
    keeper.pos.set(x, G.physics.footing(x, 0, z), z);
    keeper.model.set('cheer', Math.hypot(ball.vel.x, ball.vel.z) > 4);
    // save
    const bx = ball.pos.x - x, bz = ball.pos.z - z;
    if (Math.hypot(bx, bz) < 0.75 && ball.pos.y - keeper.pos.y < 2.0 && ball.vel.length() > 2) {
      const vlx = ball.vel.x * ca - ball.vel.z * sa;
      if (vlx > 0) { ball.vel.x *= -0.4; ball.vel.z *= -0.4; ball.vel.y = 2; G.audio.thud(); keeper.say('เซฟ!'); }
    }
  });
  for (shot = 0; shot < 5; shot++) {
    ball.pos.set(ps[0], G.physics.footing(ps[0], 0, ps[2]) + 0.11, ps[2]); ball.vel.set(0, 0, 0);
    keeper.guess = 0.45 + Math.random() * 0.6;
    c.obj(`ลูกที่ <b>${shot + 1}/5</b> · เข้าแล้ว <b>${goals}</b> ลูก (ต้องเข้า 3)`);
    c.target(ps[0], 0, ps[2]);
    await c.event('kick');
    let scored = false;
    const off = G.on('goal', (i) => { if (i === 0) scored = true; });
    await c.wait(2.6);
    off();
    if (scored) { goals++; keeper.say(['โอ๊ย! แรงจริง', 'ยิงดีมาก!', 'ไม่ทันเลย!'][goals % 3]); }
    else G.hud.notify('ไม่เข้า!', 'bad', 1.5);
    if (goals >= 3) break;
    if (goals + (4 - shot) < 3) break;
  }
  c.target(null);
  const fc = sp.fieldCenter;
  ball.pos.set(fc[0], G.physics.footing(fc[0], 0, fc[2]) + 0.3, fc[2]); ball.vel.set(0, 0, 0);
  if (goals < 3) c.fail(`ยิงเข้า ${goals} ลูก — ครูด้วงชนะ!`);
  await c.say('ครูด้วง', 'ครูยอมแล้ว! มาลงทีมฟุตบอลโรงเรียนไหม?', 3);
  return { msg: `ยิงเข้า ${goals} ลูก` };
}

async function hoopsMission(c) {
  const sports = G.sports, b = sports.basket;
  const friend = c.bring('s6_2', CP.hoopCourt.x - 7.5, 0.05, CP.hoopCourt.z + 2, Math.PI / 2);
  c.control(false);
  c.faceEachOther(friend);
  await c.talk([
    [friend.name, 'มาท้ากันม้าย? ชู้ตลง 5 ลูกใน 60 วิ'],
    [friend.name, 'ถ้าทำได้ เดี๋ยวให้ร้อยนึงเลย!']
  ]);
  c.control(true);
  sports.pickBasket();
  let n = 0;
  c.on('hoop', () => { n++; G.hud.objective(`ชู้ตลงห่วง <b>${n}/5</b>`); });
  c.obj('ชู้ตลงห่วง <b>0/5</b> (ลูกเด้งกลับมาให้อัตโนมัติ)');
  c.timer(60);
  let shotT = 0;
  c.every((dt) => {
    if (!b.held) { shotT += dt; if (shotT > 2.4) { shotT = 0; b.held = true; G.audio.bounce(); } }
    else shotT = 0;
  });
  await c.until(() => n >= 5);
  c.stopTimer();
  b.held = false;
  await c.say(friend.name, 'โห! มือฉมังจริง ยอมแล้ว ๆ', 2.8);
  return {};
}

async function raceMission(c) {
  const sp = G.world.spots;
  // a bicycle waiting at the start
  let bike = G.vehicles.list.find((v) => v.kind === 'bicycle' && !v.driver && Math.hypot(v.pos.x - 41.5, v.pos.z - 28) < 6);
  if (!bike) { bike = G.vehicles.add(new Vehicle('bicycle', '#ffd21f', 41.5, 28.5, Math.PI / 2)); bike.raceBike = true; }
  c.obj('ขึ้น<b>จักรยาน</b>ข้าง ๆ (กด <b>F</b>)');
  c.target(bike.pos.x, 0, bike.pos.z);
  c.excuse('borrow'); // (before getting on: the mission asks for it)
  await c.until(() => G.player.vehicle && G.player.vehicle.kind === 'bicycle');
  const nav = G.world.nav;
  const ring = [];
  for (let i = 0; i < 12; i += 2) { const nd = nav.nodes[nav.id('track' + i)]; ring.push([nd.x, nd.z]); }
  // start from the checkpoint nearest to the player
  let si = 0, bd = Infinity;
  ring.forEach(([x, z], i) => { const d = Math.hypot(x - G.player.pos.x, z - G.player.pos.z); if (d < bd) { bd = d; si = i; } });
  const order = [];
  for (let lap = 0; lap < 2; lap++) for (let k = 1; k <= ring.length; k++) order.push(ring[(si + k) % ring.length]);
  for (let i = 3; i > 0; i--) { G.hud.banner(String(i), '', { time: 0.8 }); G.audio.countdown(false); await c.wait(1); }
  G.hud.banner('ไป!', '', { time: 0.8 }); G.audio.countdown(true);
  c.timer(78);
  const t0 = G.time;
  for (let i = 0; i < order.length; i++) {
    const [x, z] = order[i];
    c.obj(`ปั่นผ่านจุดเช็คพอยต์ <b>${i + 1}/${order.length}</b> · รอบ ${i < ring.length ? 1 : 2}/2`);
    await c.go(x, 0, z, { r: 4, dy: 3 });
    G.audio.checkpoint();
    if (!G.player.vehicle) c.fail('ลงจากจักรยาน');
  }
  c.stopTimer();
  const time = G.time - t0;
  const best = G.state.missions.best.race;
  if (!best || time < best) G.state.missions.best.race = time;
  return { msg: `เวลา ${time.toFixed(1)} วินาที${best && time < best ? ' · สถิติใหม่!' : ''}` };
}

async function trainRun(c) {
  const coach = c.npc('eggoat'), nav = G.world.nav, [sx, sy, sz] = TRAIN.pos;
  c.excuse('skip', 'escape');
  G.npcs.script(coach, true); c.scripted.add(coach);
  c.control(false);
  c.faceEachOther(coach);
  await c.talk([['ไข่โอ้ต', 'ดีเลย! วิ่งตามเรามา อย่าใส่หมดตั้งแต่แรก เก็บแรงไว้ด้วย']]);
  for (let i = 3; i > 0; i--) { G.hud.banner(String(i), '', { time: 0.8 }); G.audio.countdown(false); await c.wait(1); }
  G.hud.banner('ไป!', '', { time: 0.8 }); G.audio.countdown(true);
  c.control(true);
  const ring = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0];
  coach.goal = { key: 'train', type: 'patrol', route: ring.map((i) => 'track' + i), run: true, sp: 4.3 };
  coach.goalKey = 'train'; coach.patrolI = 0;
  G.npcs.requestPath(coach);
  c.every(() => { if (G.player.vehicle) c.m.fail('ต้องวิ่งเอง ห้ามใช้รถ'); });
  c.timer(110);
  const t0 = G.time, way = [1, 3, 5, 6, 8, 10, 0].map((i) => { const q = nav.nodes[nav.id('track' + i)]; return [q.x, q.y, q.z]; });
  way.push([sx, sy, sz]);
  for (let i = 0; i < way.length; i++) {
    c.obj(`วิ่งตามลู่ให้ครบ 1 รอบ · จุดที่ <b>${i + 1}/${way.length}</b>`);
    await c.go(...way[i], { r: i === way.length - 1 ? 2.2 : 4.5, dy: 3 });
    G.audio.checkpoint();
  }
  c.stopTimer();
  const s = G.state, time = G.time - t0, best = s.missions.best.train, up = (s.fitness || 0) < MAX_FITNESS;
  if (!best || time < best) s.missions.best.train = time;
  if (up) s.fitness = (s.fitness || 0) + 1;
  G.player.stamina = 100;
  return { msg: `${time.toFixed(1)} วินาที · ${up ? `วิ่งเร็วและนานขึ้น! ฝีเท้า ${s.fitness}/${MAX_FITNESS}` : 'ฝีเท้าเต็มขั้นแล้ว'}` };
}

async function letterMission(c) {
  const r = G.world.rooms.get('office');
  c.control(false);
  await c.talk([
    ['ครูแจง', 'น้อง ๆ ช่วยเอาจดหมายด่วนนี้ไปให้ลุงยามที่หน้าประตูหน่อย'],
    ['ครูแจง', 'บุรุษไปรษณีย์รออยู่ ต้องถึงภายใน 60 วินาทีนะ!']
  ]);
  c.control(true);
  const guard = c.bring('guard', 69.5, 0, 63.5, Math.PI);
  c.timer(60);
  c.obj('วิ่งเอาจดหมายไปให้ <b>ลุงยาม</b> ที่ประตูโรงเรียน' + (G.touch ? '' : ' (กด <kbd>Shift</kbd> ค้าง)'));
  await c.go(guard.pos.x, 0, guard.pos.z, { r: 2.6, follow: guard, marker: false });
  c.stopTimer();
  c.faceEachOther(guard);
  await c.say('ลุงยาม', 'ทันพอดีเลยหู! ขอบใจมาก', 2.6);
  return {};
}
