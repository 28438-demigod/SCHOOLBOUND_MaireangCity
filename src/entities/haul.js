// Whoever is after the player drags them out of a vehicle that has stopped (user: an animation of it):
// up to the door, open with it, both hands on them, a heave, and out they fly past, on to the ground
// (roll.js toss). Until the hands are on them there is still time to drive away.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, lerp, dampAngle, damp } from '../core/util.js';
import { place, tilt } from './chassis.js';
import { toss } from './roll.js';

const SEC = 1.2, HOLD = 0.3, OUT = 0.55; // how long it takes; from when on they are held; when they come out (parts of it)
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const at = new THREE.Vector3();

export class Hauls {
  constructor(all) { this.all = all; this.list = []; }

  // Where `n` has to stand to get at the player: beside the seat, on the side they are nearest to or where
  // there is room. A place of its own that goes along with the vehicle (runner.js: `round`). Null: it is moving.
  door(n) {
    const p = G.player, v = p.vehicle;
    if (!v || p.mount || v.tum || v.tip || Math.abs(v.speed) > 2.5) return null;
    const spot = (side) => {
      const [x, z] = v.toWorld(side * v.spec.stand[0], v.spec.stand[1]), y = G.physics.groundAt(x, z, v.pos.y + 0.6);
      if (Math.abs(y - v.pos.y) > 0.7 || !G.physics.free(x, y + 0.35, z, 0.26, 1.3)) return null;
      const q = (v.spots || (v.spots = {}))[side] || (v.spots[side] = { round: true, side }); q.x = x; q.y = y; q.z = z;
      return q;
    };
    const near = n.pos.distanceTo(v.pos) < 2.6 && n.doorAt && n.doorAt.v === v ? n.doorAt.side : v.sideOf(n.pos.x, n.pos.z), q = spot(near) || spot(-near);
    n.doorAt = q && { v, side: q.side };
    return q;
  }
  // One step of somebody who stands `d` metres from the middle of the vehicle. True when the hauling begins.
  try(n, dt, d, open, words) {
    const p = G.player, v = p.vehicle;
    if (p.hauled || !open || p.mount || Math.abs(v.speed) > 1.5) { n.pullT = 0; return false; }
    const q = this.door(n), there = q && Math.hypot(q.x - n.pos.x, q.z - n.pos.z) < 0.6;
    n.pullT = there || d < (v.spec.car ? 1.9 : 1.5) + (q ? 0 : 0.4) ? (n.pullT || 0) + dt : 0;
    if (n.pullT < (there ? 0.3 : 0.9)) return false; // (not quite there, but as near as one gets)
    n.pullT = 0; this.start(n, q ? q.side : v.sideOf(n.pos.x, n.pos.z), words);
    return true;
  }
  start(n, side, words) {
    const p = G.player, v = p.vehicle;
    p.hauled = { v, n, side, t: 0, state: n.state, h: n.heading, x: n.pos.x, z: n.pos.z };
    this.list.push(p.hauled); n.grip = true; n.stunT = 0; n.swingT = 0; n.hitPending = 0; n.way = null;
    n.model.set('guard', false); n.model.set('armed', false);
    n.say(words, 2); if (n.name) G.hud.subtitle(n.name, words, 1.8);
  }
  // hands off: it is over, or something came between
  drop(q) {
    const i = this.list.indexOf(q), p = G.player;
    if (i < 0) return;
    this.list.splice(i, 1); q.n.grip = false; q.n.model.jack = null;
    if (p.hauled === q) { p.hauled = p.glance = null; if (!q.v.flap) q.v.openDoor(q.side, 0); if (p.vehicle === q.v) { p.model.set('ride', true); this.all.sync(q.v, 0); } }
  }
  // held fast: neither the throttle nor the door answers any more
  get fast() { const q = G.player.hauled; return !!q && q.t > SEC * HOLD; }

