// One school for everybody who plays together (user): the same teachers, pupils, police and soldiers, and the same people on
// the road. Each of them is led by one player's device and only followed by the others: by the one the server names (`host`)
// as long as they go about their day, and by the device of whoever talks to them, strikes them or is chased by them as long as
// that lasts (`take`, `free`). So a friend sees the police run after the other one, and there is no more to work out on each
// device than alone: less, for who is followed needs no way found and no wits.
// Only the Roblox version has other players (online.js); on the web none of this runs.
import { G } from '../core/game.js';
import { clamp, dampAngle } from '../core/util.js';
import { GUNS } from '../entities/arms.js';
import { roadNearest } from '../world/campus.js';
import { calm } from '../entities/chassis.js';

const STATES = ['idle', 'walk', 'pause', 'wait', 'sit', 'fall', 'chase', 'brawl', 'flee', 'follow', 'box', 'errand', 'carry', 'drain', 'slide', 'rope', 'toBike'];
const FLAGS = ['sit', 'eat', 'play', 'game', 'cut', 'phone', 'cheer', 'wave', 'point', 'crouch', 'strum', 'drum', 'weld', 'squat', 'grind', 'pour', 'match', 'fall', 'air', 'guard', 'aim', 'armed', 'rope', 'carry', 'wai']; // one bit each
const HERE = 25, OUT = 26, BUSY = 27, SHOT = 28; // and these
const AT_WORK = ['chase', 'brawl', 'flee', 'follow', 'box', 'errand', 'rope', 'toBike']; // with one of the players
const ACTS = ['carry', 'drain', 'slide'];
const PUNCH = ['punch', 'kick', 'stomp', 'swing', 'swipe'], LAST = { punch: 0.6, kick: 0.5, stomp: 0.62, swing: 0.95, swipe: 0.56 };
const MOST = 41; // of them in one word to the others (a word may have 900 bytes, each takes 21)
const KEEP = 6;  // seconds: whoever stands still is told of this often
const CARS = 1000, FORCE = 2000, HELI = 9; // numbers from here on: the road's vehicles; what the police and the army came in
const byte = (v) => clamp(Math.round(v), 0, 255), turn = (h) => { const k = h / (Math.PI * 2); return Math.floor((k - Math.floor(k)) * 256) % 256; };
const bit = (f, i) => Math.floor(f / 2 ** i) % 2 === 1;

export class Folk {
  constructor(on) {
    this.on = on; this.host = 0; this.me = on.net.me(); this.takes = []; this.frees = []; this.calmT = 0; this.convoy = new Map();
    const arms = new Set(['stick', 'sling', 'popgun', 'breaker', 'pistol', 'pen', 'lunch', 'wrench', 'bag', 'baton', ...Object.keys(GUNS)]);
    for (const n of G.npcs.list) {
      const d = n.def; for (const a of [d.look.arm, d.weld, d.burn, d.holds, d.gun]) if (typeof a === 'string') arms.add(a);
      // (those who have something with each player apart: everybody has their own)
      n.solo = !!(d.holy || d.spell || d.moonwalk || d.ferry || d.market) || n === G.npcs.bully.big || n === G.npcs.bully.small; n.owner = 0; n.alone = n.ghost = n.busy = false; n.g = null; n.sent = null;
    }
    this.arms = ['', ...[...arms].sort()];
    this.cars = G.vehicles.list.filter((v) => v.rider); this.byNum = new Map();
    for (const v of this.cars) { v.num = +v.id.slice(3); v.holder = 0; v.ghost = false; v.g = null; v.sent = null; this.byNum.set(v.num, v); }
  }
  get hosting() { return !this.host || this.host === this.me; }

