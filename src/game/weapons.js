// The weapon in the player's hand, the pellets in the air, and the stall in
// ห้องการงานอาชีพ 1 where พีคุง and ไข่ด้วง sell them. Shapes and numbers: entities/arms.js.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, lerp, fmtMoney } from '../core/util.js';
import { WEAPONS, AMMO, ONLINE, isGun } from '../entities/arms.js';
import { litMat } from '../world/builder.js';
import { glowTex } from '../entities/models.js';
import { saveGame } from './state.js';
import { pic } from '../ui/icons.js';
import { Trails } from './trails.js';

const FALL = 5; // m/s², gentler than the real thing, so that a shot goes where it is pointed
const d3 = new THREE.Vector3(), cast = new THREE.Vector3();

export class Arms {
  constructor(scene) {
    const geo = new THREE.SphereGeometry(0.03, 10, 8), mat = new THREE.MeshStandardMaterial({ color: 0xa8623a, roughness: 0.9 });
    this.clay = mat; this.fruit = litMat({ color: 0x6f9a34 }, { roughness: 0.6 }); this.seed = litMat({ color: 0x5a3a1e }, { roughness: 0.6 });
    this.trails = new Trails(scene);
    this.shots = Array.from({ length: 60 }, () => {
      const m = new THREE.Mesh(geo, mat);
      m.visible = false; m.frustumCulled = false; scene.add(m);
      return { m, on: false, pos: m.position, vel: new THREE.Vector3(), t: 0, by: null, to: null, dmg: 0 };
    });
    // the soldiers' shots: a streak of light, a flash at the muzzle, dust where it strikes
    const add = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...o });
    const tg = new THREE.BoxGeometry(0.022, 0.022, 1.5), tm = add({ color: '#ffdf8a', opacity: 0.9 }), pg = new THREE.PlaneGeometry(1, 1);
    const pool = (n, geo, mat) => Array.from({ length: n }, () => { const m = new THREE.Mesh(geo, mat()); m.visible = false; scene.add(m); return { m, t: 0 }; });
    this.rounds = Array.from({ length: 28 }, () => { const m = new THREE.Mesh(tg, tm); m.visible = false; scene.add(m); return { m, on: false, pos: m.position, dir: new THREE.Vector3(), t: 0, hit: false, dmg: 0, by: null, near: false }; });
    this.flashes = pool(6, pg, () => add({ map: glowTex(), color: '#ffcf6a' }));
    this.puffs = pool(10, pg, () => new THREE.MeshBasicMaterial({ map: glowTex(), color: '#b9ad97', transparent: true, depthWrite: false, opacity: 0.6 }));
  }

  // ---- what the player carries
  get owned() { return ['fist', ...['stick', 'sling', 'popgun', 'breaker'].filter((k) => G.state.weapons.includes(k))]; }
  // in the hand right now: nothing while riding, sitting, in the ring or with the hands full
  inHand() {
    const p = G.player, k = G.state.arm;
    return k !== 'fist' && G.state.weapons.includes(k) && !p.vehicle && !p.seat && !p.down && !p.climb && !p.dismount && !p.roll && !(G.bout && G.bout.on) && !G.cutCam ? k : 'fist';
  }
  // what there is to eat is held in the hand instead (user), until the weapon is chosen anew or used: that food, not the next
  drawn(f) { return this.before === f && this.inHand() !== 'fist'; }
  draw() { this.before = G.activities ? G.activities.food : null; }
  use(k) {
    G.state.arm = k; this.draw();
    G.audio.arm();
  }

  // ---- shooting. `by`: the pupil who shoots, or null for the player
  fire(by, from, to, spread = 0, { speed = 30, target = null, dmg = 7, kind = 'sling', head = false, pull = 0, load = null } = {}) {
    const s = this.shots.find((q) => !q.on) || this.shots[0]; if (s.on) this.stop(s);
    s.on = true; s.load = load; s.by = by; s.to = target; s.t = 0; s.dmg = dmg; s.kind = kind; s.ghost = false; s.head = head; s.pull = pull; s.missed = null;
    s.m.material = kind === 'popgun' ? this.fruit : load ? this.seed : this.clay; s.m.scale.setScalar(kind === 'popgun' ? 1.5 : load ? 0.6 : 1);
    s.pos.set(from[0], from[1], from[2]); s.trail = this.trails.start({ popgun: 'smoke', breaker: 'spark' }[kind] || 'wind', from[0], from[1], from[2]);
    d3.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const d = d3.length() || 1;
    d3.y += FALL * 0.5 * (d / speed) ** 2; // aimed a little high
    d3.normalize();
    if (spread) { d3.x += (Math.random() - 0.5) * 2 * spread; d3.y += (Math.random() - 0.5) * spread; d3.z += (Math.random() - 0.5) * 2 * spread; d3.normalize(); }
    s.vel.copy(d3).multiplyScalar(speed);
    s.m.visible = true;
    if (load) return s; // (one bang for all of them: burst)
    const near = by ? clamp(1 - by.pos.distanceTo(G.player.pos) / 25, 0.2, 1) : 1;
    if (kind === 'popgun') { G.audio.pop(near); this.puff(from[0] + d3.x * 0.35, from[1] + d3.y * 0.35, from[2] + d3.z * 0.35); return s; }
    G.audio.sling(near);
    return s;
  }
  // ปืนหักคอ: a handful of seeds at once, flying apart. Whoever stands near the line of fire gets a share (user): with one
  // person there most go to them, a group shares them out. What hits the same person counts as one blow (settle)
  burst(from, to, speed, by = null, dmg = 0) {
    const W = WEAPONS.breaker, seeds = by ? 9 : W.seeds, load = { n: seeds, hits: new Map(), t: 0, by, dmg };
    d3.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]); const d = d3.length() || 1, ux = d3.x / d, uy = d3.y / d, uz = d3.z / d, h = Math.hypot(ux, uz) || 1, near = by ? clamp(1 - by.pos.distanceTo(G.player.pos) / 25, 0.2, 1) : 1;
    const aims = by ? [to, to] : this.group(from, ux / h, uz / h, uy).map((n) => this.chest(n)), k = aims.length;
    for (let i = 0; i < seeds; i++) {
      // (six for whoever is aimed at, nine for the others together)
      const at = by ? (i < 6 ? to : null) : k === 1 ? (i < 9 ? aims[0] : null) : k ? aims[i < 6 ? 0 : 1 + i % (k - 1)] : null, q = at || to, l = Math.hypot(q[0] - from[0], q[1] - from[1], q[2] - from[2]);
      const a = i * 2.4 + Math.random() * 0.5, r = (at ? 0.03 : W.wide) * l * Math.sqrt((i + 0.6) / seeds) * (0.85 + Math.random() * 0.3), x = Math.cos(a) * r, y = Math.sin(a) * r * 0.7;
      this.fire(by, from, [q[0] + uz / h * x - ux * uy / h * y, q[1] + h * y, q[2] - ux / h * x - uz * uy / h * y], 0, { speed: speed * (0.93 + Math.random() * 0.12), kind: 'breaker', load, dmg });
    }
    G.audio.breaker(near);
    for (const k of [0.45, 0.62, 0.8]) this.puff(from[0] + ux * k, from[1] + uy * k, from[2] + uz * k);
    this.flash(from[0] + ux * 0.5, from[1] + uy * 0.5, from[2] + uz * 0.5, 0.55);
  }
  // somebody else's shot, in the online game: to be seen and heard, it strikes nobody here (online.js)
  ghost(by, kind, from, to) {
    if (kind === 'breaker') this.burst(from, to, 52, by, 0); else this.fire(by, from, to, 0, { speed: kind === 'popgun' ? 52 : 40, kind });
    for (const s of this.shots) if (s.on && s.by === by) s.ghost = true;
  }
  // who stands in the way of it: up to four, those nearest to the line first
  group(from, ux, uz, up) {
    const W = WEAPONS.breaker, all = [];
    for (const n of G.npcs.around) {
      if (!n.present || n.out || n.state === 'fall' || n.spared || n.def.spell || n === G.npcs.follower) continue;
      const [x, y, z] = this.chest(n), dx = x - from[0], dz = z - from[2], d = Math.hypot(dx, dz);
      if (d > W.reach || d < 0.2 || Math.abs(y - from[1] - up * d) > 1.2 + d * 0.12) continue;
      const a = Math.acos(clamp((dx * ux + dz * uz) / d, -1, 1)) - 0.25 / Math.max(d, 0.6);
      if (a < W.cone && G.physics.lineOfSight(from[0], from[1], from[2], x, y, z)) all.push([a + d * 0.01, n]);
    }
    return all.sort((p, q) => p[0] - q[0]).slice(0, 4).map((q) => q[1]);
  }
  flash(x, y, z, k) { const f = this.flashes.find((q) => !q.m.visible) || this.flashes[0]; f.m.position.set(x, y, z); f.m.scale.setScalar(k * (0.8 + Math.random() * 0.5)); f.m.visible = true; f.t = 0.05; }
  settle(load) {
    const hits = [...load.hits]; load.hits.clear();
    for (const [who, [k, x, z]] of hits) {
      if (who === G.player) { who.damage(load.dmg * k, 'โดนปืนหักคอ', null); continue; }
      if (who.def) { if (who.present && who.state !== 'fall' && !G.npcs.evades(who, 'breaker', x, z)) G.npcs.land(G.player, who, 'breaker', x, z, k); } else G.npcs.hitRider(who, x, z, 3.5, WEAPONS.breaker.life * k);
    }
  }
  // The player lets go of the pouch: at what is under the crosshair, or at somebody very
  // near it (a finger on a phone is less exact than a mouse).
  // `kind` popgun: at once and hard; pointed high at somebody it goes for the head.
  shoot(draw, kind = 'sling') {
    const p = G.player, cam = G.camera, k = clamp(draw, 0.3, 1), big = isGun(kind), wide = kind === 'breaker';
    G.state[WEAPONS[kind].load]--;
    cam.getWorldDirection(cast);
    const sx = -Math.cos(p.yaw) * -0.12, sz = Math.sin(p.yaw) * -0.12;
    const from = [p.pos.x + Math.sin(p.yaw) * 0.4 + sx, p.pos.y + (p.crouching ? 0.9 : 1.46), p.pos.z + Math.cos(p.yaw) * 0.4 + sz];
    const far = Math.max(4, G.physics.raycast(cam.position.x, cam.position.y, cam.position.z, cast.x, cast.y, cast.z, 70, false));
    let to = [cam.position.x + cast.x * far, cam.position.y + cast.y * far, cam.position.z + cast.z * far];
    const cone = G.input.lastDevice === 'kbm' && !G.touch ? 0.045 : 0.13, speed = big ? 52 : 24 + 22 * k;
    const target = this.near(cam.position, cast, cone), ride = target ? null : this.nearRide(cam.position, cast, cone);
    let head = false;
    if (target) {
      const d = Math.hypot(target.pos.x - cam.position.x, target.pos.z - cam.position.z) / (Math.hypot(cast.x, cast.z) || 1);
      head = big && !wide && cam.position.y + cast.y * d > this.headY(target); to = head ? this.skull(target) : this.chest(target);
    }
    else if (ride) { // where they will be when it gets there
      const [fx, fz] = ride.forward(); let t = 0;
      for (let i = 0; i < 3; i++) { to = [ride.pos.x + fx * ride.speed * t, ride.pos.y + 1.15, ride.pos.z + fz * ride.speed * t]; t = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / speed; }
    }
    if (G.online) G.online.did(kind, 1, from, to);
    if (wide) this.burst(from, to, speed); else this.fire(null, from, to, target || ride ? 0 : 0.004, { speed, target, kind, head, pull: clamp((k - 0.35) / 0.65, 0, 1) });
    G.state.stats.shots = (G.state.stats.shots || 0) + 1;
    p.shake = Math.min(1, p.shake + (wide ? 0.4 : big ? 0.22 : 0.08));
  }
  // where the head begins, and its middle
  headY(n) { return n.pos.y + (n.state === 'sit' ? 1.08 : n.model.H * 0.855); }
  skull(n) { return [n.pos.x, n.pos.y + (n.state === 'sit' ? 1.2 : n.model.H * 0.93), n.pos.z]; }
  chest(n) { return [n.pos.x, n.pos.y + (n.state === 'sit' ? 0.95 : n.model.H * 0.72), n.pos.z]; }
  near(o, dir, cone) {
    let best = null, ba = cone;
    for (const n of G.npcs.around) {
      if (!n.present || n.state === 'fall' || n === G.npcs.follower) continue;
      const [x, y, z] = this.chest(n), dx = x - o.x, dy = y - o.y, dz = z - o.z, d = Math.hypot(dx, dy, dz);
      if (d < 0.6 || d > 45) continue;
      const a = Math.acos(clamp((dx * dir.x + dy * dir.y + dz * dir.z) / d, -1, 1)) - 0.25 / d;
      if (a < ba && G.physics.lineOfSight(o.x, o.y, o.z, x, y, z)) { ba = a; best = n; }
    }
    return best;
  }
  nearRide(o, dir, cone) { // the same for a villager on a motorbike
    let best = null, ba = cone;
    for (const v of G.vehicles.list) {
      if (!v.ai || !v.rider || v.spec.car || !v.riderModel.mesh.visible) continue;
      const dx = v.pos.x - o.x, dy = v.pos.y + 1.15 - o.y, dz = v.pos.z - o.z, d = Math.hypot(dx, dy, dz);
      if (d < 0.6 || d > 45) continue;
      const a = Math.acos(clamp((dx * dir.x + dy * dir.y + dz * dir.z) / d, -1, 1)) - 0.4 / d;
      if (a < ba && G.physics.lineOfSight(o.x, o.y, o.z, v.pos.x, v.pos.y + 1.4, v.pos.z)) { ba = a; best = v; }
    }
    return best;
  }

  // ---- the soldiers' guns. Whether a shot will hit is settled when it is fired (nearer and
  // stiller is easier); a wall, a car or a last-moment sidestep still saves the player.
  gun(by, from, spec, d) {
    const p = G.player, v = p.vehicle, at = v ? v.pos : p.pos, r = this.rounds.find((q) => !q.on) || this.rounds[0], t = d / 95;
    const [fx, fz] = v ? v.forward() : [0, 0], vx = v ? fx * v.speed : p.vel.x, vz = v ? fz * v.speed : p.vel.z, run = clamp(Math.hypot(vx, vz) / 5.5, 0, 1);
    r.hit = Math.random() < spec.hit * (1 - 0.6 * run) * (1 - 0.65 * clamp((d - 7) / 32, 0, 1)) * (p.crouching ? 0.75 : 1);
    const to = [at.x + vx * t, at.y + (v ? 1.0 : p.crouching ? 0.7 : 1.15) + (Math.random() - 0.5) * 0.3, at.z + vz * t];
    if (!r.hit) { const s = (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 1.1), dx = to[0] - from[0], dz = to[2] - from[2], l = Math.hypot(dx, dz) || 1; to[0] += dz / l * s; to[2] -= dx / l * s; to[1] += (Math.random() - 0.35) * 0.9; }
    r.on = true; r.t = 0; r.dmg = spec.dmg; r.by = by; r.near = false;
    r.pos.set(from[0], from[1], from[2]); r.dir.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize();
    r.m.visible = true; d3.copy(r.pos).add(r.dir); r.m.lookAt(d3);
    this.trails.end(r.trail); r.trail = this.trails.start('light', from[0], from[1], from[2]);
    this.flash(r.pos.x, r.pos.y, r.pos.z, spec.big ? 0.75 : 0.5);
    G.audio.gunshot(1, spec.big, by.pos);
  }
  puff(x, y, z) { const f = this.puffs.find((q) => !q.m.visible) || this.puffs[0]; f.m.position.set(x, y, z); f.m.visible = true; f.t = 0.3; }
  flyRounds(dt) {
    const p = G.player, cam = G.camera;
    for (const f of this.flashes) if (f.m.visible) { f.m.quaternion.copy(cam.quaternion); if ((f.t -= dt) <= 0) f.m.visible = false; }
    for (const f of this.puffs) if (f.m.visible) { f.m.quaternion.copy(cam.quaternion); f.m.scale.setScalar(0.18 + (0.3 - f.t) * 1.3); f.m.material.opacity = f.t * 2; if ((f.t -= dt) <= 0) f.m.visible = false; }
    for (const r of this.rounds) {
      if (!r.on) continue;
      r.t += dt;
      const step = 95 * dt, u = r.dir, wall = G.physics.raycast(r.pos.x, r.pos.y, r.pos.z, u.x, u.y, u.z, step, false), car = this.atCar(r, wall), len = Math.min(wall, car);
      if (r.hit && this.atPlayer(r, u.x, u.y, u.z, len)) { r.on = r.m.visible = false; this.trails.to(r.trail, r.pos.x + u.x * len, r.pos.y + u.y * len, r.pos.z + u.z * len); this.trails.end(r.trail); continue; }
      if (!r.near && this.along(r, u.x, u.y, u.z, len, p.pos.x, p.pos.y, p.pos.y + 2.2, p.pos.z, 1.5) >= 0) { r.near = true; if (Math.random() < 0.5) G.audio.whizz(); }
      r.pos.addScaledVector(u, len); this.trails.to(r.trail, r.pos.x, r.pos.y, r.pos.z);
      if (len < step - 1e-3 || r.pos.y < G.terrain.h(r.pos.x, r.pos.z) || r.t > 0.9) {
        r.on = r.m.visible = false; this.trails.end(r.trail);
        if (car < wall) G.vehicles.wrecks.shot(this.car, 'round', r.pos.x, r.pos.z, r.pos.y - this.car.pos.y);
        if (r.t <= 0.9) { this.puff(r.pos.x - u.x * 0.1, r.pos.y - u.y * 0.1, r.pos.z - u.z * 0.1); G.audio.chip(r.pos, car < wall); }
      }
    }
  }
  // a parked or passing car stops a shot; not the one the player sits in
  atCar(r, len, u = r.dir) {
    const l2 = u.x * u.x + u.z * u.z || 1e-6;
    let best = Infinity; this.car = null;
    for (const v of G.vehicles.list) {
      if (!v.spec.car || v === G.player.vehicle || Math.abs(v.pos.x - r.pos.x) > 12 || Math.abs(v.pos.z - r.pos.z) > 12) continue;
      for (const [cx, cz] of G.vehicles.circles(v)) {
        const t = ((cx - r.pos.x) * u.x + (cz - r.pos.z) * u.z) / l2, off = Math.hypot(r.pos.x + u.x * t - cx, r.pos.z + u.z * t - cz), R = v.spec.r * 0.92;
        if (off > R) continue;
        const e = Math.max(0, t - Math.sqrt(Math.max(0, R * R - off * off) / l2)), y = r.pos.y + u.y * e - v.pos.y;
        if (t > 0 && e < len && e < best && y > 0.15 && y < v.spec.seatY + 0.85) { best = e; this.car = v; }
      }
    }
    return best;
  }

  // ปืนหักคอ on Roblox is bought with Robux, once and for all (user): it is there in every game of whoever has done so
  given() {
    const st = G.state; if (st.weapons.includes('breaker')) return;
    st.weapons.push('breaker'); st.slugs = Math.min(G.online ? 5 : WEAPONS.breaker.max, st.slugs + 5); G.hud.notify('ได้ <b>ปืนหักคอ</b> แล้ว แถมลูก 5 นัด', 'money', 4); G.audio.cash(); saveGame(st);
  }
  update(dt) {
    if (G.net && (this.askT = (this.askT || 0) - dt) <= 0) { this.askT = 1; if (G.net.owns()) this.given(); }
    this.flyRounds(dt); const loads = new Set();
    for (const s of this.shots) {
      if (!s.on) continue;
      s.t += dt; if (s.load) loads.add(s.load);
      if (s.to && s.to.present && s.to.state !== 'fall') { // they were walking: the shot allows for it
        const [x, y, z] = s.head ? this.skull(s.to) : this.chest(s.to), v = s.vel.length();
        d3.set(x - s.pos.x, y - s.pos.y, z - s.pos.z).normalize().multiplyScalar(v);
        s.vel.lerp(d3, 1 - Math.exp(-12 * dt)).setLength(v);
      } else s.vel.y -= FALL * dt;
      const step = s.vel.length() * dt, ux = s.vel.x * dt / step, uy = s.vel.y * dt / step, uz = s.vel.z * dt / step;
      const stop = G.physics.raycast(s.pos.x, s.pos.y, s.pos.z, ux, uy, uz, step, false), car = this.atCar(s, stop, d3.set(ux, uy, uz)), metal = car < stop ? this.car : null;
      const wall = Math.min(stop, car), hit = s.ghost ? false : s.by ? this.atPlayer(s, ux, uy, uz, wall) : this.atPeople(s, ux, uy, uz, wall);
      if (hit) { this.trails.to(s.trail, s.pos.x + ux * wall * 0.5, s.pos.y + uy * wall * 0.5, s.pos.z + uz * wall * 0.5); this.stop(s); continue; }
      s.pos.x += ux * wall; s.pos.y += uy * wall; s.pos.z += uz * wall; this.trails.to(s.trail, s.pos.x, s.pos.y, s.pos.z);
      if (wall < step - 1e-4 || s.pos.y < G.terrain.h(s.pos.x, s.pos.z) || s.t > 3) {
        if (s.t < 3 && (!s.load || !(G.time - (s.load.chipT ?? -9) < 0.06))) { G.audio.chip(s.pos, !!metal); if (s.load) s.load.chipT = G.time; }
        if (metal) G.vehicles.wrecks.shot(metal, s.kind, s.pos.x, s.pos.z, s.pos.y - metal.pos.y);
        this.stop(s);
      }
    }
    for (const l of loads) if (l.hits.size && ((l.t += dt) > 0.05 || !l.n)) this.settle(l);
    this.trails.update();
  }
  stop(s) { s.on = false; s.m.visible = false; s.by = s.to = null; this.trails.end(s.trail); if (s.load) s.load.n--; }
  // how far along the step it meets an upright body, or -1
  along(s, ux, uy, uz, len, x, y0, y1, z, r) {
    const l2 = ux * ux + uz * uz || 1e-6, t = clamp(((x - s.pos.x) * ux + (z - s.pos.z) * uz) / l2, 0, len);
    if (Math.hypot(s.pos.x + ux * t - x, s.pos.z + uz * t - z) > r) return -1;
    const y = s.pos.y + uy * t;
    return y > y0 && y < y1 ? t : -1;
  }
  atPlayer(s, ux, uy, uz, len) {
    const p = G.player, shot = !!s.dir; // a soldier's shot, not a pellet: a car keeps most of it out, a motorbike nothing
    if (shot && p.vehicle && !p.down && p.health > 0 && this.along(s, ux, uy, uz, len, p.pos.x, p.pos.y, p.pos.y + 1.9, p.pos.z, 0.8) >= 0) { p.damage(s.dmg * (p.vehicle.spec.car ? 0.35 : 1), 'โดนยิง', s.by); return true; }
    if (p.vehicle || p.down || p.health <= 0 || this.along(s, ux, uy, uz, len, p.pos.x, p.pos.y, p.pos.y + p.bodyTop + 0.03, p.pos.z, 0.32) < 0) return false;
    if (s.load) { const q = s.load.hits.get(p) || [0, 0, 0]; q[0]++; if (!(G.bout && G.bout.on)) s.load.hits.set(p, q); return true; }
    if (!(G.bout && G.bout.on)) { if (shot) p.damage(s.dmg, 'โดนยิง', s.by); else if (s.kind === 'popgun') { const t = this.along(s, ux, uy, uz, len, p.pos.x, p.pos.y, p.pos.y + p.bodyTop + 0.03, p.pos.z, 0.32), head = s.pos.y + uy * t > p.pos.y + p.bodyTop * 0.86; p.damage(s.dmg * (head ? 2 : 1), head ? 'โดนฉับโผงเข้าหัว' : 'โดนฉับโผง', null); }
      else p.damage(s.dmg + Math.random() * 3, 'โดนหนังสติ๊ก', s.by.state === 'chase' ? s.by : null); }
    return true;
  }
  atPeople(s, ux, uy, uz, len) {
    let best = null, bt = Infinity, l = Math.hypot(ux, uz) || 1;
    for (const n of G.npcs.around) {
      if (!n.present || n.state === 'fall' || n.spared || n === s.missed || Math.abs(n.pos.x - s.pos.x) > 3 || Math.abs(n.pos.z - s.pos.z) > 3) continue;
      const t = this.along(s, ux, uy, uz, len, n.pos.x, n.pos.y, n.pos.y + (n.state === 'sit' ? 1.3 : n.model.H + 0.03), n.pos.z, 0.3);
      if (t >= 0 && t < bt) { bt = t; best = n; }
    }
    if (best && s.load && !best.def.spell) { const q = s.load.hits.get(best) || [0, ux / l, uz / l]; q[0]++; s.load.hits.set(best, q); return true; }
    if (best && best.def.spell) { G.activities.mage.cast(); return true; }
    if (best && G.npcs.evades(best, s.kind || 'sling', ux / l, uz / l)) { if (best.def.evade === 'block') return true; s.missed = best; return false; } // (it flies on)
    if (best) { const head = s.kind === 'popgun' && (s.to === best ? s.head : s.pos.y + uy * bt > this.headY(best)); if (head) { G.hud.notify('🎯 เข้าหัว! แรง ×2', 'money', 1.4); G.audio.tone(1250, 0.08, { vol: 0.14, type: 'triangle' }); } G.npcs.land(G.player, best, s.kind || 'sling', ux / l, uz / l, head ? WEAPONS.popgun.head : 1, s.pull); return true; }
    const v = G.vehicles.riderAt(s.pos.x - ux * 0.5, s.pos.y - 1.1, s.pos.z - uz * 0.5, ux / l, uz / l, len + 1.4, 0); // somebody riding by
    if (v && this.along(s, ux, uy, uz, len, v.pos.x, v.pos.y + 0.5, v.pos.y + 1.75, v.pos.z, 0.55) >= 0) { if (s.load) { const q = s.load.hits.get(v) || [0, ux / l, uz / l]; q[0]++; s.load.hits.set(v, q); return true; } const W = WEAPONS[s.kind || 'sling']; G.npcs.hitRider(v, ux / l, uz / l, 3, W.full ? lerp(W.life, W.full.life, s.pull) : W.life); return true; }
    return false;
  }

  // ---- the stall
  // stays open after a purchase, at the thing just bought or at what goes into it (user); `at`: that row
  shop(n, at = 0) {
    const st = G.state, own = (k) => st.weapons.includes(k), on = !!G.online, W = on ? { ...WEAPONS, ...Object.fromEntries(['stick', 'sling', 'popgun', 'breaker'].map((k) => [k, { ...WEAPONS[k], ...ONLINE[k] }])) } : WEAPONS, AM = on ? ONLINE.ammo : AMMO;
    const ROWS = ['stick', 'sling', 'ammo', 'popgun', 'shell', 'breaker', 'slug'], NEXT = { sling: 'ammo', popgun: 'shell', breaker: 'slug' };
    const buy = (k, price, run, line) => () => {
      st.money -= price; run(); G.audio.cash(); saveGame(st);
      n.talkT = 3; n.say(line); G.hud.subtitle(n.name, line, 2.6);
      const list = document.querySelector('.menu .mlist'), top = list ? list.scrollTop : 0; G.ui.close(true); this.shop(n, ROWS.indexOf(NEXT[k] || k));
      const now = document.querySelector('.menu .mlist'); if (now && !NEXT[k]) now.scrollTop = top; // (the same row under the finger: tap again for more)
      return true;
    };
    const item = (k, label, price, desc, run, line, no = false, right = null) => ({ label, price: right ? null : price, right, desc, disabled: no || st.money < price, onSelect: buy(k, price, run, line) });
    const ic = (k) => (G.goods ? '' : `${pic(W[k].icon, 'in')} `); // (Roblox shows the thing itself: lib/goods.luau)
    const BREAKER = `ลำสั้นสีเงิน ด้ามไม้ หักลำใส่ลูก ยิงทีกระจายโดนหลายคนที่ยืนใกล้กัน ยิ่งใกล้ยิ่งแรง · ${G.touch ? 'กดปุ่มยิงได้เลย' : 'คลิกซ้ายยิงได้เลย'}`;
    G.ui.menu({
      goods: true, title: 'พีคุง & ไข่ด้วง คลองไชย', sub: `เงินของคุณ ${fmtMoney(st.money)} · กระสุน ${st.ammo} ลูก${own('popgun') ? ` · ลูกฉับโผง ${st.shells} นัด` : ''}${own('breaker') ? ` · ลูกปืนหักคอ ${st.slugs} นัด` : ''}`, name: 'arms', start: at,
      items: [
        item('stick', `${ic('stick')}ไม้คมแฝก`, W.stick.price, 'ฟาดแรงกว่าหมัด 2 เท่า ระยะไกลกว่า', () => { st.weapons.push('stick'); st.arm = 'stick'; }, 'เลือกได้ดี ไม้นี้เหลาเองกับมือ', own('stick'), own('stick') ? 'มีแล้ว' : null),
        item('sling', `${ic('sling')}หนังสติ๊ก`, W.sling.price, `ยิ่งง้างนานยิ่งแรง ง้างสุดยิง 2 ทีจอด แถมกระสุน 5 ลูก · ${G.touch ? 'กดปุ่มยิงค้างแล้วปล่อย' : 'กดคลิกซ้ายค้างแล้วปล่อย'}`, () => { st.weapons.push('sling'); st.arm = 'sling'; st.ammo += 5; }, 'ง้างให้สุดแล้วค่อยปล่อยนะ', own('sling'), own('sling') ? 'มีแล้ว' : null),
        item('ammo', `${G.goods ? '' : '🟤 '}กระสุนหนังสติ๊ก ${AM.pack} ลูก`, AM.price, own('sling') ? `มีอยู่ ${st.ammo} ลูก` : 'ต้องมีหนังสติ๊กก่อนถึงจะยิงได้', () => { st.ammo = Math.min(AM.max, st.ammo + AM.pack); }, 'ดินเผาอย่างดี ลูกกลมทุกลูก', st.ammo >= AM.max),
        item('popgun', `${ic('popgun')}ฉับโผงยักษ์`, W.popgun.price, `ของเด็ดประจำร้าน นัดเดียวจอด เข้าหัวแรง ×2 · ${G.touch ? 'กดปุ่มยิงได้เลย' : 'คลิกซ้ายยิงได้เลย'}`, () => { st.weapons.push('popgun'); st.arm = 'popgun'; }, 'ไผ่ลำนี้คัดมาอย่างดี เล็งให้แม่นนะ', own('popgun'), own('popgun') ? 'มีแล้ว' : null),
        item('shell', `${G.goods ? '' : '🟢 '}ลูกฉับโผง ${W.popgun.pack} นัด`, W.popgun.shell, own('popgun') ? `มีอยู่ ${st.shells} นัด` : 'ต้องมีฉับโผงยักษ์ก่อนถึงจะยิงได้', () => { st.shells = Math.min(W.popgun.max, st.shells + W.popgun.pack); }, on ? 'ห้าสิบบาทสิบนัด พกได้แค่นี้แหละ' : 'ร้อยนึงสามนัด ไม่มีลดกว่านี้แล้วนะ', st.shells >= W.popgun.max),
        G.net ? { ...item('breaker', `${ic('breaker')}ปืนหักคอ`, 0, `${BREAKER} · ซื้อด้วย Robux เท่านั้น ซื้อครั้งเดียวอยู่ตลอด`, () => {}, '', own('breaker'), own('breaker') ? 'มีแล้ว' : G.net.robux() ? `${G.net.robux()} R$` : 'Robux'), onSelect: () => { G.net.buy(); return true; } }
          : item('breaker', `${ic('breaker')}ปืนหักคอ`, W.breaker.price, BREAKER, () => { st.weapons.push('breaker'); st.arm = 'breaker'; }, 'หักคอ ใส่ลูก สับกลับ แล้วยิงเลย', own('breaker'), own('breaker') ? 'มีแล้ว' : null),
        item('slug', `${G.goods ? '' : '🟠 '}ลูกปืนหักคอ ${W.breaker.pack} นัด`, W.breaker.shell, own('breaker') ? `มีอยู่ ${st.slugs} นัด · นัดนึงมี ${W.breaker.seeds} เม็ด` : 'ต้องมีปืนหักคอก่อนถึงจะยิงได้', () => { st.slugs = Math.min(W.breaker.max, st.slugs + W.breaker.pack); }, on ? 'เจ็ดสิบห้าบาทห้านัด เม็ดมะค่าคัดพิเศษนะ' : 'ร้อยยี่สิบห้าได้สามนัด เม็ดมะค่าคัดพิเศษนะ', st.slugs >= W.breaker.max)
      ]
    });
  }
}
