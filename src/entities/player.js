// The player: 171 cm student. True first-person body (head hidden) with an
// optional third-person camera (V). Movement, stamina, falls, sitting.
import { torch } from '../world/nightlights.js';
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, damp, dampAngle, lerp, angleDiff } from '../core/util.js';
import { Humanoid, outfitOf, SKIN, stripped } from './humanoid.js';
import { paintOwn } from './body.js';
import { WEAPONS, isGun, eatable, EATS } from './arms.js';
import { place, tilt } from './chassis.js';
import { rollStep, endRoll } from './roll.js';

export const PLAYER_HEIGHT = 1.71;
export const EYE = 1.60;
export const runSpeed = (stage) => 6.4 + 0.25 * stage; // m/s, by stages of training

export function playerLookOpts(look = {}) {
  const o = outfitOf(look), girl = look.sex === 'f';
  return {
    height: PLAYER_HEIGHT, female: girl, skin: SKIN[look.skin] || SKIN.tan, hair: '#121212', hairStyle: look.hair || (girl ? 'bob' : 'spiky'),
    ...o, build: 1.0, glasses: !!look.glasses, own: true // (their own skin, tattoos and all: body.js)
  };
}

const UP = new THREE.Vector3(0, 1, 0);
const tmpV = new THREE.Vector3();
const DRAW = WEAPONS.sling.draw; // seconds to draw a slingshot as far as it goes
const smooth01 = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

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
    this.health = 100; this.stamina = 100;
    this.staminaLock = 0;
    this.mode = 'tp';
    this.tpDist = 3.2;
    this.vehicle = null; this.hauled = null; // (being dragged out of it: haul.js)
    this.seat = null;
    this.control = true;
    this.bobPhase = 0; this.bob = 0;
    this.stepAcc = 0;
    this.fallStartY = 0; this.minVy = 0;
    this.lookOffset = 0; this.recentering = false;
    this.camPos = new THREE.Vector3();
    this.shake = 0;
    this.setLook(look);
  }

  setLook(look) {
    this.look = look;
    if (this.model) { this.scene.remove(this.model.mesh); this.model.dispose(); }
    paintOwn(look.ink);
    const o = playerLookOpts(look); // `bare`: without a shirt (boys only), in the ring (the colour of the corner) or at เมฆ's (true)
    this.model = new Humanoid({ ...(this.bare && !o.female ? stripped(o, this.bare === true ? null : this.bare) : o), glove: this.gloves || undefined }); // (boxing gloves: bout.js)
    this.model.mesh.castShadow = true;
    this.scene.add(this.model.mesh);
  }

  spawn(x, y, z, yaw = this.yaw) {
    endRoll(this);
    // y is a floor height: land on whatever surface (or ground) is at/below it
    if (G.physics) y = G.physics.groundAt(x, z, y + 0.6);
    this.pos.set(x, y, z); this.vel.set(0, 0, 0);
    this.yaw = this.heading = yaw; this.pitch = 0;
    this.seat = null; this.onGround = true; this.minVy = 0; this.dismount = null; this.model.mount = null;
    this.model.clearModes(); this.model.mesh.visible = true; this.down = false;
  }

  get eyeHeight() {
    if (this.down) return 0.45;
    if (this.seat) return 1.12;
    if (this.roll) return EYE - 1.05 * this.roll.low;
    if (this.climb) { const u = Math.min(1, this.climb.t / this.climb.dur); return EYE - (this.climb.kind === 'vault' ? 0.3 : 0.5) * Math.sin(Math.PI * u); }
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
    if (s.cab) { G.online.along.off(); return; }
    s.taken = null;
    this.seat = null;
    // Get up where there is room to stand, on this side of the wall: straight up
    // or a little back from a desk, else in front of or beside the seat (a bench
    // against a wall used to push the player through into the next room).
    const P = G.physics, sn = Math.sin(s.h), cs = Math.cos(s.h);
    for (const [f, l] of [[-0.15, 0], [0.6, 0], [-0.6, 0], [0, 0.65], [0, -0.65], [0.5, 0.65], [0.5, -0.65], [-0.6, 0.65], [-0.6, -0.65], [0.9, 0]]) {
      const x = s.x + sn * f + cs * l, z = s.z + cs * f - sn * l;
      if (!P.free(x, s.y + 0.35, z, 0.3, 1.3) || !P.lineOfSight(s.x, s.y + 1.3, s.z, x, s.y + 1.3, z)) continue;
      this.pos.x = x; this.pos.z = z;
      break;
    }
    const cb = this.onStand; this.onStand = null;
    if (cb) cb();
  }

  // strength comes back whenever the player is not actually running: walking,
  // standing (with the run button on or off), sitting, riding
  catchBreath(dt) {
    this.staminaRegenDelay = (this.staminaRegenDelay || 0) - dt;
    if (this.staminaRegenDelay <= 0) this.stamina = Math.min(100, this.stamina + dt * 20);
  }

  // `by`: the teacher who landed the blow (see npc.js chaseStep)
  damage(n, why = '', by = null) {
    if (n <= 0 || this.health <= 0 || (G.bout && G.bout.on)) return;
    this.health = Math.max(0, this.health - n);
    this.shake = Math.min(1, this.shake + n / 40);
    G.audio.hit(this.health <= 0);
    G.hud && G.hud.flashDamage();
    if (this.health <= 0 && G.online) G.online.die(why);
    else if (this.health <= 0 && G.conduct) {
      const cop = by && !by.def.pistol ? by : G.conduct.arrester(); // (เอ็มออนิว arrests nobody)
      if (cop && G.conduct.stars > 0) G.conduct.caught(cop); else G.conduct.faint(why);
    }
  }

  update(dt) {
    const inp = G.input;
    const phone = G.ui.modal === 'phone', canLook = (!G.ui.modal || phone) && !G.cutCam;
    if (canLook) {
      if (this.vehicle) {
        const o = this.lookOffset - inp.look.x;
        this.lookOffset = this.mode === 'fp' ? clamp(o, -2.2, 2.2) : Math.atan2(Math.sin(o), Math.cos(o));
        if (inp.look.x || inp.look.y) this.recentering = false;
        if (inp.pressed('recenter')) this.recentering = true;
      } else this.yaw -= inp.look.x;
      this.pitch = clamp(this.pitch - inp.look.y, -1.45, 1.45);
    }
    if (inp.pressed('camera') && !G.ui.modal) {
      this.mode = this.mode === 'fp' ? 'tp' : 'fp';
      this.forceShowHead = false;
      if (this.vehicle) this.faceAhead();
      G.hud.setVisible(true);
      G.hud && G.hud.notify(this.mode === 'fp' ? 'มุมมองบุคคลที่ 1' : 'มุมมองบุคคลที่ 3');
    }
    if (inp.pressed('torch') && this.control && (!G.ui.modal || phone)) torch();
    if (inp.wheelDelta && this.mode === 'tp') this.tpDist = clamp(this.tpDist + inp.wheelDelta * 0.4, 1.6, 7);

    // health comes back by itself as far as 70; the rest takes something to eat (activities.js)
    if (this.health > 0 && this.health < 70) this.health = Math.min(70, this.health + dt * 0.6);

    if (this.vehicle || this.seat) { this.sprinting = false; this.catchBreath(dt); }
    if (this.vehicle) {
      this.model.set('ride', !this.mount && !(this.hauled && this.hauled.free));
      this.model.set('sit', false); this.model.set('air', false);
      this.updateModel(dt, this.mount ? this.mount.sp : 0);
      return;
    }
    if (this.dismount) { this.updateModel(dt, 0); G.vehicles.dismountStep(this, dt); return; }
    this.model.set('ride', false);
    if (this.roll && this.down) endRoll(this);
    if (this.roll) { this.model.set('air', false); this.model.set('crouch', false); this.updateModel(dt, 0); if (rollStep(this, dt)) return; }
    this.model.set('phone', phone && !this.seat && !this.down);

    if (this.seat && this.seat.cab) { // (beside another player who drives: game/fleet.js puts them there)
      if (this.control && (!G.ui.modal || phone) && (inp.pressed('jump') || inp.pressed('vehicle'))) { inp.consume('jump'); inp.consume('vehicle'); this.stand(); }
      else { this.model.set('sit', false); this.model.set('air', false); this.model.set('crouch', false); this.model.set('ride', true); this.updateModel(dt, 0); return; }
    }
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

    // the sour plums (activities.js plumMenu): nothing tires while they last
    if (this.pep > 0) { this.pep -= dt; this.stamina = 100; if (this.pep <= 0) G.hud.notify('รสบ๊วยจอมพลังหมดแล้ว'); }

    // ---- climbing over something: the animation drives the body ----
    if (this.climb) { this.updateClimb(dt); this.updateAttack(dt); this.updateModel(dt, 0); return; }

    // ---- movement ----
    const ctrl = this.control && !G.ui.modal;
    const stroll = ctrl || (phone && this.control); // (eyes on the phone: walking and running as ever, and nothing else)
    let mx = stroll ? inp.move.x : 0, my = stroll ? inp.move.y : 0;
    if (this.autoWalk) { mx = this.autoWalk.x; my = this.autoWalk.y; }
    const mag = Math.min(1, Math.hypot(mx, my));
    if (ctrl && inp.pressed('crouch')) this.crouching = !this.crouching;
    const wantSprint = stroll && (inp.held('sprint') || G.touchSprint) && mag > 0.3 && !this.crouching;
    if (this.stamina <= 0) this.staminaLock = 1.5;
    this.staminaLock -= dt;
    // out of breath: walk until there is enough for a proper run again
    this.sprinting = wantSprint && this.staminaLock <= 0 && this.stamina > (this.winded ? 30 : 0);
    if (this.stamina <= 0) this.winded = true; else if (this.sprinting || this.stamina > 30) this.winded = false;
    if (this.sprinting) { this.stamina = Math.max(0, this.stamina - dt * 5 / (1 + 0.2 * (G.state.fitness || 0))); this.staminaRegenDelay = 1; G.state.stats.sprint += dt; }
    else this.catchBreath(dt);
    let speed = this.crouching ? 1.5 : this.sprinting ? runSpeed(G.state.fitness || 0) : (mag < 0.55 && inp.lastDevice !== 'kbm' ? 1.7 : 2.6);
    if (G.input.held('walk')) speed = 1.6;
    if (this.atk && this.atk.busy > 0) speed *= 0.55;
    const aiming = !!(this.aim && (this.aim.on || this.aim.pop > 0));
    if (aiming && this.aim.on) speed = Math.min(speed, 1.9);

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
    else if (aiming) this.heading = dampAngle(this.heading, this.yaw, 16, dt); // over the shoulder
    else if (wl > 0.1) this.heading = dampAngle(this.heading, Math.atan2(wx, wz), 10, dt);

    // jump + gravity. Jumping at a wall, fence or ledge you can reach climbs
    // over it (GTA style); a jump that nearly clears something does too.
    const dirX = wl > 0.2 ? wx / wl : Math.sin(this.heading), dirZ = wl > 0.2 ? wz / wl : Math.cos(this.heading);
    this.jumpCool = Math.max(0, (this.jumpCool || 0) - dt);
    if (ctrl && inp.pressed('jump') && !this.crouching) {
      if (this.onGround && this.jumpCool <= 0) {
        if (!this.tryClimb(true, dirX, dirZ)) {
          this.vel.y = 5.3; this.onGround = false; this.jumpFromY = this.pos.y; this.airT = 0;
          // a running jump carries you further
          if (this.sprinting) { this.vel.x += dirX * 0.9; this.vel.z += dirZ * 0.9; }
          this.stamina = Math.max(0, this.stamina - 4);
          G.audio.jump();
        }
      } else if (!this.onGround) this.tryClimb(false, dirX, dirZ);
      if (this.climb) { this.updateModel(dt, 0); return; }
    }
    if (ctrl && inp.pressed('jump') && this.crouching) this.crouching = false;
    this.vel.y -= 20 * dt;
    if (this.vel.y < -40) this.vel.y = -40;

    // horizontal move + collide
    const px0 = this.pos.x, pz0 = this.pos.z;
    const stepH = this.onGround ? 0.45 : 0.25;
    const P = G.physics;
    const hitWall = P.moveCircle(this.pos, this.vel.x * dt, this.vel.z * dt, this.radius, this.pos.y + stepH, this.pos.y + this.bodyTop);
    const through = () => { if (P.crosses(px0, pz0, this.pos, [this.pos.y + stepH + 0.05, this.pos.y + 0.85, this.pos.y + this.bodyTop - 0.1])) { this.pos.x = px0; this.pos.z = pz0; } }; // (never to the other side of a wall)
    through();
    // in the air and pushing into something nearly cleared: grab it and climb over
    if (hitWall && !this.onGround && ctrl && wl > 0.3 && hitWall.x * dirX + hitWall.z * dirZ < -0.45 && this.tryClimb(false, dirX, dirZ)) {
      this.updateModel(dt, 0);
      return;
    }
    if (G.npcs) G.npcs.pushPlayer(this.pos, this.radius);
    if (G.vehicles) G.vehicles.pushCircle(this.pos, this.radius, this.pos.y);
    through();

    // vertical
    const ground = P.groundAt(this.pos.x, this.pos.z, this.pos.y + stepH);
    const ny = this.pos.y + this.vel.y * dt;
    if (this.vel.y > 0) {
      const ceil = P.ceilingAt(this.pos.x, this.pos.z, this.pos.y + 0.5);
      if (ny + this.bodyTop > ceil) { this.vel.y = 0; }
    }
    if (ny <= ground) {
      if (!this.onGround) { this.land(-this.vel.y, this.airT || 0); this.jumpFromY = null; }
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
      if (this.stepAcc > stride) { this.stepAcc = 0; G.audio.step(surfaceAt(this.pos.x, this.pos.y, this.pos.z), this.crouching ? 0.4 : this.sprinting ? 1.2 : 0.8, G.sky.rain > 0.25 && !G.sky.covered(this.pos.x, this.pos.y + 1.9, this.pos.z)); }
      this.bobPhase += dt * hs * 2.1;
    }
    this.bob = damp(this.bob, this.onGround ? clamp(hs / 4, 0, 1.4) : 0, 8, dt);

    this.airT = this.onGround ? 0 : (this.airT || 0) + dt;
    this.model.set('air', !this.onGround && this.airT > 0.1);
    this.model.airV = this.vel.y / 5;
    // action: kick the ball at your feet, otherwise fight (punch, punch, kick)
    if (ctrl && inp.pressed('action')) {
      G.arms.draw();
      inp.consume('action');
      if (!(G.sports && G.sports.tryKick(this))) { const k = G.arms.inHand(); if (k === 'sling') this.draw(); else if (isGun(k)) this.pop(k); else this.attack(); }
    }
    if (ctrl && inp.pressed('weapon') && !(this.aim && this.aim.on) && !(this.atk && this.atk.busy > 0)) { inp.consume('weapon'); G.wheel.open(); }
    this.updateAim(dt, ctrl);
    this.updateAttack(dt);
    // enter vehicle
    if (ctrl && inp.pressed('vehicle')) { inp.consume('vehicle'); G.vehicles && G.vehicles.tryEnter(this); }

    this.model.set('crouch', this.crouching);
    this.updateModel(dt, hs);
  }

  land(speed, airT = 0) {
    if (speed > 3) G.audio.land();
    // knees soak up the landing; the camera dips with them
    if (airT > 0.12 || speed > 3) {
      const k = clamp(speed / 9, 0.3, 1);
      this.model.landDip = 1; this.model.landAmt = k;
      this.landCam = k;
      this.jumpCool = 0.12;
    }
    if (speed > 11.5) this.damage((speed - 11.5) * 14, 'ตกจากที่สูง');
    if (speed > 6) this.shake = Math.min(1, this.shake + 0.3);
  }

  // ---- climbing (vault over low walls/fences, pull up onto ledges) ----
  tryClimb(fromGround, dx, dz) {
    const P = G.physics;
    if (this.vehicle || this.seat || this.climb || !P || (G.bout && G.bout.on)) return false; // (not out over the ropes)
    const r = this.radius, feet = this.pos.y, x0 = this.pos.x, z0 = this.pos.z;
    if (!fromGround && this.jumpFromY == null && P.pits.some((q) => x0 > q.x0 && x0 < q.x1 && z0 > q.z0 && z0 < q.z1)) return false; // (stepped into the drain: down they go)
    // reach: from standing you can pull yourself up ~2 m; in the air, anything
    // your hands get to (the top within ~1.25 m of your feet)
    const maxTop = fromGround ? feet + 2.05 : Math.min((this.jumpFromY ?? feet) + 2.05, feet + 1.25);
    let edge = -1, top = -Infinity;
    for (let d = r + 0.04; d <= r + (fromGround ? 0.6 : 0.45); d += 0.08) {
      const t = P.obstacleTop(x0 + dx * d, z0 + dz * d, feet + 0.9);
      if (t > feet + 0.3) { edge = d; top = t; break; }
    }
    // low things (steps, kerbs, benches) are just jumped onto
    if (edge < 0 || top > maxTop || (fromGround && top < feet + 0.55)) return false;
    // something above the top in the way (a roof over a wall)?
    if (!P.free(x0 + dx * (edge + 0.15), top, z0 + dz * (edge + 0.15), 0.12, 0.9)) return false;
    // far side: where the obstacle ends
    let far = -1;
    for (let d = edge + 0.08; d <= edge + 2.0; d += 0.08) {
      if (P.obstacleTop(x0 + dx * d, z0 + dz * d, top - 0.05) < top - 0.35) { far = d; break; }
    }
    const standY = P.groundAt(x0 + dx * (edge + 0.3), z0 + dz * (edge + 0.3), top + 0.05);
    const canStand = Math.abs(standY - top) < 0.1 && (far < 0 || far - edge > 0.55);
    let kind, lx, lz, ly, crouch = false;
    if (canStand) {
      kind = 'climb';
      const d = edge + r + 0.12;
      lx = x0 + dx * d; lz = z0 + dz * d; ly = P.groundAt(lx, lz, top + 0.1);
      if (ly < top - 0.1 || !P.free(lx, ly, lz, r * 0.9, 1.15)) return false;
      crouch = !P.free(lx, ly, lz, r * 0.9, 1.75);
    } else if (far > 0 && far - edge <= 1.0) {
      kind = 'vault';
      const d = far + r + 0.06;
      lx = x0 + dx * d; lz = z0 + dz * d; ly = P.groundAt(lx, lz, top + 0.05);
      if (!P.free(lx, Math.max(ly, top - 1.2), lz, r * 0.9, 1.6)) return false;
    } else return false;
    // the whole way over it: a wall that stands behind a low thing (a bench, a ledge) is not climbed through
    for (let d = edge + 0.1, to = Math.hypot(lx - x0, lz - z0); d < to; d += 0.1) if (!P.free(x0 + dx * d, top + 0.02, z0 + dz * d, 0.05, 0.85)) return false;
    const h = top - feet;
    this.climb = {
      kind, t: 0, dur: kind === 'vault' ? 0.46 + 0.1 * h : 0.6 + 0.3 * h, crouch,
      sx: x0, sy: feet, sz: z0, ex: lx, ey: ly, ez: lz, top, dx, dz, edge: Math.max(0, edge - r - 0.02)
    };
    this.heading = Math.atan2(dx, dz);
    this.vel.set(0, 0, 0); this.onGround = false; this.crouching = false;
    this.model.set('air', false);
    G.audio.climb();
    return true;
  }

  updateClimb(dt) {
    const c = this.climb;
    c.t += dt;
    const u = Math.min(1, c.t / c.dur);
    const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    // up to the wall, then over it
    const k1 = ss(0, 0.4, u), k2 = ss(0.35, 1, u);
    const ax = c.sx + c.dx * c.edge * k1, az = c.sz + c.dz * c.edge * k1;
    const x = lerp(ax, c.ex, k2), z = lerp(az, c.ez, k2);
    let y;
    if (c.kind === 'vault') {
      const peak = c.top + 0.05, endY = Math.max(c.ey, c.top - 1.2);
      y = u < 0.55 ? lerp(c.sy, peak, ss(0, 0.55, u)) : lerp(peak, endY, ss(0.55, 1, u));
    } else y = lerp(c.sy, c.ey, ss(0.08, 0.72, u));
    this.pos.set(x, y, z);
    this.model.climbT = u; this.model.climbKind = c.kind;
    this.camFx = { pitch: -0.2 * Math.sin(Math.PI * u), roll: (c.kind === 'vault' ? 0.07 : 0.04) * Math.sin(2 * Math.PI * u) };
    if (u >= 1) {
      this.climb = null; this.model.climbT = null; this.camFx = null;
      if (c.ey < y - 0.05) { this.onGround = false; this.vel.set(c.dx * 1.5, 0, c.dz * 1.5); this.airT = 0.2; this.jumpFromY = y; }
      else {
        this.pos.y = c.ey; this.onGround = true;
        this.vel.set(c.dx * (c.kind === 'vault' ? 2.2 : 0.8), 0, c.dz * (c.kind === 'vault' ? 2.2 : 0.8));
        this.model.landDip = 1; this.model.landAmt = 0.35; this.landCam = 0.3;
        G.audio.step(surfaceAt(this.pos.x, this.pos.y, this.pos.z), 1);
      }
      if (c.crouch) this.crouching = true;
    }
  }

  // ---- slingshot: hold to draw, let go to shoot; a quick press draws just far enough
  draw() {
    const A = this.aim || (this.aim = { on: false, t: 0, cool: 0 });
    if (A.on || A.cool > 0) return;
    if (!G.state.ammo) { A.cool = 0.8; G.audio.back(); G.hud.notify('กระสุนหมด ไปซื้อที่ <b>พีคุง</b> กับ <b>ไข่ด้วง</b> ห้องการงานอาชีพ 1', 'bad', 2.5); return; }
    A.on = true; A.t = 0; A.full = false;
    G.audio.stretch();
  }
  // ฉับโผง: a press is a shot, and then the plunger has to be drawn again
  // (ปืนหักคอ: broken open, filled and shut again)
  pop(k = G.arms.inHand()) {
    const A = this.aim || (this.aim = { on: false, t: 0, cool: 0 });
    if (A.cool > 0) return;
    const W = WEAPONS[k];
    if (!G.state[W.load]) { A.cool = 0.8; G.audio.back(); G.hud.notify(W.round + 'หมด ' + W.pack + ' นัด ฿' + W.shell + ' ที่ <b>พีคุง</b> กับ <b>ไข่ด้วง</b> ห้องการงานอาชีพ 1', 'bad', 2.5); return; }
    A.cool = W.dur; A.pop = 1.4; A.with = k;
    if (this.mode !== 'fp') this.heading = this.yaw;
    G.arms.shoot(1, k); this.model.recoil = 1;
  }
  updateAim(dt, ctrl) {
    const A = this.aim, m = this.model;
    if (!A) return;
    A.cool -= dt;
    const hand = G.arms.inHand();
    if (A.pop > 0) A.pop = ctrl && hand === A.with ? A.pop - dt : 0;
    if (ctrl && A.cool <= 0 && isGun(hand) && G.state[WEAPONS[hand].load] && G.input.held('action')) this.pop(hand);
    if (m.held === 'breaker' && m.prop) {
      const u = A.with === 'breaker' && A.cool > 0 && A.pop > 0 ? 1 - A.cool / WEAPONS.breaker.dur : 0, k = clamp((u - 0.2) / 0.14, 0, 1) * (1 - clamp((u - 0.76) / 0.1, 0, 1));
      if (k > 0 && !A.open) { A.open = true; G.audio.hinge(); } else if (A.open && k === 0) { A.open = false; if (u > 0) G.audio.hinge(true); }
      m.prop.userData.fold(k);
    }
    if (!A.on && A.cool <= 0 && ctrl && G.state.ammo && G.input.held('action') && G.arms.inHand() === 'sling' && !(this.atk && this.atk.busy > 0)) this.draw(); // (still, or again, holding the button)
    if (A.on) {
      A.t += dt;
      if (!ctrl || G.arms.inHand() !== 'sling') A.on = false;
      else if (!G.input.held('action') && A.t > 0.34) { A.on = false; A.cool = 0.3; G.arms.shoot(A.t / DRAW); }
      if (A.on && !A.full && A.t >= DRAW) { A.full = true; G.audio.tone(980, 0.05, { vol: 0.09, type: 'triangle' }); } // (as far as it goes)
    }
    A.k = damp(A.k || 0, A.on ? 1 : A.pop > 0 ? 0.6 : 0, 10, dt);
    m.set('aim', A.on || A.pop > 0); m.draw = A.on ? clamp((A.t - 0.08) / (DRAW - 0.08), 0, 1) : 0; m.aimUp = clamp(this.pitch, -0.9, 0.9);
    G.hud.cross.classList.toggle('draw', A.on); G.hud.cross.classList.toggle('full', A.on && !!A.full);
    if (A.on) G.hud.cross.style.setProperty('--pull', clamp(A.t / DRAW, 0, 1).toFixed(2));
  }

  // ---- fighting: punch, punch, kick (GTA style) ----
  attack() {
    const a = this.atk;
    if (!a || this.vehicle || this.seat) return;
    if (a.busy > 0.1) { a.queued = true; return; }
    this.strike();
  }
  strike() {
    const a = this.atk;
    if (G.time - a.last > 0.9) a.step = 0;
    // somebody lying at your feet and nobody standing in front: stamp on them
    const stick = G.arms.inHand() === 'stick';
    const kind = G.npcs && G.npcs.downed(this) ? 'stomp' : stick ? 'stick' : a.step === 2 ? 'kick' : 'punch', side = a.step === 1 ? -1 : 1;
    const dur = kind === 'stomp' ? 0.62 : kind === 'stick' ? WEAPONS.stick.dur : kind === 'kick' ? 0.5 : 0.32;
    this.model.punch = { kind: kind === 'stick' ? 'swipe' : kind, side, t: 0, dur };
    a.busy = dur; a.t = 0; a.hitAt = dur * (kind === 'stomp' ? 0.54 : kind === 'stick' ? 0.5 : kind === 'kick' ? 0.38 : 0.3); a.kind = kind; a.hitDone = false;
    a.step = (a.step + 1) % 3; a.last = G.time; a.guardT = 2.5;
    this.punchCam = { t: 0, dur, side: kind === 'punch' ? side : 0 };
    this.stamina = Math.max(0, this.stamina - (kind === 'punch' ? 3 : 6));
    G.audio.swing(1, kind === 'stick');
    if (G.online) G.online.did(kind, side);
  }
  updateAttack(dt) {
    const a = this.atk || (this.atk = { busy: 0, step: 0, last: -9, queued: false, guardT: 0 });
    a.guardT -= dt;
    // fists up between punches (third person only: in first person they would fill the view;
    // in the ring the gloves show at the bottom of it)
    this.model.set('guard', (a.guardT > 0 || (G.bout && G.bout.on)) && !this.down && G.arms.inHand() === 'fist' && this.mode !== 'fp' && !this.vehicle && !this.seat && !this.climb);
    if (this.mode === 'fp' && G.bout.on && !this.down) this.model.target.guard = 0.62;
    if (a.busy <= 0) return;
    a.busy -= dt; a.t += dt;
    if (!a.hitDone && a.t >= a.hitAt) {
      a.hitDone = true;
      if (G.npcs && G.npcs.meleeHit(this, a.kind)) this.shake = Math.min(1, this.shake + 0.15);
    }
    if (a.busy <= 0 && a.queued) { a.queued = false; this.strike(); }
  }

  updateModel(dt, speed) {
    const m = this.model, arm = G.arms ? G.arms.inHand() : 'fist';
    const light = G.torch && !this.tool && arm === 'fist' && !(this.atk && this.atk.guardT > 0) && !this.seat && !this.vehicle && !(G.bout && G.bout.on); // (the phone held out in front, its light on)
    const f = G.activities && G.activities.food, meal = f && !this.vehicle && !this.down && !(this.atk && (this.atk.guardT > 0 || this.atk.busy > 0)) && !(m.target.phone > 0.5) && !(G.bout && G.bout.on) && !G.arms.drawn(f) ? eatable(f.name) : null; // (what there is to eat is seen in the hand, whatever weapon is chosen, until that is used: user)
    m.arm = this.tool || (light ? 'phonelight' : meal ? this.carry || meal : arm === 'fist' ? this.carry : arm); m.inView = this.mode === 'fp';
    m.set('armed', !!m.arm && !EATS.includes(m.arm) && !this.tool && (light || this.mode === 'fp') && !this.sprinting);
    if (!m.arm) m.set('aim', false);
    m.update(dt, speed);
    m.mesh.position.copy(this.pos);
    m.mesh.rotation.set(0, this.heading, 0); // (upright again after a fall from a leaning motorbike)
    const fp = this.mode === 'fp' && !G.cutCam && !this.forceShowHead;
    m.bones.head.scale.setScalar(fp ? 0.001 : 1);
    // in first person, hide arms when sitting/riding so they do not block the view
    const hideArms = fp && (this.seat || this.vehicle);
    m.bones.armL.scale.setScalar(hideArms ? 0.001 : 1);
    m.bones.armR.scale.setScalar(hideArms ? 0.001 : 1);
  }

  // ---- camera ----
  // Driving, the view stays locked ahead of the vehicle. Looking around holds the
  // new direction until the player asks for the road again (`recenter`).
  get ridePitch() { return this.mode === 'fp' && this.vehicle && this.vehicle.spec.car ? -0.17 : -0.2; } // (down on the road from a little higher; first person: the handlebars in view)
  get lookedAway() { return !!this.vehicle && !this.recentering && (Math.abs(this.lookOffset) > 0.12 || Math.abs(this.pitch - this.ridePitch) > 0.3); }
  faceAhead() { this.lookOffset = 0; this.pitch = this.ridePitch; this.recentering = false; }

  updateCamera(dt, cam) {
    // faster than an ordinary car goes, the view opens out
    const ride = this.vehicle; this.rush = damp(this.rush || 0, ride && !ride.tum && !G.cutCam ? clamp((Math.abs(ride.speed) - 20) / 22, 0, 1) * 13 : 0, 2.5, dt);
    const fov = G.settings.fov + (this.rush > 0.05 ? this.rush : 0);
    if (Math.abs(cam.fov - fov) > 0.02) { cam.fov = fov; cam.updateProjectionMatrix(); }
    if (G.cutCam) {
      const c = G.cutCam;
      cam.position.lerp(tmpV.set(c.pos[0], c.pos[1], c.pos[2]), c.snap ? 1 : 1 - Math.exp(-3 * dt));
      cam.lookAt(c.look[0], c.look[1], c.look[2]);
      if (c.shift) cam.setViewOffset(innerWidth, innerHeight, c.shift(), 0, innerWidth, innerHeight); // (makes room for a menu at the side)
      c.snap = false;
      return;
    }
    this.shake = Math.max(0, this.shake - dt * 2);
    const sh = this.shake * 0.05;
    const v = this.vehicle, cab = this.seat ? this.seat.cab : null, mo = this.mount, ro = this.roll, off = this.dismount;
    // getting on or off, the view goes along with the body: 0 on foot, 1 in the seat
    const ek = mo ? smooth01(mo.t / (mo.walk + mo.dur)) : off ? 1 - smooth01(off.t / off.dur) : ro ? (ro.toss && !ro.v ? 0 : 1 - smooth01(ro.t / (ro.blend || 0.6))) : v || cab ? 1 : 0;
    let yaw = this.yaw;
    if (v) {
      if (this.recentering) {
        this.lookOffset = damp(this.lookOffset, 0, 12, dt); this.pitch = damp(this.pitch, this.ridePitch, 12, dt);
        if (Math.abs(this.lookOffset) < 0.01 && Math.abs(this.pitch - this.ridePitch) < 0.01) this.faceAhead();
      } else if (!this.lookedAway) this.lookOffset = damp(this.lookOffset, 0, 3, dt); // a slight nudge is not a turn
      // from behind, the view does not whirl round with a car that spins or rolls over: it comes after
      const wild = !!(v.tum || v.tip || (v.knock && Math.abs(v.knock.w) > 0.6));
      // (sliding, it looks along where one goes, not at what the nose points at)
      const to = v.heading - (v.slip || 0) * 0.55;
      if (!wild && !this.camLag && !v.slip) this.camH = v.heading; else { this.camH = dampAngle(this.camH, to, wild ? 2.5 : 8, dt); this.camLag = wild || !!v.slip || Math.abs(angleDiff(this.camH, v.heading)) > 0.01; }
      yaw = (this.mode === 'fp' ? v.heading : this.camH) + this.lookOffset;
      this.yaw = yaw;
    }
    this.hillCam = damp(this.hillCam || 0, v ? clamp(v.pitch, -0.5, 0.5) * 0.6 : 0, 3, dt); // (uphill and downhill it looks along the slope)
    const on = v || cab || (off && off.v) || (ro && ek > 0 && this.mode !== 'fp' && ro.v);
    cam.rotation.order = 'YXZ';
    if (this.mode === 'fp') {
      const gl = this.glance; // (pulling somebody out of a vehicle: vehicle.js jackStep)
      let ex, ey, ez;
      if (v || cab || off) {
        // ride from the rider's actual head (the torso leans forward on bikes)
        const m = this.model, h = (v ? v.heading : this.heading) + (gl ? gl.yaw * gl.k : 0), k = v ? 0.1 + (gl ? 0.12 * gl.k : 0) : 0.13;
        m.mesh.updateMatrixWorld(true);
        m.bones.head.getWorldPosition(tmpV);
        const fx = Math.sin(h), fz = Math.cos(h);
        ex = tmpV.x + fx * k; ey = tmpV.y + 0.1; ez = tmpV.z + fz * k;
        // riding, a little over one's own head; driving, out over the bonnet, since nobody can see through these windscreens
        if (on) {
          const E = on.spec.view, q = !E ? ek : mo ? smooth01(Math.max(0, mo.t - mo.walk) / (mo.dur * 0.55)) : off ? 1 - smooth01(off.t / (off.dur * 0.6)) : this.hauled ? 1 - smooth01(this.hauled.t / 0.4) : 1;
          if (E) { place(on, 0, E[0], E[1], tmpV); ex = lerp(ex, tmpV.x, q); ey = lerp(ey, tmpV.y, q); ez = lerp(ez, tmpV.z, q); } else { ey += 0.18 * q; ex -= fx * 0.2 * q; ez -= fz * 0.2 * q; }
          if (on.tum || on.tip || on.ease) ey = Math.max(ey, G.physics.groundAt(ex, ez, ey + 0.6) + 0.2);
        }
      } else {
        const fx = Math.sin(this.heading), fz = Math.cos(this.heading);
        const b = G.settings.headBob ? this.bob : 0;
        ex = this.pos.x + fx * 0.13;
        ez = this.pos.z + fz * 0.13;
        this.landCam = Math.max(0, (this.landCam || 0) - dt * 4);
        ey = this.pos.y + this.eyeHeight + Math.abs(Math.sin(this.bobPhase)) * 0.04 * b - 0.02 * b - 0.12 * Math.sin(Math.min(1, this.landCam) * Math.PI * 0.5);
        ex += Math.cos(this.heading) * Math.sin(this.bobPhase) * 0.02 * b;
        if (ro) { ex += ro.x || 0; ey += ro.y || 0; ez += ro.z || 0; }
      }
      cam.position.set(ex + (Math.random() - 0.5) * sh, ey + (Math.random() - 0.5) * sh, ez);
      const fx = this.camFx, pc = this.punchCam;
      let pp = 0, pr = 0;
      if (pc) { pc.t += dt; const u = pc.t / pc.dur, k = Math.sin(Math.PI * Math.min(1, u)); pp = pc.side ? -0.025 * k : -0.07 * k; pr = -pc.side * 0.035 * k; if (u >= 1) this.punchCam = null; }
      cam.rotation.set((gl ? lerp(this.pitch, gl.pitch, gl.k) : this.pitch) + (fx ? fx.pitch : 0) + pp, yaw + Math.PI + (gl ? gl.yaw * gl.k : 0), (fx ? fx.roll : 0) + pr);
      if (on) cam.quaternion.premultiply(tilt(on, ek, 0.5)); // (the view leans, climbs and turns over with it)
    } else {
      // third person orbit with collision
      const foot = mo ? mo.from : this.pos, at = on ? on.pos : foot;
      const tx = lerp(foot.x, at.x, ek), tz = lerp(foot.z, at.z, ek);
      const ty = lerp(foot.y + (this.seat ? 1.1 : this.crouching ? 1.1 : ro ? 1.55 - 0.5 * ro.low : 1.55), at.y + (on && on.spec.car ? Math.max(1.75, on.spec.seatY + on.spec.eye + 0.4) : 1.6), ek); // (over the rider's shoulder, over the roof of a car)
      const close = this.aim && this.aim.k > 0.01 ? 1 - 0.45 * this.aim.k : 1; // nearer over the shoulder while aiming
      const dist = on ? lerp(this.tpDist, Math.max(this.tpDist, on.camDist), ek) : this.tpDist * close;
      const pitch = clamp(this.pitch + this.hillCam, -1.2, 0.9);
      const cp = Math.cos(pitch), spch = Math.sin(pitch);
      const bx = -Math.sin(yaw) * cp, by = -spch, bz = -Math.cos(yaw) * cp;
      const sideX = -Math.cos(yaw) * 0.45, sideZ = Math.sin(yaw) * 0.45;
      const ox = tx + sideX * (1 - ek), oz = tz + sideZ * (1 - ek);
      let d = G.physics.raycast(ox, ty, oz, bx, by, bz, dist, false);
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
  if (y - (G.terrain ? G.terrain.h(x, z) : 0) > 0.12) return 'tile';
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
