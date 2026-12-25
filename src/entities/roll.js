// Out of a vehicle that still goes fast (user: rolling like in GTA San Andreas): a leap to the
// side, head over heels along the ground for as long as it takes to slow down, and up again.
// player.roll while it lasts; how the body looks in it: humanoid.js (`roll`).
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, damp, dampAngle, angleDiff } from '../core/util.js';
import { place } from './chassis.js';

const TURN = Math.PI * 2, RISE = 0.5, DOWN = 1.05; // a full turn; seconds to get up; how far it is turned over when it touches the ground
const at = new THREE.Vector3();
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// The player has just been put down beside `v` on the side `side` (1 its left); `seat`: where the
// body still is. speed: how fast it went (metres a second, backwards below 0); hurt: what it costs.
export function leap(p, v, side, speed, seat, hurt) {
  const way = speed < 0 ? -1 : 1, sp = Math.min(24, Math.abs(speed) * 0.8), s = Math.sin(v.heading), c = Math.cos(v.heading), out = side * (v.spec.car ? 2.5 : 2.1);
  p.vel.set(s * way * sp + c * out, 0, c * way * sp - s * out);
  p.heading = Math.atan2(p.vel.x, p.vel.z);
  p.onGround = false; p.crouching = false; p.sprinting = false; p.minVy = 0;
  p.roll = { v, t: 0, air: v.spec.car ? 0.42 : 0.36, up: 0, a: 0, turns: 0, side: way * side, ox: seat.x - p.pos.x, oy: Math.max(0, seat.y - p.pos.y), oz: seat.z - p.pos.z, down: false, fall: 0, low: 0, h: v.heading + (way < 0 ? Math.PI : 0), hurt };
  p.model.roll = { a: 0, tuck: 0, dive: 0, k: 0, d: 0, z: 0 };
  p.model.landDip = 0;
  G.audio.swing(0.8); G.audio.climb();
}

function bumpInto(p, n) {
  const hard = -(p.vel.x * n.x + p.vel.z * n.z);
  if (hard <= 0) return;
  p.vel.x += n.x * hard * 1.25; p.vel.z += n.z * hard * 1.25; p.vel.x *= 0.7; p.vel.z *= 0.7;
  if (hard > 2.5) { G.audio.thud(null, clamp(hard / 9, 0.4, 1)); p.shake = Math.min(1, p.shake + hard / 14); if (p.health > 0) p.damage((hard - 2.5) * 1.6, 'กลิ้งไปชนเข้าอย่างจัง'); }
}

