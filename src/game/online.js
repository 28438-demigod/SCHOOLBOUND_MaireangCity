// Several players in one school (user). Only the Roblox version has it: G.net, the way to the others, is made by
// roblox/lib/net.luau and answered by roblox/place/server.server.luau. On the web there is none, and none of this runs.
// What goes between the players is where they are, how they look (tattoos and all), what they ride, their blows and shots, and
// what they write; the school's own people are the same for everybody (folk.js), and so is the hour (clock.js). Who is hurt how
// much is for the server to say.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, dampAngle } from '../core/util.js';
import { Humanoid, OUTFITS, SKIN, HAIR_CHOICES, HAIR_GIRL, HAIR_GOLF } from '../entities/humanoid.js';
import { playerLookOpts } from '../entities/player.js';
import { Vehicle, SPECS } from '../entities/vehicle.js';
import { isGun, EATS } from '../entities/arms.js';
import { DESIGNS, ZONES } from '../entities/tattoos.js';
import { toss } from '../entities/roll.js';
import { Folk } from './folk.js';
import { Fleet, Along } from './fleet.js';
import { encode, decode } from './garage.js';

const EVERY = 0.1; // seconds between two words of where the player is
const HANDS = ['', 'stick', 'sling', 'popgun', 'breaker', 'lunch', 'phonelight', 'wrench', ...EATS];
const MODES = ['crouch', 'sit', 'air', 'fall', 'guard', 'aim', 'armed', 'phone', 'squat']; // one bit each
const GONE = 6; // seconds without a word, and they are not shown
const KINDS = () => Object.keys(SPECS).sort();
const TAG = { text: '', t: 1, dur: 1 }; // (only the name over the head)
const LIE = 10; // seconds on the ground (user)
const PLACES = [[66.5, 0, 87, Math.PI], [-8, 0, -18, Math.PI / 2], [32, 0, -36, 0]];
const WAYS = { punch: 'โดนต่อย', kick: 'โดนเตะ', stomp: 'โดนกระทืบ', stick: 'โดนไม้คมแฝก', sling: 'โดนหนังสติ๊ก', popgun: 'โดนฉับโผง', breaker: 'โดนปืนหักคอ', ram: 'ถูกรถชน' };

// (names and words of others: nothing in them that the page would read as more than letters)
const plain = (t, most) => String(t).replace(/[<>&]/g, '').slice(0, most);
// only what the game itself can draw: the words come from another device
function tidy(l) {
  const sex = l && l.sex === 'f' ? 'f' : 'm', hair = sex === 'f' ? HAIR_GIRL : { ...HAIR_CHOICES, ...HAIR_GOLF };
  const ink = {}; if (l && l.ink) for (const z of Object.keys(ZONES)) if (DESIGNS[z][l.ink[z]] && !(sex === 'f' && (z === 'chest' || z === 'back'))) ink[z] = l.ink[z];
  return { sex, ink, outfit: l && OUTFITS[l.outfit] ? l.outfit : 'white', skin: l && SKIN[l.skin] ? l.skin : 'tan', hair: l && hair[l.hair] ? l.hair : sex === 'f' ? 'bob' : 'spiky', glasses: !!(l && l.glasses) };
}
const wears = (look) => ({ ...playerLookOpts(look), ink: look.ink }); // (ink: theirs, not this player's. roblox/lib/body.luau)

// Another player. Looks enough like one of the school's people (npc.js) to be aimed at and struck.
class Peer {
  constructor(id, name, look) {
    this.id = id; this.name = name; this.look = tidy(look); this.peer = true;
    this.def = { id: 'player' + id, look: wears(this.look) }; this.model = new Humanoid(this.def.look);
    this.pos = new THREE.Vector3(); this.to = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.heading = this.toH = 0;
    this.present = false; this.heard = -99; this.state = 'idle'; this.health = 100; this.stars = 0; this.ramT = -99; this.words = null; this.v = null; this.beside = null; this.ride = ''; this.own = this.ownAt = this.soon = null; this.ownT = 0;
    this.model.mesh.visible = false; G.scene.add(this.model.mesh);
  }
  get speech() { return this.words || TAG; }
  get spared() { return false; } // (npc.js: blows and shots ask it of everybody)
  say(text, t = 4) { this.words = { text, t, dur: t }; }
  wear(look) { this.look = tidy(look); this.def.look = wears(this.look); this.model.wear(this.def.look); }
}