  // ---- whose they are
  hostIs(id) { this.host = id; for (const n of G.npcs.list) this.grade(n); for (const v of this.cars) this.gradeCar(v); }
  owned(id, l) {
    for (const i of l) {
      if (i >= CARS) { const v = this.byNum.get(i - CARS); if (v) { v.holder = id; if (id && id !== this.me) this.lose(v); this.gradeCar(v); } continue; }
      const n = G.npcs.list[i]; if (n && !n.solo) { n.owner = id; this.grade(n); }
    }
  }
  grade(n) {
    const g = !!this.host && !n.solo && !n.alone && (n.owner || this.host) !== this.me;
    if (g === n.ghost) return;
    if (!g) { n.ghost = false; this.adopt(n); return; }
    // (in the middle of something with this player that cannot be broken off: they go on with it here)
    if (n.scripted || n.grip || ['follow', 'box', 'errand'].includes(n.state)) { n.alone = true; return; }
    this.follow(n);
  }
  // from now on they do what they are told by another device
  follow(n) {
    const M = G.npcs; if (G.talk && G.talk.n === n) G.talk.drop();
    M.pursuers = M.pursuers.filter((q) => q !== n); const q = M.queue.indexOf(n); if (q >= 0) M.queue.splice(q, 1);
    n.releaseSeat(); n.path = n.way = n.spot = n.slip = n.after = null; n.talkT = 0; n.heed = false; n.goalKey = ''; n.ghost = true; n.canSee = false; n.stunT = 0;
    if (n.state !== 'sit' && n.state !== 'fall') n.state = 'idle';
    n.g = { state: n.state, out: n.out, here: n.present, x: n.pos.x, y: n.pos.y, z: n.pos.z, h: n.heading, vx: 0, vz: 0, speed: 0, at: G.time, punch: 0, shot: false };
  }
  // from now on they are led here: on with their day from where they stand
  adopt(n) {
    const M = G.npcs; n.g = null; n.busy = false; n.gx = null; n.path = null; n.goalKey = ''; n.segFrom = null; n.talkT = 0;
    if (n.out) { if (n.present) { n.state = 'fall'; n.fallT = Infinity; n.outT = 21; n.fly = null; n.knockV = n.knockV || n.pos.clone(); n.knockV.set(0, 0, 0); } return; }
    if (!n.present) { n.state = 'idle'; return; }
    for (const k of ['fall', 'guard', 'aim', 'armed', 'rope', 'air', 'wave', 'point']) n.model.set(k, false);
    if (ACTS.includes(n.state) || AT_WORK.includes(n.state) || n.state === 'fall') { n.trip = null; n.model.climbT = null; n.state = 'idle'; n.model.arm = n.def.look.arm || null; }
    const g = M.decide(n), t = g && (g.type === 'seat' || g.type === 'spot') ? (n.goal = g, M.goalTarget(n)) : null;
    if (t && Math.hypot(t.x - n.pos.x, t.z - n.pos.z) < 1.2 && Math.abs(t.y - n.pos.y) < 1) { n.goalKey = g.key; M.arrive(n); return; }
    n.setPose(null); n.state = 'idle';
  }
  // This player has something to do with them: they are led here now. `rough`: whatever else they are at (a blow); otherwise
  // one who is busy with another player is left to that one, and this player has to do with a double of their own for so long.
  take(n, rough = true) {
    if (!n.ghost) return;
    const g = n.g, was = g.state, same = n.state === was && n.out === g.out && n.present === g.here, busy = n.busy; n.ghost = false; n.takenT = G.time;
    if (busy && !rough) n.alone = true; else { n.owner = this.me; this.takes.push(G.npcs.list.indexOf(n)); }
    if (same && !n.scripted) { const h = n.heed, t = n.talkT; this.adopt(n); n.heed = h; n.talkT = t; } else { n.g = null; n.busy = false; n.gx = null; n.goalKey = ''; n.path = null; }
  }
  taken(n) { return n.ghost && (n.busy || AT_WORK.includes(n.state)); } // another player has them
  // several who are wanted at once share the police between them
  fair(n) {
    const w = G.conduct.wave; if (!w) return !this.taken(n);
    const l = [this.me, ...this.on.list.filter((p) => p.present && p.stars + 1 === w).map((p) => p.id)].sort((a, b) => a - b), k = n.def.boss ? 0 : G.npcs.list.indexOf(n) % l.length;
    return !this.taken(n) && l[k] === this.me;
  }
  // done with: back to the one who leads all the others
  quiet(n) {
    return G.time - (n.takenT ?? -99) > 4 && !n.scripted && !n.heed && !(n.talkT > 0) && !n.grip && !n.wrath && n !== G.npcs.follower && !G.npcs.pursuers.includes(n) && !(G.talk && G.talk.n === n) &&
      !AT_WORK.includes(n.state) && (n.state !== 'fall' || (n.out && n.outT > 3)) && !(G.delivery.at && n === G.delivery.n) && !(G.npcs.bully.aid || []).some((q) => q === n || q.n === n);
  }

