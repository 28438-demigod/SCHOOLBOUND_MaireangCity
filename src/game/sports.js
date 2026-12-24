// Ball sports: a kickable football on the field and a basketball you can pick
// up and shoot at the court hoops.
import * as THREE from 'three';
import { litMat } from '../world/builder.js';
import { G } from '../core/game.js';
import { clamp } from '../core/util.js';
import { P as CP } from '../world/campus.js';

function ballTexture(kind) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  if (kind === 'foot') {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 64);
    g.fillStyle = '#111';
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
      const x = i * 22 + (j % 2) * 11, y = 10 + j * 22;
      g.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); } g.fill();
    }
  } else {
    g.fillStyle = '#e8742a'; g.fillRect(0, 0, 128, 64);
    g.strokeStyle = '#2a1408'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 32); g.lineTo(128, 32); g.moveTo(32, 0); g.lineTo(32, 64); g.moveTo(96, 0); g.lineTo(96, 64); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

class Ball {
  constructor(scene, kind, x, y, z) {
    this.kind = kind;
    this.r = kind === 'foot' ? 0.11 : 0.12;
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(this.r, 16, 10), litMat({ map: ballTexture(kind) }));
    this.mesh.castShadow = true;
    scene.add(this.mesh);
    this.pos = new THREE.Vector3(x, y, z);
    this.home = this.pos.clone();
    this.vel = new THREE.Vector3();
    this.held = false;
    this.lastTouch = null;
  }
  reset() { this.pos.copy(this.home); this.vel.set(0, 0, 0); this.held = false; }
}

export class Sports {
  constructor(scene) {
    this.scene = scene;
    const fc = G.world.spots.fieldCenter;
    this.football = new Ball(scene, 'foot', fc[0], 0.11, fc[2]);
    this.basket = new Ball(scene, 'basket', CP.hoopCourt.x + 2, 0.12, CP.hoopCourt.z);
    this.balls = [this.football, this.basket];
    this.goals = G.world.spots.goals;     // world positions of the goal mouths
    this.hoops = G.world.spots.hoops;
    this.lastGoalT = -10;
    this.trackRot = CP.track.rot;
    G.interact.provider((px, py, pz) => {
      const b = this.basket;
      if (b.held || G.player.vehicle) return null;
      if (Math.hypot(b.pos.x - px, b.pos.z - pz) < 1.6 && Math.abs(b.pos.y - py) < 1.5) return [{ x: b.pos.x, y: b.pos.y, z: b.pos.z, r: 1.6, any: true, label: 'หยิบลูกบาส', run: () => this.pickBasket() }];
      return null;
    });
  }

  pickBasket() {
    this.basket.held = true;
    G.audio.bounce();
  }

  // what the attack button does here: shoot the basketball, kick the football, or nothing
  canUse(player) {
    if (this.basket.held) return 'shoot';
    const b = this.football;
    return Math.hypot(b.pos.x - player.pos.x, b.pos.z - player.pos.z) < 1.5 && Math.abs(b.pos.y - player.pos.y) < 1 ? 'kick' : null;
  }

  tryKick(player) {
    if (this.basket.held) { this.shoot(player); return true; }
    const b = this.football;
    const d = Math.hypot(b.pos.x - player.pos.x, b.pos.z - player.pos.z);
    if (d > 1.5 || Math.abs(b.pos.y - player.pos.y) > 1) return false;
    const yaw = player.mode === 'fp' ? player.yaw : player.heading;
    const pitch = player.mode === 'fp' ? clamp(player.pitch + 0.25, 0.05, 0.9) : 0.3;
    const power = player.sprinting ? 17 : 13;
    b.vel.set(Math.sin(yaw) * Math.cos(pitch) * power, Math.sin(pitch) * power, Math.cos(yaw) * Math.cos(pitch) * power);
    b.lastTouch = 'player';
    G.audio.kick();
    G.emit('kick', b);
    return true;
  }

