// Somebody who rides a scooter of their own about the school: finds the way over the map for
// motorbikes (roads.js), keeps clear of people and cars, parks it and gets off. ป้าจิ๊บ with the
// food (delivery.js) and กีกี้ just for fun (joyride.js). n: the person, v: the scooter.
import { G } from '../core/game.js';
import { clamp, damp, dampAngle, angleDiff } from '../core/util.js';
import { calm } from '../entities/chassis.js';
import { roadNearest } from '../world/campus.js';
import { BIKES, centre, lay } from './roads.js';

export const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Rider {
  constructor(n) { this.n = n; this.v = null; this.at = null; this.t = 0; }

  who() { const p = G.player; return p.vehicle ? p.vehicle.pos : p.pos; }
  far(pos, d) { return flat(pos, this.who()) > d; }
  // the scooter can be had: nobody sits on it
  get free() { const v = this.v; return !v.driver && !v.ai; }

  // sets out for a square, from where the scooter stands or is just now
  drive(to) {
    const v = this.v, from = BIKES.near(v.pos.x, v.pos.z, 5), path = from >= 0 && to >= 0 && BIKES.path(from, to);
    if (!path) return false;
    const way = lay(path.map(centre)), p = this.who(), P = G.physics, old = v.route;
    for (const q of way.pts) { const c = { x: q[0], z: q[1] }, y = P.groundAt(c.x, c.z, G.terrain.h(c.x, c.z) + 0.5); P.resolveCircle(c, 0.85, y + 0.42, y + 2.2, 3); q[0] = c.x; q[1] = c.z; } // (the rounded corners not too near a wall)
    this.aim = { x: p.x, z: p.z };
    v.route = { by: this, way, i: Math.min(1, way.pts.length - 1), t: 0, still: 0, held: old ? old.held : 0, heldAt: old ? old.heldAt : null };
    v.parked = false;
    return true;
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
      const w0 = want;
      if (Math.abs(rx) < 14 && Math.abs(rz) < 14) block(o.pos.x, o.pos.z, o.spec.car ? 1.7 : 0.9, S.len + o.spec.len + 1.1);
      if (want < w0 && want < 0.6) r.jam = G.time;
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
    if (r.still > 1.1) { // held up: squeezes past somebody's vehicle; backs away a little from anything else, and squeezes past the next time
      r.still = 0; G.audio.horn('bike', v.pos);
      if (r.jam === G.time || r.held % 2) r.push = G.time + 3; else r.back = G.time + 1.2;
      r.held++; r.heldAt = v.pos.clone();
    } else if (r.heldAt && flat(v.pos, r.heldAt) > 10) { r.held = 0; r.heldAt = null; } // (past it: a few meetings on the way are no reason to give up)
    const near = this.at === 'ride' && pd < 4.6 && Math.abs(p.y - v.pos.y) < 1 && G.physics.lineOfSight(v.pos.x, v.pos.y + 1.2, v.pos.z, p.x, p.y + 1.2, p.z);
    if (left < 0.9 || near || r.held > 5 || (r.held && left < 9 && this.at === 'ride')) { this.halt(v); return; }
    G.audio.engineStart(v.id, v.spec.voice); const [loud, side] = G.audio.from(v.pos, 5, 65); G.audio.engineSet(v.id, clamp(Math.abs(v.speed) / S.max, 0, 1) + 0.1, loud * 0.8, side);
  }
  // rolls into its place, and gets off; true when that is done
  park(dt) {
    const v = this.v;
    if (!v.getOn && this.t < 0.9) { v.pos.x = damp(v.pos.x, v.home[0], 5, dt); v.pos.z = damp(v.pos.z, v.home[2], 5, dt); v.heading = dampAngle(v.heading, v.home[3], 5, dt); v.speed = 0; v.pos.y = G.physics.groundAt(v.pos.x, v.pos.z, v.pos.y + 0.4); return false; }
    if (!v.getOn) { v.pos.set(v.home[0], v.home[1], v.home[2]); v.heading = v.home[3]; calm(v); this.down(); }
    return !G.vehicles.climbing(v, dt);
  }
  // gets off
  down() { const v = this.v, b = this.stand = G.vehicles.beside(v, 1); v.speed = 0; v.getOn = { ...b, t: 0, off: true }; }
}
