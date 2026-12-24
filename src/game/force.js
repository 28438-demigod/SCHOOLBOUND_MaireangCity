// How the police and the army come (four and five stars, conduct.js): the cars that bring
// them in through the gate, and the helicopter, which lets the raiders down on ropes and
// then circles over the player. Who they are: entities/cast.js. How they fight: entities/npc.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G } from '../core/game.js';
import { clamp, damp, dampAngle, angleDiff } from '../core/util.js';
import { roadNearest } from '../world/campus.js';
import { Vehicle, bx, cyl, colored, vmatF, letter, lightBar, glowTex } from '../entities/vehicle.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const DOORS = [[1.55, 0.4], [-1.55, 0.4], [1.5, -0.8], [-1.5, -0.8], [0.55, -3.3], [-0.55, -3.3], [1.7, -2], [-1.7, -2]];

// ---------------------------------------------------- where a car can go --
// Squares of 1.5 m over the school and the road beside it, with room for a car. Made once,
// a few rows per frame from three stars on (the police can only come after that).
const M = { x0: -125, z0: -98, s: 1.5, w: 210, h: 166, r: 1.35 };
let grid = null, making = null;
function* build() {
  const P = G.physics, T = G.terrain, n = M.w * M.h, y = new Float32Array(n), ok = new Uint8Array(n), cost = new Float32Array(n), c = { x: 0, z: 0 };
  for (let j = 0, k = 0; j < M.h; j++) for (let i = 0; i < M.w; i++, k++) {
    c.x = M.x0 + i * M.s; c.z = M.z0 + j * M.s;
    const g = P.groundAt(c.x, c.z, T.h(c.x, c.z) + 0.5);
    y[k] = g; ok[k] = P.resolveCircle(c, M.r, g + 0.42, g + 2.6, 1) === 0 ? 1 : 0;
    if (i === M.w - 1 && j % 3 === 2) yield;
  }
  // everything that can be reached from the road at the gate
  const start = cell(66.5, 84), seen = new Uint8Array(n), q = [start];
  seen[start] = 1;
  while (q.length) { const k = q.pop(); for (const m of around(k)) if (!seen[m] && ok[m] && Math.abs(y[m] - y[k]) < 0.42) { seen[m] = 1; q.push(m); } }
  for (let k = 0; k < n; k++) if (seen[k]) {
    const [x, z] = centre(k), road = roadNearest(x, z).dist < 4.5;
    cost[k] = (road ? 0.7 : 1) + around(k).reduce((a, m) => a + (seen[m] ? 0 : 0.8), 0); // rather not along a wall
  }
  grid = { y, ok: seen, cost };
}
function map() { while (!grid) (making || (making = build())).next(); return grid; }
const cell = (x, z) => clamp(Math.round((z - M.z0) / M.s), 0, M.h - 1) * M.w + clamp(Math.round((x - M.x0) / M.s), 0, M.w - 1);
const centre = (k) => [M.x0 + (k % M.w) * M.s, M.z0 + Math.floor(k / M.w) * M.s];
function around(k) { const i = k % M.w, j = (k / M.w) | 0, o = []; if (i) o.push(k - 1); if (i < M.w - 1) o.push(k + 1); if (j) o.push(k - M.w); if (j < M.h - 1) o.push(k + M.w); return o; }
// from every square, the next one on the way to `goal` (Dijkstra, with a heap)
function flood(goal) {
  const g = map(), n = M.w * M.h, dist = new Float64Array(n).fill(Infinity), next = new Int32Array(n).fill(-1), H = [[0, goal]];
  dist[goal] = 0;
  while (H.length) {
    const top = H[0], last = H.pop();
    if (H.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= last[0]) break; H[i] = H[c]; i = c; } H[i] = last; }
    const [d, k] = top;
    if (d > dist[k]) continue;
    const i = k % M.w, j = (k / M.w) | 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if ((!a && !b) || i + a < 0 || i + a >= M.w || j + b < 0 || j + b >= M.h) continue;
      const m = k + b * M.w + a;
      if (!g.ok[m] || Math.abs(g.y[m] - g.y[k]) > 0.42 || (a && b && (!g.ok[k + a] || !g.ok[k + b * M.w]))) continue;
      const e = d + g.cost[m] * (a && b ? 1.414 : 1);
      if (e >= dist[m]) continue;
      dist[m] = e; next[m] = k;
      let c = H.length; H.push([e, m]);
      while (c) { const p = (c - 1) >> 1; if (H[p][0] <= e) break; H[c] = H[p]; c = p; }
      H[c] = [e, m];
    }
  }
  return { dist, next };
}

