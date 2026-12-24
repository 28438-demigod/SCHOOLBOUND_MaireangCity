// A small rigid body: something box-like that tumbles any way up over the ground and comes
// to rest. For vehicles that have left their wheels, traffic cones and broken lamp posts.
// Everything is per unit of mass.
import * as THREE from 'three';

export const GRAVITY = 14;
const UP = new THREE.Vector3(0, 1, 0);
const r1 = new THREE.Vector3(), r2 = new THREE.Vector3(), n1 = new THREE.Vector3(), f1 = new THREE.Vector3(), vr = new THREE.Vector3(), tq = new THREE.Vector3(), dq = new THREE.Quaternion(), iq = new THREE.Quaternion();

export class Body {
  // pts: where it can touch the ground, seen from its centre of mass; half: half its size;
  // free: how many of the pts (the first ones) are wheels, which roll along local z
  constructor(pts, half, { bounce = 0.25, grip = 0.55, free = 0 } = {}) {
    this.p = new THREE.Vector3(); this.q = new THREE.Quaternion();
    this.v = new THREE.Vector3(); this.w = new THREE.Vector3();
    this.pts = pts.map((a) => new THREE.Vector3(...a));
    const [x, y, z] = half; this.inv = new THREE.Vector3(3 / (y * y + z * z), 3 / (x * x + z * z), 3 / (x * x + y * y));
    this.bounce = bounce; this.grip = grip; this.free = free; this.touching = 0; this.wheels = 0; this.still = 0; this.jolt = 0;
  }
  // what a turning push does to the spin
  spin(t) { return t.applyQuaternion(iq.copy(this.q).conjugate()).multiply(this.inv).applyQuaternion(this.q); }
  // a push (dx, dy, dz) at the place (px, py, pz)
  push(dx, dy, dz, px = this.p.x, py = this.p.y, pz = this.p.z, turn = 1) {
    this.v.x += dx; this.v.y += dy; this.v.z += dz; this.still = 0;
    this.w.addScaledVector(this.spin(tq.set(px - this.p.x, py - this.p.y, pz - this.p.z).cross(vr.set(dx, dy, dz))), turn);
    const l = this.w.length(); if (l > 14) this.w.multiplyScalar(14 / l);
  }
  axis(x, y, z, out = new THREE.Vector3()) { return out.set(x, y, z).applyQuaternion(this.q); }

  // ground(x, z, y): the height under a place about y high. `jolt` afterwards: the hardest knock it took
  step(dt, ground) {
    const N = Math.max(1, Math.ceil(dt * 120)), h = dt / N;
    this.jolt = 0;
    for (let s = 0; s < N; s++) {
      this.v.y -= GRAVITY * h;
      this.p.addScaledVector(this.v, h);
      const w = this.w, q = this.q;
      dq.set(w.x * h * 0.5, w.y * h * 0.5, w.z * h * 0.5, 0).multiply(q);
      q.set(q.x + dq.x, q.y + dq.y, q.z + dq.z, q.w + dq.w).normalize();
      w.multiplyScalar(Math.exp(-0.35 * h));
      let deep = 0, touch = 0, wheels = 0;
      const rolls = this.free > 0 && this.upright > 0.4;
      for (let i = 0; i < this.pts.length; i++) {
        const a = this.pts[i];
        r1.copy(a).applyQuaternion(q);
        const x = this.p.x + r1.x, y = this.p.y + r1.y, z = this.p.z + r1.z, g = ground(x, z, y), pen = g - y;
        if (pen < -0.01) continue;
        touch++; if (i < this.free) wheels++; if (pen > deep) deep = pen;
        // the slope there; a step or a wall counts as flat
        const gx = ground(x + 0.25, z, y) - ground(x - 0.25, z, y), gz = ground(x, z + 0.25, y) - ground(x, z - 0.25, y);
        n1.set(Math.abs(gx) < 0.6 ? -gx * 2 : 0, 1, Math.abs(gz) < 0.6 ? -gz * 2 : 0).normalize();
        vr.copy(w).cross(r1).add(this.v);
        const vn = vr.dot(n1);
        if (vn >= 0) continue;
        r2.copy(r1);
        const k = 1 + this.spin(tq.copy(r2).cross(n1)).cross(r2).dot(n1), jn = -(1 + (vn < -1.6 ? this.bounce : 0)) * vn / k;
        if (-vn > this.jolt) this.jolt = -vn;
        this.add(n1, jn, r2);
        // and the ground holds it back sideways, as far as it can
        vr.copy(w).cross(r2).add(this.v).addScaledVector(n1, -vr.dot(n1));
        if (rolls && i < this.free) { f1.set(0, 0, 1).applyQuaternion(q); vr.addScaledVector(f1, -0.97 * vr.dot(f1)); }
        const vt = vr.length();
        if (vt > 1e-4) { vr.divideScalar(vt); const kt = 1 + this.spin(tq.copy(r2).cross(vr)).cross(r2).dot(vr); this.add(vr, -Math.min(this.grip * jn, vt / kt), r2); }
      }
      if (deep > 0.004) this.p.y += Math.min(0.12, deep * 0.45);
      if (touch > 2) { w.multiplyScalar(Math.exp(-1.6 * h)); if (!rolls) this.v.multiplyScalar(Math.exp(-0.5 * h)); if (this.v.lengthSq() < 0.05) w.multiplyScalar(Math.exp(-5 * h)); } // (it settles)
      this.touching = touch; this.wheels = wheels;
    }
    this.still = this.touching && this.v.lengthSq() < 0.12 && this.w.lengthSq() < 0.16 ? this.still + dt : 0;
  }
  add(dir, j, at) { this.v.addScaledVector(dir, j); this.w.add(this.spin(tq.copy(at).cross(dir).multiplyScalar(j))); }
  get upright() { return f1.copy(UP).applyQuaternion(this.q).y; }
}
