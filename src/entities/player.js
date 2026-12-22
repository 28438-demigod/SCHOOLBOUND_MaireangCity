// The player: 171 cm student. True first-person body (head hidden) with an
// optional third-person camera (V). Movement, stamina, falls, sitting.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, damp, dampAngle, lerp, angleDiff } from '../core/util.js';
import { Humanoid, OUTFITS, SKIN } from './humanoid.js';

export const PLAYER_HEIGHT = 1.71;
export const EYE = 1.60;

export function playerLookOpts(look = {}) {
  const o = OUTFITS[look.outfit] || OUTFITS.lavender;
  const uniform = look.outfit === 'lavender' || look.outfit === 'white';
  return {
    height: PLAYER_HEIGHT, female: false, skin: SKIN[look.skin] || SKIN.tan, hair: '#121212', hairStyle: look.hair || 'spiky',
    ...o, pantsStyle: uniform ? (look.pants === 'shorts' ? 'shorts' : 'long') : o.pantsStyle, build: 1.0, glasses: !!look.glasses
  };
}

const UP = new THREE.Vector3(0, 1, 0);
const tmpV = new THREE.Vector3();

export class Player {
  constructor(scene, look) {
    this.scene = scene;
    this.pos = new THREE.Vector3(66, 0, 80);
    this.vel = new THREE.Vector3();
    this.yaw = Math.PI; this.pitch = 0; this.heading = Math.PI;
    this.radius = 0.28;
    this.onGround = true;
    this.crouching = false;
    this.sprinting = false;
    this.health = 100; this.stamina = 100; this.hunger = 80;
    this.staminaLock = 0;
    this.mode = 'fp';
    this.tpDist = 3.2;
    this.vehicle = null;
    this.seat = null;
    this.control = true;
    this.bobPhase = 0; this.bob = 0;
    this.stepAcc = 0;
    this.fallStartY = 0; this.minVy = 0;
    this.lookOffset = 0;
    this.camPos = new THREE.Vector3();
    this.shake = 0;
    this.setLook(look);
  }

  setLook(look) {
    this.look = look;
    if (this.model) { this.scene.remove(this.model.mesh); this.model.mesh.geometry.dispose(); }
    this.model = new Humanoid(playerLookOpts(look));
    this.model.mesh.castShadow = true;
    this.scene.add(this.model.mesh);
  }

  spawn(x, y, z, yaw = this.yaw) {
    // y is a floor height: land on whatever surface (or ground) is at/below it
    if (G.physics) y = G.physics.groundAt(x, z, y + 0.6);
    this.pos.set(x, y, z); this.vel.set(0, 0, 0);
    this.yaw = this.heading = yaw; this.pitch = 0;
    this.seat = null; this.onGround = true; this.minVy = 0;
    this.model.clearModes();
  }

  get eyeHeight() {
    if (this.seat) return 1.12;
    return this.crouching ? 1.05 : EYE;
  }
  get bodyTop() { return this.crouching || this.seat ? 1.2 : PLAYER_HEIGHT; }

  sitAt(seat, onStand) {
    this.seat = seat; this.onStand = onStand || null;
    this.pos.set(seat.x, seat.y, seat.z);
    this.vel.set(0, 0, 0);
    this.heading = seat.h;
    this.yaw = seat.h;
    this.pitch = -0.1;
    seat.taken = 'player';
  }
  stand() {
    if (!this.seat) return;
    const s = this.seat;
    s.taken = null;
    this.seat = null;
    // step out sideways from the desk
    this.pos.x -= Math.sin(s.h) * 0.15; this.pos.z -= Math.cos(s.h) * 0.15;
    const cb = this.onStand; this.onStand = null;
    if (cb) cb();
  }

  damage(n, why = '') {
    if (n <= 0 || this.health <= 0) return;
    this.health = Math.max(0, this.health - n);
    this.shake = Math.min(1, this.shake + n / 40);
    G.audio.hit();
    G.hud && G.hud.flashDamage();
    if (this.health <= 0) G.conduct && G.conduct.faint(why);
  }