  // ---- what each of them looks like just now, in eleven numbers
  row(i, n) {
    const m = n.model, t = m.target; let f = 0; for (let k = 0; k < FLAGS.length; k++) if (t[FLAGS[k]] > 0.5) f += 2 ** k;
    if (n.present) f += 2 ** HERE; if (n.out) f += 2 ** OUT; if (n.scripted || n.heed || n.talkT > 0) f += 2 ** BUSY; if (m.recoil > 0.3) f += 2 ** SHOT;
    const p = m.punch, k = p ? PUNCH.indexOf(p.kind) : -1;
    return [i, Math.round(n.pos.x * 50), Math.round(n.pos.y * 50), Math.round(n.pos.z * 50), turn(n.heading), byte((n.goes || 0) * 10), Math.max(0, STATES.indexOf(n.state)), f, Math.max(0, this.arms.indexOf(m.arm || '')), byte(n.life / (n.def.life || 10) * 200), k < 0 ? 0 : k * 2 + (p.side < 0 ? 1 : 2)];
  }
  car(v) {
    const ride = !!(v.ai || v.route), M = v.riderModel; let f = 0; if (ride) f += 1; if (v.fallen > 0 || v.tip || v.tum) f += 2; if (v.speed < 0) f += 4; if (M && M.mesh.visible) f += 8; if (v.bag && v.bag.visible) f += 16;
    return [CARS + v.num, Math.round(v.pos.x * 50), Math.round(v.pos.y * 50), Math.round(v.pos.z * 50), turn(v.heading), byte(Math.abs(v.speed) * 4), 0, f, byte(v.pitch * 80 + 128), byte(v.roll * 80 + 128), byte(v.steerAng * 120 + 128)];
  }
  // has it changed enough to be told? [how pressing, the row], or nothing
  due(o, row, near, hot) {
    const t = G.time, s = o.sent, age = s ? t - s.at : 99; if (!s) return [1e3, row];
    const r = s.row, news = r[6] !== row[6] || r[7] !== row[7] || r[8] !== row[8] || r[10] !== row[10] || (r[5] < 1) !== (row[5] < 1) || Math.abs(r[9] - row[9]) > 1 && row[0] < CARS;
    const moved = Math.abs(r[1] - row[1]) + Math.abs(r[2] - row[2]) + Math.abs(r[3] - row[3]) > 4 || Math.abs(r[4] - row[4]) > 6;
    if (!news && !moved) return age > KEEP + row[0] % 10 * 0.2 ? [0.5, row] : null;
    const d = near(), gap = hot ? 0.1 : d < 60 ? 0.2 : d < 150 ? 0.5 : 1.5;
    return news || age > gap - 0.02 ? [news ? 50 + age : age / gap, row] : null;
  }
  // (ten times a second, with where the player is: online.js)
  tell() {
    if (this.takes.length) { this.on.net.act('take', this.takes); this.takes = []; }
    if (this.frees.length) { this.on.net.act('free', this.frees); this.frees = []; }
    const P = this.on.list.filter((p) => p.present); if (!P.length || !this.host) return;
    const l = [], near = (q) => () => { let d = 1e9; for (const p of P) d = Math.min(d, Math.hypot(p.pos.x - q.x, p.pos.z - q.z)); return d; };
    const add = (o, row, pos, hot) => { const q = this.due(o, row, near(pos), hot); if (q) l.push([q[0], q[1], o]); };
    G.npcs.list.forEach((n, i) => { if (!n.solo && !n.alone && !n.ghost) add(n, this.row(i, n), n.pos, n.present && (AT_WORK.includes(n.state) || n.state === 'fall')); });
    for (const v of this.cars) if (!v.ghost && !v.driver) add(v, this.car(v), v.pos, false);
    const F = G.force;
    F.cars.forEach((v, i) => { if (v.driver || i >= HELI) return; if (!v.num) v.num = -1; const row = this.car(v); row[0] = FORCE + i; row[6] = this.on.kinds.indexOf(v.kind) + 1; row[7] = (v.hot && F.star > 0 && F.star < 5 ? 1 : 0) + (v.hot ? 2 : 0); const s = v.told; if (!s || G.time - s > (Math.abs(v.speed) > 0.3 ? 0.1 : 0.5)) l.push([20, row, v]); });
    if (F.heli && F.heli.on) { const h = F.heli; l.push([60, [FORCE + HELI, Math.round(h.pos.x * 50), Math.round(h.pos.y * 50), Math.round(h.pos.z * 50), turn(h.heading), byte(Math.hypot(h.vel.x, h.vel.z) * 4), 255, h.state === 'drop' ? 1 : 0, byte((h.nose || 0) * 80 + 128), byte((h.bank || 0) * 80 + 128), 0], h]); }
    if (!l.length) return;
    l.sort((a, b) => b[0] - a[0]); const out = l.slice(0, MOST); for (const [, row, o] of out) { if (row[0] >= FORCE) o.told = G.time; else o.sent = { at: G.time, row }; }
    this.on.net.folk(out.map((q) => q[1]));
  }
  // somebody has come in: everything is told once more
  again() { for (const n of G.npcs.list) n.sent = null; for (const v of this.cars) v.sent = null; }