export class Online {
  constructor(net) {
    this.net = net; this.peers = new Map(); this.list = []; this.sendT = 0; this.safe = 0; this.by = null; this.kinds = KINDS();
    this.own = G.vehicles.list.length ? Math.max(...G.vehicles.list.map((v) => +v.id.slice(3))) : 0; // (vehicles up to this number are the same ones for everybody)
    this.folk = new Folk(this); this.fleet = new Fleet(this); this.along = new Along(this); G.on('newDay', () => { if (G.online === this) G.hud.banner(`วัน${G.clock.dayName}`, 'เช้าวันใหม่ที่ ม.ป. — ทุกคนเริ่มพร้อมกัน', { time: 3 }); });
    net.listen((kind, id, a, b, c) => this.hear(kind, id, a, b, c));
  }
  begin() { const s = G.state; this.net.act('join', s.name, this.mine()); if (this.net.owns()) this.given(); }
  mine() { const l = G.state.look; return { sex: l.sex || 'm', outfit: l.outfit, skin: l.skin, hair: l.hair, glasses: !!l.glasses, ink: { ...(l.ink || {}) } }; }

  // ---- from the server
  hear(kind, id, a, b, c) {
    if (kind === 'join') { this.leave(id, true); const p = new Peer(id, plain(a, 20), b); this.peers.set(id, p); this.list = [...this.peers.values()]; this.folk.again(); if (c) G.hud.notify(`🟢 <b>${p.name}</b> เข้ามาแล้ว`, 'money', 3); return; }
    if (kind === 'folk') { this.folk.hear(id, a); return; }
    if (kind === 'host') { this.folk.hostIs(id); return; }
    if (kind === 'lead') { this.folk.owned(id, a); return; }
    if (kind === 'rammed') { this.rammed(id, a, b, c); return; }
    if (kind === 'car') { this.fleet.hear(a, b); return; }
    if (kind === 'ride') { this.along.hear(id, a, b); return; }
    if (kind === 'owned') { this.given(); return; }
    if (kind === 'killed') { G.hud.banner('ล้มคู่ต่อสู้ได้', b ? 'ป้องกันตัว ไม่ติดดาว' : 'ติด 3 ดาว ตำรวจกำลังมา', { time: 3 }); if (!b) G.conduct.murder(); return; }
    if (kind === 'hurt') { this.hurt(id, a, b, c); return; }
    const p = this.peers.get(id); if (!p) return;
    if (kind === 'leave') this.leave(id);
    else if (kind === 'look') p.wear(a);
    else if (kind === 'own') { const on = !!a && !!p.v && !!p.veh && p.veh[1] < 0; p.soon = on ? a : null; if (!on) this.parked(p, a); } // (once they are seen to have got out)
    else if (kind === 'at') this.at(p, a);
    else if (kind === 'did') this.seen(p, a, b);
    else if (kind === 'say') { p.say(plain(a, 120), 5); G.hud.notify(`💬 <b>${p.name}:</b> ${p.words.text}`, '', 5); }
    else if (kind === 'died') p.health = 0;
  }
  leave(id, quiet = false) {
    const p = this.peers.get(id); if (!p) return;
    p.soon = null; this.parked(p, null); this.alight(p); G.scene.remove(p.model.mesh); p.model.dispose(); p.present = false; this.peers.delete(id); this.list = [...this.peers.values()];
    if (!quiet) G.hud.notify(`⚪ <b>${p.name}</b> ออกไปแล้ว`, '', 3);
  }
  given() { G.arms.given(); }