  shoot(player) {
    const b = this.basket;
    b.held = false;
    // nearest hoop
    let h = this.hoops[0];
    if (Math.hypot(this.hoops[1][0] - player.pos.x, this.hoops[1][2] - player.pos.z) < Math.hypot(h[0] - player.pos.x, h[2] - player.pos.z)) h = this.hoops[1];
    const sx = b.pos.x, sy = b.pos.y, sz = b.pos.z;
    const dx = h[0] - sx, dz = h[2] - sz, dist = Math.hypot(dx, dz);
    // aim error grows with distance (and if not facing the hoop)
    const yaw = player.mode === 'fp' ? player.yaw : player.heading;
    const facing = (Math.sin(yaw) * dx + Math.cos(yaw) * dz) / (dist || 1);
    const skill = 0.06 + dist * 0.025 + (1 - Math.max(0, facing)) * 0.6;
    const err = () => (Math.random() - 0.5) * 2 * skill;
    const tF = 0.7 + dist * 0.06;
    const tx = h[0] + err(), tz = h[2] + err(), ty = h[1] + 0.05 + err() * 0.4;
    b.vel.set((tx - sx) / tF, (ty - sy + 0.5 * 9.8 * tF * tF) / tF, (tz - sz) / tF);
    b.lastTouch = 'player';
    b.shotFrom = dist;
    G.audio.bounce();
    G.emit('shoot', b);
  }

  update(dt) {
    const p = G.player;
    for (const b of this.balls) {
      if (b.held) {
        const yaw = p.mode === 'fp' ? p.yaw : p.heading;
        b.pos.set(p.pos.x + Math.sin(yaw) * 0.45, p.pos.y + 1.05 + Math.sin(G.time * 8) * 0.03, p.pos.z + Math.cos(yaw) * 0.45);
        b.vel.set(0, 0, 0);
        if (p.vehicle || Math.hypot(b.pos.x - CP.hoopCourt.x, b.pos.z - CP.hoopCourt.z) > 40) { b.held = false; }
      } else this.simulate(b, dt);
      b.mesh.position.copy(b.pos);
      // rolling rotation
      b.mesh.rotation.x += b.vel.z * dt / b.r;
      b.mesh.rotation.z -= b.vel.x * dt / b.r;
    }
  }

