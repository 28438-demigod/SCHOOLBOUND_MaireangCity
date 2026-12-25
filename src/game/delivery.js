// ป้าจิ๊บ brings the food (user): ring her up in the phone and order, and she comes on her green
// scooter, as near to the player as a motorbike gets, walks the rest of the way with the bag, hands
// it over and rides home again. One order at a time.
import { G } from '../core/game.js';
import { clamp, damp, dampAngle, angleDiff, el, fmtMoney } from '../core/util.js';
import { Vehicle, letter } from '../entities/vehicle.js';
import { calm, right } from '../entities/chassis.js';
import { Humanoid } from '../entities/humanoid.js';
import { armMesh } from '../entities/arms.js';
import { roadNearest } from '../world/campus.js';
import { BIKES, M, cell, centre, lay } from './roads.js';
import { ROAD_SHOP } from './activities.js';
import { saveGame } from './state.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const OPEN = 360, CLOSE = 1215; // when she picks the phone up
const COOK = 9;                 // seconds
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Delivery {
  // at: null (nothing to do), cook, out (to the scooter), ride, off (getting off), bring, give, back (to the scooter), home, in
  constructor() {
    const n = this.n = G.npcs.get('shopkeeper'), rs = G.world.spots.roadShop;
    this.door = { x: 0, y: 0, z: 0, round: true }; // beside the car the player sits in (`round`: runner.js goes round that car as well)
    this.roads = BIKES; this.at = null; this.t = 0; this.order = null; this.load = false; // (load: the food is made, she has it with her)
    const v = this.v = G.vehicles.add(new Vehicle('filano', '#3f9d6a', rs.park[0], rs.park[2], rs.h - Math.PI / 2));
    letter(v, 'ป้าจิ๊บ', '#f4f6f2', [[0.26, 0.212, 0.575, -0.36, Math.PI / 2], [0.26, -0.212, 0.575, -0.36, -Math.PI / 2]]);
    Object.assign(v, { home: [v.pos.x, v.pos.y, v.pos.z, v.heading], day: G.clock.day, keeper: n.id, words: 'เอ้า นั่นรถป้า! ยืมแล้วเอามาคืนด้วยนะลูก!', rider: n });
    G.vehicles.prized.push(v); // (taken and left somewhere: it stands here again the next day)
    const m = v.riderModel = new Humanoid({ ...n.def.look, helmet: '#f2ead6' }, true);
    m.set('ride', true); m.mesh.visible = false; v.group.add(m.mesh);
    const bag = v.bag = armMesh('lunch'); bag.position.set(0, 0.79, 0.27); bag.rotation.y = Math.PI / 2; bag.visible = false; v.group.add(bag); // (on the hook in front of her knees)
    G.on('timeSkip', () => this.skip());
  }
  // a saved game with food paid for and not brought yet
  begin() { if (this.at) this.settle(); this.at = null; const o = G.state.order; this.order = null; this.load = false; if (o) { G.state.money += o.price; G.state.order = null; } }

  who() { const p = G.player; return p.vehicle ? p.vehicle.pos : p.pos; }
  get riding() { return this.at === 'ride' || this.at === 'home'; }
  get place() { return this.v.riderModel.mesh.visible ? this.v.pos : this.n.pos; }
  far(pos, d) { return flat(pos, this.who()) > d; }
  go(at) { this.at = at; this.t = 0; this.goal = null; this.n.way = null; }

  // ---- the order
  // why there is nothing to be had just now
  closed() {
    const c = G.clock, n = this.n;
    if (n.out || n.state === 'fall') return ['ไม่มีใครรับสาย'];
    if ((c.minute < OPEN || c.minute > CLOSE) && !this.at) return ['ไม่มีใครรับสาย ร้านเปิด 06:00–20:15'];
    if (G.time - n.hurtAt < 90 || ['brawl', 'flee'].includes(n.state)) return ['ป้าจิ๊บตัดสายทิ้ง น่าจะยังโกรธอยู่'];
    return null;
  }
  refuse() {
    const v = this.v;
    if (this.order) return 'ป้าทำให้อยู่จานหนึ่งแล้ว เอาจานนี้ให้ถึงมือก่อนนะลูก';
    if (v.driver === G.player) return 'เอารถป้ามาคืนก่อน แล้วค่อยสั่ง!';
    if (!this.at && (v.tip || flat(v.pos, { x: v.home[0], z: v.home[2] }) > 3)) return 'รถป้าหายไปไหนก็ไม่รู้ วันนี้ไปส่งให้ไม่ได้ลูก เดินมาเอาที่ร้านนะ';
    if (G.conduct.stars > 3) return 'โอ๊ย ตำรวจเต็มโรงเรียน ป้าไม่กล้าเข้าไปหรอกลูก!';
    return null;
  }
  buy([name, price, heal]) {
    const s = G.state;
    s.money -= price; s.stats.foodEaten++;
    this.order = s.order = { name, price, heal };
    G.audio.cash(); saveGame(s);
    if (!this.at) this.go('cook');
    G.hud.notify(`ป้าจิ๊บกำลังทำ <b>${name}</b> เดี๋ยวขี่รถมาส่งให้ <small>ดู 🛵 ในแผนที่</small>`, 'money', 4.5);
  }
  // the food paid for is not coming: `back`: the money does
  drop(back, text) {
    const o = this.order;
    this.order = G.state.order = null; this.load = this.v.bag.visible = false; this.n.model.arm = this.n.def.look.arm || null;
    if (o && back) G.state.money += o.price;
    if (o && text) G.hud.notify(text + (back ? ` <small>ได้เงินคืน ${fmtMoney(o.price)}</small>` : ''), back ? '' : 'bad', 4);
  }
  hand() {
    const o = this.order;
    if (!o) return;
    this.drop(false);
    G.activities.hand({ name: o.name, heal: o.heal });
    G.hud.notify(`ได้ <b>${o.name}</b> จากป้าจิ๊บแล้ว <small>หาที่นั่งกิน หรือกด E เพื่อยืนกิน</small>`, 'money', 4);
    G.audio.message(); G.emit('bought', o.name, 'โทรสั่ง');
  }

  // ---- where to
  // the square next to the player, by the way one still has to walk from there
  spot() {
    const g = BIKES.map(), p = this.who(), foot = G.force.onFoot(), P = G.physics;
    let best = -1, be = Infinity;
    const cars = G.vehicles.list.filter((o) => o !== this.v && Math.abs(o.pos.x - p.x) < 60 && Math.abs(o.pos.z - p.z) < 60).map((o) => [o.pos.x, o.pos.z, o.spec.nose + 0.9]);
    const see = (k, f) => { // (not right beside a parked car, nor squeezed in between things)
      if (f >= be) return;
      const [x, z] = centre(k);
      if (cars.some((o) => Math.hypot(o[0] - x, o[1] - z) < o[2]) || !P.free(x, g.y[k] + 0.35, z, 0.95, 1.3)) return;
      be = f; best = k;
    };
    const c = cell(p.x, p.z);
    for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { // straight across
      const k = c + j * M.w + i, [x, z] = centre(k), d = Math.hypot(x - p.x, z - p.z);
      if (g.ok[k] && !g.roof[k] && d > 2.4 && d < be && Math.abs(g.y[k] - p.y) < 0.8 && P.lineOfSight(p.x, p.y + 1.2, p.z, x, g.y[k] + 1.2, z)) see(k, d);
    }
    for (const q of G.world.nav.nodes) { // by the paths
      const f = foot[q.id];
      if (!(f < be)) continue;
      const a = cell(q.x, q.z);
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const k = a + j * M.w + i;
        if (!g.ok[k] || g.roof[k] || Math.abs(g.y[k] - q.y) > 0.8) continue;
        const [x, z] = centre(k);
        if (Math.hypot(x - p.x, z - p.z) > 2.4) see(k, f + Math.hypot(x - q.x, z - q.z));
      }
    }
    return best >= 0 ? best : BIKES.near(p.x, p.z, 40);
  }
  // sets out for a square, from where the scooter stands or is just now
  drive(to) {
    const v = this.v, from = BIKES.near(v.pos.x, v.pos.z, 5), path = from >= 0 && to >= 0 && BIKES.path(from, to);
    if (!path) return false;
    const way = lay(path.map(centre)), p = this.who(), P = G.physics, old = v.route;
    for (const q of way.pts) { const c = { x: q[0], z: q[1] }, y = P.groundAt(c.x, c.z, G.terrain.h(c.x, c.z) + 0.5); P.resolveCircle(c, 0.85, y + 0.42, y + 2.2, 3); q[0] = c.x; q[1] = c.z; } // (the rounded corners not too near a wall)
    this.aim = { x: p.x, z: p.z };
    v.route = { by: this, way, i: Math.min(1, way.pts.length - 1), t: 0, still: 0, held: old ? old.held : 0 };
    v.parked = false;
    return true;
  }
  mount(side) {
    const n = this.n, v = this.v, m = v.riderModel, at = [n.pos.x, n.pos.z];
    if (n.present) n.hide(); // (into the saddle)
    n.scripted = true; n.goalKey = 'errand';
    if (v.tip) { right(v, 0.4); }
    m.mesh.visible = true; v.bag.visible = this.load; v.getOn = side ? { side, at, t: 0 } : null;
    if (!side) G.vehicles.seat(v);
    this.go(this.load ? 'ride' : 'home');
    if (!this.drive(this.load ? this.spot() : BIKES.near(v.home[0], v.home[2], 4))) this.giveUp();
  }
  // no way on for the scooter: on foot from here, unless that is too far
  giveUp() {
    if (this.at === 'ride' && !this.far(this.v.pos, 120)) { this.halt(this.v); return; }
    if (this.load) this.drop(true, 'ป้าจิ๊บหาทางเข้าไปหาไม่ได้');
    this.settle();
  }

  // ---- on the scooter (vehicle.js calls this)
  steer(v, dt) {
    if (G.vehicles.climbing(v, dt)) return;
    const r = v.route, W = r.way, S = v.spec, last = W.pts.length - 1, reach = 1.7 + Math.abs(v.speed) * 0.24;
    r.t += dt;
    while (r.i < last && Math.hypot(W.pts[r.i][0] - v.pos.x, W.pts[r.i][1] - v.pos.z) < reach) r.i++;
    const [tx, tz] = W.pts[r.i], ang = angleDiff(v.heading, Math.atan2(tx - v.pos.x, tz - v.pos.z)), left = W.total - W.at[r.i] + Math.hypot(tx - v.pos.x, tz - v.pos.z);
    const p = this.who(), pd = flat(p, v.pos), [fx, fz] = v.forward();
    let want = Math.min(roadNearest(v.pos.x, v.pos.z).dist < 5 ? 14.5 : 8, Math.sqrt(Math.max(0, left) * 5) + 0.5) * (1 - Math.min(0.72, Math.abs(ang) * 0.85)), turn = clamp(ang * 1.7, -S.steer, S.steer);
    const ahead = 1.8 + Math.abs(v.speed) * 0.5, y = v.pos.y + 0.7;
    if (!G.physics.lineOfSight(v.pos.x, y, v.pos.z, v.pos.x + fx * ahead, y + Math.sin(v.pitch || 0) * ahead, v.pos.z + fz * ahead)) want = Math.min(want, 2.6); // (towards a wall: gently round the corner)
    const block = (x, z, wide, gap) => { const dx = x - v.pos.x, dz = z - v.pos.z, a = dx * fx + dz * fz; if (a > 0 && a < 12 && Math.abs(dx * fz - dz * fx) < wide) want = Math.min(want, Math.max(0, (a - gap) * 1.4)); };
    block(p.x, p.z, 0.9, 1.6);
    if (!(r.push > G.time)) for (const o of G.vehicles.list) {
      const rx = o.pos.x - v.pos.x, rz = o.pos.z - v.pos.z;
      if (o === v || o.driver === G.player || Math.abs(rx) > 26 || Math.abs(rz) > 26) continue;
      if (Math.abs(rx) < 14 && Math.abs(rz) < 14) block(o.pos.x, o.pos.z, o.spec.car ? 1.7 : 0.9, S.len + o.spec.len + 1.1);
      if (Math.abs(o.speed) < 2 || rx * fx + rz * fz < 0) continue;
      const [ox, oz] = G.vehicles.velOf(o), wx = ox - fx * v.speed, wz = oz - fz * v.speed, t = clamp(-(rx * wx + rz * wz) / (wx * wx + wz * wz + 0.01), 0, 2.2); // looks both ways before crossing
      if (t > 0 && Math.hypot(rx + wx * t, rz + wz * t) < 2.6) want = Math.min(want, 0.6);
    }
    let folk = false;
    for (const n of G.npcs.list) if (n.present && n.state !== 'fall' && Math.abs(n.pos.x - v.pos.x) < 7 && Math.abs(n.pos.z - v.pos.z) < 7 && Math.abs(n.pos.y - v.pos.y) < 1.5) { const dx = n.pos.x - v.pos.x, dz = n.pos.z - v.pos.z, a = dx * fx + dz * fz; if (a > 0 && a < 6 && Math.abs(dx * fz - dz * fx) < 1) folk = true; }
    if (folk) { want = Math.min(want, 3.4); if (!(r.hornT > G.time)) { r.hornT = G.time + 4; G.audio.horn('bike', v.pos); } }
    if (r.back > G.time) { want = -1.7; turn = -turn; } // backs away from what is in front, the other way round
    v.speed = damp(v.speed, want, want < v.speed ? 4 : 1.7, dt);
    v.steerAng = damp(v.steerAng, turn, 9, dt);
    const x0 = v.pos.x, z0 = v.pos.z;
    G.vehicles.move(v, dt, false);
    if (v.route !== r) return; // (knocked over)
    G.npcs.hitAt(v.pos.x + fx * S.len, v.pos.z + fz * S.len, S.r + 0.2, fx * v.speed, fz * v.speed, Math.min(4.4, Math.abs(v.speed)), true, 1, v.pos.y); // people step out of the way
    r.still = Math.hypot(v.pos.x - x0, v.pos.z - z0) < 0.7 * dt ? r.still + dt : Math.max(0, r.still - dt);
    if (r.still > 1.1) { // held up: backs away a little, and the next time squeezes past what is in the way
      r.still = 0; G.audio.horn('bike', v.pos);
      if (r.held++ % 2) r.push = G.time + 3; else r.back = G.time + 1.2;
    }
    const near = this.at === 'ride' && pd < 4.6 && Math.abs(p.y - v.pos.y) < 1 && G.physics.lineOfSight(v.pos.x, v.pos.y + 1.2, v.pos.z, p.x, p.y + 1.2, p.z);
    if (left < 0.9 || near || r.held > 5 || (r.held && left < 9 && this.at === 'ride')) { this.halt(v); return; }
    G.audio.engineStart(v.id, 'bike'); const [loud, side] = G.audio.from(v.pos, 5, 65); G.audio.engineSet(v.id, clamp(Math.abs(v.speed) / S.max, 0, 1) + 0.1, loud * 0.8, side);
  }
  halt(v) {
    v.route = null; v.speed *= 0.3; v.steerAng = 0; G.audio.engineStop(v.id);
    if (this.at === 'home' && this.far(v.pos, 45)) { this.settle(); return; }
    if (this.at === 'home' && flat(v.pos, { x: v.home[0], z: v.home[2] }) < 6) { this.go('in'); return; }
    if (this.load && !this.far(v.pos, 60)) { G.audio.horn('bike', v.pos); setTimeout(() => G.audio.horn('bike', v.pos), 260); }
    this.go('off'); this.down();
  }
  // gets off
  down() { const v = this.v, b = this.stand = G.vehicles.beside(v, 1); v.speed = 0; v.getOn = { ...b, t: 0, off: true }; }
  // off the scooter, on foot beside it
  foot() {
    const n = this.n, v = this.v, { side, at } = this.stand;
    v.riderModel.mesh.visible = false; v.bag.visible = false; v.parked = true; v.getOn = null; v.speed = 0;
    n.scripted = true; n.goalKey = 'errand'; n.fallT = 0; n.stunT = 0;
    n.appear(at[0], G.physics.groundAt(at[0], at[1], v.pos.y + 0.6), at[1], v.heading - side * Math.PI / 2);
    n.setPose(null); n.state = 'errand';
    n.model.arm = this.load ? 'lunch' : n.def.look.arm || null;
  }

  // ---- on foot (npc.js calls this): returns the pace
  step(n, dt) {
    const p = G.player, R = G.npcs.runner, v = this.v;
    if (n.stunT > 0) { n.stunT -= dt; return 0; }
    if (this.at === 'bring' || this.at === 'give') {
      const q = p.vehicle, to = this.who(), d = flat(to, n.pos), dy = Math.abs(to.y - n.pos.y);
      if (q) { const b = G.vehicles.beside(q, q.sideOf(n.pos.x, n.pos.z)); Object.assign(this.door, { x: b.at[0], y: q.pos.y, z: b.at[1] }); }
      const here = !G.bout.on && (q ? flat(this.door, n.pos) < 0.7 && Math.abs(q.speed) < 1.5 : d < 1.75) && dy < 1.3 && p.health > 0;
      if (this.at === 'give') {
        n.heading = dampAngle(n.heading, Math.atan2(to.x - n.pos.x, to.z - n.pos.z), 9, dt);
        n.model.set('point', this.t < 1);
        if (this.order && this.t > 0.55) { if (!here || !p.control) { n.model.set('point', false); this.go('bring'); return 0; } this.hand(); n.say(pick(['นี่ลูก ร้อน ๆ เลย กินให้หรอยนะ', 'ได้แล้วลูก ระวังร้อนนะ', 'กินให้หมดจานนะลูก อย่าไปซ่าให้ครูไล่']), 3); G.hud.subtitle(n.name, n.speech.text, 3); }
        if (this.t > 2.1) { n.model.set('point', false); this.go('back'); }
        return 0;
      }
      if (here && p.control && !G.cutCam && !p.mount && G.physics.lineOfSight(n.pos.x, n.pos.y + 1.2, n.pos.z, to.x, to.y + 1, to.z)) { this.go('give'); return 0; }
      this.lostT = d > 25 && flat(to, this.aim) > 30 ? (this.lostT || 0) + dt : 0;
      if (this.lostT > 1.5 && this.free && flat(n.pos, v.pos) < d) { this.lostT = 0; n.say('อ้าว ไปไหนแล้วลูก!', 2.5); this.go('out'); return 0; } // back on the scooter, after them
      return q ? R.go(n, this.door, d > 12 ? 3.4 : 2.3, dt, { hold: 0.1, near: 0.4 }) : R.go(n, to, d > 12 ? 3.4 : 2.3, dt, { hold: 1.2, near: 1.1 });
    }
    // to the scooter, wherever it stands
    if (!this.goal || flat(v.pos, this.goal.v) > 0.6) { const b = G.vehicles.beside(v, v.sideOf(n.pos.x, n.pos.z)); this.goal = { x: b.at[0], y: v.pos.y, z: b.at[1], side: b.side, v: { x: v.pos.x, z: v.pos.z } }; n.way = null; }
    const g = this.goal, d = flat(g, n.pos);
    if (d < 0.35 || (this.t > 25 && d < 3)) { this.mount(g.side); return 0; }
    return R.go(n, g, d > 14 ? 3.2 : 1.9, dt, { hold: 0.05, near: 0.4 });
  }
  // the scooter can be had: nobody sits on it
  get free() { const v = this.v; return !v.driver && !v.ai; }

  // ---- things that go wrong
  // hit by the player, on foot or off the scooter: that is the end of it
  struck() {
    if (!this.at) return;
    const had = this.order, on = this.at !== 'cook';
    this.drop(false, `ป้าจิ๊บโกรธแล้ว! ไม่ส่ง <b>${had ? had.name : ''}</b> ให้ และไม่คืนเงินด้วย`);
    if (on) this.release();
    this.at = null;
  }
  thrown(v) { v.bag.visible = false; this.struck(); }
  // back to her own ways, from where she is; the scooter goes home when nobody looks
  release() {
    const n = this.n, v = this.v;
    v.route = null; v.getOn = null; v.riderModel.mesh.visible = false; v.bag.visible = false; G.audio.engineStop(v.id);
    n.scripted = false; n.goalKey = ''; n.model.arm = n.def.look.arm || null; n.model.set('point', false);
    if (n.state === 'errand') n.state = 'idle';
    if (!v.driver) { v.parked = true; v.day = -1; }
    this.at = null;
  }
  // everything in its place again at once, out of sight
  settle() {
    const n = this.n, v = this.v;
    this.release();
    if (!v.driver) { v.pos.set(v.home[0], v.home[1], v.home[2]); v.heading = v.home[3]; calm(v); v.day = G.clock.day; G.vehicles.sync(v, 0); }
    if (n.out) return;
    n.goal = G.npcs.decide(n); n.goalKey = n.goal ? n.goal.key : '';
    const t = n.goal && n.goal.type !== 'hide' ? G.npcs.goalTarget(n) : null;
    if (t) { n.appear(t.x, t.y, t.z); G.npcs.arrive(n); } else n.hide();
    if (this.order) this.go('cook'); // (ordered while she was on her way back)
  }
  // some hours later: she has left the food with the player
  skip() {
    if (this.at) this.settle();
    this.at = null;
    this.hand();
  }

  update(dt) {
    if (!this.at) return;
    const n = this.n, v = this.v;
    this.t += dt;
    BIKES.prepare(); // (a few rows more of the map)
    if (this.at === 'cook') {
      if (n.out) { this.struck(); return; }
      const ready = n.state === 'idle' && n.goalKey === 'shop';
      if (!ready && n.present && !this.far(n.pos, 60)) this.t = Math.min(this.t, COOK - 1); // (she is not at the stove yet)
      if (this.t < COOK || !BIKES.grid) return;
      if (!this.free) { this.drop(true, 'รถป้าจิ๊บไม่อยู่ เลยมาส่งไม่ได้'); this.at = null; return; }
      G.hud.notify('🛵 ป้าจิ๊บออกจากร้านแล้ว', '', 3);
      this.load = true;
      if (!n.present || this.far(n.pos, 60)) this.mount(0);
      else { n.releaseSeat(); n.setPose(null); n.scripted = true; n.goalKey = 'errand'; n.state = 'errand'; n.path = null; n.model.arm = 'lunch'; this.go('out'); }
      return;
    }
    if (v.riderModel.mesh.visible && v.tum) { G.vehicles.unseat(v, Math.random() - 0.5, Math.random() - 0.5, 3, 'ram'); return; } // (thrown off)
    if (this.riding) {
      if (!v.route) return;
      const p = this.who();
      if (this.at === 'home') { if (this.t > 2 && this.far(v.pos, 80)) this.settle(); return; }
      this.lookT = (this.lookT || 0) - dt;
      if (this.lookT <= 0 && !v.getOn && flat(p, this.aim) > 7) { this.lookT = 1.6; if (!this.drive(this.spot())) this.giveUp(); } // the player has gone on
      if (this.t > 150) this.giveUp();
    } else if (this.at === 'off') { if (!G.vehicles.climbing(v, dt)) { this.foot(); if (!this.load) { this.release(); if (this.order) this.go('cook'); return; } n.say(pick(['ข้าวมาแล้วลูก!', 'มาส่งข้าวจ้า!', 'ใครสั่งข้าวลูก!']), 2.5); this.go('bring'); } }
    else if (this.at === 'in') { // rolls into its place in front of the shop, and gets off
      if (!v.getOn && this.t < 0.9) { v.pos.x = damp(v.pos.x, v.home[0], 5, dt); v.pos.z = damp(v.pos.z, v.home[2], 5, dt); v.heading = dampAngle(v.heading, v.home[3], 5, dt); v.speed = 0; v.pos.y = G.physics.groundAt(v.pos.x, v.pos.z, v.pos.y + 0.4); return; }
      if (!v.getOn) { v.pos.set(v.home[0], v.home[1], v.home[2]); v.heading = v.home[3]; calm(v); this.down(); }
      if (!G.vehicles.climbing(v, dt)) { this.foot(); this.release(); v.day = G.clock.day; if (this.order) this.go('cook'); }
    } else { // on foot
      if (n.state === 'idle' || n.state === 'pause') { n.state = 'errand'; n.way = null; } // (back on her feet)
      if (n.out) { this.struck(); return; }
      if ((this.at === 'back' || this.at === 'out') && !this.free && n.state === 'errand') { // somebody has taken it
        n.say('เอ้า! รถป้าหายไปไหนแล้ว!', 3); G.hud.subtitle(n.name, n.speech.text, 3);
        if (this.load) this.go('bring'); else { this.drop(true, 'รถป้าจิ๊บหาย เลยมาส่งไม่ได้'); this.release(); }
      } else if (this.at === 'back' && this.far(n.pos, 85)) this.settle();
      else if ((this.at === 'back' || this.at === 'out') && this.t > 70) { this.drop(true, 'ป้าจิ๊บไปเอารถไม่ได้'); this.release(); }
      else if (this.load && this.t > 110) { this.drop(true, 'ป้าจิ๊บหาไม่เจอ เลยกลับร้านไปแล้ว'); this.go('back'); }
    }
  }
  blips(out) { if (this.at && this.at !== 'cook') { const q = this.place; out.push({ x: q.x, y: q.y, z: q.z, color: '#4fce86', icon: '🛵' }); } }

  // ---- in the phone (menus.js): whom to ring up, and the call
  page(ui) {
    const n = this.n, { body } = ui, shut = this.closed(), l = el('div', 'plist');
    body.innerHTML = '<div class="phone-title">โทรศัพท์</div>';
    const e = el('div', 'pitem ig-row', `${G.friends.avatar(n)}<span class="who"><b>${n.name}</b><small>สั่งข้าว ส่งถึงที่ · ${shut ? '⚪ ร้านปิด' : this.order ? '🛵 กำลังมาส่ง' : '🟢 ร้านเปิด'}</small></span><span class="call">📞</span>`);
    e.onclick = () => this.call(ui);
    l.appendChild(e); body.appendChild(l);
    ui.setItems([e], 'dial');
  }
  call(ui) {
    const { body } = ui, n = this.n;
    G.audio.ring();
    body.innerHTML = `<div class="ig-call">${G.friends.avatar(n, true)}<div><b>${n.name}</b><small class="st">กำลังโทร...</small></div></div><div class="ig-ans ans"></div>`;
    const st = body.querySelector('.st'), ans = body.querySelector('.ans'), l = el('div', 'plist');
    body.appendChild(l);
    const live = () => body.isConnected && body.contains(l), say = (t) => { ans.textContent = `“${t}”`; G.audio.click(); };
    const rows = (list) => { l.innerHTML = ''; ui.setItems(list.map(([html, run, off]) => { const e = el('div', 'pitem' + (off ? ' done' : ''), html); e.onclick = run; l.appendChild(e); return e; }), 'dial-call'); body.scrollTop = 0; };
    const bye = ['🔴 <b>วางสาย</b>', () => { G.audio.back(); this.page(ui); }];
    const order = ['🍛 <b>สั่งข้าว</b>', () => { const no = this.refuse(); if (no) { say(no); return; } say('วันนี้เอาไหรดีลูก?'); food(); }];
    const food = () => rows([...ROAD_SHOP.map((it) => [`<b>${it[0]}</b> ${fmtMoney(it[1])}<br><small>❤️ เลือด +${Math.round(it[2])}</small>`, () => {
      if (G.state.money < it[1]) { say(`เงินไม่พอลูก จานนี้ ${it[1]} บาท`); return; }
      const no = this.refuse();
      if (no) { say(no); return; }
      this.buy(it);
      say(pick([`${it[0]} หนึ่งที่ ได้เลยลูก เดี๋ยวป้าขี่รถไปส่ง!`, `รับทราบจ้า ${it[0]} ร้อน ๆ รอแป๊บนะลูก`]));
      rows([track, bye]);
    }, G.state.money < it[1]]), bye]);
    const track = ['🛵 <b>ถึงไหนแล้ว?</b>', () => say(this.whereabouts())];
    rows([bye]);
    setTimeout(() => {
      if (!live()) return;
      const no = this.closed();
      if (no) { st.textContent = no[0]; G.audio.back(); return; }
      st.textContent = 'กำลังคุยสาย';
      say(this.order ? pick(['ว่าไงลูก ใจเย็น ๆ นะ', 'จ้า ๆ ใกล้แล้วลูก']) : pick(['ฮัลโหล ร้านป้าจิ๊บจ้า', 'จ้า ร้านป้าจิ๊บ รับไหรดีลูก?', 'ว่าไงลูก หิวแล้วหรือ?']));
      rows(this.order ? [track, bye] : [order, bye]);
    }, 1300);
  }
  whereabouts() {
    const d = Math.round(flat(this.place, this.who()) / 10) * 10;
    if (!this.order) return 'ส่งแล้วไม่ใช่หรือลูก?';
    if (this.at === 'cook') return pick(['กำลังผัดอยู่ลูก หอมเลย!', 'ใกล้เสร็จแล้ว ไข่ดาวกำลังกรอบ']);
    if (this.at === 'out') return 'กำลังจะขึ้นรถแล้วลูก';
    if (!this.load) return 'เดี๋ยวป้ากลับถึงร้านแล้วทำให้เลย';
    if (this.at === 'ride') return d > 15 ? `ป้าอยู่บนรถแล้ว อีกสัก ${d} เมตรถึง` : 'ถึงแล้วลูก มองหาป้าเลย!';
    return `ป้าถือข้าวเดินไปหาอยู่ อยู่${G.friends.placeName(this.n.pos.x, this.n.pos.y, this.n.pos.z)}แล้ว`;
  }
}