  // ---- where everybody is
  // eighteen numbers (roblox/lib/net.luau packs them)
  tell() {
    const p = G.player, m = p.model, v = p.vehicle && !p.mount ? p.vehicle : null, at = v ? v.pos : p.pos, id = v ? +v.id.slice(3) : 0;
    let bits = 0; MODES.forEach((k, i) => { if (m.target[k] > 0.5) bits += 2 ** i; });
    this.net.send([at.x, at.y, at.z, v ? v.heading : p.heading, v ? v.speed : Math.hypot(p.vel.x, p.vel.z), bits, Math.max(0, HANDS.indexOf(m.arm || '')), p.health,
      v ? this.kinds.indexOf(v.kind) + 1 : 0, id > this.own ? (v.has ? -1 - encode(v.has) : 0) : id, v ? new THREE.Color(v.color).getHex() : 0, v ? 0 : p.vel.x, v ? 0 : p.vel.z, m.aimUp || 0, v ? v.steerAng : 0, v ? v.pitch : 0, v ? v.roll : 0, G.conduct.stars]);
  }
  at(p, n) {
    const first = !p.present || p.pos.distanceTo(p.to.set(n[0], n[1], n[2])) > 12; p.to.set(n[0], n[1], n[2]);
    p.toH = n[3]; p.speed = n[4]; p.bits = n[5]; p.hand = HANDS[n[6]] || null; p.health = n[7]; p.veh = n.slice(8, 11); p.vel.set(n[11], 0, n[12]); p.aimUp = n[13]; p.steer = n[14]; p.pitch = n[15]; p.roll = n[16]; p.stars = n[17];
    if (p.veh[0]) p.vel.set(Math.sin(p.toH) * p.speed, 0, Math.cos(p.toH) * p.speed);
    if (first) { p.pos.copy(p.to); p.heading = p.toH; }
    p.heard = G.time; p.present = true;
  }
  update(dt) {
    this.safe -= dt; this.sendT -= dt;
    if (this.sendT <= 0) { this.sendT = EVERY; this.tell(); this.folk.tell(); this.fleet.tell(); this.leaves(); const l = JSON.stringify(this.mine()); if (this.worn !== undefined && this.worn !== l) this.net.act('look', this.mine()); this.worn = l; }
    for (const p of this.list) this.stays(p);
    for (const p of this.list) if (!p.beside) this.move(p, dt);
    for (const p of this.list) if (p.beside) this.move(p, dt); // (once the drivers have moved)
    this.folk.update(dt); this.fleet.update(dt); this.along.update();
  }
  move(p, dt) {
    const m = p.model;
    if (p.present && G.time - p.heard > GONE) { p.present = false; this.alight(p); }
    if (p.words && (p.words.t -= dt) <= 0) p.words = null;
    if (!p.present || G.farm.here(p.to)) { this.alight(p); m.mesh.visible = false; return; } // (out at the house everybody is by themselves: farm.js)
    const late = Math.min(0.25, G.time - p.heard); // (they have gone on since)
    const k = 1 - Math.exp(-11 * dt); p.pos.x += (p.to.x + p.vel.x * late - p.pos.x) * k; p.pos.z += (p.to.z + p.vel.z * late - p.pos.z) * k; p.pos.y += (p.to.y - p.pos.y) * k;
    p.heading = dampAngle(p.heading, p.toH, 12, dt);
    MODES.forEach((q, i) => m.set(q, Math.floor(p.bits / 2 ** i) % 2 === 1));
    p.state = m.target.fall ? 'fall' : m.target.sit ? 'sit' : 'idle'; m.arm = p.hand; m.aimUp = p.aimUp;
    const far = G.camera.position.distanceToSquared(p.pos); m.mesh.visible = far < Math.max(150, G.see.far) ** 2; // (as far as everybody else)
    if (p.veh[0]) { this.drive(p, dt); return; }
    this.alight(p); if (this.along.show(p, dt)) return; m.set('ride', false);
    if (m.mesh.visible) { m.setFar(far > 170); m.update(dt, p.speed); }
    m.mesh.position.copy(p.pos); m.mesh.rotation.set(0, p.heading, 0);
  }
  own1(kind, id) { const L = G.vehicles; return id > 0 ? L.list.find((v) => v.id === 'veh' + id && v.kind === kind && !v.driver && !v.route && !v.getOn && !v.broken && (v.ghost || (v.parked && !v.ai)) && !(L.outings || []).some((o) => o.away === v)) || null : null; }
  // id below 0: one of their own, changed by อิฐ (garage.js)
  like(kind, id, colour, x, z, h) { return new Vehicle(kind, colour, x, z, h, id < 0 && SPECS[kind].own ? { tune: decode(Math.min(2 ** 24, -1 - id)), owner: 'them' } : {}); }
  // Their own vehicle where they have left it, for the others to see; locked. This player's: said again whenever it has moved
  leaves() {
    const v = G.garage.out, P = G.player, on = v && P.vehicle !== v && !v.broken && !v.tum ? [this.kinds.indexOf(v.kind) + 1, encode(v.has), v.pos.x, v.pos.y, v.pos.z, v.heading] : null, w = this.left;
    if (this.leftT > G.time || (!on && !w) || (on && w && on[0] === w[0] && on[1] === w[1] && Math.abs(on[2] - w[2]) + Math.abs(on[3] - w[3]) + Math.abs(on[4] - w[4]) < 0.1 && Math.abs(on[5] - w[5]) < 0.05)) return;
    this.leftT = G.time + 0.5; this.left = on; this.net.act('own', on);
  }
  parked(p, l) {
    const L = G.vehicles; if (p.own) { L.wrecks.mend(p.own); L.remove(p.own); p.own = null; }
    const kind = l && this.kinds[l[0] - 1]; if (!kind || !SPECS[kind].own) return;
    const v = p.own = new Vehicle(kind, '#ffffff', l[2], l[4], l[5], { tune: decode(l[1]), owner: 'them', y: l[3] }); v.lock = p.name; L.add(v); v.pos.set(l[2], l[3], l[4]); p.ownAt = l;
  }
  // (nothing happens to it that its owner does not see)
  stays(p) {
    const v = p.own, l = p.ownAt; if (!v) return; v.cond = 100;
    if (v.broken || v.dented) { v.fuse = null; G.vehicles.wrecks.mend(v); }
    if (Math.abs(v.pos.x - l[2]) + Math.abs(v.pos.z - l[4]) > 0.06 || v.tum || v.tip || v.fallen) { p.ownT++; if (p.ownT > 45) this.parked(p, l); } else p.ownT = 0;
  }
  // on a vehicle: the one that stands here too if it is one of the school's, or one like it
  drive(p, dt) {
    const [k, id, colour] = p.veh, kind = this.kinds[k - 1], key = `${kind}:${id}:${colour}`, m = p.model; if (!kind) return;
    if (p.ride === key && !p.lent && p.own1T < G.time && id > 0) { p.own1T = G.time + 0.5; if (this.own1(kind, id)) this.alight(p); } // (it was still being taken from its rider)
    if (p.ride !== key) {
      this.alight(p); p.ride = key;
      const L = G.vehicles, same = this.own1(kind, id); p.own1T = G.time + 0.3;
      if (id < 0) this.parked(p, null);
      const v = p.v = same || this.like(kind, id, '#' + Math.round(colour).toString(16).padStart(6, '0'), p.pos.x, p.pos.z, p.heading); p.lent = !!same;
      if (same) L.remove(v); G.scene.add(v.group); v.driver = p; v.parked = false; v.ai = null; v.goal = null; v.word = null;
      v.keeps = v.riderModel || null; v.riderModel = m; v.group.add(m.mesh); m.mount = null; m.clearModes(); m.blend.ride = m.target.ride = 1;
      if (v.spec.engine) G.audio.engineStart(v.id, v.spec.voice);
    }
    const v = p.v, S = v.spec; m.set('ride', true); m.set('sit', false);
    v.pos.copy(p.pos); v.heading = p.heading; v.speed = p.speed; v.steerAng = p.steer; v.pitch = p.pitch; v.roll = p.roll;
    m.mesh.position.set(S.seat[0], v.seatY(m.H), S.seat[1]); m.mesh.rotation.set(0, 0, 0); if (S.tinted) m.mesh.visible = false;
    G.vehicles.sync(v, dt);
    if (S.engine) { const [loud, side] = G.audio.from(v.pos, 7, 75); G.audio.engineSet(v.id, clamp(Math.abs(v.speed) / S.max, 0, 1) + 0.12, loud, side); }
  }
  alight(p) {
    const v = p.v; p.ride = ''; if (!v) return;
    p.v = null; v.driver = null; v.riderModel = v.keeps; if (v.riderModel && v.riderModel !== p.model) v.riderModel.mesh.visible = false; v.speed = 0; v.steerAng = 0; G.audio.engineStop(v.id);
    v.group.remove(p.model.mesh); G.scene.add(p.model.mesh); p.model.set('ride', false); p.model.blend.ride = 0; G.scene.remove(v.group);
    if (p.lent) { v.parked = true; G.vehicles.add(v); if (v.word) this.fleet.toward(v, v.word); } // (it stays where they left it)
    if (p.soon) { const l = p.soon; p.soon = null; this.parked(p, l); }
  }

