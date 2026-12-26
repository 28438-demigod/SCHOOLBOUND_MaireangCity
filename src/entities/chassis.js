// How a vehicle sits on the ground (user): it leans and climbs with the ground under its wheels,
// leaves it over a crest, and after a hard knock, or a drop, it tumbles as a rigid body
// (core/rigid.js), all the way round, until it is back on its wheels or lies there.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, damp, dampAngle } from '../core/util.js';
import { Body, GRAVITY } from '../core/rigid.js';

const e1 = new THREE.Euler(0, 0, 0, 'YXZ'), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const BELLY = 0.2, LIP = 0.42; // under the middle; how high the bumper is, and the highest step a wheel climbs

// Everything that only lasts while it moves
export function calm(v) {
  v.speed = 0; v.steerAng = 0; v.knock = null; v.hitT = 0; v.fallen = 0; v.vy = 0; v.air = 0;
  v.tum = v.tip = v.ease = null; v.rearing = 0; v.up = false; v.sway = 0; v.rollOut = 0; v.dip = 0; v.lastSp = 0;
  settle(v);
}
// put down where it is: as the ground lies there
export function settle(v) {
  v.pitch = v.roll = 0;
  for (let i = 0; i < 3; i++) { const [, k, j] = support(v); v.pitch = clamp(Math.atan(k), -0.9, 0.9); v.roll = v.spec.car ? clamp(Math.atan(j), -0.7, 0.7) : 0; }
}

// A stiff bar on the ground: `l` high behind, `m` under its middle, `r` ahead, each `a` away.
// Its height and slope; on its belly over an edge it stays as it was (k), as far as it can.
function rest(l, m, r, a, k) {
  const y = (l + r) / 2;
  return m <= y ? [y, (r - l) / (2 * a)] : [m, clamp(k, (r - m) / a, (m - l) / a)];
}
// [height, slope ahead, slope to the left] at which the ground carries it
export function support(v) {
  const S = v.spec, P = G.physics, s = Math.sin(v.heading), c = Math.cos(v.heading), tp = Math.tan(v.pitch), tr = Math.tan(v.roll), A = S.axle, W = S.track, N = S.nose;
  const at = (a, b, up = LIP) => P.groundAt(v.pos.x + s * a + c * b, v.pos.z + c * a - s * b, v.pos.y + a * tp + b * tr + up, 0.05, false);
  const m = at(0, 0) - (S.car ? BELLY : 0.12);
  let f, b, side = [m, 0];
  if (W) { const fl = at(A, W), fr = at(A, -W), bl = at(-A, W), br = at(-A, -W); f = (fl + fr) / 2; b = (bl + br) / 2; side = rest((fr + br) / 2, m, (fl + bl) / 2, W, tr); }
  else { f = at(A, 0); b = at(-A, 0); }
  // the bumpers ride up a bank before the wheels get there
  f = Math.max(f, b + (at(N, 0, LIP * 2) - LIP - b) * 2 * A / (N + A));
  b = Math.max(b, f + (at(-N, 0, LIP * 2) - LIP - f) * 2 * A / (N + A));
  const long = rest(b, m, f, A, tp);
  return [Math.max(long[0], side[0]), long[1], side[1]];
}

// One step over the ground on its wheels. Returns how hard it came down (metres a second), 0 mostly.
export function follow(v, dt) {
  const [y, k, j] = support(v), S = v.spec, sp = v.speed, was = v.pitch;
  const vy = v.vy - GRAVITY * dt, yf = v.pos.y + vy * dt, gap = yf - y, ap = Math.atan(k), ar = S.car ? Math.atan(j) : 0;
  let land = 0;
  if (gap <= 0) {
    if (v.air > 0.1) land = Math.max(0, sp * Math.sin(ap) - vy);
    const up = v.pos.y + Math.max(0, sp * Math.sin(was)) * dt;
    v.pos.y = v.air > 0.1 || y < up ? y : damp(up, y, 24, dt);
    v.air = 0;
    v.pitch = damp(v.pitch, ap, 18, dt); v.roll = damp(v.roll, ar, 16, dt);
    v.vy = clamp(sp * Math.sin(v.pitch), -12, 9);
  } else {
    v.pos.y = yf; v.vy = vy; v.air += dt;
    if (gap < 0.22) { v.pitch = damp(v.pitch, ap, 7, dt); v.roll = damp(v.roll, ar, 7, dt); }
    else if (Math.abs(sp) > 1.5) v.pitch = damp(v.pitch, clamp(Math.atan2(vy, Math.abs(sp)) * 0.75, -0.8, 0.8) * (sp < 0 ? -1 : 1), 2, dt); // (the nose follows the way it goes)
  }
  v.gap = Math.max(0, gap);
  v.turnP = v.turnP * 0.7 + (v.pitch - was) / Math.max(dt, 1e-3) * 0.3;
  return land;
}

