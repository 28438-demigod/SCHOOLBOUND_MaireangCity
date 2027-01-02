// Several players (online.js): what has no driver stands where somebody has left, pushed or wrecked it, for everybody (user). Whoever
// did it tells the others, several times a second as long as it moves, and once more when it has come to rest; the server keeps the last
// word about each vehicle, for those who come in later. And the seats beside a driver (user: ซ้อนรถ). On the web none of this runs.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { angleDiff, dampAngle } from '../core/util.js';
import { calm, settle, place } from '../entities/chassis.js';
import { leap } from '../entities/roll.js';

const EVERY = 0.15, DENTS = 0.3, HOLD = 1.5; // seconds: between two words about one that moves; about one that only took a knock; without a word, and it is taken to be at rest
const UP = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3();
const INSIDE = -1, WHEELS = 0, TIPPED = 1, LEFT = 2, RIGHT = 3; // how it lies (INSIDE: somebody drives it: nothing about where it is)
// who finds room beside the driver (user: none on a motorbike, one in a car or a small pickup, three in what the army drives and in กระบะสี่ประตู, six in ฟอร์จูนเนอร์)
const ROOM = { jeep: 3, army: 3, fourdoor: 3, fortuner: 6 };
const BACK = { jeep: [[0.42, 0.2], [0.42, -0.7], [-0.42, -0.7]], army: [[0.45, 2.1], [0.6, -0.4], [-0.6, -0.4]], fourdoor: [[0.4, 0.4], [0.4, -0.42], [-0.4, -0.42]], fortuner: [[0.4, 0.3], [0.45, -0.55], [-0.45, -0.55], [0, -0.55], [0.36, -1.3], [-0.36, -1.3]] };
export const room = (v) => (v.spec.car ? ROOM[v.kind] || 1 : 0);

export class Fleet {
  constructor(on) {
    this.on = on; this.list = G.vehicles.list.filter((v) => +v.id.slice(3) <= on.own); this.byId = new Map();
    for (const v of this.list) { this.byId.set(+v.id.slice(3), v); v.stir = false; v.saidT = -99; v.goal = null; v.word = null; }
  }
  // is it for this device to put it back in its place, to mend it?
  leads(v) { const f = this.on.folk; return v.rider ? !v.ghost : f.hosting; }
  // nobody within `far` metres of (x, z)
  lonely(x, z, far) { const p = G.player.pos; return Math.hypot(p.x - x, p.z - z) > far && !this.on.folk.near({ x, z }, far); }

  // ---- told to the others
  word(v, lay, going) {
    const T = v.tum || v.tip, q = T ? T.q : v.group.quaternion, c = v1.copy(UP).applyQuaternion(q).multiplyScalar(v.spec.com), at = T ? T.p : v.group.position, d = v.struck || [0, 0, 0, 0], k = T ? 0 : 1;
    v.struck = null;
    return [v.pos.x, v.pos.y, v.pos.z, v.heading, q.x, q.y, q.z, q.w, at.x + c.x * k, at.y + c.y * k, at.z + c.z * k, lay, v.cond, v.broken ? 1 : 0, v.fuse == null ? -1 : Math.max(0, v.fuse), going ? 1 : 0, d[0], d[1], d[2], d[3]];
  }
  tell() {
    for (const v of this.list) {
      if (!v.stir) continue;
      if (v.goal) { v.stir = false; continue; }
      const ridden = !!v.driver || !!v.ai || !!v.route, going = !ridden && (!!v.tum || !!v.knock || !!v.ease || Math.abs(v.speed) > 0.05 || v.air > 0.05 || v.fuse != null || (v.fallen > 0 && v.fallen < 1)), age = G.time - v.saidT;
      if (age < (ridden ? DENTS : EVERY) && !(v.broken && !v.brokeTold)) continue;
      v.saidT = G.time; v.brokeTold = v.broken; v.stir = going;
      const lay = ridden ? INSIDE : v.tum || v.tip ? TIPPED : v.fallen > 0 ? (v.fallSide < 0 ? RIGHT : LEFT) : WHEELS;
      this.on.net.act('car', +v.id.slice(3), this.word(v, lay, going));
    }
  }

