// The weapon in the player's hand, the pellets in the air, and the stall in
// ห้องการงานอาชีพ 1 where พีคุง and ไข่ด้วง sell them. Shapes and numbers: entities/arms.js.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, fmtMoney } from '../core/util.js';
import { WEAPONS, AMMO } from '../entities/arms.js';
import { saveGame } from './state.js';

const FALL = 5; // m/s², gentler than the real thing, so that a shot goes where it is pointed
const d3 = new THREE.Vector3(), cast = new THREE.Vector3();

export class Arms {
  constructor(scene) {
    const geo = new THREE.SphereGeometry(0.03, 10, 8), mat = new THREE.MeshStandardMaterial({ color: 0xa8623a, roughness: 0.9 });
    this.shots = Array.from({ length: 16 }, () => {
      const m = new THREE.Mesh(geo, mat);
      m.visible = false; m.frustumCulled = false; scene.add(m);
      return { m, on: false, pos: m.position, vel: new THREE.Vector3(), t: 0, by: null, to: null, dmg: 0 };
    });
  }

  // ---- what the player carries
  get owned() { return ['fist', ...['stick', 'sling'].filter((k) => G.state.weapons.includes(k))]; }
  // in the hand right now: nothing while riding, sitting, in the ring or with the hands full
  inHand() {
    const p = G.player, k = G.state.arm;
    return k !== 'fist' && G.state.weapons.includes(k) && !p.vehicle && !p.seat && !p.down && !p.climb && !p.dismount && !(G.bout && G.bout.on) && !G.cutCam ? k : 'fist';
  }
  next() {
    const l = this.owned;
    if (l.length < 2) return;
    this.use(l[(Math.max(0, l.indexOf(G.state.arm)) + 1) % l.length]);
  }
  use(k) {
    G.state.arm = k;
    G.audio.click();
    G.audio.noise(0.08, { vol: 0.08, freq: 900 });
  }