  update(dt) {
    const inp = G.input;
    const canLook = !G.ui.modal && !G.cutCam;
    if (canLook) {
      if (this.vehicle && this.mode === 'fp') this.lookOffset = clamp(this.lookOffset - inp.look.x, -2.2, 2.2);
      else this.yaw -= inp.look.x;
      this.pitch = clamp(this.pitch - inp.look.y, -1.45, 1.45);
    }
    if (inp.pressed('camera') && !G.ui.modal) {
      this.mode = this.mode === 'fp' ? 'tp' : 'fp';
      this.forceShowHead = false;
      G.hud.setVisible(true);
      G.hud && G.hud.notify(this.mode === 'fp' ? 'มุมมองบุคคลที่ 1' : 'มุมมองบุคคลที่ 3');
    }
    if (inp.wheelDelta && this.mode === 'tp') this.tpDist = clamp(this.tpDist + inp.wheelDelta * 0.4, 1.6, 7);

    // hunger / regen
    this.hunger = Math.max(0, this.hunger - dt * 0.07 * (this.sprinting ? 2 : 1));
    if (this.hunger > 35 && this.health < 70) this.health = Math.min(70, this.health + dt * 0.6);

    if (this.vehicle) {
      this.model.set('ride', true);
      this.model.set('sit', false);
      this.updateModel(dt, 0);
      return;
    }
    this.model.set('ride', false);

    if (this.seat) {
      const wantsUp = this.control && (Math.hypot(inp.move.x, inp.move.y) > 0.5 || inp.pressed('jump'));
      if (wantsUp && !this.seatLocked) this.stand();
      else {
        this.pos.set(this.seat.x, this.seat.y, this.seat.z);
        this.heading = this.seat.h;
        this.model.set('sit', true);
        this.updateModel(dt, 0);
        return;
      }
    }
    this.model.set('sit', false);

    // ---- movement ----
    const ctrl = this.control && !G.ui.modal;
    let mx = ctrl ? inp.move.x : 0, my = ctrl ? inp.move.y : 0;
    if (this.autoWalk) { mx = this.autoWalk.x; my = this.autoWalk.y; }
    const mag = Math.min(1, Math.hypot(mx, my));
    if (ctrl && inp.pressed('crouch')) this.crouching = !this.crouching;
    const wantSprint = ctrl && (inp.held('sprint') || G.touchSprint) && mag > 0.3 && !this.crouching;
    if (this.stamina <= 0) this.staminaLock = 1.5;
    this.staminaLock -= dt;
    this.sprinting = wantSprint && this.staminaLock <= 0 && this.stamina > 0;
    if (this.sprinting) { this.stamina = Math.max(0, this.stamina - dt * 13); this.staminaRegenDelay = 1; G.state.stats.sprint += dt; }
    else {
      this.staminaRegenDelay = (this.staminaRegenDelay || 0) - dt;
      if (this.staminaRegenDelay <= 0) this.stamina = Math.min(100, this.stamina + dt * (this.hunger > 20 ? 20 : 8));
    }
    let speed = this.crouching ? 1.5 : this.sprinting ? 6.4 : (mag < 0.55 && inp.lastDevice !== 'kbm' ? 1.7 : 3.7);
    if (G.input.held('walk')) speed = 1.6;
    if (this.hunger <= 0) speed *= 0.85;

    // camera-relative direction
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    const fwdX = sy, fwdZ = cy, rgtX = -cy, rgtZ = sy;
    let wx = (fwdX * my + rgtX * mx), wz = (fwdZ * my + rgtZ * mx);
    const wl = Math.hypot(wx, wz);
    if (wl > 1) { wx /= wl; wz /= wl; }
    const tx = wx * speed, tz = wz * speed;
    const accel = this.onGround ? 14 : 2.5;
    this.vel.x = damp(this.vel.x, tx, accel, dt);
    this.vel.z = damp(this.vel.z, tz, accel, dt);

    // facing
    if (this.mode === 'fp') this.heading = this.yaw;
    else if (wl > 0.1) this.heading = dampAngle(this.heading, Math.atan2(wx, wz), 10, dt);

    // jump + gravity
    if (ctrl && inp.pressed('jump') && this.onGround && !this.crouching) {
      this.vel.y = 5.0; this.onGround = false; this.stamina = Math.max(0, this.stamina - 4);
    }
    if (ctrl && inp.pressed('jump') && this.crouching) this.crouching = false;
    this.vel.y -= 18 * dt;
    if (this.vel.y < -40) this.vel.y = -40;

    // horizontal move + collide
    const px0 = this.pos.x, pz0 = this.pos.z;
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    const stepH = this.onGround ? 0.45 : 0.25;
    const P = G.physics;
    P.resolveCircle(this.pos, this.radius, this.pos.y + stepH, this.pos.y + this.bodyTop);
    if (G.npcs) G.npcs.pushPlayer(this.pos, this.radius);
    if (G.vehicles) G.vehicles.pushCircle(this.pos, this.radius, this.pos.y);

    // vertical
    const ground = P.groundAt(this.pos.x, this.pos.z, this.pos.y + stepH);
    const ny = this.pos.y + this.vel.y * dt;
    if (this.vel.y > 0) {
      const ceil = P.ceilingAt(this.pos.x, this.pos.z, this.pos.y + 0.5);
      if (ny + this.bodyTop > ceil) { this.vel.y = 0; }
    }
    if (ny <= ground) {
      if (!this.onGround) this.land(-this.vel.y);
      this.pos.y = ground; this.vel.y = 0; this.onGround = true;
    } else if (this.onGround && this.vel.y <= 0 && this.pos.y - ground < 0.5) {
      this.pos.y = ground; this.vel.y = 0; // snap down stairs
    } else {
      this.pos.y = ny; this.onGround = false;
    }
    if (G.terrain && this.pos.y < G.terrain.h(this.pos.x, this.pos.z) - 20) { this.pos.y = G.terrain.h(this.pos.x, this.pos.z) + 2; this.vel.y = 0; }

    // ceiling while crouched: stay crouched under low stuff
    if (!this.crouching && P.ceilingAt(this.pos.x, this.pos.z, this.pos.y + 0.5) < this.pos.y + PLAYER_HEIGHT - 0.05) this.crouching = true;

    // footsteps + stats
    const moved = Math.hypot(this.pos.x - px0, this.pos.z - pz0);
    G.state.stats.distance += moved;
    const hs = moved / Math.max(dt, 1e-4);
    if (this.onGround && hs > 0.5) {
      this.stepAcc += moved;
      const stride = this.sprinting ? 1.25 : this.crouching ? 0.7 : 0.85;
      if (this.stepAcc > stride) { this.stepAcc = 0; G.audio.step(surfaceAt(this.pos.x, this.pos.y, this.pos.z), this.crouching ? 0.4 : this.sprinting ? 1.2 : 0.8); }
      this.bobPhase += dt * hs * 2.1;
    }
    this.bob = damp(this.bob, this.onGround ? clamp(hs / 4, 0, 1.4) : 0, 8, dt);

    // action: kick ball / shove
    if (ctrl && inp.pressed('action')) {
      inp.consume('action');
      if (!(G.sports && G.sports.tryKick(this))) G.npcs && G.npcs.tryShove(this);
    }
    // enter vehicle
    if (ctrl && inp.pressed('vehicle')) { inp.consume('vehicle'); G.vehicles && G.vehicles.tryEnter(this); }

    this.model.set('crouch', this.crouching);
    this.updateModel(dt, hs);
  }