  // ---- told by the others
  hear(id, l) {
    const v = this.byId.get(id); if (!v) return;
    const W = G.vehicles.wrecks, was = v.cond;
    // its state
    if (l[13] && !v.broken) { v.cond = 0; v.broken = v.brokeTold = true; v.brokeAt = G.time; v.up = false; W.hurt.add(v); v.hurtDay = G.clock.day; v.hurtAt = G.time; if (l[14] >= 0 && v.spec.engine) { v.fuse = l[14]; v.shown = true; W.burst(v); } else W.char(v); if (v.ai) { v.ai = null; v.parked = true; if (v.riderModel && v.riderModel !== this.by(v)) v.riderModel.mesh.visible = false; } }
    else if (l[13]) { if (l[14] < 0 && v.fuse != null && v.shown) W.explode(v); }
    else if (l[12] >= 100) { if (v.broken || v.dented || was < 100) W.mend(v); v.cond = 100; }
    else if (!v.broken && l[12] !== was) { v.cond = l[12]; W.hurt.add(v); v.hurtDay = G.clock.day; v.hurtAt = G.time; }
    if (!v.broken && l[19] > 0 && v.saidT < G.time - 2) { const [x, z] = v.toWorld(l[16], l[17]); W.crumple(v, x, z, l[18], l[19]); }
    // and where it is. (somebody drives it just now: for when they have got off)
    if (l[11] === INSIDE) return;
    v.word = l; if (v.driver || v.ai || v.route || v.stir) return;
    this.toward(v, l);
  }
  by(v) { const p = this.on.list.find((q) => q.v === v); return p ? p.model : null; }
  toward(v, l) {
    const lay = v.tip ? TIPPED : v.fallen > 0 ? (v.fallSide < 0 ? RIGHT : LEFT) : WHEELS;
    v.day = G.clock.day; if (!v.goal && !v.tum && !l[15] && lay === l[11] && Math.abs(v.pos.x - l[0]) + Math.abs(v.pos.y - l[1]) + Math.abs(v.pos.z - l[2]) < 0.05 && Math.abs(angleDiff(v.heading, l[3])) < 0.02) return;
    v.parked = true;
    if (v.pos.distanceTo(G.camera.position) > 150 || Math.hypot(v.pos.x - l[0], v.pos.z - l[2]) > 25) { this.rest(v, l); return; }
    if (!v.goal) { const q = v.tum || v.tip; if (!q) { const t = { q: v.group.quaternion.clone(), p: v.group.position.clone(), t: 0 }; t.p.add(v1.copy(UP).applyQuaternion(t.q).multiplyScalar(v.spec.com)); calm(v); v.tip = t; } else { const t = { q: q.q.clone(), p: q.p.clone(), t: 0 }; calm(v); v.tip = t; } }
    v.goal = { l, at: G.time, q: new THREE.Quaternion(l[4], l[5], l[6], l[7]), p: new THREE.Vector3(l[8], l[9], l[10]) };
  }
  // at rest where they say
  rest(v, l) {
    v.goal = null; v.heading = l[3]; v.pos.set(l[0], l[1], l[2]); calm(v); v.pos.set(l[0], l[1], l[2]); v.parked = true;
    if (l[11] === TIPPED) v.tip = { q: new THREE.Quaternion(l[4], l[5], l[6], l[7]), p: new THREE.Vector3(l[8], l[9], l[10]), t: 0 };
    else if (l[11] >= LEFT) { v.fallen = 1; v.fallSide = l[11] === LEFT ? 1 : -1; v.lean = v.fallSide * 1.36; settle(v); }
    G.vehicles.sync(v, 0);
  }
  update(dt) {
    for (const v of this.list) {
      const g = v.goal; if (!g) continue;
      if (v.driver || v.ai || v.route || !v.tip) { v.goal = null; continue; }
      const k = 1 - Math.exp(-14 * dt), T = v.tip, l = g.l, age = G.time - g.at; T.t = 0;
      T.q.slerp(g.q, k); T.p.lerp(g.p, k); v.pos.x += (l[0] - v.pos.x) * k; v.pos.y += (l[1] - v.pos.y) * k; v.pos.z += (l[2] - v.pos.z) * k; v.heading = dampAngle(v.heading, l[3], 14, dt);
      if (l[15] ? age > HOLD : age > 0.3) this.rest(v, l);
    }
  }
}