  update(dt) { for (const q of [...this.list]) this.step(q, dt); }
  step(q, dt) {
    const p = G.player, { v, n, side } = q, S = v.spec, M = p.model, inside = p.hauled === q;
    if (!n.present || n.out || n.state !== q.state || (inside && (p.vehicle !== v || p.mount || v.tum || v.tip || p.health <= 0 || !p.control || (Math.abs(v.speed) > 2 && q.t < SEC * HOLD)))) { this.drop(q); return; }
    q.t += dt;
    const u = Math.min(1, q.t / SEC), grab = ss(0.06, 0.34, u), heave = ss(0.4, 0.66, u), c = Math.cos(v.heading), s = Math.sin(v.heading);
    if (inside && u > HOLD) v.speed = damp(v.speed, 0, 12, dt);
    // they: up to it, squarely in front of the seat, a step in, and with the heave a step back and round
    const [sx, sz] = v.toWorld(side * S.stand[0], S.stand[1]), step = side * (-0.1 * grab + 0.32 * heave), back = -0.12 * heave, k0 = ss(0, 0.16, u);
    n.pos.x = lerp(q.x, sx + step * c + back * s, k0); n.pos.z = lerp(q.z, sz - step * s + back * c, k0);
    G.physics.resolveCircle(n.pos, 0.22, n.pos.y + 0.45, n.pos.y + 1.5);
    n.heading = dampAngle(n.heading, v.heading - side * lerp(S.car ? 1.45 : 1.3, 2.5, heave * (1 - ss(0.8, 1, u))), 15, dt);
    n.model.jack = { u, side, car: !!S.car };
    if (S.car && !q.opened) { q.opened = true; G.audio.door(v.pos); }
    if (S.car && inside) v.openDoor(side, ss(0, 0.3, u));
    if (!q.felt && u > 0.3) { q.felt = true; G.audio.rustle(); p.shake = Math.min(1, p.shake + 0.15); M.hitT = 0.3; M.hitSide = -side; }
    if (inside) {
      // the player: held on to, over towards them, half out of the seat already
      const k = ss(0.32, OUT, u), ry = v.seatY(M.H), x = lerp(S.seat[0], side * (S.stand[0] - 0.45), k), y = ry + (S.car ? 0.1 : 0.06) * Math.sin(Math.PI * k) - k * ry * 0.3, z = lerp(S.seat[1], S.stand[1] - 0.12, k), m = M.mesh;
      q.free = k > 0.45; place(v, x, y, z, m.position);
      m.rotation.set(0, v.heading + side * 0.6 * k, 0, 'YXZ'); m.quaternion.premultiply(tilt(v, 1)); m.rotateZ(-side * 0.85 * k); m.visible = !S.car || u > 0.2;
      p.glance = { yaw: side * 1.35, pitch: -0.05 - 0.25 * k, k: ss(0.04, 0.26, u) }; // (from inside their head: at whoever has come for them)
      if (u >= OUT) this.out(q);
    }
    if (u >= 1) { n.atkCd = 1; this.drop(q); }
  }
  // out they come, past whoever pulled, a little backwards
  out(q) {
    const p = G.player, { v, side } = q, c = Math.cos(v.heading), s = Math.sin(v.heading), a = side * 0.62, b = -0.78, f = p.model.mesh.position.clone();
    p.hauled = p.glance = null; v.speed = 0;
    this.all.exit(p, true);
    if (v.spec.car) v.flap = { side, t: 0.14 }; else { v.fallen = 0.001; v.fallSide = -side; }
    f.x += side * 0.18 * c; f.z -= side * 0.18 * s;
    toss(p, { from: f, vx: (c * a + s * b) * 3.7, vy: 1.9, vz: (-s * a + c * b) * 3.7, hurt: 5, why: 'โดนลากลงจากรถ', v });
    G.audio.swing(1.1); G.audio.climb(); p.shake = Math.min(1, p.shake + 0.25);
  }
}