  // ---- blows and shots
  get targets() { return this.list.filter((p) => p.present && p.health > 0 && !G.farm.here(p.to)); }
  // the player has struck somebody: the server says what it does
  strike(p, kind, k = 1) {
    if (this.safe > 0) this.safe = 0;
    this.net.act('hit', p.id, kind, clamp(k, 0, 1)); G.audio.blow(kind === 'sling' || isGun(kind) ? 'shot' : kind, 1, p.pos); G.audio.ouch(p, false); p.model.hitT = 0.3; p.model.hitSide = Math.random() < 0.5 ? 1 : -1;
  }
  hurt(id, n, kind, theirs = false) { // (theirs: they have begun it)
    const q = this.peers.get(id), P = G.player; if (G.conduct.busy || this.safe > 0) return;
    this.by = { id, t: G.time }; P.damage(n, `${WAYS[kind] || 'โดน'}${q ? ' โดย ' + q.name : ''}`, null);
    if (theirs && P.health > 0 && q && !(G.time - (this.warnT ?? -99) < 20)) { this.warnT = G.time; G.hud.notify(`⚔️ <b>${q.name}</b> ทำร้ายคุณ สู้กลับได้ <b>ไม่ติดดาว</b>`, 'bad', 4); }
  }
  // this player's vehicle has run into somebody on foot (vehicle.js): the server knows better how fast, and whether they were there
  ram(v, fx, fz, speed, L, S) {
    const s = speed < 0 ? -1 : 1, x = v.pos.x + fx * L * s, z = v.pos.z + fz * L * s; let hit = false;
    for (const p of this.targets) {
      if (p.veh && p.veh[0] || p.beside || G.time - p.ramT < 1.2 || Math.abs(p.pos.y - v.pos.y) > 1.8 || Math.hypot(p.pos.x - x, p.pos.z - z) > S.r + 0.5) continue;
      const k = Math.abs(speed) * (S.car ? 1 : v.kind === 'bicycle' ? 0.45 : 0.93); if (k < 4.5) continue; // (a slow bump is no accident)
      p.ramT = G.time; hit = true; if (this.safe > 0) this.safe = 0;
      this.net.act('ram', p.id, k); G.audio.blow('kick', 1, p.pos); G.audio.ouch(p, k > 20); p.model.hitT = 0.3; G.player.shake = Math.min(1, G.player.shake + 0.35);
    }
    return hit;
  }
  // and the other way round: a light knock only makes one stagger, a hard one costs 30 to 50, at 200 km/h it is the end (user)
  rammed(id, n, d, theirs) {
    const P = G.player; if (G.conduct.busy || this.safe > 0 || P.vehicle || (P.seat && P.seat.cab) || !d) return;
    if (P.seat) P.stand(); const from = P.pos.clone(); from.y += 0.3;
    if (n > 0) this.hurt(id, n, 'ram', theirs); else { P.vel.x += d[0] * 0.5; P.vel.z += d[1] * 0.5; P.model.hitT = 0.3; P.shake = Math.min(1, P.shake + 0.3); G.audio.blow('kick', 1, P.pos); }
    const k = Math.min(0.6, 11 / (Math.hypot(d[0], d[1]) || 1));
    if (n > 0 && P.health > 0) toss(P, { from, vx: d[0] * k, vy: 3.2, vz: d[1] * k, hurt: 0, why: 'ถูกรถชน' });
  }
  // what the others see of it
  did(kind, side = 1, from = null, to = null) { this.net.act('did', kind, from ? [side, ...from, ...to] : [side]); }
  seen(p, kind, n) {
    if (!p.present || G.farm.here(p.to) || p.pos.distanceTo(G.camera.position) > 90) return;
    if (n.length < 7) { const swing = kind === 'stick', dur = { stomp: 0.62, stick: 0.56, kick: 0.5 }[kind] || 0.32; p.model.punch = { kind: swing ? 'swipe' : kind, side: n[0] < 0 ? -1 : 1, t: 0, dur }; G.audio.swing(1, swing, p.pos); return; }
    G.arms.ghost(p, kind, n.slice(1, 4), n.slice(4, 7)); p.model.recoil = 1;
  }