// ---- coming off its wheels
function shape(S) {
  const c = S.com, a = S.axle, w = S.track, t = S.top - c;
  if (!S.car) return [[0, -c, a], [0, -c, -a], [0.33, 1 - c, 0.42], [-0.33, 1 - c, 0.42], [0.13, 0.78 - c, -0.6], [-0.13, 0.78 - c, -0.6], [0.27, 0.3 - c, 0], [-0.27, 0.3 - c, 0], [0, 0.95 - c, 0.55]];
  const h = S.half * 0.96, n = S.nose * 0.97, l = 0.55 - c, r = h * 0.8, [r0, r1] = S.roof;
  return [[w, -c, a], [-w, -c, a], [w, -c, -a], [-w, -c, -a], [h, l, n], [-h, l, n], [h, l, -n], [-h, l, -n], [r, t, r1], [-r, t, r1], [r, t, r0], [-r, t, r0]];
}
const facing = (v, q = q1) => q.setFromEuler(e1.set(-v.pitch - v.rearing, v.heading, v.roll + v.lean));
// From here on it is a body of its own, moving as it did.
export function loosen(v) {
  if (v.tum) return v.tum;
  const S = v.spec, b = new Body(shape(S), [S.half, S.top / 2, S.nose], S.car ? { bounce: 0.22, grip: 0.62, free: 4 } : { bounce: 0.22, grip: 0.5, free: 0 }), K = v.knock, s = Math.sin(v.heading), c = Math.cos(v.heading);
  if (v.tip) { b.q.copy(v.tip.q); b.p.copy(v.tip.p); }
  else { facing(v, b.q); b.p.copy(v.pos).addScaledVector(v1.set(0, 1, 0).applyQuaternion(b.q), S.com); }
  b.v.set(s * v.speed + (K ? K.x : 0), v.vy, c * v.speed + (K ? K.z : 0));
  b.w.set(-v.turnP, 0, 0).applyQuaternion(b.q); b.w.y += (v.speed / S.wheelbase) * Math.tan(v.steerAng) + (K ? K.w : 0);
  v.tum = b; v.tumT = 0; v.tip = v.ease = v.knock = null; v.air = 0; v.rearing = 0; v.up = false;
  if (!S.car && !(v.fallen > 0)) v.fallen = 0.001; // (down, for everybody else)
  return b;
}

// One step of the tumbling. `hit(nx, nz, hard, collider)` is told about walls. True when it is over.
export function tumble(v, dt, hit) {
  const b = v.tum, S = v.spec, P = G.physics;
  v.tumT += dt;
  b.step(dt, (x, z, y) => P.groundAt(x, z, y + 0.45, 0.02, false));
  // walls, against the three circles it is made of from above
  b.axis(0, 0, 1, v1);
  for (const k of [1, -1, 0]) {
    const R = S.r * 0.92, cx = b.p.x + v1.x * S.len * k, cy = b.p.y + v1.y * S.len * k, cz = b.p.z + v1.z * S.len * k, c = { x: cx, z: cz };
    if (!P.resolveCircle(c, R, cy - 0.25, cy + 0.35, 2)) continue;
    b.p.x += c.x - cx; b.p.z += c.z - cz;
    const n = P.lastNormal, px = c.x - n.x * R, pz = c.z - n.z * R, rx = px - b.p.x, ry = cy - b.p.y, rz = pz - b.p.z;
    const vx = b.v.x + b.w.y * rz - b.w.z * ry, vz = b.v.z + b.w.x * ry - b.w.y * rx, vn = vx * n.x + vz * n.z;
    if (vn >= -0.05) continue;
    const t = v2.set(rx, ry, rz).cross(new THREE.Vector3(n.x, 0, n.z)), kk = 1 + b.spin(t.clone()).cross(new THREE.Vector3(rx, ry, rz)).dot(new THREE.Vector3(n.x, 0, n.z)), j = -(vn < -2 ? 1.22 : 1) * vn / Math.max(1, kk);
    b.push(n.x * j, 0, n.z * j, px, cy, pz);
    if (hit) hit(n.x, n.z, -vn, n.collider);
  }
  const g = P.groundAt(b.p.x, b.p.z, b.p.y + 0.3, 0.02, false), l = Math.hypot(v1.x, v1.z), up = b.upright;
  v.pos.x = b.p.x; v.pos.z = b.p.z; v.pos.y = damp(v.pos.y, b.touching ? g : Math.max(g, b.p.y - S.com), 18, dt);
  if (l > 0.5 && (up > 0.2 || !S.car)) v.heading = dampAngle(v.heading, Math.atan2(v1.x, v1.z), 14, dt);
  v.speed = Math.hypot(b.v.x, b.v.z);
  // back on its wheels?
  if (S.car && v.tumT > 0.12 && b.wheels > 2 && Math.abs(v1.y) < 0.85) {
    const left = b.axis(1, 0, 0, v2).y, w = b.w, yaw = w.y;
    if (up > 0.62 && Math.abs(left) < 0.6 && Math.hypot(w.x, w.z) < 1.5 && Math.abs(b.jolt) < 5) {
      const h = Math.atan2(v1.x, v1.z), s = Math.sin(h), c = Math.cos(h), along = b.v.x * s + b.v.z * c;
      const K = { x: b.v.x - along * s, z: b.v.z - along * c, w: clamp(yaw, -3, 3) };
      ease(v, 0.12);
      v.heading = h; v.pitch = Math.asin(clamp(v1.y, -1, 1)); v.roll = Math.asin(clamp(left / Math.max(0.3, Math.cos(v.pitch)), -1, 1)); v.speed = along; v.vy = b.v.y; v.air = 0;
      v.pos.y = b.p.y - S.com * up; v.knock = Math.hypot(K.x, K.z) > 0.25 || Math.abs(K.w) > 0.15 ? K : null; v.tum = null;
      return true;
    }
  }
  if (b.still < 0.3 && v.tumT < 9) return false;
  v.speed = 0; v.knock = null; v.vy = 0; v.pos.y = g; v.steerAng = 0;
  if (S.car && up < 0.8) { v.tip = { q: b.q.clone(), p: b.p.clone(), t: 0 }; v.tum = null; return true; }
  ease(v, 0.3); // (a motorbike lies on one side or the other)
  if (!S.car) { const left = b.axis(1, 0, 0, v2).y; v.fallSide = left < 0 ? -1 : 1; v.fallen = 1; v.lean = v.fallSide * 1.36; }
  if (l > 0.2) v.heading = Math.atan2(v1.x, v1.z);
  v.tum = null; settle(v);
  return true;
}
// from how it is drawn now, over `dur` seconds, to how it stands; `hop`: up in between
function ease(v, dur, hop = 0) { v.ease = { q: v.group.quaternion.clone(), p: v.group.position.clone(), t: 0, dur, hop }; }
// set on its wheels again
export function right(v, dur = 0.85) {
  const T = v.tip || v.tum;
  if (!T) return;
  v1.set(0, 0, 1).applyQuaternion(T.q); if (Math.hypot(v1.x, v1.z) > 0.25) v.heading = Math.atan2(v1.x, v1.z);
  const h = v.heading; calm(v); v.heading = h;
  v.pos.y = G.physics.groundAt(v.pos.x, v.pos.z, v.pos.y + 0.5, 0.05, false); settle(v);
  if (dur) ease(v, dur, 0.55);
}