// Beside the driver
export class Along {
  constructor(on) {
    this.on = on; this.aboard = false; this.askT = -99;
    G.interact.provider((px, py, pz) => (G.online === on ? this.near(px, py, pz) : null));
  }
  taken(id) { return this.on.list.filter((p) => p.beside && p.beside.id === id).length; }
  near(px, py, pz) {
    const P = G.player; if (P.vehicle || P.seat || P.health <= 0) return null;
    let best = null, bd = 2.2, spot = null;
    for (const p of this.on.list) {
      const v = p.v; if (!p.present || !v || !room(v) || v.broken || Math.abs(v.speed) > 3 || Math.abs(v.pos.y - py) > 2) continue;
      const s = G.vehicles.side(v, px, pz), d = Math.hypot(s[0] - px, s[1] - pz); if (d < bd) { bd = d; best = p; spot = s; }
    }
    if (!best) return null;
    const full = this.taken(best.id) >= room(best.v), p = best;
    return [{ x: spot[0], y: py, z: spot[1], r: 2.6, any: true, priority: 0.7, icon: 'car', label: full ? 'ที่นั่งเต็มแล้ว' : `ซ้อนรถ ${p.name}`, run: () => { if (!full && G.time - this.askT > 0.6) { this.askT = G.time; this.on.net.act('ride', p.id, room(p.v)); } } }];
  }
  // [across, along] of a seat
  where(v, n) { const l = BACK[v.kind]; return l ? l[Math.min(n, l.length) - 1] : [-v.spec.seat[0], v.spec.seat[1]]; }
  // from the server: who sits beside whom (host 0: nobody any more)
  hear(id, host, n) {
    if (id === this.on.net.me()) { if (host) this.sit(host, n); else if (G.time - this.askT < 3 && !this.aboard) G.hud.notify('ที่นั่งเต็มแล้ว หรือรถออกไปก่อน', 'bad', 2); return; }
    const p = this.on.peers.get(id); if (!p) return;
    p.beside = host ? { id: host, n } : null;
    if (host === this.on.net.me()) { G.hud.notify(`🚗 <b>${p.name}</b> ซ้อนรถคุณแล้ว`, 'good', 3); G.audio.door(); }
  }
  sit(host, n) {
    const p = this.on.peers.get(host), P = G.player;
    if (!p || !p.v || P.vehicle || P.seat || P.roll || P.climb || !P.control || P.health <= 0) { this.on.net.act('off'); return; }
    const yaw = P.yaw; P.sitAt({ x: P.pos.x, y: P.pos.y, z: P.pos.z, h: p.v.heading, cab: p.v, from: p, n }); P.yaw = yaw; P.crouching = false; this.aboard = true;
    G.audio.door(); G.hud.notify(`ซ้อนรถ <b>${p.name}</b> แล้ว${G.touch ? ' กดปุ่ม <b>ลงรถ</b> เมื่อจะลง' : ' — <kbd>F</kbd> ลงจากรถ'}`, 'good', 4);
  }
  // out of it again: at speed it is a leap, as for a driver
  off() {
    const P = G.player, s = P.seat; if (!s || !s.cab) return;
    const v = s.cab, x = this.where(v, s.n), sp = v.speed; P.seat = null; s.taken = null; this.aboard = false; this.on.net.act('off');
    const { side, at } = G.vehicles.beside(v, x[0] < 0 ? -1 : 1), y = v.pos.y, from = P.model.mesh.position.clone();
    P.pos.set(at[0], y + 0.05, at[1]); G.physics.resolveCircle(P.pos, 0.3, P.pos.y + 0.45, P.pos.y + 1.7);
    P.heading = v.heading; P.model.set('ride', false); P.model.mesh.visible = true; P.vel.set(0, 0, 0); G.audio.door();
    if (Math.abs(sp) > 4.5 && P.health > 0) leap(P, v, side, sp, from, Math.max(2, (Math.abs(sp) - 4) * 1.5));
  }
  // what the driver `id` sits in, here
  car(id) { if (id === this.on.net.me()) return G.player.vehicle && !G.player.mount ? G.player.vehicle : null; const p = this.on.peers.get(id); return p && p.present ? p.v : null; }
  put(m, v, n) { const x = this.where(v, n); place(v, x[0], v.seatY(m.H), x[1], m.mesh.position); m.mesh.rotation.order = 'YXZ'; m.mesh.quaternion.copy(v.group.quaternion); }
  // one of the others
  show(p, dt) {
    const v = p.beside ? this.car(p.beside.id) : null; if (!v || !room(v)) return false;
    const m = p.model; p.pos.copy(v.pos); p.heading = v.heading; m.set('sit', false); m.set('air', false); m.set('ride', true); m.setFar(G.camera.position.distanceToSquared(v.pos) > 170);
    if (m.mesh.visible) m.update(dt, 0); this.put(m, v, p.beside.n); if (v.spec.tinted) m.mesh.visible = false; return true;
  }
  // this player, once everybody else has moved
  update() {
    const P = G.player, s = P.seat;
    if (!s || !s.cab) { if (this.aboard) { this.aboard = false; this.on.net.act('off'); P.model.set('ride', false); P.model.mesh.visible = true; } return; }
    const v = s.from.v; if (!v || !s.from.present || !room(v) || this.on.peers.get(s.from.id) !== s.from) { this.off(); return; }
    s.cab = v; P.yaw += angleDiff(s.h, v.heading); s.h = P.heading = v.heading; const [x, z] = v.toWorld(...this.where(v, s.n)); s.x = x; s.y = v.pos.y; s.z = z; P.pos.set(x, v.pos.y, z);
    this.put(P.model, v, s.n); P.model.mesh.visible = P.mode === 'tp' && !v.spec.tinted;
  }
}