  // ---- death: ten seconds on the ground, then a new start (conduct.js calls it for whatever brought the health to nothing)
  die(why) {
    const C = G.conduct, p = G.player; if (C.busy) return; C.busy = true;
    p.control = false; if (p.vehicle) G.vehicles.exit(p, true); if (p.seat) p.stand(); G.ui.close && G.ui.modal && G.ui.close();
    p.model.set('fall', true); p.down = true; G.state.stats.fainted++; G.audio.fail();
    this.net.act('dead', this.by && G.time - this.by.t < 0.5 ? this.by.id : 0); this.by = null;
    const words = `${why ? why + ' · ' : ''}${C.fine(false)}`; if (G.missions) G.missions.fail('เสียชีวิต');
    for (let s = 0; s < LIE; s++) setTimeout(() => { if (C.busy) G.hud.timer(LIE - s, true); }, s * 1000);
    G.hud.banner('เสียชีวิต', words, { fail: true, time: 5 });
    setTimeout(() => G.hud.fade(true), LIE * 1000 - 700);
    setTimeout(() => {
      const at = PLACES[Math.floor(Math.random() * PLACES.length)]; C.stars = 0; C.unseen = 0; C.forget();
      p.spawn(at[0], at[1], at[2], at[3]); p.health = 100; p.stamina = 100; p.control = true; C.busy = false; this.safe = 3;
      G.hud.timer(null); G.hud.fade(false); this.net.act('alive');
    }, LIE * 1000);
  }
  blips(l) { this.folk.blips(l); for (const p of this.list) if (p.present && !G.farm.here(p.to)) l.push({ x: p.pos.x, y: p.pos.y, z: p.pos.z, color: '#4fa8ff', icon: p.veh && p.veh[0] ? 'moto' : 'face' }); }
}