  simulate(b, dt) {
    const steps = Math.max(2, Math.ceil(dt * 120)), h = dt / steps; // same flight at any frame rate
    for (let s = 0; s < steps; s++) {
      const prevY = b.pos.y;
      b.vel.y -= 9.8 * h;
      b.pos.addScaledVector(b.vel, h);
      const g = G.physics.groundAt(b.pos.x, b.pos.z, b.pos.y + 0.2) + b.r;
      if (b.pos.y < g) {
        b.pos.y = g;
        if (b.vel.y < -1.2) { b.vel.y = -b.vel.y * (b.kind === 'basket' ? 0.72 : 0.5); G.audio.bounce(b.pos, b.kind === 'basket' ? 1 : 0.45); }
        else b.vel.y = 0;
        const f = Math.pow(b.kind === 'basket' ? 0.4 : 0.55, h);
        b.vel.x *= f; b.vel.z *= f;
      }
      // walls / goals / backboards
      const before = { x: b.pos.x, z: b.pos.z };
      const n = G.physics.resolveCircle(b.pos, b.r, b.pos.y - b.r, b.pos.y + b.r, 1);
      if (n && G.physics.lastNormal) {
        const nx = G.physics.lastNormal.x, nz = G.physics.lastNormal.z;
        const vn = b.vel.x * nx + b.vel.z * nz;
        if (vn < 0) { b.vel.x -= 1.6 * vn * nx; b.vel.z -= 1.6 * vn * nz; }
      }
      // hoop detection (basketball): crossing the rim plane downwards near the centre
      if (b.kind === 'basket') {
        for (const h of this.hoops) {
          if (prevY >= h[1] && b.pos.y < h[1] && Math.hypot(b.pos.x - h[0], b.pos.z - h[2]) < 0.24 && b.vel.y < 0) {
            G.emit('hoop', b.shotFrom || 0);
            G.state.stats.hoops++;
            G.audio.success(); G.audio.clap(0.7);
            G.hud.notify(b.shotFrom > 6.75 ? '🏀 3 คะแนน!' : '🏀 ลงห่วง!', 'money', 2);
            b.vel.x *= 0.2; b.vel.z *= 0.2;
          } else if (Math.abs(b.pos.y - h[1]) < 0.08) {
            // rim bounce
            const d = Math.hypot(b.pos.x - h[0], b.pos.z - h[2]);
            if (d > 0.2 && d < 0.3) { b.vel.x = -b.vel.x * 0.5 + (Math.random() - 0.5); b.vel.z = -b.vel.z * 0.5 + (Math.random() - 0.5); b.vel.y = Math.abs(b.vel.y) * 0.4; G.audio.bounce(b.pos, 0.7); }
          }
        }
      }
    }
    // dribble: the player walking into the ball pushes it
    const p = G.player;
    if (!p.vehicle && b.pos.y < p.pos.y + 0.6) {
      const dx = b.pos.x - p.pos.x, dz = b.pos.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.42 && d > 1e-3) {
        const pv = Math.hypot(p.vel.x, p.vel.z);
        b.pos.x = p.pos.x + dx / d * 0.42; b.pos.z = p.pos.z + dz / d * 0.42;
        b.vel.x = dx / d * (pv + 0.8) * 1.15; b.vel.z = dz / d * (pv + 0.8) * 1.15;
        b.lastTouch = 'player';
      }
    }
    // NPCs on the field kick it around
    if (b.kind === 'foot' && G.npcs) for (const n of G.npcs.list) {
      if (!n.present || n.state === 'fall' || n.state === 'sit') continue;
      const dx = b.pos.x - n.pos.x, dz = b.pos.z - n.pos.z;
      if (Math.abs(dx) < 0.6 && Math.abs(dz) < 0.6 && b.pos.y - n.pos.y < 0.6 && Math.hypot(b.vel.x, b.vel.z) < 6) {
        const g = this.goals[Math.random() < 0.5 ? 0 : 1];
        const ax = g[0] - b.pos.x, az = g[2] - b.pos.z, L = Math.hypot(ax, az) || 1;
        const sp = 7 + Math.random() * 6;
        b.vel.set(ax / L * sp + (Math.random() - 0.5) * 4, Math.random() * 3, az / L * sp + (Math.random() - 0.5) * 4);
        b.lastTouch = n;
        G.audio.kick(b.pos);
        if (n.pos.distanceTo(p.pos) < 25 && Math.random() < 0.3) n.say(Math.random() < 0.5 ? 'ส่งมา ๆ!' : 'ยิงเลยหู!');
      }
    }
    // goal detection (football)
    if (b.kind === 'foot' && G.time - this.lastGoalT > 3) {
      for (let i = 0; i < 2; i++) {
        const g = this.goals[i];
        // local frame of the track (x along the pitch)
        const c = Math.cos(this.trackRot), s = Math.sin(this.trackRot);
        const dx = b.pos.x - g[0], dz = b.pos.z - g[2];
        const lx = dx * c - dz * s, lz = dx * s + dz * c;
        const inward = i === 0 ? lx : -lx; // positive = behind the goal line
        if (inward > 0.05 && inward < 1.3 && Math.abs(lz) < 2.45 && b.pos.y - G.terrain.h(b.pos.x, b.pos.z) < 2.1) {
          this.lastGoalT = G.time;
          b.vel.multiplyScalar(0.2);
          G.emit('goal', i, b.lastTouch);
          if (b.lastTouch === 'player') { G.state.stats.goals++; G.hud.banner('โกล!!!', 'ยิงประตูได้!', { time: 2 }); G.audio.success(); G.audio.cheer(); }
          setTimeout(() => { if (!G.missions.active || G.missions.active.def.id !== 'penalty') { const fc = G.world.spots.fieldCenter; b.pos.set(fc[0], G.physics.footing(fc[0], 0, fc[2]) + 0.3, fc[2]); b.vel.set(0, 0, 0); } }, 2500);
        }
      }
    }
    // lost balls come back
    if (b.pos.y < G.terrain.h(b.pos.x, b.pos.z) - 3 || b.pos.distanceTo(b.home) > 120) b.reset();
  }
}