// ---- where it is drawn
export function pose(v, dt) {
  const g = v.group, S = v.spec, T = v.tum || v.tip;
  if (T) { g.quaternion.copy(T.q); g.position.copy(T.p).addScaledVector(v1.copy(UP).applyQuaternion(T.q), -S.com); }
  else {
    if (S.car && dt) { // the springs: back under power, down in front on the brakes, out in a bend
      const a = clamp((v.speed - v.lastSp) / dt, -16, 10); v.lastSp = v.speed;
      v.sway = damp(v.sway, v.air > 0.1 ? 0 : a * -0.0045, 6, dt);
      v.rollOut = damp(v.rollOut, v.air > 0.1 ? 0 : clamp(v.speed * v.speed / S.wheelbase * Math.tan(v.steerAng) * 0.0045, -0.055, 0.055), 6, dt);
    }
    v.dip = v.dip ? damp(v.dip, 0, 7, dt || 0) : 0;
    if (v.rearing && v.driver !== G.player) v.rearing = damp(v.rearing, 0, 7.5, dt || 0);
    g.quaternion.setFromEuler(e1.set(-v.pitch + v.sway - v.rearing, v.heading, v.roll + v.lean + v.rollOut));
    g.position.copy(v.pos); g.position.y += 0.12 * v.fallen - v.dip;
    if (v.rearing) { const s = Math.sin(v.rearing), c = 1 - Math.cos(v.rearing), back = S.wheelR * s - S.axle * c; g.position.y += S.axle * s + S.wheelR * c; g.position.x += Math.sin(v.heading) * back; g.position.z += Math.cos(v.heading) * back; } // (round the axle of the back wheel)
  }
  const E = v.ease;
  if (E) {
    E.t += dt || 0;
    const k = smooth(E.t / E.dur);
    if (E.t >= E.dur) v.ease = null;
    else { g.quaternion.copy(q2.copy(E.q).slerp(g.quaternion, k)); g.position.copy(v1.copy(E.p).lerp(g.position, k)); g.position.y += E.hop * Math.sin(Math.PI * k); }
  }
}
// a place on it, in the world; k: how much of its leaning counts (0: as if it stood level)
export function place(v, x, y, z, out, k = 1) {
  const g = v.group, c = Math.cos(v.heading), s = Math.sin(v.heading);
  out.set(x, y, z).applyQuaternion(g.quaternion).add(g.position);
  if (k < 1) out.lerp(v1.set(v.pos.x + x * c + z * s, v.pos.y + y, v.pos.z - x * s + z * c), 1 - k);
  return out;
}
// what turns an upright thing that faces its way into one that leans as it does
export function tilt(v, k = 1, lean = 1) {
  if (v.tum || v.tip || v.ease) q1.copy(v.group.quaternion); else q1.setFromEuler(e1.set(-v.pitch + v.sway * lean, v.heading, v.roll + (v.lean + v.rollOut) * lean));
  q1.multiply(q2.setFromAxisAngle(UP, -v.heading));
  return k < 1 ? q1.slerp(q2.identity(), 1 - k) : q1;
}