  // ---- shooting. `by`: the pupil who shoots, or null for the player
  fire(by, from, to, spread = 0, { speed = 30, target = null, dmg = 7 } = {}) {
    const s = this.shots.find((q) => !q.on) || this.shots[0];
    s.on = true; s.by = by; s.to = target; s.t = 0; s.dmg = dmg;
    s.pos.set(from[0], from[1], from[2]);
    d3.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const d = d3.length() || 1;
    d3.y += FALL * 0.5 * (d / speed) ** 2; // aimed a little high
    d3.normalize();
    if (spread) { d3.x += (Math.random() - 0.5) * 2 * spread; d3.y += (Math.random() - 0.5) * spread; d3.z += (Math.random() - 0.5) * 2 * spread; d3.normalize(); }
    s.vel.copy(d3).multiplyScalar(speed);
    s.m.visible = true;
    const near = by ? clamp(1 - by.pos.distanceTo(G.player.pos) / 25, 0.2, 1) : 1;
    G.audio.tone(320, 0.09, { vol: 0.16 * near, slide: -180 }); G.audio.noise(0.05, { vol: 0.14 * near, freq: 2400, q: 0.7 });
    return s;
  }
  // The player lets go of the pouch: at what is under the crosshair, or at somebody very
  // near it (a finger on a phone is less exact than a mouse).
  shoot(draw) {
    const p = G.player, cam = G.camera, k = clamp(draw, 0.3, 1);
    G.state.ammo--;
    cam.getWorldDirection(cast);
    const sx = -Math.cos(p.yaw) * -0.12, sz = Math.sin(p.yaw) * -0.12;
    const from = [p.pos.x + Math.sin(p.yaw) * 0.4 + sx, p.pos.y + (p.crouching ? 0.9 : 1.46), p.pos.z + Math.cos(p.yaw) * 0.4 + sz];
    const far = Math.max(4, G.physics.raycast(cam.position.x, cam.position.y, cam.position.z, cast.x, cast.y, cast.z, 70));
    let to = [cam.position.x + cast.x * far, cam.position.y + cast.y * far, cam.position.z + cast.z * far];
    const cone = G.input.lastDevice === 'kbm' && !G.touch ? 0.045 : 0.13, speed = 24 + 22 * k;
    const target = this.near(cam.position, cast, cone), ride = target ? null : this.nearRide(cam.position, cast, cone);
    if (target) to = this.chest(target);
    else if (ride) { // where they will be when it gets there
      const [fx, fz] = ride.forward(); let t = 0;
      for (let i = 0; i < 3; i++) { to = [ride.pos.x + fx * ride.speed * t, ride.pos.y + 1.15, ride.pos.z + fz * ride.speed * t]; t = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / speed; }
    }
    this.fire(null, from, to, target || ride ? 0 : 0.004, { speed, target });
    G.state.stats.shots = (G.state.stats.shots || 0) + 1;
    p.shake = Math.min(1, p.shake + 0.08);
  }
  chest(n) { return [n.pos.x, n.pos.y + (n.state === 'sit' ? 0.95 : n.model.H * 0.72), n.pos.z]; }
  near(o, dir, cone) {
    let best = null, ba = cone;
    for (const n of G.npcs.list) {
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

  update(dt) {
    for (const s of this.shots) {
      if (!s.on) continue;
      s.t += dt;
      if (s.to && s.to.present && s.to.state !== 'fall') { // they were walking: the shot allows for it
        const [x, y, z] = this.chest(s.to), v = s.vel.length();
        d3.set(x - s.pos.x, y - s.pos.y, z - s.pos.z).normalize().multiplyScalar(v);
        s.vel.lerp(d3, 1 - Math.exp(-12 * dt)).setLength(v);
      } else s.vel.y -= FALL * dt;
      const step = s.vel.length() * dt, ux = s.vel.x * dt / step, uy = s.vel.y * dt / step, uz = s.vel.z * dt / step;
      const wall = G.physics.raycast(s.pos.x, s.pos.y, s.pos.z, ux, uy, uz, step);
      const hit = s.by ? this.atPlayer(s, ux, uy, uz, wall) : this.atPeople(s, ux, uy, uz, wall);
      if (hit) { this.stop(s); continue; }
      s.pos.x += ux * wall; s.pos.y += uy * wall; s.pos.z += uz * wall;
      if (wall < step - 1e-4 || s.pos.y < G.terrain.h(s.pos.x, s.pos.z) || s.t > 3) {
        if (s.t < 3 && s.pos.distanceTo(G.player.pos) < 30) G.audio.noise(0.04, { vol: 0.1, freq: 1500, q: 1.2 });
        this.stop(s);
      }
    }
  }
  stop(s) { s.on = false; s.m.visible = false; s.by = s.to = null; }
  // how far along the step it meets an upright body, or -1
  along(s, ux, uy, uz, len, x, y0, y1, z, r) {
    const l2 = ux * ux + uz * uz || 1e-6, t = clamp(((x - s.pos.x) * ux + (z - s.pos.z) * uz) / l2, 0, len);
    if (Math.hypot(s.pos.x + ux * t - x, s.pos.z + uz * t - z) > r) return -1;
    const y = s.pos.y + uy * t;
    return y > y0 && y < y1 ? t : -1;
  }
  atPlayer(s, ux, uy, uz, len) {
    const p = G.player;
    if (p.vehicle || p.down || p.health <= 0 || this.along(s, ux, uy, uz, len, p.pos.x, p.pos.y, p.pos.y + p.bodyTop + 0.03, p.pos.z, 0.32) < 0) return false;
    if (!(G.bout && G.bout.on)) p.damage(s.dmg + Math.random() * 3, 'โดนหนังสติ๊ก', s.by.state === 'chase' ? s.by : null);
    return true;
  }
  atPeople(s, ux, uy, uz, len) {
    let best = null, bt = Infinity, l = Math.hypot(ux, uz) || 1;
    for (const n of G.npcs.list) {
      if (!n.present || n.state === 'fall' || Math.abs(n.pos.x - s.pos.x) > 3 || Math.abs(n.pos.z - s.pos.z) > 3) continue;
      const t = this.along(s, ux, uy, uz, len, n.pos.x, n.pos.y, n.pos.y + (n.state === 'sit' ? 1.3 : n.model.H + 0.03), n.pos.z, 0.3);
      if (t >= 0 && t < bt) { bt = t; best = n; }
    }
    if (best) { G.npcs.land(G.player, best, 'sling', ux / l, uz / l); return true; }
    const v = G.vehicles.riderAt(s.pos.x - ux * 0.5, s.pos.y - 1.1, s.pos.z - uz * 0.5, ux / l, uz / l, len + 1.4, 0); // somebody riding by
    if (v && this.along(s, ux, uy, uz, len, v.pos.x, v.pos.y + 0.5, v.pos.y + 1.75, v.pos.z, 0.55) >= 0) { G.npcs.hitRider(v, ux / l, uz / l, 3); return true; }
    return false;
  }

  // ---- the stall
  shop(n) {
    const st = G.state, own = (k) => st.weapons.includes(k), W = WEAPONS;
    const buy = (k, price, run, line) => () => {
      st.money -= price; run(); G.audio.cash(); saveGame(st);
      n.talkT = 3; n.say(line); G.hud.subtitle(n.name, line, 2.6);
      setTimeout(() => { if (!G.ui.modal && n.present && n.state !== 'brawl' && n.pos.distanceTo(G.player.pos) < 4 && k === 'ammo') this.shop(n); }, 0);
    };
    const item = (k, label, price, desc, run, line, no = false, right = null) => ({ label, price: right ? null : price, right, desc, disabled: no || st.money < price, onSelect: buy(k, price, run, line) });
    G.ui.menu({
      title: 'พีคุง & ไข่ด้วง คลองไชย', sub: `เงินของคุณ ${fmtMoney(st.money)} · กระสุน ${st.ammo} ลูก`, name: 'arms',
      items: [
        item('stick', `${W.stick.icon} ไม้คมแฝก`, W.stick.price, 'ฟาดแรงกว่าหมัด 2 เท่า ระยะไกลกว่า', () => { st.weapons.push('stick'); st.arm = 'stick'; }, 'เลือกได้ดี ไม้นี้เหลาเองกับมือ', own('stick'), own('stick') ? 'มีแล้ว' : null),
        item('sling', `${W.sling.icon} หนังสติ๊ก`, W.sling.price, `ยิงไกล แถมกระสุน 5 ลูก · ${G.touch ? 'กดปุ่มยิงค้างแล้วปล่อย' : 'กดคลิกซ้ายค้างแล้วปล่อย'}`, () => { st.weapons.push('sling'); st.arm = 'sling'; st.ammo += 5; }, 'ง้างให้สุดแล้วค่อยปล่อยนะ', own('sling'), own('sling') ? 'มีแล้ว' : null),
        item('ammo', `🟤 กระสุนหนังสติ๊ก ${AMMO.pack} ลูก`, AMMO.price, own('sling') ? `มีอยู่ ${st.ammo} ลูก` : 'ต้องมีหนังสติ๊กก่อนถึงจะยิงได้', () => { st.ammo = Math.min(AMMO.max, st.ammo + AMMO.pack); }, 'ดินเผาอย่างดี ลูกกลมทุกลูก', st.ammo >= AMMO.max)
      ]
    });
  }
}
