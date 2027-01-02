// Vehicles can be wrecked (user): every hard knock, blow and shot takes something off their
// condition (`cond`, 100 when whole). Dents come first, then white smoke and less pull, then black
// smoke and an engine that misses; at 0 it catches fire and blows up (user), burns for a while, and
// goes nowhere. Nothing is lost: once the player is out of sight, by the next day it is mended.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, lerp, rng } from '../core/util.js';
import { dent, burn, glowTex, smokeTex } from './models.js';
import { place, loosen } from './chassis.js';
import { toss } from './roll.js';

const SMOKY = 45, BLACK = 18, FIRE = 14, FUSE = 3.2; // (condition, condition, seconds, seconds)
const TOUGH = 2.2; // how much more they take than they used to (user: they broke down too soon)
const PUFFS = 58, FUMES = 54, at = new THREE.Vector3(); // (sprites kept ready: for what burns or steams, and for exhausts and dust)
const BLOW = { punch: 1.4, kick: 2.6, stomp: 2.6, stick: 6.5, sling: 2.2, popgun: 7, breaker: 1.2, round: 3 }; // per cent off a small car

// a lump of burning petrol: nearly white inside, orange, dark red at its ragged edge
function ballTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = rng(77);
  for (const [n, spread, size, col, a] of [[26, 40, 22, '120,26,6', 0.5], [26, 33, 20, '255,96,14', 0.6], [20, 22, 18, '255,168,40', 0.65], [12, 10, 15, '255,236,160', 0.7]]) for (let i = 0; i < n; i++) {
    const t = r() * 6.28, d = Math.sqrt(r()) * spread, x = 64 + Math.cos(t) * d, y = 64 + Math.sin(t) * d, q = size * (0.7 + r() * 0.5), f = g.createRadialGradient(x, y, 0, x, y, q); f.addColorStop(0, `rgba(${col},${a})`); f.addColorStop(1, `rgba(${col},0)`); g.fillStyle = f; g.fillRect(x - q, y - q, q * 2, q * 2);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Wrecks {
  constructor(scene, all) {
    this.all = all; this.hurt = new Set(); this.lookT = 0; this.told = -99;
    this.glow = glowTex(); this.blaze = ballTex(); const map = this.smoke = smokeTex();
    this.puffs = Array.from({ length: PUFFS + FUMES }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s);
      return { s, t: 0, dur: 1, vx: 0, vy: 1, vz: 0, r0: 0.3, r1: 1, a: 0.5 };
    });
    this.fumes = this.puffs.splice(PUFFS);
  }
  // how much of its pull is left
  pull(v) { return v.broken ? 0 : v.cond < BLACK ? 0.55 : v.cond < SMOKY ? 0.8 : 1; }
  // the engine misses: nothing comes for a moment
  misses(v) { return v.cond < BLACK && Math.sin(G.time * 7.3) + Math.sin(G.time * 17.9) > 0.9; }

  // Something strikes it at (px, pz), `up` above the ground: `amount` is what a small car would lose.
  harm(v, amount, px, pz, up = 0.6) {
    if (v.broken || !(amount > 0.3) || (v.ghost && v.ai)) return;
    const S = v.spec, was = v.cond, keep = (v.ai && v.rider && v.rider.id === 'nakob') || (v.route && v.route.by) ? 12 : 0; // (somebody with a name rides it: it limps home)
    v.stir = true;
    v.cond = Math.max(Math.min(was, keep), was - amount / clamp(S.mass / 1150, 0.75, 2.8) / TOUGH);
    v.hurtDay = G.clock.day; v.hurtAt = G.time; this.hurt.add(v); if (v.driver === G.player) v.mineT = G.time;
    if (amount > 2 && G.time > (v.dentT || 0)) { v.dentT = G.time + 0.22; this.crumple(v, px, pz, up, clamp(amount / 45, 0.12, 1)); }
    if (v.driver === G.player && v.cond > 0) {
      if (was >= SMOKY && v.cond < SMOKY) G.hud.notify('🔧 รถเริ่มมี<b>ควัน</b>แล้ว ขับเบา ๆ หน่อย', 'bad', 3);
      else if (was >= BLACK && v.cond < BLACK) G.hud.notify('🔥 รถ<b>ใกล้พัง</b>แล้ว!', 'bad', 3);
    }
    if (v.cond <= 0) this.wreck(v);
  }
  crumple(v, px, pz, up, k) {
    const S = v.spec, c = Math.cos(v.heading), s = Math.sin(v.heading), dx = px - v.pos.x, dz = pz - v.pos.z;
    const x = clamp(dx * c - dz * s, -S.half, S.half), z = clamp(dx * s + dz * c, -S.nose, S.nose), side = Math.abs(x / S.half) > Math.abs(z / S.nose); // (from the side, or from an end)
    v.struck = [x, z, up, k]; // (for the other players: fleet.js)
    this.skin(v, (old) => dent(old, x, up, z, side ? -Math.sign(x) : 0, side ? 0 : -Math.sign(z), (S.car ? 0.55 : 0.25) + k * (S.car ? 0.6 : 0.2), (S.car ? 0.05 : 0.02) + k * (S.car ? 0.3 : 0.07)));
    v.dented = true;
  }

  // It is done for. A bicycle just breaks; an engine catches fire, and a moment later the whole thing blows up
  // (user): whoever sits in it has just the time to get out.
  wreck(v) {
    const S = v.spec, mine = v.driver === G.player;
    v.cond = 0; v.broken = true; v.brokeAt = G.time; v.up = false;
    G.audio.engineStop(v.id); v.heard = false;
    if (S.engine) { v.fuse = mine ? FUSE : FUSE * 0.5; G.audio.crash(0.8, !!S.car, mine ? null : v.pos); G.audio.noise(v.fuse, { vol: mine ? 0.12 : 0.05, freq: 700, q: 0.4, attack: v.fuse * 0.8 }); this.burst(v); } else { this.char(v); G.audio.crash(0.6, false, mine ? null : v.pos); }
    G.emit('wrecked', v);
    if (mine) { G.player.shake = 1; G.hud.notify(S.engine ? '🔥 <b>ไฟลุกแล้ว รถจะระเบิด!</b> รีบลงจากรถ!' : '💥 <b>จักรยานพังแล้ว!</b>', 'bad', 4); }
    if (v.route) (v.route.by || G.force).halt(v);
    else if (v.ai) { // a villager's
      if (v.rider && v.riderModel.mesh.visible && !S.car) this.all.unseat(v, Math.sin(v.heading), Math.cos(v.heading), 3, 'ram'); else { v.ai = null; v.parked = true; v.hitT = 0; }
    }
  }
  char(v) { this.skin(v, burn); v.dented = true; }
  skin(v, f) { v.skins.forEach((m, i) => { const old = m.geometry; m.geometry = f(old); if (old !== v.shapes[i]) old.dispose(); }); }
  // Up it goes: a ball of fire, bits of it all over the place, and everybody and everything near is thrown back.
  explode(v) {
    const S = v.spec, P = G.player, [x0, y0, z0] = this.engine(v), size = S.car ? 1 : 0.72, reach = 7.5 * size, inside = v.driver === P, blame = inside || G.time - (v.mineT ?? -99) < 25;
    v.fuse = null; v.brokeAt = G.time; this.char(v);
    place(v, x0 * 0.5, y0, z0 * 0.4, at); const { x, y, z } = at;
    G.audio.boom(inside ? null : { x, y, z });
    // (the flash, the fire, sparks that fall down again, black smoke that stays for a while, dust along the ground)
    const cam = G.camera.position, cd = Math.max(1, Math.hypot(cam.x - x, cam.y - y, cam.z - z)), near = cd > 7 ? 1.7 * size / cd : 0, fx = x + (cam.x - x) * near, fz = z + (cam.z - z) * near; // (in front of the car's body as one sees it)
    const fire = (o, spread, n) => { for (let i = 0; i < n; i++) this.cloud(this.puffs, fx, y + 0.5, fz, { fire: true, ...o, ...(o.out ? { v: [(Math.random() - 0.5) * o.out, (Math.random() - 0.5) * o.out] } : {}) }, spread); };
    fire({ color: '#ffe2a0', dur: 0.2, vy: 0, r0: 7 * size, r1: 12 * size, a: 0.8 }, 0, 1);
    fire({ ball: true, dur: 0.85, vy: 3.4, r0: 1.8 * size, r1: 5.6 * size, a: 1, out: 7 }, 1.8 * size, 9); fire({ ball: true, dur: 1.15, vy: 5.2, r0: 1.4 * size, r1: 4.2 * size, a: 1, out: 3 }, 1.2 * size, 5);
    fire({ color: '#ffb23d', dur: 1.3, vy: 7.5, g: 13, r0: 0.34, r1: 0.12, a: 1, out: 15 }, 0.6, 14);
    for (let i = 0; i < 11; i++) this.cloud(this.puffs, x, y + 1.4 * size, z, { color: i % 3 ? '#1d1b1a' : '#3a3532', dur: 3.2, wait: 0.2 + i * 0.05, vy: 2.6 * size, r0: 1.5 * size, r1: 5.4 * size, a: 0.85, v: [(Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3] }, 2 * size);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; this.cloud(this.fumes, x, v.pos.y + 0.3, z, { color: '#a89a82', dur: 1.3, vy: 0.4, r0: 0.8, r1: 3 * size, a: 0.5, v: [Math.sin(a) * 6 * size, Math.cos(a) * 6 * size] }, 0.4); }
    const d = P.pos.distanceTo(v.pos); P.shake = Math.min(1, P.shake + clamp(1.25 - d / 42, 0, 1));
    // the player: thrown out of it, or thrown back
    if (inside) { this.all.exit(P, true); toss(P, { from: { x: P.pos.x, y: P.pos.y + 0.6, z: P.pos.z }, vx: (Math.random() - 0.5) * 9, vy: 6.5, vz: (Math.random() - 0.5) * 9, v }); P.damage(80, 'รถระเบิด'); }
    else if (d < reach && !P.vehicle) { const k = 1 - d / reach, dx = (P.pos.x - v.pos.x) / (d || 1), dz = (P.pos.z - v.pos.z) / (d || 1); P.vel.set(dx * (3 + 8 * k), 2.5 + 4.5 * k, dz * (3 + 8 * k)); P.onGround = false; if (k > 0.2 && P.control && !P.seat && !P.climb && !P.dismount) toss(P, { from: P.pos, vx: P.vel.x, vy: P.vel.y, vz: P.vel.z }); P.damage(8 + 62 * k, 'รถระเบิด'); }
    if (v.shown) { v.shown = false; return; } // (another player's device has seen to the rest: fleet.js)
    v.stir = true;
    G.npcs.blast(v.pos, reach, blame);
    // itself: up in the air, and over; the others near it are shoved away, and take their share
    const b = loosen(v), r = () => Math.random() - 0.5; b.v.y = Math.max(b.v.y, 0) + (S.car ? 5.2 : 4.2); b.v.x += r() * 2; b.v.z += r() * 2; b.w.x += r() * 5; b.w.z += r() * 6; b.w.y += r() * 3;
    for (const o of this.all.list) {
      const dx = o.pos.x - v.pos.x, dz = o.pos.z - v.pos.z, e = Math.hypot(dx, dz);
      if (o === v || e > reach || e < 0.05 || Math.abs(o.pos.y - v.pos.y) > 3) continue;
      const k = 1 - e / reach, [px, pz] = o.toWorld(0, (dx * Math.sin(o.heading) + dz * Math.cos(o.heading)) > 0 ? -o.spec.nose * 0.7 : o.spec.nose * 0.7);
      if (blame) o.mineT = G.time;
      if (o.ai && o.rider && !o.spec.car && k > 0.25) { const n = this.all.unseat(o, dx / e, dz / e, 3 + 4 * k, 'ram'); if (n && blame) G.npcs.resent(n); }
      this.all.shove(o, dx / e * 7 * k * Math.min(1, 1200 / o.spec.mass), dz / e * 7 * k * Math.min(1, 1200 / o.spec.mass), px, pz); this.harm(o, 75 * k, px, pz);
    }
    G.emit('exploded', v);
  }
  // petrol that burns behind ครูบอล's two pipes (audio.js: pops)
  flame(v) { for (const s of [-1, 1]) { place(v, s * 0.42, 0.26, -v.spec.nose - 0.1, at); this.cloud(this.fumes, at.x, at.y, at.z, { fire: true, color: s > 0 ? '#ff9a3a' : '#7fb0ff', dur: 0.13, vy: 0, r0: 0.5, r1: 0.22, a: 1 }, 0.05); } }
  // as good as new
  mend(v) {
    if (!this.hurt.has(v)) return;
    this.hurt.delete(v);
    v.cond = 100; v.broken = false; v.fuse = null;
    if (v.dented) { v.skins.forEach((m, i) => { if (m.geometry !== v.shapes[i]) m.geometry.dispose(); m.geometry = v.shapes[i]; }); v.dented = false; }
  }

  // ---- the player's fists, feet and stave against a vehicle. True when it reached one
  struck(p, kind, reach) {
    const yaw = p.mode === 'fp' ? p.yaw : p.heading, fx = Math.sin(yaw), fz = Math.cos(yaw);
    for (const v of this.all.list) {
      const S = v.spec, dx = p.pos.x - v.pos.x, dz = p.pos.z - v.pos.z;
      if (v.tum || Math.abs(dx) > 5 || Math.abs(dz) > 5 || Math.abs(p.pos.y - v.pos.y) > 1.2) continue;
      const c = Math.cos(v.heading), s = Math.sin(v.heading), a = dx * c - dz * s, b = dx * s + dz * c;
      const x = clamp(a, -S.half * 0.9, S.half * 0.9), z = clamp(b, -S.nose * 0.95, S.nose * 0.95), [wx, wz] = v.toWorld(x, z), tx = wx - p.pos.x, tz = wz - p.pos.z, d = Math.hypot(tx, tz);
      if (d > reach - 0.35 || (d > 0.05 && (tx * fx + tz * fz) / d < 0.45)) continue;
      G.audio.chip(v.pos, true, kind === 'stick' ? 1.6 : 1); if (S.car) G.audio.play('kick', kind === 'stick' ? 0.5 : 0.32, { rate: 0.8, at: v.pos, near: 5, far: 40, vary: 0.1 });
      v.mineT = G.time; this.harm(v, BLOW[kind] || 1.4, wx, wz, S.car ? 0.75 : 0.5);
      if (!S.car && !v.driver && !v.ai && !v.route && !v.tip && (kind === 'kick' || kind === 'stick')) this.all.shove(v, fx * 2.4, fz * 2.4, wx, wz); // (kicked over)
      this.minds(v);
      return true;
    }
    return false;
  }
  shot(v, kind, x, z, up) { if (kind !== 'round') v.mineT = G.time; this.harm(v, BLOW[kind] || 2, x, z, clamp(up, 0.2, 1.4)); if (kind !== 'round') this.minds(v); }
  // whoever it belongs to has something to say
  minds(v) {
    if (!v.keeper || G.time - this.told < 5) return;
    const n = G.npcs.get(v.keeper);
    if (!n || !n.present || n.out || !['idle', 'walk', 'pause', 'sit'].includes(n.state) || n.pos.distanceTo(v.pos) > 22) return;
    this.told = G.time; const w = ['เฮ้ย! รถใครทุบวะนั่น!', 'หยุดนะ! เดี๋ยวรถก็พังหมด!', 'โอ๊ย รถเพิ่งล้างมา!'][Math.floor(Math.random() * 3)]; n.say(w, 3); G.hud.subtitle(n.name, w, 3);
  }

  // ---- smoke and flames
  // `o`: colour, how long it lasts, how fast it rises, how wide it is at first and at last, how thick; v: a push along (x, z)
  cloud(pool, x, y, z, o, spread = 0.3) {
    const q = pool.find((e) => !e.s.visible); if (!q) return;
    const r = () => Math.random() - 0.5, c = q.s.material.color.set(o.ball ? '#ffffff' : o.color), glow = o.fire && !o.ball; if (o.ball) c.multiplyScalar(1.7);
    if (!o.fire) c.multiplyScalar(0.2 + 0.8 * G.sky.dayFactor); // (smoke does not shine in the dark)
    q.s.position.set(x + r() * spread, y + r() * spread * 0.4, z + r() * spread); q.s.material.blending = glow ? THREE.AdditiveBlending : THREE.NormalBlending; q.s.material.map = o.ball ? this.blaze : glow ? this.glow : this.smoke; q.ball = !!o.ball; q.s.material.rotation = glow ? 0 : Math.random() * 6.28; q.s.material.opacity = 0;
    q.t = -(o.wait || 0); q.g = o.g || 0; q.dur = o.dur * (0.8 + Math.random() * 0.4); q.vx = r() * 0.5 + 0.15; q.vz = r() * 0.5; q.vy = o.vy * (0.8 + Math.random() * 0.5); q.r0 = o.r0; q.r1 = o.r1; q.a = o.a; q.s.visible = true; q.s.scale.set(o.r0, o.r0, 1);
    if (o.v) { q.vx = q.vx * 0.5 + o.v[0]; q.vz = q.vz * 0.5 + o.v[1]; }
  }
  puff(v, x, y, z, o) { place(v, x, y, z, at); this.cloud(this.puffs, at.x, at.y, at.z, o); }
  // Oil burnt with the petrol (user: ไข่โอ้ต's Crystal smokes white): a thread of it while it idles, thick clouds when it is
  // opened up or has just been kicked over, thinner once it runs clean at speed
  exhaust(v, gas, dt) {
    v.fumeT = (v.fumeT || 0) - dt; v.cold = Math.max(0, (v.cold || 0) - dt);
    if (v.fumeT > 0 || v.broken) return;
    const S = v.spec, sp = Math.abs(v.speed), k = clamp(sp / S.max, 0, 1), thick = Math.max(v.cold > 0 ? 1 : 0, gas ? 1 - k * 0.45 : 0), [fx, fz] = v.forward(), along = v.speed * 0.42 - lerp(0.7, 2.2, thick);
    v.fumeT = lerp(0.14, 0.045, Math.max(thick, k));
    place(v, S.smoky[0], S.smoky[1], S.smoky[2], at);
    const gap = sp * Math.max(v.fumeT, dt) * 0.75, back = Math.random() * gap * 0.6; // (one cloud touches the next, however fast it goes)
    this.cloud(this.fumes, at.x - fx * back, at.y, at.z - fz * back, { color: '#f7f9fa', dur: lerp(1.1, 1.75, thick), vy: lerp(0.35, 0.8, thick), r0: Math.max(0.2, gap * 1.5), r1: Math.max(lerp(0.8, 2.4, thick), gap * 2.6), a: lerp(0.5, 0.95, thick), v: [fx * along, fz * along] }, 0.05);
  }
  // a slide with the handbrake on: smoke off the back tyres
  tyres(v, k, dt) {
    v.tyreT = (v.tyreT || 0) - dt; if (v.tyreT > 0) return; v.tyreT = 0.06;
    const S = v.spec, [fx, fz] = v.forward(), b = -S.wheelbase * 0.48;
    for (const s of S.car ? [v.tyreL = -(v.tyreL || 1)] : [0]) { const o = s * S.r * 0.8; this.cloud(this.fumes, v.pos.x + fx * b + fz * o, v.pos.y + 0.16, v.pos.z + fz * b - fx * o, { color: '#e9ebee', dur: 0.95, vy: 0.55, r0: 0.28, r1: 1 + 0.9 * k, a: 0.5 * k, v: [fx * v.speed * 0.2, fz * v.speed * 0.2] }, 0.05); }
  }
  // what a body or a wheel throws up from the ground
  dust(x, y, z, k = 1) { for (let i = 0; i < 3; i++) this.cloud(this.fumes, x, y + 0.12, z, { color: '#cdbb9b', dur: 0.8, vy: 0.5, r0: 0.25, r1: 0.7 + 0.7 * k, a: 0.42 * k }, 0.5); }
  burst(v) { const [x, y, z] = this.engine(v); for (let i = 0; i < 9; i++) this.puff(v, x, y, z, i < 4 ? { fire: true, color: '#ff8a2a', dur: 0.5, vy: 2.4, r0: 0.7, r1: 2.2, a: 0.95 } : { color: '#2a2826', dur: 2.2, vy: 1.7, r0: 0.7, r1: 2.8, a: 0.8 }); }
  // where its engine is
  engine(v) { const S = v.spec; return S.car ? [0, S.seatY + 0.55, S.nose * (v.kind === 'van' || v.kind === 'kapo' ? 0.9 : 0.68)] : [0, 0.45, 0.02]; }
  update(dt) {
    const cam = G.camera.position;
    for (const pool of [this.puffs, this.fumes]) for (const q of pool) {
      if (!q.s.visible) continue;
      if ((q.t += dt) < 0) continue; // (its turn comes)
      const u = q.t / q.dur, p = q.s.position, slow = pool === this.fumes ? 1 - u * 0.8 : 1;
      if (u >= 1) { q.s.visible = false; continue; }
      q.vy -= q.g * dt; p.x += q.vx * dt * slow; p.y += q.vy * dt * (1 - u * 0.4); p.z += q.vz * dt * slow;
      const r = q.r0 + (q.r1 - q.r0) * (pool === this.fumes || q.ball ? Math.sqrt(u) : u), near = clamp((p.distanceTo(cam) - r * 0.35 - 0.3) / 1.3, 0, 1); // (never a white wall before the eyes)
      q.s.scale.set(r, r, 1); q.s.material.opacity = q.a * Math.min(1, q.t * (q.ball ? 40 : 18)) * (q.ball ? 1 - u ** 3 : (1 - u) * (1 - u * 0.3)) * near;
    }
    if (!this.hurt.size) return;
    for (const v of [...this.hurt]) {
      const burning = v.broken && v.spec.engine ? G.time - v.brokeAt : -1;
      if (v.fuse != null && (v.fuse -= dt) <= 0) { this.explode(v); continue; }
      if (!v.spec.engine || v.cond >= SMOKY || Math.abs(v.pos.x - cam.x) > 80 || Math.abs(v.pos.z - cam.z) > 80) continue;
      if ((v.puffT = (v.puffT || 0) - dt) > 0) continue;
      const [x, y, z] = this.engine(v);
      if (burning >= 0 && burning < FIRE) {
        v.puffT = 0.11; v.puffN = (v.puffN || 0) + 1;
        this.puff(v, x, y, z, v.puffN % 3 ? { fire: true, color: v.puffN % 2 ? '#ff7a1e' : '#ffc14a', dur: 0.55, vy: 1.5, r0: 0.55, r1: 0.25, a: 0.9 } : { color: '#1f1d1c', dur: 2.2, vy: 1.6, r0: 0.5, r1: 2, a: 0.7 });
      } else {
        const black = v.broken || v.cond < BLACK, late = burning > 60;
        v.puffT = late ? 0.6 : v.broken ? 0.2 : black ? 0.17 : 0.24;
        this.puff(v, x, y, z, { color: black ? '#2c2a29' : '#dfe3e6', dur: 1.9, vy: 1.15, r0: 0.25, r1: late ? 0.9 : 1.5, a: black ? 0.6 : 0.45 });
      }
    }
    // mended by the next day, or after a good while, where the player does not see it
    if ((this.lookT -= dt) > 0) return;
    this.lookT = 2;
    const p = G.player.pos, F = G.online ? G.online.fleet : null; // (several players: one device does it for all)
    for (const v of [...this.hurt]) if (v.driver !== G.player && !v.tum && !(F && (v.driver || !F.leads(v) || !F.lonely(v.pos.x, v.pos.z, 60))) && (v.hurtDay !== G.clock.day || G.time - v.hurtAt > 480) && Math.hypot(v.pos.x - p.x, v.pos.z - p.z) > 60) { this.mend(v); v.stir = true; }
  }
  // a new day by the clock on the wall: at once
  dawn() { for (const v of [...this.hurt]) if (v.hurtDay !== G.clock.day && v.driver !== G.player && !(G.online && (v.driver || !G.online.fleet.leads(v)))) { this.mend(v); v.stir = true; } }
}