  // ---- what the others tell
  hear(id, rows) {
    for (const r of rows) {
      if (r[0] >= FORCE) { this.seeForce(id, r); continue; }
      if (r[0] >= CARS) { const v = this.byNum.get(r[0] - CARS); if (v && v.ghost && !v.driver && (v.holder || this.host) === id) this.seeCar(v, r); continue; }
      const n = G.npcs.list[r[0]]; if (n && n.ghost && (n.owner || this.host) === id) this.see(n, r);
    }
  }
  see(n, r) {
    const g = n.g, f = r[7], m = n.model, here = bit(f, HERE), x = r[1] / 50, y = r[2] / 50, z = r[3] / 50, st = STATES[r[6]] || 'idle';
    n.busy = bit(f, BUSY); const out = bit(f, OUT); if (out && !n.out) { n.outDay = G.clock.day; n.outT = 0; } n.out = g.out = out;
    if (!here) { if (n.present) n.hide(); g.here = false; n.state = g.state = 'idle'; return; }
    g.h = r[4] / 256 * Math.PI * 2; g.speed = r[5] / 10; const back = st === 'carry' || st === 'fall' ? 0 : g.speed; g.vx = Math.sin(g.h) * back; g.vz = Math.cos(g.h) * back;
    if (!n.present || Math.hypot(x - n.pos.x, z - n.pos.z) > 9) { if (!n.present) { n.appear(x, y, z, g.h); } n.pos.set(x, y, z); n.heading = g.h; }
    g.x = x; g.y = y; g.z = z; g.here = true; g.at = G.time;
    for (let k = 0; k < FLAGS.length; k++) m.set(FLAGS[k], bit(f, k));
    n.pose = null; for (const k of ['sit', 'eat', 'play', 'game', 'cut', 'strum', 'drum', 'cheer']) if (bit(f, FLAGS.indexOf(k))) n.pose = k;
    if (st === 'sit' && n.state !== 'sit') { const a = G.physics.groundAt(x + Math.sin(g.h) * 0.5, z + Math.cos(g.h) * 0.5, y + 1.05) - y; m.sitAt(a > 0.55 ? a : 0); }
    n.state = g.state = st; m.arm = this.arms[r[8]] || null; const life = r[9] / 200 * (n.def.life || 10); if (life < n.life - 0.01) n.hurtAt = G.time; n.life = life;
    if (r[10] && r[10] !== g.punch && !m.punch) { const kind = PUNCH[Math.ceil(r[10] / 2) - 1]; m.punch = { kind, side: r[10] % 2 ? -1 : 1, t: 0, dur: LAST[kind] }; if (n.pos.distanceTo(G.player.pos) < 30) G.audio.swing(1, kind === 'swing', n.pos); }
    g.punch = r[10]; const shot = bit(f, SHOT);
    if (shot && !g.shot && n.pos.distanceTo(G.player.pos) < 90) { m.recoil = 1; const a = [n.pos.x + Math.sin(g.h) * 0.75, n.pos.y + 1.33, n.pos.z + Math.cos(g.h) * 0.75]; G.arms.ghost(n, 'popgun', a, [a[0] + Math.sin(g.h) * 25, a[1], a[2] + Math.cos(g.h) * 25]); }
    g.shot = shot;
  }
  // has this player's own game done something to one who is followed? Then they are this player's (npc.js, before all else)
  check(dt) {
    for (const n of G.npcs.list) {
      if (!n.ghost) continue; const g = n.g;
      if (n.state !== g.state || n.scripted || n.heed || n.talkT > 0 || n.out !== g.out || n.present !== g.here) this.take(n, n.state === 'fall' || n.state === 'brawl' || n.state === 'flee' || n.out !== g.out);
    }
    for (const v of this.cars) if (v.ghost && (v.driver === G.player || v.route || (v.g && v.g.ride && !v.ai))) { v.ghost = false; v.holder = this.me; v.g = null; v.takenT = G.time; this.takes.push(CARS + v.num); }
    if ((this.calmT -= dt) > 0) return; this.calmT = 0.5;
    G.npcs.list.forEach((n, i) => {
      if (!(n.alone || n.owner === this.me) || !this.quiet(n)) return;
      if (n.alone) n.alone = false; else { n.owner = 0; this.frees.push(i); n.sent = null; }
      this.grade(n);
    });
    for (const v of this.cars) if (v.holder === this.me && !v.driver && !v.route && !v.getOn && !v.tum && G.time - (v.takenT ?? -99) > 4 && (v.ai ? !(v.hitT > 0) : !v.round && v.restT > 5)) { v.holder = 0; this.frees.push(CARS + v.num); v.sent = null; this.gradeCar(v); }
    for (const [k, c] of [...this.convoy]) if (G.time - c.at > 2) { this.drop(c); this.convoy.delete(k); }
  }
  // one step of somebody who is followed; how fast they go (npc.js)
  step(n, dt) {
    const g = n.g, late = Math.min(0.5, G.time - g.at), k = 1 - Math.exp(-9 * dt);
    n.pos.x += (g.x + g.vx * late - n.pos.x) * k; n.pos.z += (g.z + g.vz * late - n.pos.z) * k; n.pos.y += (g.y - n.pos.y) * (1 - Math.exp(-14 * dt));
    n.heading = dampAngle(n.heading, g.h, 10, dt); return g.speed;
  }
  // is one of the others that near?
  near(pos, far) { for (const p of this.on.list) if (p.present && Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z) < far) return true; return false; }

  // ---- the road, and what goes about the school on wheels with one of its people on it
  gradeCar(v) {
    const g = !!this.host && (v.holder || this.host) !== this.me; if (g === v.ghost) return; v.ghost = g;
    if (g) { if (v.route) { if (G.joyride.v === v) G.joyride.at = null; v.route = null; } v.g = { ride: !!v.ai, x: v.pos.x, y: v.pos.y, z: v.pos.z, h: v.heading, speed: 0, pitch: v.pitch, roll: v.roll, steer: 0, at: G.time, heard: false }; return; }
    const ride = v.g && v.g.ride; v.g = null; if (!ride || v.driver) return;
    // led here from now on: on along the road
    const o = G.vehicles.outings.find((q) => q.id === v.rider.id);
    if (!v.round && !o) { this.home(v); return; }
    const r = roadNearest(v.pos.x, v.pos.z), dir = Math.sin(v.heading) * r.tx + Math.cos(v.heading) * r.tz < 0 ? -1 : 1, d = v.round || { cruise: o.cruise || (v.spec.car ? 10 : 11), lane: 1.7 };
    v.ai = { s: r.s, dir, cruise: d.cruise, lane: d.lane, off: (v.pos.x - r.x) * r.tz * dir - (v.pos.z - r.z) * r.tx * dir - d.lane }; v.parked = false; if (o && !v.round) o.away = v;
  }
  home(v) { v.ai = v.route = v.getOn = null; if (v.riderModel) v.riderModel.mesh.visible = false; if (v.bag) v.bag.visible = false; v.parked = true; if (v.home) { v.pos.set(v.home[0], v.home[1], v.home[2]); v.heading = v.home[3]; } calm(v); G.vehicles.sync(v, 0); }
  // somebody else has pulled its rider off it
  lose(v) {
    for (const o of G.vehicles.outings) if (o.away === v) { o.away = null; o.lost = G.clock.day; v.day = G.clock.day; }
    if (v.route && v.route.by) v.route.by.thrown(v);
    if (v.driver) return; v.ai = v.route = v.getOn = null; v.parked = true; if (v.riderModel) v.riderModel.mesh.visible = false;
  }
  seeCar(v, r) {
    const g = v.g, f = r[7], ride = bit(f, 0); if (ride && v.broken) G.vehicles.wrecks.mend(v); if (!ride && (v.broken || v.goal || v.tip)) { g.ride = false; g.heard = true; return; } // (fleet.js)
    if (!ride && !v.holder && !g.ride && g.heard) return; // (it stands here as it does there)
    g.ride = ride; g.heard = true; g.x = r[1] / 50; g.y = r[2] / 50; g.z = r[3] / 50; g.h = r[4] / 256 * Math.PI * 2; g.speed = r[5] / 4 * (bit(f, 2) ? -1 : 1); g.pitch = (r[8] - 128) / 80; g.roll = (r[9] - 128) / 80; g.steer = (r[10] - 128) / 120; g.at = G.time;
    if (ride && !v.ai) { v.ai = { s: 0, dir: 1, cruise: 8, lane: 1.9 }; v.parked = false; calm(v); } else if (!ride) { v.ai = null; v.parked = true; }
    if (v.riderModel) { const on = bit(f, 3); if (on && !v.riderModel.mesh.visible) { if (v.rider.type === 'student') v.riderModel.wear(v.rider.model.o); G.vehicles.seat(v); } v.riderModel.mesh.visible = on; }
    if (v.bag) v.bag.visible = bit(f, 4); v.fallen = bit(f, 1) ? 1 : 0;
    if (!ride || Math.hypot(g.x - v.pos.x, g.z - v.pos.z) > 15) { v.pos.set(g.x, g.y, g.z); v.heading = g.h; v.pitch = g.pitch; v.roll = g.roll; v.speed = 0; }
  }
  // (vehicle.js update) true: nothing else moves it
  drive(v, dt) {
    const g = v.g; if (v.goal || (v.broken && !v.ai) || (v.tip && !v.ai)) return false; // (fleet.js)
    if (!v.ghost || !g || !(g.ride && v.ai) && !v.holder) return false;
    v.knock = v.tum = v.tip = null; v.hitT = 0; if (!g.ride) { v.speed = 0; return true; }
    this.glide(v, g, dt); const P = G.player, was = P.health;
    if (G.time - (v.grazeT ?? -9) > 1.5) { const [fx, fz] = v.forward(); G.vehicles.graze(v, fx, fz); if (P.health < was) v.grazeT = G.time; }
    return true;
  }
  glide(v, g, dt) {
    const late = Math.min(1.5, G.time - g.at), k = 1 - Math.exp(-9 * dt), q = v.pos;
    q.x += (g.x + Math.sin(g.h) * g.speed * late - q.x) * k; q.z += (g.z + Math.cos(g.h) * g.speed * late - q.z) * k; q.y += (g.y - q.y) * k;
    v.heading = dampAngle(v.heading, g.h, 9, dt); v.speed = g.speed; v.pitch += (g.pitch - v.pitch) * k; v.roll += (g.roll - v.roll) * k; v.steerAng += (g.steer - v.steerAng) * k;
  }

  // ---- what the police and the army came in, after another player
  seeForce(id, r) {
    const i = r[0] - FORCE, key = id + ':' + i; let c = this.convoy.get(key); const kind = this.on.kinds[r[6] - 1];
    if (i === HELI) { if (!c) { c = { h: G.force.chopper(), heli: true }; c.h.group.visible = true; c.h.pos.set(r[1] / 50, r[2] / 50, r[3] / 50); this.convoy.set(key, c); } }
    else { if (!['police', 'jeep', 'army'].includes(kind)) return; if (c && c.v.kind !== kind) { this.drop(c); c = null; } if (!c) { const v = G.force.make(kind, r[1] / 50, r[3] / 50, r[4] / 256 * Math.PI * 2); v.pos.y = r[2] / 50; G.scene.add(v.group); c = { v }; this.convoy.set(key, c); } }
    c.at = G.time; c.g = { x: r[1] / 50, y: r[2] / 50, z: r[3] / 50, h: r[4] / 256 * Math.PI * 2, speed: r[5] / 4, flags: r[7], pitch: (r[8] - 128) / 80, roll: (r[9] - 128) / 80, steer: (r[10] - 128) / 120, at: G.time };
  }
  drop(c) { if (c.heli) { c.h.rope(false); c.h.group.visible = false; G.scene.remove(c.h.group); } else G.scene.remove(c.v.group); }
  update(dt) {
    let near = Infinity;
    for (const c of [...this.convoy.values()]) {
      const g = c.g;
      if (c.heli) {
        const h = c.h, k = 1 - Math.exp(-6 * dt), late = Math.min(0.5, G.time - g.at);
        h.pos.x += (g.x + Math.sin(g.h) * g.speed * late - h.pos.x) * k; h.pos.y += (g.y - h.pos.y) * k; h.pos.z += (g.z + Math.cos(g.h) * g.speed * late - h.pos.z) * k; h.heading = dampAngle(h.heading, g.h, 5, dt);
        h.group.rotation.set(g.pitch, h.heading, g.roll, 'YXZ'); h.rotor.rotation.y += dt * 31; h.tail.rotation.x += dt * 47; const on = bit(g.flags, 0); h.rope(on, on ? Math.max(1, h.pos.y - G.terrain.h(h.pos.x, h.pos.z)) : 0);
        continue;
      }
      const v = c.v; this.glide(v, g, dt); G.vehicles.sync(v, dt); const on = bit(g.flags, 0), d = v.pos.distanceTo(G.player.pos); G.force.lights(v, on, bit(g.flags, 1), d); if (on) near = Math.min(near, d);
    }
    if (near < 130 && !G.force.star && (this.sirenT = (this.sirenT || 0) - dt) <= 0) { this.sirenT = 3.2; G.audio.siren(clamp(0.95 - near / 140, 0.1, 0.8)); }
  }
  // on the radar
  blips(l) { for (const c of [...this.convoy.values()]) { const q = c.heli ? c.h.pos : c.v.pos; l.push({ x: q.x, z: q.z, color: c.heli ? '#ff8a5a' : '#8fa0c8', icon: c.heli ? 'helicopter' : 'police' }); } }
}