// ------------------------------------------------------- the helicopter --
class Heli {
  constructor(scene) {
    const g = this.group = new THREE.Group(), P = [], c = '#5a6645', dk = '#343a28', gl = '#16211f';
    const ball = (color, sx, sy, sz, x, y, z, seg = 18) => { const q = new THREE.SphereGeometry(1, seg, 12); q.scale(sx, sy, sz); q.translate(x, y, z); P.push(colored(q, color)); };
    ball(c, 1.16, 1.12, 2.3, 0, 0, 0.9); ball(gl, 1.02, 0.78, 1.5, 0, 0.3, 1.86); bx(P, c, 0.09, 1.3, 1.5, 0, 0.45, 2.5, -0.5); // cabin, glass, the frame between the panes
    bx(P, c, 2.1, 1.5, 2.5, 0, 0.06, -0.4); bx(P, dk, 2.14, 1.14, 1.5, 0, 0.0, -0.25); // the open doors
    bx(P, c, 1.4, 0.75, 2.6, 0, 1.05, -0.5); cyl(P, dk, 0.26, 0.7, 0.42, 1.2, -1.9, 'z', 10); cyl(P, dk, 0.26, 0.7, -0.42, 1.2, -1.9, 'z', 10); cyl(P, dk, 0.13, 0.7, 0, 1.65, -0.1, 'y', 8);
    { const q = new THREE.CylinderGeometry(0.17, 0.62, 5.6, 12); q.rotateX(-Math.PI / 2); q.translate(0, 0.42, -4.3); P.push(colored(q, c)); }
    bx(P, c, 0.13, 1.7, 0.85, 0, 1.2, -7.1, 0.42); bx(P, c, 2.7, 0.08, 0.62, 0, 0.5, -5.9); bx(P, '#e8c23a', 0.14, 0.12, 0.7, 0, 1.94, -7.4, 0.42);
    for (const s of [1, -1]) { cyl(P, dk, 0.06, 3.7, s * 1.12, -1.55, 0.3, 'z', 8); bx(P, dk, 0.07, 0.62, 0.07, s * 1.0, -1.22, 1.2); bx(P, dk, 0.07, 0.62, 0.07, s * 1.0, -1.22, -0.7); cyl(P, '#17181a', 0.045, 1.0, s * 1.45, -0.1, 0.35, 'x', 8); }
    const body = new THREE.Mesh(mergeGeometries(P), vmatF()); body.castShadow = true; g.add(body);
    const blade = []; bx(blade, '#17181a', 0.34, 0.035, 12.4, 0, 0, 0); bx(blade, '#17181a', 12.4, 0.035, 0.34, 0, 0.02, 0); bx(blade, '#4a4d52', 0.5, 0.2, 0.5, 0, -0.03, 0);
    this.rotor = new THREE.Mesh(mergeGeometries(blade), vmatF()); this.rotor.position.set(0, 2.04, -0.1); g.add(this.rotor);
    const blur = new THREE.Mesh(new THREE.CircleGeometry(6.2, 32), new THREE.MeshBasicMaterial({ color: '#20242a', transparent: true, opacity: 0.17, side: THREE.DoubleSide, depthWrite: false })); blur.rotation.x = -Math.PI / 2; blur.position.copy(this.rotor.position); g.add(blur);
    const tb = []; bx(tb, '#17181a', 0.03, 1.7, 0.13, 0, 0, 0); bx(tb, '#17181a', 0.03, 0.13, 1.7, 0, 0, 0);
    this.tail = new THREE.Mesh(mergeGeometries(tb), vmatF()); this.tail.position.set(0.14, 1.75, -7.35); g.add(this.tail);
    letter({ group: g }, 'ทหาร', '#e9ecd8', [[1.5, 0.52, 0.5, -3.5, Math.PI / 2 + 0.09], [1.5, -0.52, 0.5, -3.5, -Math.PI / 2 - 0.09]]);
    // ropes, one on each side
    const rg = new THREE.CylinderGeometry(0.022, 0.022, 1, 6); rg.translate(0, -0.5, 0);
    const rm = new THREE.MeshBasicMaterial({ color: '#1c1d18' });
    this.ropes = [1, -1].map((s) => { const m = new THREE.Mesh(rg, rm); m.visible = false; m.userData.s = s; scene.add(m); return m; });
    // the searchlight at night: a cone of light and a bright patch where it falls
    const add = (o) => new THREE.MeshBasicMaterial({ color: '#dfeaff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, ...o });
    const cg = new THREE.ConeGeometry(1, 1, 24, 1, true); cg.translate(0, -0.5, 0);
    this.beam = new THREE.Mesh(cg, add({ opacity: 0.1, side: THREE.FrontSide })); // (not drawn from inside it)
    this.pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), add({ map: glowTex(), opacity: 0.5 })); this.pool.rotation.x = -Math.PI / 2;
    for (const m of [this.beam, this.pool]) { m.visible = false; m.frustumCulled = false; scene.add(m); }
    g.visible = false; scene.add(g);
    this.pos = g.position; this.vel = new THREE.Vector3(); this.heading = 0; this.state = 'gone'; this.spot = new THREE.Vector3();
  }
  get on() { return this.state !== 'gone'; }
  come(at, from) { this.state = 'come'; this.t = 0; this.at = at; this.pos.set(from[0], from[1], from[2]); this.vel.set(0, 0, 0); this.heading = Math.atan2(at.x - from[0], at.z - from[2]); this.group.visible = true; this.spot.set(at.x, at.y, at.z); G.audio.heliStart(); }
  leave() { if (this.on && this.state !== 'leave') { this.state = 'leave'; this.t = 0; const a = this.heading; this.out = [Math.sin(a) * 300, 60, Math.cos(a) * 300]; } this.rope(false); }
  gone() { this.state = 'gone'; G.sky.search = null; this.group.visible = this.beam.visible = this.pool.visible = false; this.rope(false); G.audio.heliStop(); }
  rope(on, len = 0) { for (const r of this.ropes) { r.visible = on; if (on) { r.position.copy(this.ropeTop(r.userData.s)); r.scale.set(1, len, 1); } } }
  ropeTop(s) { const c = Math.cos(this.heading), n = Math.sin(this.heading); return new THREE.Vector3(this.pos.x + s * 1.35 * c - 0.2 * n, this.pos.y + 0.5, this.pos.z - s * 1.35 * n - 0.2 * c); }
  goTo(x, y, z, max, dt, k = 0.9) { // speeds up and slows down gently
    const dx = x - this.pos.x, dy = y - this.pos.y, dz = z - this.pos.z, d = Math.hypot(dx, dy, dz) || 1, v = Math.min(max, d * k);
    this.vel.x = damp(this.vel.x, dx / d * v, 1.6, dt); this.vel.y = damp(this.vel.y, dy / d * v, 2.2, dt); this.vel.z = damp(this.vel.z, dz / d * v, 1.6, dt);
    this.pos.addScaledVector(this.vel, dt);
    return d;
  }
  // `eye`: where the light goes (null: nowhere)
  update(dt, centre, eye) {
    this.t += dt;
    const T = G.terrain, roof = (x, z) => Math.max(T.h(x, z), G.sky.topAt(x, z));
    let face = null;
    if (this.state === 'come' || this.state === 'drop') {
      const d = this.goTo(this.at.x, this.at.hover, this.at.z, 26, dt);
      if (this.state === 'come' && (d < 1.2 || this.t > 25)) { this.state = 'drop'; this.t = 0; }
      if (this.state === 'drop' || d < 14) face = this.heading;
    } else if (this.state === 'orbit') {
      this.turn = (this.turn ?? Math.atan2(this.pos.x - centre.x, this.pos.z - centre.z)) + dt * 0.3;
      const x = centre.x + Math.sin(this.turn) * 23, z = centre.z + Math.cos(this.turn) * 23, up = Math.max(centre.y + 17, roof(this.pos.x, this.pos.z) + 9, roof(x, z) + 9);
      this.goTo(x, up, z, 15, dt, 1.4);
    } else if (this.state === 'leave') { if (this.goTo(this.out[0] + centre.x, centre.y + 70, this.out[2] + centre.z, 30, dt) < 20 || this.t > 14) { this.gone(); return; } }
    const sp = Math.hypot(this.vel.x, this.vel.z), h0 = this.heading;
    if (face == null && sp > 2) this.heading = dampAngle(this.heading, Math.atan2(this.vel.x, this.vel.z), 1.8, dt);
    const c = Math.cos(this.heading), s = Math.sin(this.heading), ahead = this.vel.x * s + this.vel.z * c;
    this.bank = damp(this.bank || 0, clamp(angleDiff(h0, this.heading) / Math.max(dt, 1e-3) * -0.45, -0.35, 0.35), 2, dt);
    this.nose = damp(this.nose || 0, clamp(ahead * 0.012, -0.1, 0.24), 2, dt);
    this.group.rotation.set(this.nose, this.heading, this.bank + Math.sin(G.time * 1.3) * 0.012, 'YXZ');
    this.rotor.rotation.y += dt * 31; this.tail.rotation.x += dt * 47;
    G.audio.heliSet(clamp(1 - this.pos.distanceTo(G.camera.position) / 130, 0, 1), G.audio.from(this.pos)[1]);
    const night = eye && G.sky.dayFactor < 0.55;
    this.beam.visible = this.pool.visible = !!night; if (!night) G.sky.search = null;
    if (night) {
      this.spot.lerp(eye, 1 - Math.exp(-2.5 * dt));
      const g = G.physics.groundAt(this.spot.x, this.spot.z, this.spot.y + 1), dx = this.spot.x - this.pos.x, dy = g - this.pos.y + 1, dz = this.spot.z - this.pos.z, L = Math.hypot(dx, dy, dz);
      this.beam.position.set(this.pos.x, this.pos.y - 1, this.pos.z); this.beam.scale.set(2.6, L, 2.6);
      this.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(dx / L, dy / L, dz / L));
      this.pool.position.set(this.spot.x, g + 0.07, this.spot.z); this.pool.scale.setScalar(9);
      G.sky.search = { x: this.spot.x, y: g, z: this.spot.z };
    }
  }
}

