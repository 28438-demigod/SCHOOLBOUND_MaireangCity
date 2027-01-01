// กีกี้ of ม.5/3 rides round the school on a yellow scooter just for fun (user): from the garage behind
// อาคารการงาน, where it stands most of the time (user), to three or four places, back again, and a good
// while later once more. The player may borrow it while it stands there.
import { G } from '../core/game.js';
import { damp } from '../core/util.js';
import { Vehicle } from '../entities/vehicle.js';
import { letter } from '../entities/models.js';
import { calm } from '../entities/chassis.js';
import { Humanoid } from '../entities/humanoid.js';
import { BIKES } from './roads.js';
import { Rider, flat } from './rider.js';

const HOME = [89.9, -5.7, Math.PI / 2 + 0.04]; // (they stand beside it: `post` in cast.js)
const STOPS = [[69.6, 46], [91.5, 40], [90.5, -34], [69.4, -58], [69.2, -76], [48, -25], [14, -9], [-24, -8], [66.5, 80]];

export class Joyride extends Rider {
  // at: null (beside it), round, home, in
  constructor() {
    super(G.npcs.get('kiki'));
    const n = this.n, v = this.v = G.vehicles.add(new Vehicle('giorno', '#f4c21b', ...HOME));
    letter(v, 'กีกี้ 5/3', '#2a2118', [[0.27, 0.219, 0.575, -0.45, Math.PI / 2], [0.27, -0.219, 0.575, -0.45, -Math.PI / 2]]);
    Object.assign(v, { home: [v.pos.x, v.pos.y, v.pos.z, v.heading], day: G.clock.day, keeper: n.id, words: 'เอาไปลองได้ แต่ห้ามล้มนะ สีเพิ่งเคลือบ!', wait: 'แป๊บนะ ขอวนให้ครบรอบก่อน เดี๋ยวให้ยืม', rider: n });
    G.vehicles.prized.push(v); // (taken and left somewhere: it stands here again later)
    const m = v.riderModel = new Humanoid(n.def.look, true);
    m.set('ride', true); m.mesh.visible = false; v.group.add(m.mesh);
    this.rest = 60; this.legs = []; this.pause = 0; this.hi = -99; this.gone = 0;
    G.on('timeSkip', () => { if (this.at) this.settle(); });
  }
  begin() { if (this.at) this.settle(); this.t = 0; this.rest = 60; }
  go(at) { this.at = at; this.t = 0; }

  // beside it, with nothing else on
  get ready() {
    const n = this.n, v = this.v, id = G.clock.phase().id;
    return n.present && !n.out && n.state === 'idle' && n.goalKey === 'stay:post' && !n.scripted && id !== 'assembly' && G.conduct.stars < 4 && G.talk.n !== n && this.free && !v.tip && !v.tum && !v.getOn &&
      flat(v.pos, { x: v.home[0], z: v.home[2] }) < 1.2 && flat(n.pos, v.pos) < 2.5 && !!BIKES.grid;
  }
  // time to go home, or something is going on in the school
  get enough() { const n = this.n, c = G.clock; return G.conduct.stars > 3 || (!c.always && (c.minute < n.arrive || c.minute >= n.leave)); }

  // off they go
  start() {
    const n = this.n, v = this.v, m = v.riderModel, at = [n.pos.x, n.pos.z];
    const s = [...STOPS]; this.legs = [];
    for (let k = 3 + (Math.random() < 0.5 ? 1 : 0); k--;) this.legs.push(s.splice(Math.floor(Math.random() * s.length), 1)[0]);
    this.go('round'); this.pause = 0;
    if (!this.next()) { this.at = null; this.rest = 60; return; }
    n.say('ไปวนรอบนึง เดี๋ยวมา!', 2);
    n.hide(); n.goal = { key: 'drive', type: 'hide', node: 'houses' }; n.goalKey = 'drive';
    m.wear(n.model.o); m.mesh.visible = true; // (in what they have on today)
    v.getOn = { side: 1, at, t: 0 };
  }
  // on to the next place, or back to where it stands
  next() {
    const v = this.v, last = !this.legs.length || this.enough, q = last ? [v.home[0], v.home[2]] : this.legs.shift();
    if (last) this.go('home');
    if (!this.drive(BIKES.near(q[0], q[1], 4))) return false;
    v.route.held = 0;
    return true;
  }

