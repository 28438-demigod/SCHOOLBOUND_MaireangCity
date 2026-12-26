// Things by the way that give when a vehicle runs into them (user): traffic cones fly off, the
// the black and white posts at the edge of the road go too, the posts of the street lights snap at
// the foot and come down, the concrete power poles only lean,
// wires and all. The next day everything stands in its place again.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G } from '../core/game.js';
import { clamp } from '../core/util.js';
import { Body } from '../core/rigid.js';
import { litMat } from './builder.js';

const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), NONE = new THREE.Vector3(0, 0, 0);
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), a4 = new THREE.Vector3();
const STUMP = 0.32, ARM = 8.4, SAG = 0.9, WIRE = 8, LINES = [[ARM, 0.6, SAG], [ARM, -0.6, SAG], [6.5, 0.14, 1.15], [6.2, -0.14, 1.3]], STAKE = 0.42; // (metres, and pieces of wire between two poles)

function painted(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const ground = (x, z, y) => G.physics.groundAt(x, z, y + 0.4, 0.02);

export class Loose {
  constructor() { this.cones = []; this.posts = []; this.poles = []; this.stakes = []; this.light = []; this.day = 0; this.moving = new Set(); }

  // ---- put there while the world is built (props.js, campus.js)
  cone(x, y, z, rot, col) { this.light.push(this.cones[this.cones.push({ x, y, z, rot, col, up: 0.2, body: null }) - 1]); }
  stake(x, y, z, rot) { const o = { x, y, z, rot, up: STAKE, stake: true, body: null }; o.col = G.physics.add({ x, z, hx: 0.08, hz: 0.08, rot, minY: y - 0.2, maxY: y + 0.9, tag: 'furn', walkable: false, solid: true }); this.stakes.push(o); this.light.push(o); }
  post(x, y, z, rot, h, col, lamp) { const p = { x, y, z, rot, h, col, lamp, body: null }; col.post = p; this.posts.push(p); }
  pole(x, y, z, rot, col, light = 0) { const p = { x, y, z, rot, col, light, lean: [0, 0], to: [0, 0], v: [0, 0] }; col.pole = p; this.poles.push(p); }

  build(scene, MT) {
    const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.count = n; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
    const box = (sx, sy, sz, x, y, z) => { const g = new THREE.BoxGeometry(sx, sy, sz); g.translate(x, y, z); return g; }, tube = (r1, r0, h, y, n) => { const g = new THREE.CylinderGeometry(r1, r0, h, n); g.translate(0, y, 0); return g; };
    // a cone, from its centre of mass 0.2 m up
    const or = '#f26a1b', C = [painted(box(0.36, 0.035, 0.36, 0, 0.0175, 0), or), painted(tube(0.093, 0.13, 0.24, 0.155, 14), or), painted(tube(0.065, 0.093, 0.1, 0.325, 14), '#f3f3ee'), painted(tube(0.028, 0.065, 0.18, 0.465, 14), or)];
    const cg = mergeGeometries(C); cg.translate(0, -0.2, 0);
    this.coneMesh = inst(cg, litMat({ vertexColors: true }, { roughness: 0.6 }), this.cones.length);
    // a post at the edge of the road: white, a black band, a white head
    { const k = [painted(box(0.15, 0.62, 0.15, 0, 0.23, 0), '#efefe9'), painted(box(0.153, 0.17, 0.153, 0, 0.62, 0), '#1b1c1e'), painted(box(0.15, 0.16, 0.15, 0, 0.785, 0), '#efefe9'), painted(tube(0.02, 0.1, 0.05, 0.885, 4).rotateY(Math.PI / 4), '#efefe9')], g = mergeGeometries(k); g.translate(0, -STAKE, 0); this.stakeMesh = inst(g, litMat({ vertexColors: true }, { roughness: 0.75 }), this.stakes.length); }
    // a street light, from the middle of its post; the glass of the lamp is by itself, to go out
    const h = this.posts.length ? this.posts[0].h : 6;
    const post = mergeGeometries([tube(0.06, 0.09, h, 0, 6), box(0.8, 0.06, 0.06, 0.35, h / 2 - 0.05, 0), box(0.38, 0.09, 0.18, 0.75, h / 2 - 0.15, 0)]);
    this.postMesh = inst(post, MT.metal, this.posts.length);
    this.glass = inst(box(0.4, 0.1, 0.2, 0.75, h / 2 - 0.15, 0), MT.lampOn, this.posts.length);
    const st = mergeGeometries([tube(0.085, 0.092, STUMP, STUMP / 2, 6), (() => { const g = new THREE.ConeGeometry(0.07, 0.12, 5, 1, true); g.rotateZ(0.5); g.translate(0.03, STUMP + 0.03, 0); return g; })()]);
    this.stumps = inst(st, MT.metal, this.posts.length);
    // a power pole, from its foot
    this.poleMesh = inst(mergeGeometries([tube(0.1, 0.16, 9, 4.5, 6), box(0.12, 0.12, 1.6, 0, ARM, 0)]), MT.concrete, this.poles.length);
    // the street light on it: a bent pipe, the housing, its glass (user)
    { const pipe = new THREE.CylinderGeometry(0.03, 0.035, 2.35, 6); pipe.rotateX(Math.PI / 2 - 0.22); pipe.translate(0, 6.95, 1.2);
      this.poleArm = inst(mergeGeometries([pipe, box(0.24, 0.1, 0.62, 0, 7.2, 2.6)]), MT.metal, this.poles.length); this.poleGlass = inst(box(0.19, 0.05, 0.5, 0, 7.135, 2.62), MT.lampOn, this.poles.length); }
    this.wire = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x222222 }));
    this.spans = [];
    for (let i = 1; i < this.poles.length; i++) { const a = this.poles[i - 1], b = this.poles[i]; if (Math.hypot(a.x - b.x, a.z - b.z) <= 60) this.spans.push([a, b]); }
    this.wire.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.spans.length * LINES.length * WIRE * 6), 3));
    this.wire.frustumCulled = false; scene.add(this.wire);
    for (const c of this.light) this.show(c);
    for (const p of this.posts) this.show(p);
    for (const p of this.poles) this.show(p);
    this.hang(this.spans);
    G.on('timeSkip', () => { if (G.clock.day !== this.day) this.restore(); });
  }

  // ---- drawing
  put(mesh, i, p, q, s = ONE) { mesh.setMatrixAt(i, m4.compose(p, q, s)); mesh.instanceMatrix.needsUpdate = true; }
  show(o) {
    let i = (o.stake ? this.stakes : this.cones).indexOf(o);
    if (i >= 0) { const M = o.stake ? this.stakeMesh : this.coneMesh; if (o.body) this.put(M, i, o.body.p, o.body.q); else this.put(M, i, p4.set(o.x, o.y + o.up, o.z), q4.setFromAxisAngle(UP, o.rot)); return; }
    i = this.posts.indexOf(o);
    if (i >= 0) {
      const p = o.body ? o.body.p : p4.set(o.x, o.y + o.h / 2, o.z), q = o.body ? o.body.q : q4.setFromAxisAngle(UP, o.rot);
      this.put(this.postMesh, i, p, q); this.put(this.glass, i, p, q, o.body ? NONE : ONE);
      this.put(this.stumps, i, p4.set(o.x, o.y, o.z), q4.setFromAxisAngle(UP, o.rot), o.body ? ONE : NONE);
      const S = G.sky && G.sky.lampSprites[o.lamp]; if (S) S.visible = !o.body;
      return;
    }
    i = this.poles.indexOf(o);
    if (i >= 0) {
      this.put(this.poleMesh, i, p4.set(o.x, o.y, o.z), this.leaning(o, q4));
      const s = o.light ? a4.set(1, 1, o.light).clone() : NONE; this.put(this.poleArm, i, p4, this.leaning(o, q4), s); this.put(this.poleGlass, i, p4, q4, s);
    }
  }
  leaning(o, q) { const [a, b] = o.lean, l = Math.hypot(a, b); q.setFromAxisAngle(UP, o.rot); return l > 1e-5 ? q.premultiply(new THREE.Quaternion().setFromAxisAngle(a4.set(b / l, 0, -a / l), l)) : q; }
  hang(spans) {
    const at = this.wire.geometry.attributes.position, end = (o, y, z) => a4.set(0, y, z).applyQuaternion(this.leaning(o, q4)).add(p4.set(o.x, o.y, o.z)).toArray();
    for (const S of spans) {
      let k = this.spans.indexOf(S) * LINES.length * WIRE * 2;
      for (const [y, z, sag] of LINES) { const a = end(S[0], y, z), b = end(S[1], y, z), pt = (t) => at.setXYZ(k++, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t); for (let i = 0; i < WIRE; i++) { pt(i / WIRE); pt((i + 1) / WIRE); } }
    }
    at.needsUpdate = true;
  }

  // ---- a vehicle coming along: whatever it runs into that gives way. Returns true when a post broke
  touch(v, vx, vz) {
    const S = v.spec, sp = Math.hypot(vx, vz), c = Math.cos(v.heading), s = Math.sin(v.heading), y = v.pos.y;
    if (sp < 0.8) return false;
    const into = (x, z, r) => { const dx = x - v.pos.x, dz = z - v.pos.z, a = dx * c - dz * s, b = dx * s + dz * c; return Math.abs(a) < S.half + r && Math.abs(b) < S.nose + r + sp * 0.02 && dx * vx + dz * vz > 0; };
    for (const o of this.light) {
      const x = o.body ? o.body.p.x : o.x, z = o.body ? o.body.p.z : o.z, h = o.body ? o.body.p.y - o.up : o.y;
      if (Math.abs(x - v.pos.x) > 4.5 || Math.abs(z - v.pos.z) > 4.5 || Math.abs(h - y) > 1 || (o.body && G.time - o.hitAt < 0.25) || !into(x, z, 0.16)) continue;
      this.fling(o, vx, vz, (S.car ? 1 : 0.8) * (o.stake ? 0.6 : 1)); v.speed *= o.stake ? (S.car ? 0.93 : 0.75) : S.car ? 1 : 0.93;
    }
    let broke = false;
    for (const o of this.posts) {
      if (o.body || Math.abs(o.x - v.pos.x) > 4.5 || Math.abs(o.z - v.pos.z) > 4.5 || Math.abs(o.y - y) > 1.2 || sp < (S.car ? 4.5 : 7) || !into(o.x, o.z, 0.08)) continue;
      this.snap(o, vx, vz);
      // what it costs: a lorry hardly notices, a car a good third of its speed, a motorbike most of it
      const keep = S.car ? clamp(0.6 + (S.mass - 1200) / 9000, 0.6, 0.88) : 0.35;
      v.speed *= keep; if (v.knock) { v.knock.x *= keep; v.knock.z *= keep; } if (v.tum) { v.tum.v.x *= keep; v.tum.v.z *= keep; }
      if (v.driver === G.player) { G.player.shake = Math.min(1, G.player.shake + 0.35 + sp * 0.03); if (S.car && sp > 14) G.player.damage((sp - 13) * 0.8, 'รถชน'); }
      broke = true;
    }
    return broke;
  }
  fling(o, vx, vz, k = 1) {
    const sp = Math.hypot(vx, vz), r = () => Math.random() - 0.5;
    if (!o.body) { o.body = o.stake ? new Body([-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [[a * 0.075, -STAKE, b * 0.075], [a * 0.075, 0.45, b * 0.075]])), [0.1, 0.44, 0.1], { bounce: 0.18, grip: 0.7 }) : new Body([[0.18, -0.2, 0.18], [-0.18, -0.2, 0.18], [0.18, -0.2, -0.18], [-0.18, -0.2, -0.18], [0.09, 0.1, 0], [-0.09, 0.1, 0], [0, 0.1, 0.09], [0, 0.1, -0.09], [0, 0.35, 0]], [0.17, 0.26, 0.17], { bounce: 0.42, grip: 0.5 }); o.body.p.set(o.x, o.y + o.up, o.z); o.body.q.setFromAxisAngle(UP, o.rot); o.col.solid = false; }
    const b = o.body, f = k * (0.95 + Math.random() * 0.35), up = Math.min(6, 1.9 + sp * 0.28) * (0.8 + Math.random() * 0.4);
    b.v.set(vx * f + r() * sp * 0.35, up, vz * f + r() * sp * 0.35);
    b.w.set(vz * 0.9 + r() * 6, r() * 8, -vx * 0.9 + r() * 6); if (b.w.length() > 13) b.w.setLength(13);
    b.still = 0; o.hitAt = G.time; this.moving.add(o);
    G.audio.play(o.stake ? 'chip' : 'kick', clamp(sp / 14, 0.15, 0.55), { rate: o.stake ? 0.9 : 1.25, at: b.p, near: 5, far: 45 });
  }
  // the post breaks at its foot: the car takes the lower end along, the top comes over
  snap(o, vx, vz) {
    const h = o.h, sp = Math.hypot(vx, vz), at = { x: o.x, y: o.y, z: o.z };
    const b = o.body = new Body([[0.07, -h / 2, 0], [-0.07, -h / 2, 0], [0, -h / 2, 0.07], [0.75, h / 2 - 0.15, 0.1], [0.75, h / 2 - 0.15, -0.1], [0, h / 2, 0.06], [0, h / 2, -0.06], [0.06, 0, 0], [-0.06, 0, 0]], [0.4, h / 2, 0.4], { bounce: 0.2, grip: 0.65 });
    b.p.set(o.x, o.y + h / 2 + 0.05, o.z); b.q.setFromAxisAngle(UP, o.rot);
    const r = h / 2 - 0.55, j = 1.05 / (1 + r * r * 12 / (h * h));
    b.push(vx * j, 0.7, vz * j, o.x, o.y + 0.55, o.z);
    b.w.y += (Math.random() - 0.5) * 1.5;
    o.col.solid = false; o.loud = 0; this.moving.add(o); this.show(o);
    G.audio.crash(clamp(sp / 18, 0.3, 0.9), true, at); G.audio.play('ping', 0.5, { rate: 0.55, at, near: 6, far: 70 });
    for (const n of G.npcs.list) if (n.present && Math.hypot(n.pos.x - o.x, n.pos.z - o.z) < 12 && Math.random() < 0.5) n.sayRandom('scared');
  }
  // run into head on: a power pole gives a little, for good, and sways
  struck(col, hard, nx, nz, mass) {
    const o = col && col.pole;
    if (!o || hard < 2.5) return false;
    const k = clamp(hard * 0.007 * Math.sqrt(mass / 1700), 0.012, 0.11), l0 = Math.hypot(o.to[0], o.to[1]), room = Math.max(0, 0.36 - l0);
    o.to[0] -= nx * Math.min(k, room); o.to[1] -= nz * Math.min(k, room);
    o.v[0] -= nx * k * 6; o.v[1] -= nz * k * 6;
    this.moving.add(o);
    G.audio.play('chip', 0.5, { rate: 0.6, at: { x: o.x, y: o.y + 1, z: o.z }, near: 6, far: 60 });
    return true;
  }

  // ---- every frame
  update(dt) {
    const p = G.player;
    if (G.clock.day !== this.day && (this.tidy = (this.tidy || 0) - dt) <= 0) { this.tidy = 1; if (this.away(p)) this.restore(); }
    if (p && !p.vehicle && !p.seat) for (const o of this.light) { // a foot against one that lies about
      const b = o.body;
      if (b && Math.abs(b.p.x - p.pos.x) < 0.4 && Math.abs(b.p.z - p.pos.z) < 0.4 && Math.abs(b.p.y - p.pos.y) < 0.6 && Math.hypot(p.vel.x, p.vel.z) > 1.2 && G.time - o.hitAt > 0.4) { b.v.set(p.vel.x * 0.9, 1.4, p.vel.z * 0.9); b.w.set(p.vel.z * 1.6, 0, -p.vel.x * 1.6); b.still = 0; o.hitAt = G.time; this.moving.add(o); G.audio.play('kick', 0.16, { rate: 1.4, at: b.p }); }
    }
    for (const o of this.moving) {
      if (o.lean) { this.sway(o, dt); continue; }
      const b = o.body;
      b.step(Math.min(dt, 0.05), ground);
      const P = G.physics, r = o.h ? 0 : 0.14;
      if (r) { const c = { x: b.p.x, z: b.p.z }; if (P.resolveCircle(c, r, b.p.y - 0.1, b.p.y + 0.15, 1)) { const n = P.lastNormal, vn = b.v.x * n.x + b.v.z * n.z; b.p.x = c.x; b.p.z = c.z; if (vn < 0) { b.v.x -= 1.4 * vn * n.x; b.v.z -= 1.4 * vn * n.z; } } }
      if (b.jolt > 1.6) { if (o.h) { if (G.time > o.loud) { o.loud = G.time + 0.3; G.audio.play('ping', clamp(b.jolt / 14, 0.12, 0.5), { rate: 0.45, at: b.p, near: 6, far: 70 }); G.audio.thud(b.p, clamp(b.jolt / 6, 0.3, 1)); } } else if (b.jolt > 2.4) G.audio.play('kick', clamp(b.jolt / 22, 0.05, 0.2), { rate: 1.5, at: b.p, near: 4, far: 30 }); }
      if (b.still > 0.4) { this.moving.delete(o); }
      this.show(o);
    }
  }
  sway(o, dt) {
    let far = 0;
    for (let s = 0; s < 2; s++) for (const i of [0, 1]) { const h = dt / 2; o.v[i] += ((o.to[i] - o.lean[i]) * 70 - o.v[i] * 2.6) * h; o.lean[i] += o.v[i] * h; far = Math.max(far, Math.abs(o.v[i]), Math.abs(o.to[i] - o.lean[i])); }
    if (far < 0.0015) { o.lean = [...o.to]; o.v = [0, 0]; this.moving.delete(o); }
    this.show(o); this.hang(this.spans.filter((S) => S.includes(o)));
  }

  // ---- put right again
  away(p) { // nobody is there to see it
    const at = p.vehicle ? p.vehicle.pos : p.pos, near = (o) => Math.hypot(o.x - at.x, o.z - at.z) < 70 || (o.body && Math.hypot(o.body.p.x - at.x, o.body.p.z - at.z) < 70);
    return ![...this.light.filter((o) => o.body), ...this.posts.filter((o) => o.body), ...this.poles.filter((o) => o.to[0] || o.to[1])].some(near);
  }
  restore() {
    this.day = G.clock.day; this.moving.clear();
    for (const o of [...this.light, ...this.posts]) if (o.body) { o.body = null; o.col.solid = true; this.show(o); }
    for (const o of this.poles) if (o.to[0] || o.to[1] || o.lean[0] || o.lean[1]) { o.lean = [0, 0]; o.to = [0, 0]; o.v = [0, 0]; this.show(o); }
    this.hang(this.spans);
  }
}
