// Out of a vehicle that still goes fast (user: rolling like in GTA San Andreas): a leap to the
// side, head over heels along the ground for as long as it takes to slow down, and up again.
// player.roll while it lasts; how the body looks in it: humanoid.js (`roll`). Thrown off a motorbike in
// a crash, or dragged out of a car (haul.js), it is no leap: `toss`, limbs flying, until it lies there.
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
  if (r.toss) return tossStep(p, r, M, P, dt);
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

// The body is thrown (user: in a crash the motorbike flew away and the rider just stood there). from: where it
// is now; (vx, vy, vz) metres a second; hurt: what the fall costs, `why` in words; v: what it comes off.
export function toss(p, { from, vx, vy, vz, hurt = 0, why = '', v = null }) {
  if (p.health <= 0 || p.down) return;
  const l = Math.hypot(vx, vz), h = l > 0.5 ? Math.atan2(vx, vz) : p.heading;
  p.pos.set(from.x, from.y, from.z); p.vel.set(vx, 0, vz);
  p.heading = h; p.onGround = false; p.crouching = p.sprinting = false; p.minVy = 0; p.dismount = null;
  p.roll = { toss: true, v, t: 0, vy, a: 0, w: clamp(l * 0.55, 3.4, 9), dir: 1, hits: 0, wild: Math.random() * 9, side: Math.random() < 0.5 ? -1 : 1, lie: 0, up: 0, low: 0, hurt, why, x: 0, y: 0, z: 0, blend: 0.28 };
  p.model.roll = { a: 0, tuck: 0, dive: 0, k: 0, d: 0, z: 0, loose: 0 };
  p.model.landDip = 0; p.model.set('air', false);
  G.audio.swing(1.1);
}
const FLAT = Math.PI / 2, STAY = 0.42, PUSH = 0.85; // lying on the face; seconds it stays there, and to get up from it
function tossStep(p, r, M, P, dt) {
  const y0 = p.pos.y, V = p.vel;
  let speed = Math.hypot(V.x, V.z);
  for (let n = Math.max(1, Math.ceil(speed * dt / 0.24)), i = 0; i < n; i++) {
    p.pos.x += V.x * dt / n; p.pos.z += V.z * dt / n;
    if (P.resolveCircle(p.pos, 0.3, p.pos.y + 0.4, p.pos.y + 0.95) > 0) { // against a wall: back it comes, and down
      const q = P.lastNormal, hard = -(V.x * q.x + V.z * q.z);
      if (hard > 0) {
        V.x = (V.x + q.x * hard * 1.42) * 0.72; V.z = (V.z + q.z * hard * 1.42) * 0.72;
        if (hard > 2.5) { G.audio.thud(null, clamp(hard / 9, 0.4, 1)); p.shake = Math.min(1, p.shake + hard / 16); G.vehicles.wrecks.dust(p.pos.x, p.pos.y + 0.4, p.pos.z, 0.5); r.hurt += Math.min(9, (hard - 2.5) * 0.7); r.w *= 0.75; }
      }
    }
  }
  const g = P.groundAt(p.pos.x, p.pos.z, p.pos.y + 0.5);
  // over the bonnet of a car it flies; lower down it is stopped by it
  if (p.pos.y - g < 0.4 && r.t > 0.12) {
    const x = p.pos.x, z = p.pos.z; G.vehicles.pushCircle(p.pos, 0.3, p.pos.y);
    const dx = p.pos.x - x, dz = p.pos.z - z, l = Math.hypot(dx, dz);
    if (l > 1e-3) { const k = Math.min(0, (V.x * dx + V.z * dz) / l); V.x -= dx / l * k * 1.2; V.z -= dz / l * k * 1.2; P.resolveCircle(p.pos, 0.3, p.pos.y + 0.45, p.pos.y + 1.05); }
  }
  // up, down, a bounce or two
  r.vy -= 17 * dt; p.pos.y += r.vy * dt;
  let down = false;
  if (r.vy > 0) p.pos.y = Math.max(p.pos.y, g);
  else if (p.pos.y <= g) {
    const fall = -r.vy; p.pos.y = Math.max(g - 0.05, Math.min(g, y0 + 6 * dt)); down = true;
    if ((fall > 2.2 || !r.hits) && !r.lie) {
      G.audio.thud(null, clamp(0.3 + fall / 10, 0.4, 1)); p.shake = Math.min(1, p.shake + 0.12 + fall / 26); G.vehicles.wrecks.dust(p.pos.x, g, p.pos.z, clamp(0.35 + speed / 16, 0.4, 1));
      if (!r.hits) { V.x *= 0.8; V.z *= 0.8; if (r.hurt > 0) p.damage(Math.min(r.hurt / 2, p.health - 1), r.why); } // (the rest when it lies still: nobody faints in mid-air)
      if (fall > 11.5) p.damage((fall - 11.5) * 14, 'ตกจากที่สูง');
      r.hits++;
    }
    r.vy = fall > 3.4 && r.hits < 4 && !r.lie ? fall * 0.32 : 0;
    speed = Math.hypot(V.x, V.z);
    const drag = (3.2 + (r.lie ? 4 : 0.75) * speed) * dt, k = speed > drag ? 1 - drag / speed : 0; V.x *= k; V.z *= k; speed *= k;
  }
  // over and over, forwards or backwards as it goes, and on to its face or its back
  const h = p.heading, along = V.x * Math.sin(h) + V.z * Math.cos(h);
  if (!r.lie) {
    if (Math.abs(along) > 1) r.dir = along < 0 ? -1 : 1;
    if (down) r.w = damp(r.w, clamp(speed / 0.5, 3.6, 10.5), 6, dt);
    const was = r.a; r.a += r.dir * r.w * dt;
    const full = Math.round((r.a - r.dir * FLAT) / TURN) * TURN + r.dir * FLAT; // where it would lie flat
    if (r.hits && down && (was - full) * r.dir < 0 && (r.a - full) * r.dir >= 0) { if (speed < 3.4 || r.t > 4.5) { r.a = full; r.lie = 1e-4; r.end = full - r.dir * FLAT; G.audio.thud(null, 0.35); G.audio.rustle(); } else if (speed > 2) { G.audio.thud(null, clamp(speed / 18, 0.14, 0.5)); G.vehicles.wrecks.dust(p.pos.x, p.pos.y, p.pos.z, clamp(speed / 16, 0.25, 0.7)); } }
    const l = clamp(0.35 + speed / 9, 0.4, 1);
    M.loose = damp(M.loose, l, 10, dt); M.dive = damp(M.dive, down ? 0.35 : 0.7, 7, dt); M.tuck = damp(M.tuck, down ? 0.42 : 0.16, 7, dt); M.k = Math.min(1, M.k + dt / 0.16);
    M.d = damp(M.d, r.side * 0.5 * Math.sin(r.t * 5 + r.wild), 6, dt); M.z = damp(M.z, r.side * 0.42 * Math.sin(r.t * 3.4 + r.wild * 2), 6, dt); // (never straight over)
  } else if (r.lie < STAY || !down) {
    if (down) r.lie += dt; M.loose = damp(M.loose, 0, 9, dt); M.tuck = damp(M.tuck, 0.06, 9, dt); M.dive = damp(M.dive, 0.3, 8, dt); M.d = damp(M.d, 0, 8, dt); M.z = damp(M.z, 0, 8, dt);
    if (r.lie >= STAY) { p.damage(r.hits ? r.hurt / 2 : r.hurt, r.why); if (p.health <= 0) return true; }
  } else {
    // hands on the ground, the knees come under it, and up
    r.up += dt; const w = clamp(r.up / PUSH, 0, 1), k = ss(0.05, 0.72, w);
    r.a = lerpTo(r.end + r.dir * FLAT, r.end, k); M.loose = M.d = M.z = 0; M.dive = 0.3 * (1 - ss(0, 0.35, w)); M.tuck = Math.max(0.06 * (1 - w), 0.92 * ss(0.05, 0.5, w) * (1 - ss(0.56, 0.98, w))); M.rise = Math.sin(Math.PI * w); M.k = 1 - ss(0.86, 1, w);
    if (w >= 1) { endRoll(p); return false; }
  }
  M.a = r.a % TURN; r.low = damp(r.low, r.up > 0.35 ? 0 : 1, r.up ? 5 : 8, dt);
  if (p.mode === 'tp' && r.t < 0.9 && p.pitch > -0.24) p.pitch = damp(p.pitch, -0.24, 7, dt); // from a little above: over a car in between
  const m = p.model.mesh; m.position.copy(p.pos); m.rotation.set(0, h, 0); m.visible = p.mode !== 'fp' || !!G.cutCam;
  const c = r.lie ? 1 : Math.cos(r.a); p.camFx = { pitch: -0.4 * (1 - c) * r.low * (r.up ? 0 : 1), roll: r.side * (r.lie ? 0.5 * r.low : 0.45 * Math.sin(r.a) * r.low) };
  return true;
}
const lerpTo = (a, b, k) => a + (b - a) * k;

// it is over: on the feet, or knocked out, or put somewhere else
export function endRoll(p) {
  if (!p.roll) return;
  p.roll = null; p.model.roll = null; p.camFx = null; p.model.mesh.visible = true;
  p.onGround = true; p.fallStartY = p.pos.y; p.minVy = 0; p.jumpCool = 0.1; p.bob = 0;
}

// where the seat is that somebody is just leaving
export function seatOf(v, H, ride) { return place(v, v.spec.seat[0], ride, v.spec.seat[1], at); }