  steer(v, dt) {
    if (this.pause > 0) { // one foot on the ground, looking about
      this.pause -= dt; v.steerAng = damp(v.steerAng, 0, 4, dt); v.speed = damp(v.speed, 0, 5, dt); G.vehicles.move(v, dt, false);
      const [loud, side] = G.audio.from(v.pos, 5, 65); G.audio.engineStart(v.id, v.spec.voice); G.audio.engineSet(v.id, 0.08, loud * 0.6, side);
      return;
    }
    super.steer(v, dt);
    const p = G.player;
    if (v.route && !v.getOn && !p.vehicle && G.time - this.hi > 45 && Math.abs(v.speed) > 3 && flat(v.pos, p.pos) < 7) { this.hi = G.time; G.audio.horn('bike', v.pos); G.hud.subtitle(this.n.name, ['ปี๊น ๆ ไปก่อนนะ!', 'ลมเย็นจังหู!', 'วนรอบที่สามแล้ววันนี้!'][Math.floor(Math.random() * 3)], 2.4); }
  }
  halt(v) {
    v.steerAng = 0;
    if (this.at === 'round') { this.pause = 1.5 + Math.random() * 3; if (!this.next()) this.settle(); return; }
    v.route = null; v.speed *= 0.3; G.audio.engineStop(v.id);
    if (flat(v.pos, { x: v.home[0], z: v.home[2] }) < 6) this.go('in'); else this.settle();
  }
  // off it, on foot beside it
  foot() {
    const n = this.n, v = this.v, { side, at } = this.stand;
    v.riderModel.mesh.visible = false; v.parked = true; v.getOn = null; v.speed = 0; v.day = G.clock.day;
    this.at = null; this.t = 0; this.rest = 170 + Math.random() * 90;
    n.fallT = 0; n.stunT = 0;
    n.appear(at[0], G.physics.groundAt(at[0], at[1], v.pos.y + 0.6), at[1], v.heading - side * Math.PI / 2);
    n.setPose(null); n.state = 'idle'; n.goalKey = '';
    if (flat(n.pos, { x: n.def.post[0], z: n.def.post[1] }) < 0.8 && G.npcs.decide(n).key === 'stay:post') this.stay();
  }
  // knocked or pulled off it: on foot now (vehicle.js unseat), and the scooter lies where it fell
  thrown(v) { this.spilt = true; G.audio.engineStop(v.id); v.getOn = null; this.at = null; this.pause = 0; this.t = 0; this.rest = 60; }
  // everything in its place again at once
  settle() {
    const n = this.n, v = this.v;
    v.route = null; v.getOn = null; v.riderModel.mesh.visible = false; G.audio.engineStop(v.id);
    this.at = null; this.pause = 0; this.t = 0; this.rest = 150;
    if (!v.driver) { v.parked = true; v.pos.set(v.home[0], v.home[1], v.home[2]); v.heading = v.home[3]; calm(v); v.day = G.clock.day; G.vehicles.sync(v, 0); }
    if (n.out) return;
    this.stay();
  }
  // where they belong at this hour, at once
  stay() {
    const n = this.n; n.goal = G.npcs.decide(n); n.goalKey = n.goal ? n.goal.key : '';
    const t = n.goal && n.goal.type !== 'hide' ? G.npcs.goalTarget(n) : null;
    if (t) { n.appear(t.x, t.y, t.z); G.npcs.arrive(n); } else n.hide();
  }

  update(dt) {
    const n = this.n, v = this.v;
    if (v.ghost || (G.online && !G.online.folk.hosting)) { this.at = null; this.t = 0; return; } // (several players: one device sees to it, folk.js)
    this.t += dt;
    if (!this.at) {
      if (!BIKES.grid && G.time % 0.12 < dt && this.t > 3) BIKES.prepare(); // (one row of the map at a time)
      // left lying about by the player: กีกี้ fetches it while nobody looks (vehicle.js carHome)
      this.gone = this.free && !v.getOn && flat(v.pos, { x: v.home[0], z: v.home[2] }) > 1.2 ? this.gone + dt : 0;
      if (G.player.vehicle === v) this.spilt = false;
      if (this.gone > (this.spilt ? 40 : 600)) { this.gone = 0; this.spilt = false; v.day = -1; } // (not soon: what the player parks stays where it was parked, user)
      if (this.t > this.rest) { if (this.ready) this.start(); else this.t = this.rest - 3; }
      return;
    }
    if (v.riderModel.mesh.visible && v.tum) { G.vehicles.unseat(v, Math.random() - 0.5, Math.random() - 0.5, 3, 'ram'); return; } // (thrown off)
    if (this.at === 'in') { if (this.park(dt)) this.foot(); return; }
    if (!v.route || this.t > 200) this.settle();
  }
}