// One frame of it. False when the player is on their feet again.
export function rollStep(p, dt) {
  const r = p.roll, M = p.model.roll, P = G.physics;
  r.t += dt;
  const air = r.t < r.air, u = clamp(r.t / r.air, 0, 1);
  // over the ground, in steps too short to pass through a wall
  for (let left = Math.hypot(p.vel.x, p.vel.z) * dt, n = Math.max(1, Math.ceil(left / 0.24)), i = 0; i < n; i++) {
    p.pos.x += p.vel.x * dt / n; p.pos.z += p.vel.z * dt / n;
    if (P.resolveCircle(p.pos, 0.3, p.pos.y + 0.45, p.pos.y + 1.05) > 0) bumpInto(p, P.lastNormal);
  }
  if (r.t > 0.5) { const x = p.pos.x, z = p.pos.z; G.vehicles.pushCircle(p.pos, 0.32, p.pos.y); if (Math.hypot(p.pos.x - x, p.pos.z - z) > 0.01) { p.vel.x *= 0.5; p.vel.z *= 0.5; } }
  const g = P.groundAt(p.pos.x, p.pos.z, p.pos.y + 0.5);
  let speed = Math.hypot(p.vel.x, p.vel.z);
  if (air) p.pos.y = Math.max(g, damp(p.pos.y, g, 10, dt)); // (the leap itself is in how the body is drawn)
  else {
    // down a bank or over an edge: it falls, and rolls on where it lands
    if (p.pos.y - g > 0.12 || r.fall < 0) {
      r.fall -= 20 * dt; p.pos.y += r.fall * dt;
      if (p.pos.y <= g) {
        p.pos.y = g;
        if (r.fall < -4) { G.audio.thud(null, clamp(-r.fall / 10, 0.4, 1)); G.vehicles.wrecks.dust(p.pos.x, g, p.pos.z, 0.8); }
        if (r.fall < -11.5) p.damage((-r.fall - 11.5) * 14, 'ตกจากที่สูง');
        r.fall = 0;
      }
    } else p.pos.y = Math.max(g - 0.08, damp(p.pos.y, g, 26, dt));
    if (!r.down) { // (the blow is half when it touches the ground, half when it lies still: nobody faints in mid-air)
      r.down = true; G.audio.thud(null, clamp(0.35 + speed / 22, 0.4, 1)); p.shake = Math.min(1, p.shake + 0.25 + speed / 40); G.vehicles.wrecks.dust(p.pos.x, p.pos.y, p.pos.z, clamp(speed / 12, 0.3, 1));
      p.damage(Math.min(r.hurt / 2, p.health - 1), 'กระโดดลงจากรถ');
    }
    const drag = (r.fall ? 0 : (r.up ? 5 : 1) * speed + 3) * dt, k = speed > drag ? 1 - drag / speed : 0;
    p.vel.x *= k; p.vel.z *= k; speed *= k;
  }
  // turning over: as fast as it moves, within what the eye can follow
  if (air) { r.a = DOWN * Math.pow(u, 1.35); M.dive = ss(0, 0.45, u); M.tuck = 0; M.k = ss(0.05, 0.8, u); }
  else if (!r.up) {
    const was = r.a, end = TURN * (r.turns + 1), spin = clamp(speed / 0.42, 6.2, 11.5);
    r.a += spin * dt; M.dive = damp(M.dive, 0, 14, dt); M.tuck = damp(M.tuck, 1 - 0.3 * Math.max(0, -Math.cos(r.a)), 13, dt); M.k = 1;
    const back = TURN * r.turns + 2.2; if (was < back && r.a >= back) { G.audio.thud(null, clamp(speed / 16, 0.14, 0.6)); G.audio.rustle(); if (speed > 3) G.vehicles.wrecks.dust(p.pos.x, p.pos.y, p.pos.z, clamp(speed / 14, 0.25, 0.8)); }
    if (r.a >= end) { r.turns++; if ((speed < 4 || r.turns > 3) && !r.fall) { r.a = end; r.up = 1e-4; p.damage(r.hurt / 2, 'กระโดดลงจากรถ'); } }
  } else {
    // the last bit of the turn brings the feet under it, then up it gets
    r.up += dt; const w = clamp(r.up / RISE, 0, 1);
    M.dive = 0; M.tuck = (1 - ss(0.12, 0.95, w)); M.k = 1 - ss(0.75, 1, w); M.rise = Math.sin(Math.PI * clamp(w * 1.05, 0, 1));
    if (w >= 1) { endRoll(p); return false; }
  }
  const lean = air ? Math.sin(Math.PI * u) * 0.5 : r.up ? 0 : 0.16 * Math.sin(r.a), over = air ? ss(0.2, 1, u) : r.up ? 1 - ss(0, 0.5, r.up / RISE) : 1;
  M.a = r.a % TURN; if (r.up) M.a = 0; M.d = r.side * 0.46 * over; M.z = -r.side * lean;
  r.low = damp(r.low, r.up ? 0 : 1, r.up ? 9 : 7, dt); p.crouching = false;
  const to = Math.atan2(p.vel.x, p.vel.z); if (speed > 0.8 && Math.abs(angleDiff(p.heading, to)) < 1.2) p.heading = dampAngle(p.heading, to, 8, dt); // (not round about after a wall)
  // drawn: from the seat, in a bow, down to the ground
  const e = 1 - ss(0, 1, u), m = p.model.mesh; r.x = r.ox * e; r.z = r.oz * e; r.y = r.oy * (1 - u * u) + (air ? 0.34 * Math.sin(Math.PI * Math.min(1, u * 1.15)) : 0);
  m.position.set(p.pos.x + r.x, p.pos.y + r.y, p.pos.z + r.z); m.rotation.set(0, r.h + angleDiff(r.h, p.heading) * ss(0.1, 0.9, u), 0);
  m.visible = p.mode !== 'fp' || !!G.cutCam; // (from inside it, only the ground going round)
  p.camFx = { pitch: -0.42 * (1 - Math.cos(r.a)) * r.low, roll: r.side * 0.42 * Math.sin(r.a) * r.low };
  return true;
}

// it is over: on the feet, or knocked out, or put somewhere else
export function endRoll(p) {
  if (!p.roll) return;
  p.roll = null; p.model.roll = null; p.camFx = null; p.model.mesh.visible = true;
  p.onGround = true; p.fallStartY = p.pos.y; p.minVy = 0; p.jumpCool = 0.1; p.bob = 0;
}

// where the seat is that somebody is just leaving
export function seatOf(v, H, ride) { return place(v, v.spec.seat[0], ride, v.spec.seat[1], at); }