  land(speed) {
    if (speed > 3) G.audio.land();
    if (speed > 11.5) this.damage((speed - 11.5) * 14, 'ตกจากที่สูง');
    if (speed > 6) this.shake = Math.min(1, this.shake + 0.3);
  }

  updateModel(dt, speed) {
    const m = this.model;
    m.update(dt, speed);
    m.mesh.position.copy(this.pos);
    m.mesh.rotation.y = this.heading;
    const fp = this.mode === 'fp' && !G.cutCam && !this.forceShowHead;
    m.bones.head.scale.setScalar(fp ? 0.001 : 1);
    // in first person, hide arms when sitting/riding so they do not block the view
    const hideArms = fp && (this.seat || this.vehicle);
    m.bones.armL.scale.setScalar(hideArms ? 0.001 : 1);
    m.bones.armR.scale.setScalar(hideArms ? 0.001 : 1);
  }

  // ---- camera ----
  updateCamera(dt, cam) {
    if (G.cutCam) {
      const c = G.cutCam;
      cam.position.lerp(tmpV.set(c.pos[0], c.pos[1], c.pos[2]), c.snap ? 1 : 1 - Math.exp(-3 * dt));
      cam.lookAt(c.look[0], c.look[1], c.look[2]);
      c.snap = false;
      return;
    }
    this.shake = Math.max(0, this.shake - dt * 2);
    const sh = this.shake * 0.05;
    const v = this.vehicle;
    let yaw = this.yaw;
    if (v && this.mode === 'fp') {
      if (Math.abs(v.speed) > 2) this.lookOffset = damp(this.lookOffset, 0, 1.2, dt);
      yaw = v.heading + this.lookOffset;
      this.yaw = yaw;
    }
    cam.rotation.order = 'YXZ';
    if (this.mode === 'fp') {
      let ex, ey, ez;
      if (v) {
        // ride from the rider's actual head (the torso leans forward on bikes)
        const m = this.model;
        m.mesh.updateMatrixWorld(true);
        m.bones.head.getWorldPosition(tmpV);
        const fx = Math.sin(v.heading), fz = Math.cos(v.heading);
        ex = tmpV.x + fx * 0.1; ey = tmpV.y + 0.1; ez = tmpV.z + fz * 0.1;
      } else {
        const fx = Math.sin(this.heading), fz = Math.cos(this.heading);
        const b = G.settings.headBob ? this.bob : 0;
        ex = this.pos.x + fx * 0.13;
        ez = this.pos.z + fz * 0.13;
        ey = this.pos.y + this.eyeHeight + Math.abs(Math.sin(this.bobPhase)) * 0.04 * b - 0.02 * b;
        ex += Math.cos(this.heading) * Math.sin(this.bobPhase) * 0.02 * b;
      }
      cam.position.set(ex + (Math.random() - 0.5) * sh, ey + (Math.random() - 0.5) * sh, ez);
      cam.rotation.set(this.pitch, yaw + Math.PI, (v ? -v.lean * 0.5 : 0));
    } else {
      // third person orbit with collision
      const tx = v ? v.pos.x : this.pos.x, tz = v ? v.pos.z : this.pos.z;
      const ty = (v ? v.pos.y + 1.3 : this.pos.y + (this.seat ? 1.1 : this.crouching ? 1.1 : 1.55));
      const dist = v ? Math.max(this.tpDist, v.camDist) : this.tpDist;
      const pitch = clamp(this.pitch, -1.2, 0.9);
      const cp = Math.cos(pitch), spch = Math.sin(pitch);
      const bx = -Math.sin(yaw) * cp, by = -spch, bz = -Math.cos(yaw) * cp;
      const sideX = -Math.cos(yaw) * 0.45, sideZ = Math.sin(yaw) * 0.45;
      const ox = tx + (v ? 0 : sideX), oz = tz + (v ? 0 : sideZ);
      let d = G.physics.raycast(ox, ty, oz, bx, by, bz, dist);
      d = Math.max(0.3, d - 0.25);
      let cx = ox + bx * d, cyy = ty + by * d, cz = oz + bz * d;
      const g = G.physics.groundAt(cx, cz, cyy + 0.2);
      if (cyy < g + 0.25) cyy = g + 0.25;
      cam.position.set(cx + (Math.random() - 0.5) * sh, cyy, cz);
      cam.rotation.set(pitch, yaw + Math.PI, 0);
    }
  }
}

// rough surface type for footstep sounds
export function surfaceAt(x, y, z) {
  if (y > 0.12) return 'tile';
  const polys = G.world.map.polys;
  for (const p of polys) {
    if (p.color !== '#c9c6bd') continue;
    if (pointInPoly(x, z, p.pts)) return 'concrete';
  }
  const s = G.world.spots;
  if (s.trackOuter && pointInPoly(x, z, s.trackOuter) && !pointInPoly(x, z, s.trackInner)) return 'track';
  return 'grass';
}
export function pointInPoly(x, z, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], zi = pts[i][1], xj = pts[j][0], zj = pts[j][1];
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) inside = !inside;
  }
  return inside;
}