// ------------------------------------------------------------ the force --
export class Force {
  constructor(scene) {
    this.scene = scene;
    this.star = 0;      // whose turn it is: 4 the police, 5 the army
    this.cars = []; this.crew = new Map(); this.sees = false;
    G.on('timeSkip', () => this.reset());
  }
  who() { const p = G.player; return p.vehicle ? p.vehicle.pos : p.pos; }

  // ---- setting out
  send(star) {
    this.star = star; this.crew.clear(); this.t = 0; this.sirenT = 0; this.sees = false;
    const list = G.npcs.list.filter((n) => n.def.star === star && !n.out);
    this.dropCars(false);
    const kinds = star === 4 ? ['police', 'police', 'police'] : ['jeep', 'jeep', 'army'], used = kinds.map((_, i) => list.filter((n) => n.def.ride === i)).map((l, i) => ({ l, kind: kinds[i] })).filter((c) => c.l.length);
    const way = this.route();
    used.forEach((c, i) => {
      const v = way && this.car(c.kind, way, i);
      for (const [k, n] of c.l.entries()) this.crew.set(n.id, v ? { v, k } : { foot: true });
    });
    const up = list.filter((n) => n.def.rope != null);
    if (star === 5) {
      const at = this.landing(), p = this.who();
      if (at) {
        if (!this.heli) this.heli = new Heli(this.scene);
        const a = Math.random() * Math.PI * 2;
        this.heli.turn = null; this.heli.come(at, [p.x + Math.sin(a) * 150, at.hover + 30, p.z + Math.cos(a) * 150]);
        up.sort((x, y) => x.def.rope - y.def.rope).forEach((n, k) => this.crew.set(n.id, { rope: true, k }));
      } else up.forEach((n) => this.crew.set(n.id, { foot: true }));
    }
  }
  // how far it is on foot from the player to every node of the paths
  onFoot() {
    const nav = G.world.nav, p = this.who(), N = nav.nodes, far = new Float64Array(N.length).fill(Infinity), a = nav.nearest(p.x, p.y, p.z, 3), q = [a];
    if (a < 0) return far;
    far[a] = Math.hypot(N[a].x - p.x, N[a].z - p.z);
    while (q.length) { const c = q.shift(); for (const m of nav.adj[c]) { const d = far[c] + Math.hypot(N[c].x - N[m].x, N[c].z - N[m].z) + Math.abs(N[c].y - N[m].y); if (d < far[m] - 1e-6) { far[m] = d; q.push(m); } } }
    return far;
  }
  // The way from the road in to the player, and where on it the first car starts: some way
  // off, where the player does not see it appear.
  route() {
    const g = map(), p = this.who(), foot = this.onFoot();
    let goal = -1, best = Infinity;
    // as near as a car gets, going by the way the people in it still have to run
    for (const q of G.world.nav.nodes) {
      if (!(foot[q.id] < 160) || foot[q.id] > best + 9) continue;
      const c = cell(q.x, q.z);
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const k = c + j * M.w + i;
        if (!g.ok[k] || Math.abs(g.y[k] - q.y) > 0.7) continue;
        const [x, z] = centre(k), d = Math.hypot(x - p.x, z - p.z), e = Math.abs(foot[q.id] + Math.hypot(x - q.x, z - q.z) - 9) + (d < 7 ? 30 : 0);
        if (e < best) { best = e; goal = k; }
      }
    }
    if (goal < 0) return null;
    const { dist, next } = flood(goal), ends = [[176, 0], [-100, 0]].map(([x]) => { let b = -1, bd = Infinity; for (let j = 0; j < M.h; j++) { const k = j * M.w + clamp(Math.round((x - M.x0) / M.s), 0, M.w - 1), [cx, cz] = centre(k), d = roadNearest(cx, cz).dist; if (g.ok[k] && d < bd) { bd = d; b = k; } } return b; }).filter((k) => k >= 0 && dist[k] < Infinity);
    if (!ends.length) return null;
    const far = (k) => { const [x, z] = centre(k); return Math.hypot(x - p.x, z - p.z); };
    ends.sort((a, b) => (far(a) < 70) - (far(b) < 70) || dist[a] - dist[b]);
    let pts = []; for (let k = ends[0]; k >= 0; k = next[k]) pts.push(centre(k));
    for (let r = 0; r < 4; r++) pts = pts.map((q, i) => (i && i < pts.length - 1 ? [(pts[i - 1][0] + q[0] * 2 + pts[i + 1][0]) / 4, (pts[i - 1][1] + q[1] * 2 + pts[i + 1][1]) / 4] : q));
    const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = at[at.length - 1], yaw = G.player.yaw;
    const hidden = ([x, z]) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d > 95 || (d > 26 && ((dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d < 0.2 || !G.physics.lineOfSight(p.x, p.y + 1.6, p.z, x, G.terrain.h(x, z) + 1.4, z))); };
    let start = 0;
    for (let i = pts.length - 1; i > 0; i--) { const left = total - at[i]; if (left > 62 && hidden(pts[i])) { start = i; break; } if (left > 130) break; }
    return { pts, at, total, start };
  }
  car(kind, way, i) {
    let v = this.pool && this.pool.find((q) => q.kind === kind && !q.driver && !G.vehicles.list.includes(q));
    const back = way.at[way.start] - i * 9.5; let k = way.start;
    while (k > 0 && way.at[k] > back) k--;
    const [x, z] = way.pts[k], n = way.pts[Math.min(way.pts.length - 1, k + 2)], h = Math.atan2(n[0] - x, n[1] - z);
    if (!v) {
      v = new Vehicle(kind, kind === 'police' ? '#f1f2f0' : '#66714a', x, z, h);
      v.force = true;
      if (kind === 'police') { letter(v, 'ตำรวจ', '#ffffff', [[0.8, 0.915, 0.62, 0.35, Math.PI / 2], [0.8, -0.915, 0.62, 0.35, -Math.PI / 2]]); letter(v, 'ตำรวจ', '#6d1220', [[1.0, 0, 1.08, -2.47, Math.PI], [1.15, 0.915, 0.89, -1.35, Math.PI / 2], [1.15, -0.915, 0.89, -1.35, -Math.PI / 2]]); lightBar(v, 1.84, 0.55); }
      else letter(v, 'ทหาร', '#e9ecd8', kind === 'jeep' ? [[0.8, 0.945, 0.95, 0.35, Math.PI / 2], [0.8, -0.945, 0.95, 0.35, -Math.PI / 2]] : [[1.0, 1.055, 1.6, 2.05, Math.PI / 2], [1.0, -1.055, 1.6, 2.05, -Math.PI / 2]]);
      (this.pool || (this.pool = [])).push(v);
    }
    if (!v.heads) { // headlights: a glow at each lamp and light on the ground ahead
      const lamp = { police: [0.66, 0.86, 2.6], jeep: [0.74, 1.05, 2.16], army: [0.84, 1.3, 3.32] }[kind], m = new THREE.MeshBasicMaterial({ map: glowTex(), color: '#fff2c8', transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), g = [];
      for (const s of [1, -1]) { const q = new THREE.PlaneGeometry(1.3, 1.3); q.translate(s * lamp[0], lamp[1], lamp[2]); g.push(q); }
      const road = new THREE.PlaneGeometry(5, 11); road.rotateX(-Math.PI / 2); road.translate(0, 0.09, lamp[2] + 5); g.push(road);
      v.heads = new THREE.Mesh(mergeGeometries(g), m); v.heads.visible = false; v.group.add(v.heads);
    }
    v.pos.set(x, G.physics.groundAt(x, z, G.terrain.h(x, z) + 0.5), z); v.heading = h; v.vy = 0; v.steerAng = 0; v.fallen = 0; v.parked = false;
    v.route = { way, i: k, stop: way.total - i * 6.5, t: 0, still: 0, turn: i % 2 ? 1 : -1 };
    v.speed = k > 0 ? 8 : 0; v.out = 0; v.hot = true;
    G.vehicles.add(v); this.cars.push(v);
    return v;
  }
  // a clear place with open sky, not far from the player, that can be walked from
  landing() {
    const p = this.who(), nav = G.world.nav, S = G.sky, T = G.terrain, foot = this.onFoot();
    const open = (q) => { for (let a = 0; a < 8; a++) if (S.covered(q.x + Math.cos(a * 0.785) * 2, q.y + 2.4, q.z + Math.sin(a * 0.785) * 2)) return false; return !S.covered(q.x, q.y + 1.5, q.z); };
    const l = nav.nodes.filter((q) => { const d = Math.hypot(q.x - p.x, q.z - p.z); return d > 9 && d < 60 && foot[q.id] < 150 && Math.abs(q.y - T.h(q.x, q.z)) < 0.4 && open(q); });
    const q = l.sort((a, b) => Math.abs(foot[a.id] - 14) - Math.abs(foot[b.id] - 14))[0];
    if (!q) return null;
    let top = q.y; for (let x = -8; x <= 8; x += 2) for (let z = -8; z <= 8; z += 2) top = Math.max(top, S.topAt(q.x + x, q.z + z));
    return { x: q.x, y: q.y, z: q.z, hover: Math.max(q.y + 13, top + 5) };
  }

  // ---- npc.js asks for them one by one: true once this one is on the spot
  deliver(n, star) {
    if (this.star !== star) this.send(star);
    const c = this.crew.get(n.id);
    if (!c || c.foot) { G.npcs.arriveForce(n); return true; }
    if (c.v) {
      const v = c.v;
      if (v.route && this.t < 40) return false;
      if (!v.out) v.out = G.time;
      if (G.time - v.out < 0.25 + c.k * 0.35) return false;
      c.foot = true; // (should they ever have to come again)
      const spots = DOORS.map(([x, z]) => [...v.toWorld(x * (v.spec.r / 0.95), z * (v.spec.len / 1.55)), x, z]), y = v.pos.y, P = G.physics;
      const order = [...spots.slice(c.k), ...spots.slice(0, c.k)], at = order.find(([x, z]) => { const g = P.groundAt(x, z, y + 0.6); return Math.abs(g - y) < 0.7 && P.free(x, g + 0.35, z, 0.28, 1.3) && P.lineOfSight(v.pos.x, y + 1.2, v.pos.z, x, y + 1.2, z) && !G.npcs.list.some((q) => q.present && Math.hypot(q.pos.x - x, q.pos.z - z) < 0.5); });
      if (!at) { G.npcs.arriveForce(n); return true; }
      n.appear(at[0], y, at[1], v.heading + (at[2] > 0 ? 1 : -1) * Math.PI / 2);
      G.audio.door(v.pos);
      this.fresh(n);
      return true;
    }
    const h = this.heli;
    if (!h || !h.on || h.state === 'leave') { c.foot = true; G.npcs.arriveForce(n); return true; }
    if (h.state !== 'drop' || h.t < 0.8 + (c.k >> 1) * 1.7 + (c.k % 2) * 0.35) { if (h.state === 'orbit') { c.foot = true; G.npcs.arriveForce(n); return true; } return false; }
    c.foot = true;
    const top = h.ropeTop(c.k % 2 ? -1 : 1);
    n.appear(top.x, G.terrain.h(top.x, top.z), top.z, h.heading + (c.k % 2 ? -1 : 1) * Math.PI / 2);
    n.pos.y = top.y - 2.2; n.state = 'rope'; n.model.blend.rope = 1; n.model.set('rope', true); n.canSee = false;
    this.fresh(n);
    return true;
  }
  fresh(n) { n.hp = 100; if (G.time - n.hurtAt > 60) n.life = n.def.life; }
  // down the rope (npc.js update)
  ropeStep(n, dt) {
    const g = G.physics.groundAt(n.pos.x, n.pos.z, n.pos.y + 0.3);
    n.pos.y -= Math.min(6.5, 2 + (n.pos.y - g) * 2.2) * dt;
    if (n.pos.y <= g + 0.05) { n.pos.y = g; n.model.set('rope', false); n.model.landDip = 1; n.model.landAmt = 0.8; n.state = 'idle'; n.goalKey = ''; if (n.pos.distanceTo(G.player.pos) < 25) G.audio.land(); }
    return 0;
  }

  // ---- driving
  steer(v, dt) {
    const r = v.route, W = r.way, S = v.spec, last = W.pts.length - 1, reach = 3.4 + Math.abs(v.speed) * 0.3;
    r.t += dt;
    while (r.i < last && Math.hypot(W.pts[r.i][0] - v.pos.x, W.pts[r.i][1] - v.pos.z) < reach) r.i++;
    const [tx, tz] = W.pts[r.i], ang = angleDiff(v.heading, Math.atan2(tx - v.pos.x, tz - v.pos.z)), left = r.stop - (W.at[r.i] - Math.hypot(tx - v.pos.x, tz - v.pos.z));
    const p = this.who(), pd = Math.hypot(p.x - v.pos.x, p.z - v.pos.z), [fx, fz] = v.forward();
    let want = Math.min(roadNearest(v.pos.x, v.pos.z).dist < 5 ? 15 : 11.5, Math.sqrt(Math.max(0, left) * 9)) * (1 - Math.min(0.62, Math.abs(ang) * 0.9));
    const block = (x, z, wide, gap) => { const dx = x - v.pos.x, dz = z - v.pos.z, a = dx * fx + dz * fz; if (a > 0 && a < 16 && Math.abs(dx * fz - dz * fx) < wide) want = Math.min(want, Math.max(0, (a - gap) * 1.3)); };
    block(p.x, p.z, 1.9, 5.5);
    for (const o of G.vehicles.list) if (o !== v && Math.abs(o.pos.x - v.pos.x) < 18 && Math.abs(o.pos.z - v.pos.z) < 18) block(o.pos.x, o.pos.z, 1.9, v.spec.len + o.spec.len + 2.4);
    for (const n of G.npcs.list) if (n.present && n.state !== 'fall' && Math.abs(n.pos.x - v.pos.x) < 9 && Math.abs(n.pos.z - v.pos.z) < 9 && (n.pos.x - v.pos.x) * fx + (n.pos.z - v.pos.z) * fz > 0) want = Math.min(want, 5);
    v.speed = damp(v.speed, want, want < v.speed ? 4 : 1.6, dt);
    v.steerAng = damp(v.steerAng, left < 4 ? r.turn * 0.5 : clamp(ang * 1.5, -S.steer, S.steer), 9, dt);
    const x0 = v.pos.x, z0 = v.pos.z;
    G.vehicles.move(v, dt, false);
    // people step out of the way
    G.npcs.hitAt(v.pos.x + fx * S.len, v.pos.z + fz * S.len, S.r + 0.25, fx * v.speed, fz * v.speed, Math.min(4.4, Math.abs(v.speed)), true);
    r.still = Math.hypot(v.pos.x - x0, v.pos.z - z0) < 1 * dt ? r.still + dt : Math.max(0, r.still - dt); // (held up by something)
    const near = pd < 13 && Math.abs(p.y - v.pos.y) < 3 && G.physics.lineOfSight(v.pos.x, v.pos.y + 1.2, v.pos.z, p.x, p.y + 1.2, p.z);
    if (left < 0.6 || r.still > 1.6 || r.t > 32 || (near && r.t > 2)) { this.halt(v); return; }
    G.audio.engineStart(v.id, S.voice || 'car'); const [loud, side] = G.audio.from(v.pos, 7, 75); G.audio.engineSet(v.id, clamp(Math.abs(v.speed) / S.max, 0, 1) + 0.15, loud, side);
  }
  halt(v) { const fast = Math.abs(v.speed); v.route = null; v.parked = true; v.speed *= 0.4; G.audio.engineStop(v.id); G.audio.screech(clamp(fast / 8, 0.3, 1), v.pos); }

  // ---- while they are here, and going home
  // the cars left behind: away once nobody is looking (`hard`: at once)
  dropCars(hard) {
    const p = this.who(), yaw = G.player.yaw;
    this.cars = this.cars.filter((v) => {
      v.hot = false;
      if (v.route) this.halt(v);
      if (v.driver) return true;
      const dx = v.pos.x - p.x, dz = v.pos.z - p.z, d = Math.hypot(dx, dz);
      if (!hard && (d < 14 || (d < 90 && (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d > 0.2 && G.physics.lineOfSight(p.x, p.y + 1.6, p.z, v.pos.x, v.pos.y + 1.3, v.pos.z)))) return true;
      G.vehicles.remove(v);
      return false;
    });
  }
  reset() { this.star = 0; this.crew.clear(); this.sees = false; this.dropCars(true); if (this.heli && this.heli.on) this.heli.gone(); }

  update(dt) {
    const stars = G.conduct.stars, h = this.heli;
    if (stars > 2 && !grid) (making || (making = build())).next();
    if (this.star && stars !== this.star && !(stars === 5 && this.star === 4)) { this.star = 0; this.crew.clear(); this.sees = false; if (h) h.leave(); for (const v of this.cars) v.hot = false; }
    if (this.star) this.t += dt;
    const p = this.who(), P = G.player;
    // sirens, and the lights going round
    if (this.cars.length) {
      let near = Infinity;
      for (const v of this.cars) {
        if (v.heads) v.heads.visible = G.sky.dayFactor < 0.5 && !!(v.hot || v.driver);
        const on = v.hot && this.star === 4, d = v.pos.distanceTo(P.pos); if (on && (v.route || G.time - v.out < 8)) near = Math.min(near, d);
        if (v.beacons) v.beacons.forEach((b, i) => { const k = on && Math.floor(G.time * 7) % 4 === i * 2 || on && Math.floor(G.time * 7) % 4 === i * 2 + 1 && Math.floor(G.time * 28) % 2; b.m.material.color.copy(k ? b.on : b.off); b.glow.visible = !!k && d < 120; if (k) { b.glow.rotation.y = Math.atan2(G.camera.position.x - v.pos.x, G.camera.position.z - v.pos.z) - v.heading; b.glow.material.opacity = 0.35 + 0.55 * (1 - G.sky.dayFactor); } });
      }
      this.sirenT -= dt;
      if (near < 160 && this.sirenT <= 0) { this.sirenT = 3.2; G.audio.siren(clamp(1.15 - near / 130, 0.15, 1)); }
      this.tidyT = (this.tidyT || 0) - dt;
      if (!this.star && this.tidyT <= 0) { this.tidyT = 1; this.dropCars(false); }
    }
    if (!h || !h.on) return;
    if (h.state === 'drop') {
      const ends = [...this.crew.values()].filter((c) => c.rope), left = ends.some((c) => !c.foot);
      h.rope(true, Math.max(1, h.pos.y + 0.5 - h.at.y));
      if ((!left && !G.npcs.list.some((n) => n.state === 'rope')) || h.t > 14) { h.state = 'orbit'; h.rope(false); }
    }
    this.lookT = (this.lookT || 0) - dt;
    if (this.lookT <= 0) { this.lookT = 0.25; const d = h.pos.distanceTo(P.pos); this.sees = h.state !== 'leave' && d < 48 && !G.sky.covered(p.x, p.y + 2, p.z) && G.physics.lineOfSight(h.pos.x, h.pos.y - 1.4, h.pos.z, p.x, p.y + 1.2, p.z); }
    const c = G.npcs.lastSeen || p;
    h.update(dt, c, h.state === 'leave' ? null : this.sees ? p : c);
    if (!h.on) { this.sees = false; return; }
    // the man at the door
    if (h.state === 'orbit' && this.sees && P.control && P.health > 0 && !G.cutCam && !G.conduct.busy) {
      h.gunT = (h.gunT ?? 3) - dt;
      if (h.gunT <= 0) {
        h.left = (h.left || 5) - 1; h.gunT = h.left ? 0.1 : 2.8 + Math.random() * 1.6;
        G.arms.gun(G.npcs.pursuers.find((n) => n.def.boss) || G.npcs.pursuers[0] || null, [h.pos.x, h.pos.y - 0.2, h.pos.z], { dmg: 4, hit: 0.24 }, h.pos.distanceTo(P.pos));
      }
    } else h.left = 0;
  }
  // on the radar
  blips() {
    const o = [];
    for (const v of this.cars) if (v.route || (v.hot && this.star)) o.push({ x: v.pos.x, z: v.pos.z, color: v.kind === 'police' ? (Math.floor(G.time * 4) % 2 ? '#ff5a5a' : '#6b8bff') : '#8fa05c', icon: '🚓' });
    if (this.heli && this.heli.on) o.push({ x: this.heli.pos.x, z: this.heli.pos.z, color: '#ff8a5a', icon: '🚁' });
    return o;
  }
}
